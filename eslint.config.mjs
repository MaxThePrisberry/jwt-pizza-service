import globals from 'globals';
import pluginJs from '@eslint/js';

export default [
  { files: ['**/*.js'], languageOptions: { sourceType: 'commonjs' } },
  { languageOptions: { globals: globals.node } },
  { languageOptions: { globals: globals.jest } },
  pluginJs.configs.recommended,
  { linterOptions: { noInlineConfig: true } },
  {
    files: ['src/**/*.js'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.name='require'][arguments.0.type!='Literal']",
          message: 'Pass require() a string literal so the dependency rules can see the import.',
        },
        {
          selector: "ImportExpression[source.type!='Literal']",
          message: 'Pass import() a string literal so the dependency rules can see the import.',
        },
      ],
    },
  },
];
