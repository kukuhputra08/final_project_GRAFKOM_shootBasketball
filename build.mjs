// =============================================================
// build.mjs — Membuat 2 file di dist/ (jalankan: npm run build):
//   dist/three.js : library Three.js + OrbitControls (window.THREE)
//   dist/game.js  : HANYA kode game dari folder js/
// Dua file ini dimuat index.html dengan <script> biasa, jadi game
// bisa dibuka dengan double-click (tanpa server).
// =============================================================
import * as esbuild from 'esbuild';

// 1) Library
await esbuild.build({
  entryPoints: ['lib/vendor.js'],
  bundle: true,
  format: 'iife',
  globalName: 'THREE',
  minify: true,
  alias: { three: './lib/three.module.js' },
  outfile: 'dist/three.js',
  legalComments: 'none',
  logLevel: 'info',
});

// 2) Kode game: setiap import 'three' / OrbitControls diarahkan ke window.THREE
const useGlobalThree = {
  name: 'global-three',
  setup(build) {
    build.onResolve({ filter: /^three$|OrbitControls\.js$/ }, (args) => ({ path: args.path, namespace: 'global-three' }));
    build.onLoad({ filter: /.*/, namespace: 'global-three' }, () => ({ contents: 'module.exports = window.THREE;', loader: 'js' }));
  },
};
await esbuild.build({
  entryPoints: ['js/main.js'],
  bundle: true,
  format: 'iife',
  plugins: [useGlobalThree],
  outfile: 'dist/game.js',
  logLevel: 'info',
});
