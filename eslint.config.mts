import { defineConfig, globalIgnores } from "eslint/config";
import obsidianmd from "eslint-plugin-obsidianmd";
import globals from "globals";

export default defineConfig(
  globalIgnores([
    "node_modules",
    "artifacts",
    "design",
    "distribution",
    "docs/goals",
    "fixtures/vault",
    ".gstack",
    "main.js",
    "site/download",
    "esbuild.config.mjs",
    "eslint.config.mts",
    "package.json",
    "package-lock.json",
    "tsconfig.json",
    "versions.json",
  ]),
  {
    languageOptions: {
      globals: {
        ...globals.browser,
      },
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  ...obsidianmd.configs.recommended,
  {
    files: ["src/**/*.ts"],
    rules: {
      "@typescript-eslint/no-misused-promises": "off",
      "@typescript-eslint/no-redundant-type-constituents": "off",
      "@typescript-eslint/unbound-method": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "no-control-regex": "off",
      "no-misleading-character-class": "off",
      "no-useless-escape": "off",
      "obsidianmd/no-nodejs-modules": "off",
      // The rule does not understand German noun capitalization or technical placeholders.
      "obsidianmd/ui/sentence-case": "off",
    },
  },
  {
    files: ["src/ai.ts", "src/metadata.ts"],
    rules: {
      // Provider and CLI JSON responses are intentionally validated at their untyped boundary.
      "@typescript-eslint/no-explicit-any": "off",
    },
  },
  {
    files: ["src/settings.ts"],
    rules: {
      // Declarative settings require Obsidian 1.13; Book Library still supports 1.7.2.
      "@typescript-eslint/no-deprecated": "off",
      "obsidianmd/settings-tab/prefer-setting-definitions": "off",
    },
  },
  {
    files: ["tests/**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      "@typescript-eslint/no-misused-promises": "off",
      "@typescript-eslint/no-redundant-type-constituents": "off",
      "@typescript-eslint/unbound-method": "off",
      "@typescript-eslint/no-unsafe-argument": "off",
      "@typescript-eslint/no-unsafe-assignment": "off",
      "@typescript-eslint/no-unsafe-call": "off",
      "@typescript-eslint/no-unsafe-member-access": "off",
      "@typescript-eslint/no-unsafe-return": "off",
      "@typescript-eslint/no-unnecessary-type-assertion": "off",
      "@typescript-eslint/no-explicit-any": "off",
      "obsidianmd/no-nodejs-modules": "off",
    },
  },
);
