const { DB } = require('./database/database.js');

const topCount = 5;

async function printTopFranchises() {
  const franchises = await DB.getTopFranchisesByRevenue(topCount);
  for (const franchise of franchises) {
    console.log(`${franchise.name}\t${franchise.revenue}`);
  }
}

printTopFranchises().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
