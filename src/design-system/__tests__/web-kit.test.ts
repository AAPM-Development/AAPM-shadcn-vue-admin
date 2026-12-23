import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(process.cwd(), 'packages/aapm-theme')
const read = (file: string) => readFileSync(join(root, file), 'utf8').replace(/\r\n/g, '\n')
const manifest = () => JSON.parse(read('package.json'))

interface Recipe {
  id: string
  title: string
  description: string
  guidance: string
  category: string
  runtime?: true
}

const recipeIds = [
  'button',
  'text-field',
  'number-field',
  'date-field',
  'textarea',
  'select',
  'checkbox',
  'radio-group',
  'switch',
  'app-frame',
  'list-card',
  'stat',
  'form-layout',
  'line-items',
  'card',
  'avatar',
  'separator',
  'table',
  'disclosure',
  'tabs',
  'breadcrumb',
  'pagination',
  'badge',
  'alert',
  'progress',
  'empty-state',
  'toast',
  'dialog',
]

describe('portable AAPM web kit', () => {
  it('exports a standalone component stylesheet without build directives or global resets', () => {
    expect(manifest().exports['./web']).toEqual({ types: './dist/style.d.ts', default: './dist/aapm-web.css' })
    const css = read('dist/aapm-web.css')
    expect(css).toContain('var(--primary)')
    expect(css).toContain('var(--ring)')
    expect(css).toContain(':focus-visible')
    expect(css).not.toMatch(/@(?:apply|import|tailwind|theme|utility)\b|\[data-slot|:root|^(?:body|html|\*)[\s,{]/m)
  })

  it('ships the same standalone recipes that the catalog previews and copies', () => {
    expect(manifest().exports['./web-recipes']).toBe('./dist/web/recipes.json')
    expect(manifest().exports['./web-examples/*']).toBe('./dist/web/*')
    const recipes: Recipe[] = JSON.parse(read('dist/web/recipes.json'))
    expect(recipes.map(recipe => recipe.id)).toEqual(recipeIds)
    expect(JSON.parse(read('src/web/recipes.json'))).toEqual(recipes)
    expect(readdirSync(join(root, 'dist/web')).sort()).toEqual([
      ...recipeIds.map(id => `${id}.html`),
      'catalog.css',
      'catalog.js',
      'index.html',
      'recipes.json',
    ].sort())

    const page = read('dist/web/index.html')
    expect(page).toContain('href="../aapm-tokens.css"')
    expect(page).toContain('href="../aapm-web.css"')
    for (const recipe of recipes) {
      const markup = read(`src/web/${recipe.id}.html`)
      expect(read(`dist/web/${recipe.id}.html`)).toBe(markup)
      expect(page).toContain(markup.trim())
      expect(recipe.guidance.trim()).not.toBe('')
      expect(recipe.category).toMatch(/^(?:application|forms|data|navigation|feedback)$/)
      expect(markup).not.toMatch(/<script\b|\son\w+\s*=/i)
    }
  })

  it('ships optional progressive enhancement without changing the reset-free CSS entry', () => {
    expect(manifest().exports['./web-init']).toEqual({ types: './dist/style.d.ts', default: './dist/aapm-web.js' })
    expect(manifest().sideEffects).toContain('./dist/aapm-web.js')
    expect(read('dist/aapm-web.js')).toContain('data-aapm-tabs')
    expect(read('dist/web/index.html')).toContain('<script src="../aapm-web.js" defer></script>')
    const enhanced = (JSON.parse(read('dist/web/recipes.json')) as Recipe[]).filter(recipe => recipe.runtime)
    expect(enhanced.map(recipe => recipe.id)).toEqual(['number-field', 'date-field', 'app-frame', 'form-layout', 'line-items', 'tabs', 'toast', 'dialog'])
  })
})
