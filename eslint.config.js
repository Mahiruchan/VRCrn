/* eslint-env node */
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');
const simpleImportSort = require('eslint-plugin-simple-import-sort');

module.exports = [
  // 全局忽略与目录排除（迁移自 .eslintignore）
  {
    ignores: [
      'node_modules/',
      'android/',
      'ios/',
      '.bundle/',
      '*.config.js',
      '.eslintrc.js',
      '.prettierrc.js',
      'index.js',
      'docs/',
      '__tests__/',
    ],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: 'module',
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      // 主要关注未使用变量/导入
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {argsIgnorePattern: '^_', varsIgnorePattern: '^_'},
      ],
      // 类型导入一致性：统一使用 type import 风格（尽可能自动修复）
      '@typescript-eslint/consistent-type-imports': 'warn',
      'no-unused-vars': 'off',
      // 导入/导出顺序统一：按分组排序，保持稳定与可读性
      'simple-import-sort/imports': [
        'warn',
        {
          groups: [
            ['^\\u0000'],
            ['^node:'],
            ['^react$', '^react(?!/native)'],
            ['^react-native', '^@react-native'],
            ['^@?\\w'],
            ['^@/'],
            ['^\\.\\.(?!/?$)', '^\\.\\./?$'],
            ['^\\./(?=.*/)(?!/?$)', '^\\.(?!/?$)', '^\\./?$'],
            ['^.+\\.s?css$'],
          ],
        },
      ],
      'simple-import-sort/exports': 'warn',
    },
  },
];
