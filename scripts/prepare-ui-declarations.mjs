import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../packages/aapm-ui-vue/dist/types/', import.meta.url))

function declarationSpecifier(file, specifier) {
  const target = resolve(dirname(file), specifier)
  if (specifier.endsWith('.js') && existsSync(target.replace(/\.js$/, '.d.ts')))
    return specifier
  if (existsSync(`${target}.d.ts`))
    return `${specifier}.js`
  if (existsSync(join(target, 'index.d.ts')))
    return `${specifier}/index.js`
  throw new Error(`${file}: missing declaration for ${specifier}`)
}

// vue-tsc emits bundler-friendly specifiers. Give TypeScript's Node ESM resolver
// explicit .js or /index.js paths, which it resolves to the matching .d.ts files.
for (const relativePath of readdirSync(root, { recursive: true }).filter(path => path.endsWith('.d.ts'))) {
  const file = join(root, relativePath)
  let text = readFileSync(file, 'utf8')
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true)
  const replacements = []

  function visit(node) {
    const specifier = ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)
      ? node.argument.literal
      : ts.isImportDeclaration(node) || ts.isExportDeclaration(node)
        ? node.moduleSpecifier
        : undefined
    if (specifier && ts.isStringLiteral(specifier) && specifier.text.startsWith('.')) {
      const updated = declarationSpecifier(file, specifier.text)
      if (updated !== specifier.text)
        replacements.push({ start: specifier.getStart(source), end: specifier.end, updated })
    }
    ts.forEachChild(node, visit)
  }

  visit(source)
  if (!replacements.length)
    continue
  for (const { start, end, updated } of replacements.reverse())
    text = text.slice(0, start) + JSON.stringify(updated) + text.slice(end)
  writeFileSync(file, text)
}
