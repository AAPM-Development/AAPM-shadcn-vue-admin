/**
 * The line of a sparkline for `.mw-spark`: `d` for its `<path pathLength="1">`, and the last point for its dot. The
 * lowest value sits `pad` above the bottom, the highest `pad` below the top; a flat series runs through the middle.
 */
export function sparkPath(values: number[], width = 100, height = 32, pad = 3): { d: string, end: [number, number] } {
  if (!values.length)
    return { d: '', end: [0, 0] }
  const low = Math.min(...values)
  const span = Math.max(...values) - low
  const round = (n: number) => +n.toFixed(2)
  const points = values.map((value, i): [number, number] => [
    round(values.length > 1 ? pad + (i / (values.length - 1)) * (width - pad * 2) : width / 2),
    round(span ? pad + (1 - (value - low) / span) * (height - pad * 2) : height / 2),
  ])
  return { d: `M${points.map(p => p.join(' ')).join('L')}`, end: points.at(-1)! }
}
