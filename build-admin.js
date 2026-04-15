/**
 * Build script for admin panel JSX → admin/dist/index.js (CJS)
 * Uses esbuild (already present as a transitive dep from @strapi/sdk-plugin)
 */
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

const distDir = path.join(__dirname, 'admin', 'dist');

// Ensure dist directory exists
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

esbuild.build({
  entryPoints: [path.join(__dirname, 'admin', 'src', 'index.js')],
  bundle: true,
  outfile: path.join(distDir, 'index.js'),
  format: 'cjs',          // CommonJS — required by strapi-admin.js require()
  platform: 'browser',
  target: ['es2020'],
  jsx: 'automatic',       // React 17+ automatic JSX transform — no need to import React
  jsxImportSource: 'react',
  external: [
    // Peer deps — NEVER bundle these
    'react',
    'react-dom',
    'react-router-dom',
    'styled-components',
    '@strapi/design-system',
    '@strapi/icons',
    '@strapi/strapi',
    // Strapi internal helper modules consumers will have
    '@strapi/helper-plugin',
    // axios is a runtime dep available in the Strapi app via node_modules
    'axios',
  ],
  minify: false,
  sourcemap: false,
  logLevel: 'info',
}).then(() => {
  console.log('\n✅ Admin panel built successfully → admin/dist/index.js\n');
}).catch((err) => {
  console.error('\n❌ Admin build failed:', err.message);
  process.exit(1);
});
