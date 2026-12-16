import { FlatCompat } from "@eslint/eslintrc";
import { defineConfig, globalIgnores } from "eslint/config";

/* The installed Next 15 preset uses legacy configuration; retain its flat-config bridge. */
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
const features = [
  "auth",
  "chat",
  "companies",
  "files",
  "marketing",
  "media",
  "notifications",
  "overview",
  "presence",
  "platform-admin",
  "tasks",
  "teams",
  "users",
  "workspaces",
];
const privateFolders = [
  "helpers",
  "hooks",
  "schemas",
  "constants",
  "content",
  "metadata",
];

/* Components, APIs, types and deliberate providers remain explicit feature capabilities. */
const featureBoundaries = features.map((feature) => ({
  files: ["src/features/" + feature + "/**/*.{ts,tsx}"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        patterns: [
          {
            group: ["@/app/**", "**/app/**"],
            message:
              "Features are composed by routes; they must not depend on app route files.",
          },
          ...features
            .filter((owner) => owner !== feature)
            .map((owner) => ({
              group: privateFolders.flatMap((folder) => [
                "@/features/" + owner + "/" + folder + "/**",
                "**/" + owner + "/" + folder + "/**",
              ]),
              message:
                "Use the owning feature's API, component, type or deliberately exposed provider instead of its private implementation.",
            })),
        ],
      },
    ],
  },
}));

export default defineConfig([
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  ...featureBoundaries,
  {
    files: ["src/components/ui/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/features/**",
                "**/features/**",
                "@/app/**",
                "**/app/**",
                "@/lib/http/**",
                "**/lib/http/**",
              ],
              message:
                "Shared UI stays presentational. Feature owners supply business data and actions.",
            },
          ],
        },
      ],
    },
  },
  {
    files: [".husky/**/*.cjs", "commitlint.config.cjs"],
    rules: { "@typescript-eslint/no-require-imports": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
]);
