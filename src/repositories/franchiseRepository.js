const { DB } = require('../database/database.js');
const { StatusCodeError } = require('../endpointHelper.js');

async function getFranchiseOrThrow(franchiseId) {
  const franchise = await DB.getFranchise({ id: franchiseId });
  if (!franchise) {
    throw new StatusCodeError('unknown franchise', 404);
  }
  return franchise;
}

module.exports = { getFranchiseOrThrow };
