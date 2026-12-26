#!/usr/bin/env node
import { constants, copyFileSync, cpSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const dist = fileURLToPath(new URL('../dist/', import.meta.url))
const sets = {
  web: ['aapm-fonts.css', 'fonts', 'aapm-tokens.css', 'aapm-web.css', 'aapm-web.js', 'aapm-words.css', 'aapm-words.js', 'aapm-words-more.js', 'aapm-words-anime.js', 'aapm-words-anime-LICENSE.txt', 'brand', 'web'],
  tokens: ['aapm-native-tokens.json', 'aapm-design-tokens.json', 'aapm-tokens.mjs', 'aapm-tokens.cjs', 'aapm-tokens.d.mts', 'aapm-tokens.d.ts'],
}
const platforms = ['compose', 'flutter', 'react-native', 'swiftui', 'wpf']
const help = `AAPM Kit — salin aset tanpa mengubah file aplikasi

  aapm-kit web <direktori-baru>      CSS, JS opsional, dan katalog HTML offline
  aapm-kit tokens <direktori-baru>   JSON native, DTCG, dan token JS/TypeScript
  aapm-kit native <platform> <direktori-baru>
                                     Tema, gerak, dan loader sebagai kode sumber: ${platforms.join(', ')}

Contoh: npm exec -- aapm-kit web ./public/aapm
Tidak menimpa direktori tujuan yang sudah ada. Tidak mengakses jaringan.
`

function main([command, ...rest]) {
  const platform = command === 'native' ? rest.shift() : undefined
  const [path, ...extra] = rest
  if (!command || command === '--help' || command === '-h') {
    process.stdout.write(help)
    return
  }
  const known = platform === undefined ? Object.hasOwn(sets, command) : platforms.includes(platform)
  if (!known || !path?.trim() || path.startsWith('-') || extra.length)
    throw new Error(`Argumen tidak valid.\n\n${help}`)
  const root = platform ? join(dist, 'native', platform) : dist
  const files = (platform ? readdirSync(root) : sets[command]).map((name) => {
    const source = join(root, name)
    return { name, source, directory: statSync(source).isDirectory() }
  })
  const destination = resolve(path)
  mkdirSync(dirname(destination), { recursive: true })
  try {
    mkdirSync(destination)
  }
  catch (error) {
    if (error.code === 'EEXIST')
      throw new Error(`Tujuan sudah ada: ${destination}. Pilih direktori baru.`)
    throw error
  }
  for (const { name, source, directory } of files) {
    const target = join(destination, name)
    if (directory)
      cpSync(source, target, { recursive: true, errorOnExist: true, force: false })
    else
      copyFileSync(source, target, constants.COPYFILE_EXCL)
  }
  const message = command === 'web'
    ? `Buka katalog: ${join(destination, 'web', 'index.html')}`
    : platform ? `Mulai dari: ${join(destination, 'README.md')}` : `Token native dan desain: ${destination}`
  process.stdout.write(`${message}\n`)
}

try {
  main(process.argv.slice(2))
}
catch (error) {
  console.error(`AAPM Kit: ${error.message}`)
  process.exitCode = 1
}
