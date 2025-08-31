module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: { project: ['./tsconfig.json'], tsconfigRootDir: __dirname, sourceType: 'module' },
  env: { node: true, es2023: true, jest: true },
  plugins: ['@typescript-eslint','import','unused-imports'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/recommended',
  'plugin:import/typescript',
  'prettier'
  ],
  settings: { 'import/resolver': { typescript: { project: ['./tsconfig.json'] } } },
  rules: {
  'no-console': ['error', { allow: ['warn','error'] }],
    'unused-imports/no-unused-imports': 'error',
  '@typescript-eslint/no-explicit-any': 'warn',
  'import/order': ['warn', { groups: ['builtin','external','internal','parent','sibling','index'], alphabetize: { order: 'asc', caseInsensitive: true }, 'newlines-between': 'always' }]
  }
};
