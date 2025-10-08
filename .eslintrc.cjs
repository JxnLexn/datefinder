module.exports = {
  root: true,
  parserOptions: {
    project: ["./tsconfig.json"],
    tsconfigRootDir: __dirname,
  },
  env: {
    browser: true,
    es2022: true,
    node: true,
  },
  extends: [
    "eslint:recommended",
    "plugin:import/recommended",
    "plugin:import/typescript",
    "plugin:prettier/recommended",
    "next/core-web-vitals",
    "next/typescript",
  ],
  plugins: ["import", "prettier", "@typescript-eslint"],
  settings: {
    "import/resolver": {
      typescript: {
        project: ["./tsconfig.json"],
      },
    },
  },
  rules: {
    "prettier/prettier": "warn",
    "import/order": "off",
    "import/no-unresolved": "error",
    "@typescript-eslint/no-floating-promises": "off",
    "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: false }],
  },
  ignorePatterns: [
    "node_modules",
    ".next",
    "out",
    "build",
    "coverage",
    "playwright-report",
    "next-env.d.ts",
    "public/sw.js",
    "server.js",
  ],
};
