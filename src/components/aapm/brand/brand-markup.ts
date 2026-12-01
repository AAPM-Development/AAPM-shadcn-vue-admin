/**
 * Prepares an official AAPM Cloud ERP SVG master for the live intro (see live-timeline.ts).
 *
 * Nothing is redrawn: the master's own paths are kept as they are. The parts the intro moves are
 * tagged (emblem, its body and head, the main letters, the subline) and each main letter is wrapped
 * in an empty group that carries its index, so the timeline can stagger them. With no transform
 * applied, the markup is the master artwork itself.
 */
export type LockupVariant = 'erp' | 'erp-stacked'

const SVG_NS = 'http://www.w3.org/2000/svg'

export function buildLockupMarkup(master: string, variant: LockupVariant, prefix: string): string {
  const source = master.replace(/<\?xml[^>]*\?>/, '')
    .replaceAll('cls-', `${prefix}-cls-`)
    .replace(/id="([^"]+)"/g, `id="${prefix}-$1"`)
    .replace('<svg ', '<svg aria-hidden="true" focusable="false" ')
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml')
  const svg = doc.documentElement
  const layer = svg.querySelector('g')!

  // Master structure. Horizontal: g > [icon, g > [AAPM, Cloud ERP]].
  // Stacked: [AAPM, g > [Cloud ERP, icon]].
  const horizontal = variant === 'erp'
  const lockup = horizontal ? layer.children[0]! : layer
  const icon = horizontal ? lockup.children[0]! : lockup.children[1]!.children[1]!
  const main = horizontal ? lockup.children[1]!.children[0]! : lockup.children[0]!
  const sub = horizontal ? lockup.children[1]!.children[1]! : lockup.children[1]!.children[0]!

  icon.setAttribute('data-logo-part', 'icon')
  main.setAttribute('data-logo-part', 'main')
  sub.setAttribute('data-logo-part', 'sub')

  // The emblem's two fills: body first, head second.
  Array.from(icon.children).forEach((part, i) => part.setAttribute('data-logo-fill', i === 0 ? 'body' : 'head'))

  // Each main letter gets its own group, indexed for the stagger.
  Array.from(main.children).forEach((letter, i) => {
    const group = doc.createElementNS(SVG_NS, 'g')
    group.setAttribute('data-logo-letter', '')
    group.setAttribute('style', `--letter:${i}`)
    main.replaceChild(group, letter)
    group.append(letter)
  })

  return new XMLSerializer().serializeToString(svg)
}
