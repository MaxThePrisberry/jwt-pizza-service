const { createRequire } = require('module');
const load = createRequire(__filename);
const mysql = load('mysql2/promise');

module.exports = { mysql };
