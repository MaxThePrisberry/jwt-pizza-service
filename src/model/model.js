const Role = {
  Diner: 'diner',
  Franchisee: 'franchisee',
  Admin: 'admin',
};

class NotFoundError extends Error {}

module.exports = { Role, NotFoundError };
