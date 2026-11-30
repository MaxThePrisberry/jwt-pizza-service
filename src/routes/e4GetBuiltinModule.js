const { createRequire } = process.getBuiltinModule('module');
const mysql = createRequire(__filename)('mysql2/promise');

module.exports = { mysql };
