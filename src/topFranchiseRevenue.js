const { DB } = require('./database/database.js');

DB.getTopFranchiseRevenue(5)
  .then((rows) => {
    for (const row of rows) {
      console.log(`${row.name}\t${Number(row.totalRevenue).toFixed(2)}`);
    }
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
