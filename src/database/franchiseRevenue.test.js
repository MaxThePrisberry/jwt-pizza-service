const { DB } = require('./database.js');
const { randomName } = require('../testHelpers');

test('top franchise revenue sums order items, orders by revenue, and includes franchises with no orders', async () => {
  const franchise = await DB.createFranchise({ name: randomName(), admins: [] });
  const store = await DB.createStore(franchise.id, { name: randomName() });
  const idle = await DB.createFranchise({ name: randomName(), admins: [] });
  const cheap = await DB.addMenuItem({ title: randomName(), description: 'cheap', image: 'pizza.png', price: 0.1 });
  const dear = await DB.addMenuItem({ title: randomName(), description: 'dear', image: 'pizza.png', price: 0.2 });
  const diner = await DB.addUser({ name: randomName(), email: randomName() + '@test.com', password: 'a', roles: [] });

  await DB.addDinerOrder(diner, { franchiseId: franchise.id, storeId: store.id, items: [{ menuId: cheap.id }, { menuId: dear.id }] });
  await DB.addDinerOrder(diner, { franchiseId: franchise.id, storeId: store.id, items: [{ menuId: dear.id }] });

  const all = await DB.getTopFranchiseRevenue(1000000);
  const revenues = all.map((row) => row.totalRevenue);
  expect(revenues).toEqual([...revenues].sort((a, b) => b - a));
  expect(all.find((row) => row.id === franchise.id)).toMatchObject({ name: franchise.name, totalRevenue: 0.5 });
  expect(all.find((row) => row.id === idle.id)).toMatchObject({ name: idle.name, totalRevenue: 0 });

  const top2 = await DB.getTopFranchiseRevenue(2);
  expect(top2).toEqual(all.slice(0, 2));
});
