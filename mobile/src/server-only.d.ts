/**
 * Website server files start with `import "server-only"` (a Next.js guard). The app never loads them, but some shared dev
 * sample code reaches them through type-only imports, so the app's type check needs to know the module name exists.
 */
declare module "server-only";
