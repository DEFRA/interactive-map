// The source reads process.env.NODE_ENV for development-only warnings. Webpack's DefinePlugin replaces
// it at build time, and Jest runs in Node, so only NODE_ENV is declared here.
declare const process: { env: { NODE_ENV?: string } }
