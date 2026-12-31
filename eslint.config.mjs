import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

export default [
  {
    ignores: ['dist/**/*', 'server/dist/**/*', 'node_modules/**/*', 'test/.build/**/*'],
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
