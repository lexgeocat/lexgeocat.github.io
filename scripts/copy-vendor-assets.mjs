import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const vendor = join(root, 'public/assets/vendor')
const nm = join(root, 'node_modules')

const ensureDir = (p) => mkdirSync(p, { recursive: true })

function copyFile(src, dest) {
  ensureDir(dirname(dest))
  copyFileSync(src, dest)
}

// Tipografías — solo los pesos y subconjuntos latin/latin-ext usados en el código (@fontsource)
const wanted = {
  'dm-serif-display': ['400.css', '400-italic.css'],
  syne: ['800.css'],
  inter: ['400.css', '500.css', '600.css', '700.css'],
  'jetbrains-mono': ['400.css', '600.css'],
}

for (const [pkg, files] of Object.entries(wanted)) {
  const pkgSrc = join(nm, '@fontsource', pkg)
  const destDir = join(vendor, 'fonts', pkg)
  for (const file of files) {
    const raw = readFileSync(join(pkgSrc, file), 'utf8')
    ensureDir(destDir)
    writeFileSync(join(destDir, file), raw)
    const woffs = [...raw.matchAll(/url\(\.\/files\/([^)]+\.woff2)\)/g)]
      .map((m) => m[1])
      .filter((w) => w.includes('-latin'))
    for (const w of woffs) copyFile(join(pkgSrc, 'files', w), join(destDir, 'files', w))
  }
}

console.log('[vendor] Tipografías (latin/latin-ext) copiadas a public/assets/vendor/fonts')
