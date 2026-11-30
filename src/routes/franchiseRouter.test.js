const request = require('supertest');
const app = require('../service');
const { randomName, createAdminUser, expectValidJwt } = require('../testHelpers');

const dinerUser = { name: 'pizza diner', email: 'reg@test.com', password: 'a' };
let dinerAuthToken;
let adminUser;
let adminAuthToken;

beforeAll(async () => {
  dinerUser.email = randomName() + '@test.com';
  const registerRes = await request(app).post('/api/auth').send(dinerUser);
  dinerAuthToken = registerRes.body.token;
  expectValidJwt(dinerAuthToken);

  adminUser = await createAdminUser();
  const loginRes = await request(app).put('/api/auth').send(adminUser);
  adminAuthToken = loginRes.body.token;
  expectValidJwt(adminAuthToken);
});

test('create franchise', async () => {
  const franchiseReq = { name: randomName(), admins: [{ email: adminUser.email }] };
  const createRes = await request(app).post('/api/franchise').set('Authorization', `Bearer ${adminAuthToken}`).send(franchiseReq);
  expect(createRes.status).toBe(200);
  expect(createRes.body).toMatchObject({ name: franchiseReq.name, admins: [{ id: adminUser.id, name: adminUser.name, email: adminUser.email }] });
});

test('create franchise without name or admins', async () => {
  for (const franchiseReq of [{ name: randomName() }, { admins: [{ email: adminUser.email }] }]) {
    const createRes = await request(app).post('/api/franchise').set('Authorization', `Bearer ${adminAuthToken}`).send(franchiseReq);
    expect(createRes.status).toBe(400);
  }
});

test('create franchise as diner', async () => {
  const franchiseReq = { name: randomName(), admins: [{ email: adminUser.email }] };
  const createRes = await request(app).post('/api/franchise').set('Authorization', `Bearer ${dinerAuthToken}`).send(franchiseReq);
  expect(createRes.status).toBe(403);
});

test('create franchise with unknown admin', async () => {
  const franchiseReq = { name: randomName(), admins: [{ email: randomName() + '@test.com' }] };
  const createRes = await request(app).post('/api/franchise').set('Authorization', `Bearer ${adminAuthToken}`).send(franchiseReq);
  expect(createRes.status).toBe(404);
  expect(createRes.body.message).toBe(`unknown user for franchise admin ${franchiseReq.admins[0].email} provided`);
});

test('list franchises', async () => {
  const franchise = await createFranchise();
  const listRes = await request(app).get(`/api/franchise?page=0&limit=10&name=${franchise.name}`);
  expect(listRes.status).toBe(200);
  expect(listRes.body).toMatchObject({ franchises: [{ id: franchise.id, name: franchise.name }], more: false });
});

test('list franchises with bad paging', async () => {
  for (const query of ['limit=abc', 'limit=0', 'limit=101', 'page=-1', 'page=1.5']) {
    const listRes = await request(app).get(`/api/franchise?${query}`);
    expect(listRes.status).toBe(400);
  }
});

test('list user franchises', async () => {
  const franchise = await createFranchise();
  const listRes = await request(app).get(`/api/franchise/${adminUser.id}`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(listRes.status).toBe(200);
  expect(listRes.body).toContainEqual(expect.objectContaining({ id: franchise.id, name: franchise.name }));
});

test('list another user franchises as diner', async () => {
  const listRes = await request(app).get(`/api/franchise/${adminUser.id}`).set('Authorization', `Bearer ${dinerAuthToken}`);
  expect(listRes.status).toBe(403);
});

test('delete franchise', async () => {
  const franchise = await createFranchise();
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(deleteRes.status).toBe(200);
  expect(deleteRes.body).toEqual({ message: 'franchise deleted' });

  const listRes = await request(app).get(`/api/franchise?name=${franchise.name}`);
  expect(listRes.body.franchises).toEqual([]);
});

test('delete franchise without auth', async () => {
  const franchise = await createFranchise();
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}`);
  expect(deleteRes.status).toBe(401);
});

test('delete franchise as diner', async () => {
  const franchise = await createFranchise();
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}`).set('Authorization', `Bearer ${dinerAuthToken}`);
  expect(deleteRes.status).toBe(403);
});

test('delete franchise with invalid id', async () => {
  for (const franchiseId of ['abc', '0', '-1', '1.5']) {
    const deleteRes = await request(app).delete(`/api/franchise/${franchiseId}`).set('Authorization', `Bearer ${adminAuthToken}`);
    expect(deleteRes.status).toBe(400);
  }

  const loginRes = await request(app).put('/api/auth').send(dinerUser);
  expect(loginRes.body.user.roles).toEqual([{ role: 'diner' }]);
});

test('create store', async () => {
  const franchise = await createFranchise();
  const storeReq = { name: randomName() };
  const createRes = await request(app).post(`/api/franchise/${franchise.id}/store`).set('Authorization', `Bearer ${adminAuthToken}`).send(storeReq);
  expect(createRes.status).toBe(200);
  expect(createRes.body).toMatchObject({ franchiseId: franchise.id, name: storeReq.name });
});

test('create store as diner', async () => {
  const franchise = await createFranchise();
  const createRes = await request(app).post(`/api/franchise/${franchise.id}/store`).set('Authorization', `Bearer ${dinerAuthToken}`).send({ name: randomName() });
  expect(createRes.status).toBe(403);
});

