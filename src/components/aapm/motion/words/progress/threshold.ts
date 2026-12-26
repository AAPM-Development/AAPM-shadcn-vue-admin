import { DURATION, play } from '../play'

export interface ThresholdOptions {
  /** Written after the limit: "°C", "%", "kg". */
  unit?: string
  /** How a limit is written. Default: the Indonesian way (`1.250,5`). */
  format?: (limit: number) => string
  above?: (limit: string) => string
  below?: (limit: string) => string
}

const known = new WeakSet<HTMLElement>()

/**
 * A figure card that crosses its limit: `data-mw-breach="max"` or `"min"` gives it the danger edge and tint, it
 * pulses once and says why in `[data-mw-reason]` ("Di atas 30 °C"; the slot is a `status`, made when the card has
 * none). Back inside the limits it clears without a sound. Call it with every new value: only a crossing moves or is
 * announced, so a card that stays outside stands still, and the first call only sets the state the card is in.
 */
export function threshold(card: HTMLElement, value: number, limits: { min?: number, max?: number }, options: ThresholdOptions = {}): void {
  const { unit, format = (limit: number) => limit.toLocaleString('id-ID'), above = (limit: string) => `Di atas ${limit}`, below = (limit: string) => `Di bawah ${limit}` } = options
  const side = limits.max !== undefined && value > limits.max ? 'max' : limits.min !== undefined && value < limits.min ? 'min' : undefined
  let reason = card.querySelector<HTMLElement>('[data-mw-reason]')
  if (!reason) {
    reason = document.createElement('p')
    reason.dataset.mwReason = ''
    card.append(reason)
  }
  if (!reason.hasAttribute('role'))
    reason.setAttribute('role', 'status')
  const first = !known.has(card)
  known.add(card)
  const written = (limit: number) => `${format(limit)}${unit ? ` ${unit}` : ''}`
  const why = side === 'max' ? above(written(limits.max!)) : side === 'min' ? below(written(limits.min!)) : ''
  if (card.dataset.mwBreach === side && reason.textContent === why)
    return
  const crossed = !first && !!side && card.dataset.mwBreach !== side
  reason.textContent = why
  if (side)
    card.dataset.mwBreach = side
  else
    delete card.dataset.mwBreach
  if (!crossed)
    return
  play(card, { transform: ['scale(1)', 'scale(1.03)', 'scale(1)'] }, { duration: 320 })
  play(reason, { opacity: [0, 1] }, { duration: DURATION.base, calm: 'in' })
}
