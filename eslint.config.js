import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    // react/jsx-uses-vars: JSX-এ ব্যবহৃত component variable (যেমন
    // icon: Icon destructure করে <Icon />) যাতে no-unused-vars ভুল করে
    // unused না বলে — আগে এ ধরনের ১৩টি false positive ছিল
    plugins: { react },
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'react/jsx-uses-vars': 'error',
      // ignoreRestSiblings: const { id, ...rest } দিয়ে field বাদ দেওয়ার
      // pattern-এ বাদ-দেওয়া নামগুলো unused হিসেবে ধরা হবে না
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', ignoreRestSiblings: true }],
    },
  },
])
