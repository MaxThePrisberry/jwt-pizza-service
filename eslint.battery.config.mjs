const restricted = { paths: ['mysql2'], patterns: ['mysql2/*', '**/testHelpers*', '**/*.test.js'] };

export default [
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs', ecmaVersion: 'latest' } },
  {
    rules: {
      'no-restricted-imports': ['error', restricted],
      'no-restricted-modules': ['error', restricted],
    },
  },
];
