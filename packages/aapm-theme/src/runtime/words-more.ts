/**
 * The third set of MotionWords, and which of them work from an attribute alone. Built as dist/aapm-words-more.*, which
 * `aapm-words` fetches by itself the first time a page uses one of these words.
 */
import type { AnnotateKind } from '@/components/aapm/motion/words/more'

import { annotate, autoGrow, backToTop, blurIn, carousel, charLimit, clearable, compare, details, dragBetween, dragSelect, emptyState, favorite, firstError, flipCard, hoverPill, jumpTo, largeTitle, legend, lens, liveTime, longPress, peekPassword, rating, recording, refuseDismiss, resizeColumns, revealFields, rowExpand, scrollSteps, scrubNumber, selectAll, shineOnce, snapCorner, sortable, speedDial, splitter, stackSheets, tabBar, tabOverflow, tagInput, tree, typePlaceholder, wheelPicker } from '@/components/aapm/motion/words/more'

import { tell } from './word-event'

export * from '@/components/aapm/motion/words/more'

type Stop = () => void

export const ATTRIBUTES: Record<string, (el: HTMLElement) => Stop> = {
  // Movement and reading
  'blur-in': blurIn,
  'empty-state': emptyState,
  'shine-text': shineOnce,
  'annotate': el => annotate(el, (el.dataset.kind ?? 'underline') as AnnotateKind, { tone: el.dataset.tone }),
  'live-time': el => (el instanceof HTMLTimeElement ? liveTime(el) : () => {}),
  'back-to-top': el => backToTop(el),
  'large-title': el => largeTitle(el),
  'jump-to': el => jumpTo(el),
  'scroll-steps': el => scrollSteps(el),
  'carousel': el => carousel(el),
  'recording': recording,

  // Tables, lists and panels
  'sort-rows': el => sortable(el as HTMLTableElement),
  'row-expand': rowExpand,
  'col-resize': el => resizeColumns(el as HTMLTableElement, { storageKey: el.dataset.key }),
  'legend-toggle': el => legend(el),
  'tree': el => tree(el),
  'tab-bar': tabBar,
  'tab-overflow': el => tabOverflow(el),
  'hover-pill': el => hoverPill(el),
  'details': el => (el instanceof HTMLDetailsElement ? details(el) : () => {}),
  'sheet-stack': stackSheets,
  'nudge': el => (el instanceof HTMLDialogElement ? refuseDismiss(el) : () => {}),
  'resize-panels': el => splitter(el, { min: size(el, 'min'), max: size(el, 'max'), storageKey: el.dataset.key }),
  'snap-corner': el => snapCorner(el, { storageKey: el.dataset.key }),
  'flip-card': flipCard,
  'fab-menu': speedDial,

  // The hand
  'compare': el => compare(el),
  'lens': el => (el instanceof HTMLImageElement ? lens(el) : () => {}),
  'long-press': el => longPress(el, point => tell(el, 'aapm-long-press', point)),
  'wheel-picker': el => wheelPicker(el, { onChange: (value, index) => tell(el, 'aapm-pick', { value, index }) }),
  'drag-select': el => dragSelect(el, { onChange: selected => tell(el, 'aapm-select', { selected }) }),
  'kanban': el => dragBetween(el, { onMove: (move) => {
    const cards = [...move.to.querySelectorAll('[data-mw-card]')].filter(card => card !== move.card)
    if (cards[move.index])
      cards[move.index]!.before(move.card)
    else if (cards.length)
      cards.at(-1)!.after(move.card)
    else
      move.to.append(move.card)
    tell(el, 'aapm-move', move)
  } }),
  'favorite': el => favorite(el, on => tell(el, 'aapm-favorite', { on })),

  // Fields and forms
  'rating': el => rating(el),
  'tag-input': el => tagInput(el, { tags: list(el.dataset.tags), onChange: tags => tell(el, 'aapm-tags', { tags }) }),
  'placeholder-type': el => typePlaceholder(el as HTMLInputElement, list(el.dataset.examples)),
  'char-limit': el => charLimit(el as HTMLTextAreaElement),
  'auto-grow': el => autoGrow(el as HTMLTextAreaElement, { minRows: size(el, 'minRows'), maxRows: size(el, 'maxRows') }),
  'clearable': el => clearable(el as HTMLInputElement),
  'scrub-number': el => withOther(el instanceof HTMLLabelElement ? el.control : null, field => scrubNumber(el, field as HTMLInputElement)),
  // `data-for` names the other half: the password of an eye, the control of a region, the boxes of a master.
  'peek-password': el => withOther(other(el), field => peekPassword(field as HTMLInputElement, el as HTMLButtonElement)),
  'conditional': el => withOther(other(el), control => revealFields(control as HTMLInputElement, el)),
  'check-mixed': el => selectAll(el as HTMLInputElement, () => [...document.querySelectorAll<HTMLInputElement>(el.dataset.for ?? '[data-mw-none]')]),
  'first-error': el => firstError(el as HTMLFormElement, { offset: size(el, 'offset') }),
}

/** `a | b` in an attribute. */
function list(text = ''): string[] {
  return text.split('|').map(part => part.trim()).filter(Boolean)
}
function size(el: HTMLElement, name: string): number | undefined {
  return Number(el.dataset[name]) || undefined
}
function other(el: HTMLElement): Element | null {
  return el.dataset.for ? document.querySelector(el.dataset.for) : null
}
function withOther(el: Element | null, start: (el: Element) => Stop): Stop {
  return el ? start(el) : () => {}
}
