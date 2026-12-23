/** After a form was refused: the first field with an error gets the focus, scrolled clear of the sticky header. */
export function focusFirstError(root: ParentNode | null | undefined) {
  const field = root?.querySelector<HTMLElement>('[aria-invalid="true"]:not([type="hidden"])')
  if (!field)
    return false
  field.focus({ preventScroll: true })
  field.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return true
}
