import fs from "fs";
import path from "path";
import nextJest from "next/jest.js";

import type { Config } from "jest";

const hasNativeSwc = fs.existsSync(
  path.join(
    process.cwd(),
    "node_modules/@next/swc-darwin-arm64/next-swc.darwin-arm64.node"
  )
);

const baseConfig: Config = {
  coverageProvider: "v8",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
  },
};

const createJestConfig = nextJest({
  dir: "./",
});

const fallbackConfig: Config = {
  ...baseConfig,
  transform: {
    "^.+\\.(ts|tsx|js|jsx|mjs)$": "<rootDir>/jest.ts-transformer.cjs",
  },
  transformIgnorePatterns: ["/node_modules/"],
};

export default hasNativeSwc ? createJestConfig(baseConfig) : fallbackConfig;
