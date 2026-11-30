async function loadDriver() {
  return import('mysql2/promise');
}

module.exports = { loadDriver };
