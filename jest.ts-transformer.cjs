/* eslint-disable @typescript-eslint/no-require-imports */
const ts = require("typescript");

module.exports = {
  process(sourceText, sourcePath) {
    if (!/\.(ts|tsx|js|jsx|mjs)$/.test(sourcePath)) {
      return { code: sourceText };
    }
    const result = ts.transpileModule(sourceText, {
      fileName: sourcePath,
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2020,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        allowJs: true,
        isolatedModules: true,
      },
    });
    return { code: result.outputText, map: result.sourceMapText };
  },
};
