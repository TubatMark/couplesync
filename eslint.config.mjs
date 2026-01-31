import eslintConfigExpo from "eslint-config-expo";

export default [
  ...eslintConfigExpo,
  {
    ignores: [
      "node_modules/",
      ".expo/",
      "dist/",
      "convex/_generated/",
    ],
  },
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "react/react-in-jsx-scope": "off",
    },
  },
];
