import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/node_modules/", "**/dist/", "**/logs/", "**/generated/"]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    languageOptions: { globals: globals.node },
    rules: {
      // Use the winston logger so every line has a level and a service name.
      "no-console": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
    },
  },
  {
    // These run before or without the logger.
    files: ["src/config/env.config.ts", "scripts/**"],
    rules: { "no-console": "off" },
  },
  {
    // `declare global { namespace Express }` is the only way to type `req.user`.
    files: ["src/types/express.d.ts"],
    rules: { "@typescript-eslint/no-namespace": "off" },
  },
]);
