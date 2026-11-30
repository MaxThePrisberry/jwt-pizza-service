module.exports = {
  forbidden: [
    {
      name: 'only-database-uses-mysql2',
      severity: 'error',
      from: { pathNot: '^src/database/' },
      to: { path: '^node_modules/mysql2/' },
    },
    {
      name: 'database-not-to-routes',
      severity: 'error',
      from: { path: '^src/database/' },
      to: { path: '^src/routes/' },
    },
    {
      name: 'database-not-to-http',
      severity: 'error',
      from: { path: '^src/database/' },
      to: { path: ['^src/endpointHelper[.]js$', '^node_modules/express/'] },
    },
    {
      name: 'model-is-a-leaf',
      severity: 'error',
      from: { path: '^src/model/' },
      to: { path: '^src/', pathNot: '^src/model/' },
    },
    {
      name: 'production-not-to-test-helpers',
      severity: 'error',
      from: { pathNot: '[.]test[.]js$|testHelpers[.]js$' },
      to: { path: 'testHelpers[.]js$' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'not-to-spec',
      severity: 'error',
      from: {},
      to: { path: '[.]test[.]js$' },
    },
    {
      name: 'not-to-dev-dep',
      severity: 'error',
      from: { path: '^src', pathNot: '[.]test[.]js$|testHelpers[.]js$' },
      to: { dependencyTypes: ['npm-dev'] },
    },
    {
      name: 'not-to-unresolvable',
      severity: 'error',
      from: {},
      to: { couldNotResolve: true },
    },
    {
      name: 'no-non-package-json',
      severity: 'error',
      from: {},
      to: { dependencyTypes: ['npm-no-pkg', 'npm-unknown'] },
    },
  ],
  options: {
    doNotFollow: { path: ['node_modules'] },
    detectProcessBuiltinModuleCalls: true,
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default', 'types'],
      extensions: ['.js'],
      mainFields: ['main', 'types', 'typings'],
    },
    skipAnalysisNotInRules: true,
  },
};
