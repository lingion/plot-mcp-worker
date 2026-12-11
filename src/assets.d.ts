// Ambient module declarations for binary assets and untyped dependencies.
// Kept in a global (non-module) .d.ts so declarations apply project-wide;
// types.d.ts contains exports and therefore only declares module-scoped types.

declare module "@resvg/resvg-wasm/index_bg.wasm" {
  const wasm: ArrayBuffer;
  export default wasm;
}

declare module "*.ttf" {
  const fontData: ArrayBuffer;
  export default fontData;
}

declare module "opentype.js" {
  const opentype: any;
  export default opentype;
}