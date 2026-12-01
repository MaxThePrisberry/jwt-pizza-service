const express = require('express');
const config = require('../config.js');
const { Role, DB } = require('../database/database.js');
const { authRouter } = require('./authRouter.js');
const { asyncHandler, StatusCodeError } = require('../endpointHelper.js');
const metrics = require('../metrics.js');
const logger = require('../logger.js');

const orderRouter = express.Router();

orderRouter.docs = [
  {
    method: 'GET',
    path: '/api/order/menu',
    description: 'Get the pizza menu',
    example: `curl localhost:3000/api/order/menu`,
    response: [{ id: 1, title: 'Veggie', image: 'pizza1.png', price: 0.0038, description: 'A garden of delight' }],
  },
  {
    method: 'PUT',
    path: '/api/order/menu',
    requiresAuth: true,
    description: 'Add an item to the menu',
    example: `curl -X PUT localhost:3000/api/order/menu -H 'Content-Type: application/json' -d '{ "title":"Student", "description": "No topping, no sauce, just carbs", "image":"pizza9.png", "price": 0.0001 }'  -H 'Authorization: Bearer tttttt'`,
    response: [{ id: 1, title: 'Student', description: 'No topping, no sauce, just carbs', image: 'pizza9.png', price: 0.0001 }],
  },
  {
    method: 'GET',
    path: '/api/order',
    requiresAuth: true,
    description: 'Get the orders for the authenticated user',
    example: `curl -X GET localhost:3000/api/order  -H 'Authorization: Bearer tttttt'`,
    response: { dinerId: 4, orders: [{ id: 1, franchiseId: 1, storeId: 1, date: '2024-06-05T05:14:40.000Z', items: [{ id: 1, menuId: 1, description: 'Veggie', price: 0.05 }] }], page: 1 },
  },
  {
    method: 'POST',
    path: '/api/order',
    requiresAuth: true,
    description: 'Create a order for the authenticated user',
    example: `curl -X POST localhost:3000/api/order -H 'Content-Type: application/json' -d '{"franchiseId": 1, "storeId":1, "items":[{ "menuId": 1, "description": "Veggie", "price": 0.05 }]}'  -H 'Authorization: Bearer tttttt'`,
    response: { order: { franchiseId: 1, storeId: 1, items: [{ menuId: 1, description: 'Veggie', price: 0.05 }], id: 1 }, jwt: '1111111111' },
  },
];

// getMenu
orderRouter.get(
  '/menu',
  asyncHandler(async (req, res) => {
    res.send(await DB.getMenu());
  })
);

// addMenuItem
orderRouter.put(
  '/menu',
  authRouter.authenticateToken,
  asyncHandler(async (req, res) => {
    if (!req.user.isRole(Role.Admin)) {
      throw new StatusCodeError('unable to add menu item', 403);
    }

    const addMenuItemReq = req.body;
    await DB.addMenuItem(addMenuItemReq);
    res.send(await DB.getMenu());
  })
);

// getOrders
orderRouter.get(
  '/',
  authRouter.authenticateToken,
  asyncHandler(async (req, res) => {
    res.json(await DB.getOrders(req.user, req.query.page));
  })
);

let enableChaos = false;

// toggleChaos
orderRouter.put(
  '/chaos/:state',
  authRouter.authenticateToken,
  asyncHandler(async (req, res) => {
    if (!req.user.isRole(Role.Admin)) {
      throw new StatusCodeError('unable to toggle chaos', 403);
    }

    enableChaos = req.params.state === 'true';
    res.json({ chaos: enableChaos });
  })
);

// createOrder
orderRouter.post(
  '/',
  authRouter.authenticateToken,
  asyncHandler(async (req, res) => {
    const orderReq = req.body;
    if (orderReq.franchiseId === undefined || orderReq.storeId === undefined || !Array.isArray(orderReq.items) || orderReq.items.length === 0 || orderReq.items.some((item) => item?.menuId === undefined)) {
      throw new StatusCodeError('franchiseId, storeId, and items are required', 400);
    }

    const order = await DB.addDinerOrder(req.user, orderReq);
    const factoryStart = Date.now();
    const factoryRes = await sendToFactory(req.user, order);
    metrics.pizzaPurchase(factoryRes?.ok, Date.now() - factoryStart, order.items);
    if (factoryRes?.ok) {
      res.send({ order, followLinkToEndChaos: factoryRes.body.reportUrl, jwt: factoryRes.body.jwt });
    } else {
      await DB.deleteDinerOrder(order.id);
      res.status(500).send({ message: 'Failed to fulfill order at factory', followLinkToEndChaos: factoryRes?.body.reportUrl });
    }
  })
);

async function sendToFactory(user, order) {
  const factoryReq = { diner: { id: user.id, name: user.name, email: user.email }, order };
  if (enableChaos && Math.random() < 0.5) {
    logger.factoryLogger(factoryReq, false, { error: 'Chaos monkey' });
    return null;
  }
  try {
    const r = await fetch(`${config.factory.url}/api/order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', authorization: `Bearer ${config.factory.apiKey}` },
      body: JSON.stringify(factoryReq),
      signal: AbortSignal.timeout(10 * 1000),
    });
    const factoryRes = { ok: r.ok, body: await r.json() };
    logger.factoryLogger(factoryReq, factoryRes.ok, factoryRes.body);
    return factoryRes;
  } catch (error) {
    logger.factoryLogger(factoryReq, false, { error: error.message });
    return null;
  }
}

module.exports = orderRouter;