test('delete store', async () => {
  const franchise = await createFranchise();
  const store = await createStore(franchise);
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}/store/${store.id}`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(deleteRes.status).toBe(200);
  expect(deleteRes.body).toEqual({ message: 'store deleted' });

  const listRes = await request(app).get(`/api/franchise?name=${franchise.name}`);
  expect(listRes.body.franchises[0].stores).toEqual([]);
});

test('delete store as diner', async () => {
  const franchise = await createFranchise();
  const store = await createStore(franchise);
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}/store/${store.id}`).set('Authorization', `Bearer ${dinerAuthToken}`);
  expect(deleteRes.status).toBe(403);
});

test('franchise revenue as system admin', async () => {
  const franchise = await createFranchise();
  const store = await createStore(franchise);
  const idleStore = await createStore(franchise);
  const menuItem = await createMenuItem();
  await placeOrder(franchise, store, menuItem);

  const revenueRes = await request(app).get(`/api/franchise/${franchise.id}/revenue`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(revenueRes.status).toBe(200);
  expect(revenueRes.body).toHaveLength(2);
  expect(revenueRes.body).toContainEqual({ id: store.id, name: store.name, totalRevenue: menuItem.price });
  expect(revenueRes.body).toContainEqual({ id: idleStore.id, name: idleStore.name, totalRevenue: 0 });
});

test('franchise revenue as franchise admin', async () => {
  const franchisee = await registerUser();
  const franchise = await createFranchise([franchisee.email]);
  const store = await createStore(franchise);

  const revenueRes = await request(app).get(`/api/franchise/${franchise.id}/revenue`).set('Authorization', `Bearer ${franchisee.token}`);
  expect(revenueRes.status).toBe(200);
  expect(revenueRes.body).toEqual([{ id: store.id, name: store.name, totalRevenue: 0 }]);
});

test('franchise revenue as admin of another franchise', async () => {
  const franchisee = await registerUser();
  await createFranchise([franchisee.email]);
  const otherFranchise = await createFranchise();

  const revenueRes = await request(app).get(`/api/franchise/${otherFranchise.id}/revenue`).set('Authorization', `Bearer ${franchisee.token}`);
  expect(revenueRes.status).toBe(403);
});

test('franchise revenue as diner', async () => {
  const franchise = await createFranchise();
  const revenueRes = await request(app).get(`/api/franchise/${franchise.id}/revenue`).set('Authorization', `Bearer ${dinerAuthToken}`);
  expect(revenueRes.status).toBe(403);
});

test('franchise revenue without auth', async () => {
  const franchise = await createFranchise();
  const revenueRes = await request(app).get(`/api/franchise/${franchise.id}/revenue`);
  expect(revenueRes.status).toBe(401);
});

test('franchise revenue with invalid id', async () => {
  for (const franchiseId of ['abc', '0', '-1', '1.5']) {
    const revenueRes = await request(app).get(`/api/franchise/${franchiseId}/revenue`).set('Authorization', `Bearer ${adminAuthToken}`);
    expect(revenueRes.status).toBe(400);
  }
});

test('franchise revenue for unknown franchise', async () => {
  const franchiseId = await deletedFranchiseId();
  const revenueRes = await request(app).get(`/api/franchise/${franchiseId}/revenue`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(revenueRes.status).toBe(404);
});

test('create store for unknown franchise', async () => {
  const franchiseId = await deletedFranchiseId();
  const createRes = await request(app).post(`/api/franchise/${franchiseId}/store`).set('Authorization', `Bearer ${adminAuthToken}`).send({ name: randomName() });
  expect(createRes.status).toBe(404);
});

test('delete store for unknown franchise', async () => {
  const franchiseId = await deletedFranchiseId();
  const deleteRes = await request(app).delete(`/api/franchise/${franchiseId}/store/1`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(deleteRes.status).toBe(404);
});

async function deletedFranchiseId() {
  const franchise = await createFranchise();
  const deleteRes = await request(app).delete(`/api/franchise/${franchise.id}`).set('Authorization', `Bearer ${adminAuthToken}`);
  expect(deleteRes.status).toBe(200);
  return franchise.id;
}

async function createStore(franchise) {
  const createRes = await request(app).post(`/api/franchise/${franchise.id}/store`).set('Authorization', `Bearer ${adminAuthToken}`).send({ name: randomName() });
  expect(createRes.status).toBe(200);
  return createRes.body;
}

async function registerUser() {
  const email = randomName() + '@test.com';
  const registerRes = await request(app).post('/api/auth').send({ name: 'pizza franchisee', email, password: 'a' });
  expectValidJwt(registerRes.body.token);
  return { email, token: registerRes.body.token };
}

async function createMenuItem() {
  const menuReq = { title: randomName(), description: 'test pizza', image: 'pizza1.png', price: 0.05 };
  const menuRes = await request(app).put('/api/order/menu').set('Authorization', `Bearer ${adminAuthToken}`).send(menuReq);
  expect(menuRes.status).toBe(200);
  return menuRes.body.find((item) => item.title === menuReq.title);
}

async function placeOrder(franchise, store, menuItem) {
  global.fetch = jest.fn(() => Promise.resolve({ ok: true, json: () => Promise.resolve({ jwt: 'factoryjwt', reportUrl: 'factoryreport' }) }));
  const orderReq = { franchiseId: franchise.id, storeId: store.id, items: [{ menuId: menuItem.id, description: menuItem.title, price: menuItem.price }] };
  const orderRes = await request(app).post('/api/order').set('Authorization', `Bearer ${dinerAuthToken}`).send(orderReq);
  expect(orderRes.status).toBe(200);
}

async function createFranchise(adminEmails = [adminUser.email]) {
  const franchiseReq = { name: randomName(), admins: adminEmails.map((email) => ({ email })) };
  const createRes = await request(app).post('/api/franchise').set('Authorization', `Bearer ${adminAuthToken}`).send(franchiseReq);
  expect(createRes.status).toBe(200);
  return createRes.body;
}
