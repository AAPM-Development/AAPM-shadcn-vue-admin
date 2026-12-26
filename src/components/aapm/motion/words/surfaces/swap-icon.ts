/**
 * Swap icon: two icons that share nothing but their place (a star and a filled star, an eye and a struck eye). The one
 * that leaves shrinks and fades, the one that comes grows in a moment later. The motion is CSS (`.mw-swap-icon` and
 * `data-mw-on`, see surfaces.css); this sets the state and keeps the button's `aria-pressed` true to it.
 */

/**
 * Shows the second child of `.mw-swap-icon` when `on`, the first when not; without `on` it toggles. `el` is the swap
 * itself or the button around it. Returns the new state. A button gets `aria-pressed`, so its name must not change
 * with the state ("Tandai penting", not "Batalkan tanda").
 */
export function swapIcon(el: Element, on?: boolean): boolean {
  const swap = el.matches('.mw-swap-icon, [data-aapm-word~="swap-icon"]') ? el : el.querySelector('.mw-swap-icon, [data-aapm-word~="swap-icon"]') ?? el
  const next = on ?? !swap.hasAttribute('data-mw-on')
  swap.toggleAttribute('data-mw-on', next)
  const button = swap.closest('button, [role="button"]')
  button?.setAttribute('aria-pressed', String(next))
  return next
}
