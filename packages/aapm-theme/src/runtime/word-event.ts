/** Tells the page; false when a listener cancelled it. */
export function tell(el: HTMLElement, name: string, detail?: object): boolean {
  return el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: true, composed: true, detail }))
}
