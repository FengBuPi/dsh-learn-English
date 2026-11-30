// Bundles the Web GUI client into client.js, wrapped in the DSH module-loader
// envelope: the host serves this file and calls `__ModuleLoader__.load({ id, factory })`.
//
// esbuild is a build-time tool that lives in `.cache/tools`; DSH itself never
// needs it, so it is not a package dependency.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
// Prefer the scratch toolchain this repo's development used, then a local or
// global install, so a fresh clone only needs `npm i -g esbuild`.
const esbuild =
  [
    '../.cache/tools/node_modules/.bin/esbuild',
    '../node_modules/.bin/esbuild',
  ]
    .map(path => fileURLToPath(new URL(path, import.meta.url)))
    .find(candidate => existsSync(candidate)) ?? 'esbuild'

mkdirSync(`${root}build`, { recursive: true })
execFileSync(
  esbuild,
  [
    `${root}src/client/index.jsx`,
    '--bundle',
    '--format=cjs',
    '--platform=browser',
    '--target=es2020',
    '--jsx=transform',
    '--loader:.css=text',
    '--external:react',
    `--outfile=${root}build/client.bundle.js`,
    '--log-level=warning',
  ],
  { stdio: 'inherit' },
)

const bundle = readFileSync(`${root}build/client.bundle.js`, 'utf8')
const wrapped = `window.__ModuleLoader__.load({ id: "dsh-learn-english", factory: (require) => {
  var module = { exports: {} }
  var exports = module.exports
  ;(function (module, exports, require) {
${bundle}
  })(module, module.exports, require)
  return module.exports
} })
`
writeFileSync(`${root}client.js`, wrapped)
console.log(`client.js ${(wrapped.length / 1024).toFixed(1)} KiB`)
