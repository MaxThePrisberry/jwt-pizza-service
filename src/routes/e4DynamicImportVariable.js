async function loadDriver(name) {
  return import(name);
}

module.exports = { loadDriver };
