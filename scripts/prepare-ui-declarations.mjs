import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = fileURLToPath(new URL('../packages/aapm-ui-vue/dist/types/', import.meta.url))

/** `@/lib/utils` is this repository's alias for `src/`: a consumer has no such alias, so it becomes a path inside the package. */
function withoutAlias(file, specifier) {
  const path = relative(dirname(file), join(root, 'src', specifier.slice(2))).replaceAll('\\', '/')
  return path.startsWith('.') ? path : `./${path}`
}

function declarationSpecifier(file, original) {
  const specifier = original.startsWith('@/') ? withoutAlias(file, original) : original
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
    if (specifier && ts.isStringLiteral(specifier) && /^(?:\.|@\/)/.test(specifier.text)) {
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
