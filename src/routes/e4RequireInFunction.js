async function connect(options) {
  const mysql = require('mysql2/promise');
  return mysql.createConnection(options);
}

module.exports = { connect };
