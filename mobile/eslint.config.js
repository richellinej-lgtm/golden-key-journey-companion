import parent from "../eslint.config.js";

export default [
  { ignores: ["src/lib/database.types.ts", ".expo/**", "dist/**", "node_modules/**"] },
  ...parent,
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
];
