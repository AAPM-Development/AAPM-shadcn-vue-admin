/** Which menu link stands for the page that is open. Pure path matching, shared by the app shell and the portable NavTree. */

export const normalizePath = (path: string) => (path.length > 1 ? path.replace(/\/+$/, '') : path) || '/'

export const isUnder = (path: string, base: string) => path === base || (base !== '/' && path.startsWith(`${base}/`))

/** The link that represents `path`: the longest internal prefix match. */
export function activeHref(path: string, links: { to: string, external?: boolean }[]): string | undefined {
  const target = normalizePath(path)
  return links
    .filter(l => !l.external && isUnder(target, normalizePath(l.to)))
    .sort((a, b) => b.to.length - a.to.length)[0]
    ?.to
}
