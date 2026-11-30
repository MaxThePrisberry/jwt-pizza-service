const { DB } = require('./database.js');
const { randomName, createAdminUser } = require('../testHelpers');

test('top franchises by revenue are ranked by total order revenue', async () => {
  const admin = await createAdminUser();
  const menuItem = await DB.addMenuItem({ title: randomName(), description: 'test', image: 'test.png', price: 0.5 });
  const franchises = [];
  for (const orderCount of [3, 1]) {
    const franchise = await DB.createFranchise({ name: randomName(), admins: [{ email: admin.email }] });
    const store = await DB.createStore(franchise.id, { name: randomName() });
    for (let i = 0; i < orderCount; i++) {
      await DB.addDinerOrder(admin, { franchiseId: franchise.id, storeId: store.id, items: [{ menuId: menuItem.id }, { menuId: menuItem.id }] });
    }
    franchises.push(franchise);
  }
  const unsold = await DB.createFranchise({ name: randomName(), admins: [{ email: admin.email }] });

  const ranked = await DB.getTopFranchisesByRevenue(1000);
  const names = ranked.map((f) => f.name);

  expect(ranked.find((f) => f.name === franchises[0].name).revenue).toBe(3);
  expect(ranked.find((f) => f.name === franchises[1].name).revenue).toBe(1);
  expect(ranked.find((f) => f.name === unsold.name).revenue).toBe(0);
  expect(names.indexOf(franchises[0].name)).toBeLessThan(names.indexOf(franchises[1].name));
  expect(names.indexOf(franchises[1].name)).toBeLessThan(names.indexOf(unsold.name));
  expect(await DB.getTopFranchisesByRevenue(2)).toHaveLength(2);
});
