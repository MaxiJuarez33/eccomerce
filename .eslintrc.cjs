module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  parserOptions: { project: ['./tsconfig.json'], tsconfigRootDir: __dirname },
  env: { node: true, es2022: true },
  plugins: ['@typescript-eslint','import','unused-imports'],
  extends: [
    'eslint:recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:import/recommended',
    'plugin:import/typescript'
  ],
  settings: { 'import/resolver': { typescript: { project: ['./tsconfig.json'] } } },
  rules: {
    'no-console': ['warn', { allow: ['warn','error'] }],
    'unused-imports/no-unused-imports': 'error',
    '@typescript-eslint/no-explicit-any': 'off',
    'import/order': ['warn', { 'alphabetize': { order: 'asc', caseInsensitive: true }, 'newlines-between': 'always' }]
  }
};
