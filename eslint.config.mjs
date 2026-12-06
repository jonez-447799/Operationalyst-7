import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'node_modules/**/*', '.agent/**/*', '.agents/**/*', '.gemini/**/*']
  },
  firebaseRulesPlugin.configs['flat/recommended']
];
