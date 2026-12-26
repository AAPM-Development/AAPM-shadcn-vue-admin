import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const theme = join(process.cwd(), 'packages/aapm-theme')
const cli = (...args: string[]) => spawnSync(process.execPath, [join(theme, 'bin/aapm-kit.mjs'), ...args], { encoding: 'utf8' })

function fixture(test: (directory: string) => void) {
  const directory = mkdtempSync(join(process.env.AAPM_SMOKE_TMP ?? tmpdir(), 'aapm-kit-test-'))
  try {
    test(directory)
  }
  finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

const bytes = (path: string) => readFileSync(path)

describe('aapm-kit installer', () => {
  it('copies the exact standalone catalog and its dependencies to a new directory', () => {
    fixture((directory) => {
      const destination = join(directory, 'public', 'my kit')
      const result = cli('web', destination)
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('web')
      for (const file of ['aapm-tokens.css', 'aapm-web.css', 'aapm-web.js', 'aapm-words.css', 'aapm-words.js', 'aapm-words-more.js', 'aapm-words-anime.js', 'aapm-fonts.css', 'fonts/inter-latin-wght-normal.woff2', 'brand/aapm-cloud-erp-stacked.svg', 'web/index.html', 'web/catalog.js', 'web/dialog.html'])
        expect(bytes(join(destination, file)), file).toEqual(bytes(join(theme, 'dist', file)))
      expect(existsSync(join(destination, 'aapm-bootstrap.css'))).toBe(false)
    })
  })

  it('ships native and design-tool token files without a browser runtime', () => {
    fixture((directory) => {
      const destination = join(directory, 'tokens')
      const result = cli('tokens', destination)
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(JSON.parse(bytes(join(destination, 'aapm-native-tokens.json')).toString()).schemaVersion).toBe(1)
      expect(JSON.parse(bytes(join(destination, 'aapm-design-tokens.json')).toString()).light.color.primary.$value.colorSpace).toBe('srgb')
      expect(existsSync(join(destination, 'aapm-web.js'))).toBe(false)
    })
  })

  it.each(['compose', 'flutter', 'react-native', 'swiftui', 'wpf'])('copies the %s sources with their guide', (platform) => {
    fixture((directory) => {
      const destination = join(directory, platform)
      const result = cli('native', platform, destination)
      expect(result.stderr).toBe('')
      expect(readdirSync(destination, { recursive: true }).sort()).toEqual(readdirSync(join(theme, 'dist/native', platform), { recursive: true }).sort())
      expect(bytes(join(destination, 'README.md')).toString()).toContain('# AAPM for')
    })
  })

  it('names the platforms when one is unknown or missing', () => {
    fixture((directory) => {
      for (const args of [['native'], ['native', 'cobol', join(directory, 'x')], ['native', '../native', join(directory, 'x')]]) {
        const result = cli(...args)
        expect(result.status).toBe(1)
        expect(result.stderr).toContain('compose, flutter, react-native, swiftui, wpf')
      }
    })
  })

  it('rejects an existing destination without touching its files', () => {
    fixture((directory) => {
      const destination = join(directory, 'exists')
      mkdirSync(destination)
      const sentinel = join(destination, 'aapm-web.css')
      writeFileSync(sentinel, 'keep me')
      const result = cli('web', destination)
      expect(result.status).not.toBe(0)
      expect(result.stderr).toContain('sudah ada')
      expect(readFileSync(sentinel, 'utf8')).toBe('keep me')
      expect(existsSync(join(destination, 'web'))).toBe(false)
    })
  })
})
