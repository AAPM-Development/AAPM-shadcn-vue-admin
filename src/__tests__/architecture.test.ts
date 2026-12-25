import type { RouteRecordRaw } from 'vue-router'

import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'
import { routes } from 'vue-router/auto-routes'

const SRC = join(process.cwd(), 'src')
const PLUGINS = join(SRC, 'plugins')

function parse(path: string) {
  return ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true)
}

/** The exported functions of a file that match, with their bodies. */
function exportedFunctions(path: string, name: RegExp) {
  return parse(path).statements.filter(ts.isFunctionDeclaration).filter(fn =>
    fn.name && name.test(fn.name.text) && fn.modifiers?.some(m => m.kind === ts.SyntaxKind.ExportKeyword))
}

function flatten(records: readonly RouteRecordRaw[]): RouteRecordRaw[] {
  return records.flatMap(record => [record, ...flatten(record.children ?? [])])
}

describe('architecture', () => {
  it('setupPlugins calls every setup* function of src/plugins/*/setup.ts, unconditionally', () => {
    const [setupPlugins] = exportedFunctions(join(PLUGINS, 'index.ts'), /^setupPlugins$/)
    // Only direct statements count, so a commented-out or conditional call is reported.
    const called = setupPlugins!.body!.statements.flatMap(statement =>
      ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression) ? [statement.expression.expression.getText()] : [])

    const files = readdirSync(PLUGINS).map(dir => join(PLUGINS, dir, 'setup.ts')).filter(existsSync)
    const declared = files.flatMap(file => exportedFunctions(file, /^setup/).map(fn => fn.name!.text))

    expect(declared.length).toBeGreaterThanOrEqual(files.length)
    expect(files.length).toBeGreaterThan(0)
    expect(called.sort()).toEqual(declared.sort())
  })

  it('every route names a layout that exists, or false', () => {
    const layouts = readdirSync(join(SRC, 'layouts')).map(file => file.replace(/\.vue$/, ''))
    const all = flatten(routes)
    expect(all.length).toBeGreaterThan(0)

    const unknown = all
      .filter(({ meta }) => meta?.layout !== undefined && meta.layout !== false && !layouts.includes(meta.layout as string))
      .map(({ path, meta }) => `${path}: ${meta!.layout}`)
    expect(unknown).toEqual([])
  })
})
