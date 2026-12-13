import { relative } from 'node:path'
import process from 'node:process'

// Windows limits a command line to 8191 characters through cmd.exe, so a large commit is linted in
// batches, and ESLint runs through node to skip the .cmd shim that repeats every argument.
const MAX_ARGS_LENGTH = 6000
// nano-staged splits a quoted argument into two, so only paths with spaces are quoted and the
// leftover quoted copy is skipped with --no-error-on-unmatched-pattern.
const ESLINT = 'node node_modules/eslint/bin/eslint.js --fix --no-warn-ignored --no-error-on-unmatched-pattern'

export default {
  '*': ({ filenames }) => {
    const batches = []
    let batch = []
    let length = 0

    for (const filename of filenames) {
      const path = relative(process.cwd(), filename).replaceAll('\\', '/')
      const file = /\s/.test(path) ? `"${path}"` : path

      if (batch.length && length + file.length + 1 > MAX_ARGS_LENGTH) {
        batches.push(batch)
        batch = []
        length = 0
      }

      batch.push(file)
      length += file.length + 1
    }

    if (batch.length)
      batches.push(batch)

    return batches.map(files => `${ESLINT} ${files.join(' ')}`)
  },
}
