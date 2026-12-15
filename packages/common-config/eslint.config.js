import baseEslintConfig from '@gen-epix/eslint-config';

export default [
  ...baseEslintConfig,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: {
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
];
