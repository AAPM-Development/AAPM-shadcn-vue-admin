/* @aapm/theme: types for aapm-words.mjs (and window.AapmWords from aapm-words.js). */

/** Ends what a word started: listeners, frames and styles it set. */
export type Stop = () => void

/* ---------- Pages rendered by a server ---------- */

/**
 * Mounts every `data-aapm-ribbon` and `data-aapm-word` on the page, now and as it changes (HTMX, Turbo, Livewire).
 * Calling it again returns the same cleanup; nothing is mounted twice. Does nothing on a server.
 */
export declare function startAapmWords(): Stop
/**
 * The classic script carries the first two sets; the third (from "Surfaces" on in this file) is a file of its own beside
 * it. Attributes fetch it by themselves; a script of your own does so with
 * `const { tree } = await AapmWords.loadMoreWords()`. With a bundler import the words directly.
 */
export declare function loadMoreWords(): Promise<Record<string, any>>

/* ---------- Brand ribbon ---------- */

/** `moving`, `resting` (asleep until the page is touched), `still` (paused, reduced or too slow), `none` (no WebGL). */
export type RibbonState = 'moving' | 'resting' | 'still' | 'none'
export interface RibbonOptions {
  /** One app's colour instead of the brand's: any CSS colour, or the name of a token (`--chart-3`). */
  tone?: string | null
  onState?: (state: RibbonState) => void
}
export interface Ribbon {
  pause: (on: boolean) => void
  /** The page is waiting: the ribbon flows faster and light runs along it. */
  busy: (on: boolean) => void
  /** Glides to another colour; null returns to the brand. */
  wear: (tone: string | null) => void
  stop: Stop
}
export declare function mountRibbon(canvas: HTMLCanvasElement, options?: RibbonOptions): Ribbon

/* ---------- Timing ---------- */

export type SpringName = 'snap' | 'settle' | 'pop' | 'soft' | 'sheet'
export interface SpringSpec { stiffness: number, damping: number, mass: number }
export declare const SPRINGS: Record<SpringName, SpringSpec>
/** Position of a 0 to 1 spring after `t` seconds. */
export declare function springAt(spring: SpringSpec, t: number, velocity?: number): number
export declare function springEase(name: SpringName): { duration: number, easing: string }
/** The spring as a CSS `linear()` easing. */
export declare function springLinear(spring: SpringSpec, tolerance?: number): string
/** Milliseconds. */
export declare const DURATION: Record<'press' | 'exit' | 'base' | 'enter' | 'travel' | 'reveal' | 'reduced', number>
export declare const EASE: Readonly<Record<'out' | 'emphasis' | 'through' | 'exit', string>>
/** Motion is reduced by the system or by `<html data-aapm-animation="off">`. */
export declare function isCalm(): boolean
export declare function staggerDelay(i: number, count: number): number
export interface PlayOptions {
  spring?: SpringName
  duration?: number
  ease?: keyof typeof EASE | (string & {})
  delay?: number
  /** What reduced motion shows instead. Default: `none`. */
  calm?: 'in' | 'out' | 'none'
  fill?: FillMode
  composite?: CompositeOperation
}
export interface Playing { cancel: () => void, finish: () => void, finished: Promise<unknown> }
export declare function play(el: Element, frames: Keyframe[] | PropertyIndexedKeyframes, options?: PlayOptions): Playing

/* ---------- Morph and space ---------- */

export type GlyphName = 'play' | 'pause' | 'stop' | 'menu' | 'close' | 'plus' | 'minus' | 'check' | 'arrow' | 'down' | 'up' | 'copy' | 'download' | 'sun' | 'moon'
/** Stroke outlines on a 24 px grid. */
export declare const GLYPHS: Readonly<Record<GlyphName, string>>
export type ShapeName = 'egg' | 'drop' | 'leaf' | 'barn' | 'shield' | 'sun'
/** Solid outlines on a 24 px grid. */
export declare const SHAPES: Readonly<Record<ShapeName, string>>
/** `morph(from, to)(t)` is path data; t = 0 and t = 1 are the originals exactly. */
export declare function morph(from: string, to: string, points?: number): (t: number) => string
/** Morphs a `<path>` in place; resolves when the exact target is there. */
export declare function morphPath(el: SVGPathElement, to: string, options?: { spring?: SpringName, points?: number }): Promise<void>
export declare function flip(container: Element | Iterable<Element> | (() => Element | Iterable<Element>), change: () => unknown, options?: PlayOptions): Promise<void>
export declare function growFrom(el: HTMLElement, source: Element | DOMRect, options?: { leave?: boolean }): Playing
export declare function shareElement(from: HTMLElement, update: () => unknown, to: () => HTMLElement | null | undefined): Promise<void>
export declare function resize(el: HTMLElement, change: () => unknown): Promise<void>
/** The new state of the whole page opens as a circle from where it was chosen. Without View Transitions it just changes. */
export declare function revealFrom(origin: Element | { x: number, y: number }, update: () => unknown): Promise<void>
export interface ZoomOptions {
  /** Room kept free around the picture, in px. */
  margin?: number
  /** The name of the close button. */
  close?: string
}
/** A thumbnail becomes the full picture over a dimmed page; `data-zoom-src` names a larger file. */
export declare function zoom(img: HTMLImageElement, options?: ZoomOptions): Stop

/* ---------- Data that changes ---------- */

/** New children fade in, those that stay glide, one that left fades out where it stood, whoever changed the list. */
export declare function liveList(list: HTMLElement, options?: { limit?: number }): Stop
/** A tint that fades from what has just changed. `tone`: a token name or a CSS colour. */
export declare function flash(el: HTMLElement, tone?: string): Playing
/** A copy of `el` flies into `target`, which answers with one pop. */
export declare function flyTo(el: HTMLElement, target: Element): Promise<void>
export declare function bump(el: Element): Playing
export declare function ring(el: Element): Playing
/** Sets `data-mw-delta` to `up` or `down` for `hold` ms, with a nudge that way. */
export declare function delta(el: HTMLElement, change: number, hold?: number): Stop

/* ---------- Text ---------- */

export declare function morphText(el: HTMLElement, next: string): Promise<void>
/** Loads anime.js on first use, as do `scramble`, `drawLines` and `travel`. Resolves to its revert. */
export declare function revealText(el: HTMLElement, options?: { by?: 'lines' | 'words' | 'chars', delay?: number }): Promise<Stop>
export declare function scramble(el: HTMLElement, text: string): Promise<void>
/** One place turns through `words` and stops on the first after `rounds` turns. */
export declare function rotateWords(el: HTMLElement, words: string[], options?: { every?: number, rounds?: number }): Stop
export declare function streamText(el: HTMLElement, options?: { perSecond?: number }): { push: (text: string) => void, end: () => Promise<void>, stop: Stop }

/* ---------- Touch ---------- */

export declare function ripple(el: HTMLElement): Stop
export declare function magnetic(el: HTMLElement, pull?: number): Stop
export declare function tilt(el: HTMLElement, degrees?: number): Stop
export declare function spotlight(el: HTMLElement): Stop
export declare function dock(bar: HTMLElement, options?: { grow?: number, reach?: number }): Stop
export declare function drag(el: HTMLElement, options: {
  axis: 'x' | 'y'
  onStart?: () => void
  onMove: (delta: number) => void
  /** `velocity` in px/s, `projected` where the finger would have coasted to. */
  onEnd: (delta: number, velocity: number, projected: number) => void
  handle?: HTMLElement
}): Stop
export declare function release(from: number, to: number, velocity: number, apply: (value: number) => void, spring?: SpringName): { stop: Stop, finished: Promise<void> }
export declare function rubberband(over: number, size: number, give?: number): number
export declare function swipeRow(row: HTMLElement, options: { width: number, onToggle?: (open: boolean) => void }): { open: () => void, close: () => void, stop: Stop }
export declare function swipeDismiss(el: HTMLElement, onDismiss: () => void): Stop
export interface HoldOptions {
  /** How long to hold, in ms. */
  ms?: number
  /** Read to a screen reader with the button. */
  hint?: string
  /** Said after a first activation without holding. */
  again?: string
}
/** The button fills while it is held and acts when it is full. A plain click does nothing: put the action in `onConfirm`. */
export declare function holdToConfirm(button: HTMLElement, onConfirm: () => void, options?: HoldOptions): Stop
export interface PullOptions {
  /** How far the mark has to come down, in px. */
  threshold?: number
  /** Your own mark; `[data-mw-pull-busy]` inside it shows while refreshing. */
  mark?: HTMLElement
  /** Said while refreshing. */
  label?: string
}
/** Touch only. The mark waits until what `onRefresh` returns has settled. */
export declare function pullToRefresh(scroller: HTMLElement, onRefresh: () => unknown, options?: PullOptions): Stop
export interface ReorderOptions {
  /** Change your data here; it may return a promise. Without it the element itself is moved. */
  onMove?: (from: number, to: number) => unknown
  /** A selector inside each item. Default: `[data-mw-handle]`. */
  handle?: string
  say?: (what: 'lifted' | 'moved' | 'dropped' | 'cancelled', position: number, count: number) => string
}
/** Drag to reorder an upright list; Space lifts, arrows move, Space drops, Escape puts back. */
export declare function reorder(list: HTMLElement, options?: ReorderOptions): Stop
export declare function moveChild(list: Element, from: number, to: number): void
/** `data-mw-near`, `data-mw-over`, `data-mw-refused`; `accept` and `multiple` of the file input inside are the rules. */
export declare function dropZone(zone: HTMLElement, onFiles: (files: File[]) => void, options?: { accept?: string }): Stop

/* ---------- Feedback ---------- */

export type ActionState = 'idle' | 'busy' | 'done' | 'failed'
/** Shows the button's `[data-state-for]` part for this state; the box glides to its width. */
export declare function setActionState(button: HTMLElement, state: ActionState): Promise<void>
export declare function celebrate(origin: HTMLElement, colors?: string[]): Promise<void>
export declare function layoutDeck(region: HTMLElement, options?: { gap?: number, peek?: number, open?: boolean }): void
/** Seconds into `[data-mw-seconds]`, a `[data-mw-ring]` stroke empties with them. */
export declare function countdown(el: HTMLElement, seconds: number, onDone?: () => void): { stop: Stop, restart: (seconds?: number) => void }
/** Calls `onDone` when the `.mw-timer` bar in `el` has run out; it rests while `.mw-timed` is hovered or focused. */
export declare function whenTimed(el: HTMLElement, onDone: () => void): Stop
/** `d` for the `<path pathLength="1">` of a `.mw-spark`, and its last point. */
export declare function sparkPath(values: number[], width?: number, height?: number, pad?: number): { d: string, end: [number, number] }

/* ---------- Scroll, flow and drawing ---------- */

export declare function scrollProgress(bar: HTMLElement, scroller?: HTMLElement): Stop
export declare function parallax(frame: HTMLElement, scroller?: HTMLElement): Stop
export declare function autoHide(bar: HTMLElement, scroller?: HTMLElement): Stop
/** `aria-current="location"` on the link of the section being read; `.mw-spy` draws the marker. */
export declare function scrollSpy(nav: HTMLElement, scroller?: HTMLElement): Stop
/** `data-mw-start` / `data-mw-end` while a scrolling box holds more that way; `.mw-edges` fades them. */
export declare function scrollEdges(el: HTMLElement): Stop
/** `data-mw-raised` once the page has moved under the bar. */
export declare function raiseBar(bar: HTMLElement, scroller?: HTMLElement): Stop
/** The line of a page on its way (`.mw-route`): shown only after `delay` ms. */
export declare function routeProgress(bar: HTMLElement, options?: { delay?: number }): { start: () => void, done: () => void, stop: Stop }
export declare function connectorPath(root: Element, a: Element, b: Element, bend?: number): string
export declare function flowLines(root: HTMLElement): { draw: () => Promise<void>, pulse: (from: HTMLElement) => Promise<void>, place: () => void, isDrawn: () => boolean, stop: Stop }
export declare function drawLines(svg: SVGElement, options?: { duration?: number, gap?: number }): Promise<void>
export declare function travel(el: HTMLElement | SVGElement, path: SVGPathElement, options?: { duration?: number, from?: number, to?: number }): Promise<void>

type AnimeName = 'animate' | 'createTimeline' | 'createDraggable' | 'createDrawable' | 'createMotionPath' | 'splitText' | 'scrambleText' | 'stagger'
/** anime.js 5 itself, for a timeline or a word of your own; its types are in the `animejs` package. */
export declare function loadAnime(): Promise<Record<AnimeName, (...args: any[]) => any>>

/* ---------- Surfaces ---------- */

export interface ConfirmInlineOptions {
  /** The question, also read out. */
  question?: string
  /** Text of the button that goes ahead. */
  yes?: string
  /** Text of the button that backs out. */
  no?: string
  /** After this long without an answer the question turns back into the button, in ms. */
  timeout?: number
  /** Class of the Ya button, to use the page's own button style. */
  yesClass?: string
  /** Class of the Batal button. */
  noClass?: string
}
/**
 * The first press on `button` puts the question in its place: the box opens from the box of the button to its own
 * width (a cut, and its neighbours glide; no width is animated) and the focus lands on Batal. Ya calls `onConfirm`.
 * Batal, Escape, the focus leaving and `timeout` bring the button back. The question is read out when it appears.
 */
export declare function confirmInline(button: HTMLElement, onConfirm: () => unknown, options?: ConfirmInlineOptions): Stop
/**
 * `root` holds the button (`[data-mw-dial]`) and its actions (`[data-mw-dial-item]`), laid out by the page. The button
 * toggles (`aria-expanded`, `data-mw-open` on the root); closed actions are `inert`. Escape, a press outside, leaving
 * with Tab and choosing an action close it; the focus returns to the button unless it has gone somewhere of its own.
 * The arrow key that points from the button to its actions walks out through them, the opposite one walks back.
 */
export declare function speedDial(root: HTMLElement): Stop
/**
 * Opens `dialog` as a modal out of the box of `trigger`. From then on Escape, a `[data-mw-close]` button, a
 * `<form method="dialog">` and a press on the backdrop close it back into the trigger, and the focus returns there.
 * Opened while it is still closing, it turns round where it is. Calm mode: it fades in.
 */
export declare function openFrom(dialog: HTMLDialogElement, trigger: Element): Promise<void>
/**
 * Closes `dialog` back into `trigger` (the one it was opened from, unless another is given) and hands the focus to it.
 * A trigger that has left the page gets a plain fade. Calm mode: it fades out.
 */
export declare function closeTo(dialog: HTMLDialogElement, trigger?: Element): Promise<void>
/**
 * Fades what `container` shows out (90 ms), runs `update`, and fades what it shows then in from 96% (210 ms). What
 * follows the container glides to its new place when the height changes. A call while the old view is still fading
 * joins that fade; a call while the new one arrives fades it out again from where it is. Either way every `update`
 * runs, in order, and the last view is the one that stays. Calm mode: `update`, then one short fade in.
 */
export declare function fadeThrough(container: HTMLElement, update: () => unknown): Promise<void>
/**
 * `card` holds `[data-mw-face="front"]` and `[data-mw-face="back"]`. A `[data-mw-flip]` button on either face turns
 * the card, and so does anything that sets or removes `data-mw-flipped` on it. The hidden face is `inert` and
 * `aria-hidden`; when the pressed button turns away, the focus moves to the button of the face that came round.
 */
export declare function flipCard(card: HTMLElement): Stop
/**
 * Changes the content of the pill `el` with `update` and lets the pill take its new size. Content that sits in
 * elements (`<span>`) crossfades; bare text simply changes. A call during a morph continues from the size on screen.
 * The pill is a `role="status"`: what it says is read out. Calm mode: the content crossfades, the box just changes.
 */
export declare function islandTo(el: HTMLElement, update: () => unknown): Promise<void>
export interface SlidePanesOptions {
  /** How far a pane travels, in px. */
  distance?: number
  /** A pane with more elements than this changes without a copy of the old one leaving. */
  limit?: number
}
/**
 * `container` holds the panes as its children; whichever is not `hidden` and not `data-state="inactive"` is the one
 * shown. The order of the children is the order of the tabs (a pane that is not in the page keeps its place through
 * the comment a framework leaves for it). Right to left pages mirror the direction. Calm mode: a short fade in.
 */
export declare function slidePanes(container: HTMLElement, { distance, limit }?: SlidePanesOptions): Stop
export interface ReadMoreOptions {
  /** Lines shown while closed. */
  lines?: number
  /** Text of the button while closed. */
  more?: string
  /** Text of the button while open. */
  less?: string
}
/**
 * `region` holds the text, `button` opens and closes it (`aria-expanded`, `aria-controls`; its text, or that of a
 * `[data-mw-label]` inside it, switches). While the whole text fits in `lines`, there is no fade and the button is
 * gone (`data-mw-unneeded`); a resize that changes this brings it back. Calm mode: the text changes at once and fades
 * in.
 */
export declare function readMore(region: HTMLElement, button: HTMLElement, options?: ReadMoreOptions): Stop
/**
 * `field` is the box that holds the input (or the input itself); the page lays it out where it should open, usually
 * over the button. It is `hidden` while closed. Escape empties a filled field first and closes an empty one; leaving
 * an empty field closes it too, and a field with a value stays open. `[data-mw-search-close]` inside the field is a
 * close button for touch: it empties and closes. Emptying fires `input`, so the page hears about it.
 */
export declare function expandSearch(button: HTMLElement, field: HTMLElement): Stop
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
export declare function swapIcon(el: Element, on?: boolean): boolean

/* ---------- Entrances ---------- */

export interface CarouselOptions {
  /** "Ke gambar 2" */
  go?: (index: number) => string
  /** "2 dari 5" */
  position?: (index: number, count: number) => string
  onChange?: (index: number) => void
}
/**
 * Slides in a scroll-snap track (`[data-mw-track]`), for plain HTML. Swiping is the browser's own scrolling; the word
 * adds what is around it: `[data-mw-prev]` and `[data-mw-next]`, one dot per slide that follows the scroll position,
 * the arrow keys, and names for a screen reader. It never moves by itself.
 */
export declare function carousel(root: HTMLElement, options?: CarouselOptions): Stop
export interface CoachStep {
  /** An element, or a selector looked up when the step opens. */
  target: Element | string
  title: string
  text: string
}
export interface CoachOptions {
  labels?: Partial<Record<'back' | 'next' | 'done' | 'close', string>>
  /** "Langkah 2 dari 4" */
  count?: (step: number, of: number) => string
  /** Space between the target and the edge of the light, in px. */
  pad?: number
  /** `finished` is false when the tour was left early. */
  onEnd?: (finished: boolean) => void
}
/**
 * A short tour. The page dims except for one hole, which glides from target to target, and a card beside it explains.
 * It is a modal `<dialog>`: the page behind takes neither pointer nor focus, Escape leaves, and the focus returns to
 * where it was. A step whose target is not on the page is skipped.
 */
export declare function coachMarks(steps: CoachStep[], options?: CoachOptions): {
  start: () => void
  stop: () => void
}
export interface HoverCardOptions {
  /** Wait before it opens and before it closes, in ms. */
  open?: number
  close?: number
  /** Space between the trigger and the card, in px. The pointer may cross it. */
  gap?: number
}
/**
 * A preview for a link. It opens after a moment of hovering or at once on keyboard focus, stays while the pointer is
 * on the link or the card, and closes with Escape. A finger does not hover: the link itself stays the way in.
 * The card sits below the link, or above it when there is no room, and never leaves the window.
 */
export declare function hoverCard(trigger: HTMLElement, card: HTMLElement, options?: HoverCardOptions): Stop
/**
 * Panels over panels. Every open child (`data-state="open"` or `[open]`) that has another one above it steps back:
 * `data-mw-depth` says how many lie on top of it, up to three, and the CSS of `.mw-stack-sheet` does the rest.
 */
export declare function stackSheets(root: HTMLElement): Stop
/**
 * A dialog that has to be answered. Escape and a press on the backdrop do not close it; it gives one small pulse and
 * puts the focus on its main button (`[data-mw-primary]`, else the last button). Calm: an outline shows for a moment.
 */
export declare function refuseDismiss(dialog: HTMLDialogElement): Stop
/**
 * The browser's own `<details>`, unfolding. The content is uncovered, what follows glides to its new place, and
 * closing waits for the way back before `open` leaves. Find in page, `name` groups and printing work as before.
 */
export declare function details(el: HTMLDetailsElement): Stop
/** One headline or picture comes into focus: from a soft blur, a little lower, to sharp. Once, when it is seen. */
export declare function blurIn(el: HTMLElement): Stop
export type ClipFrom = 'left' | 'right' | 'top' | 'bottom' | 'center'
/** A picture or panel is uncovered from one side. What is on it stands still; only the edge travels. */
export declare function clipReveal(el: Element, options?: {
  from?: ClipFrom
}): Playing
export interface StaggerFromOptions {
  /** How far each item rises, in px. */
  rise?: number
}
/**
 * Items enter in the order of their distance from one point: the cell that was pressed, say. The delays are scaled to
 * the farthest item, so the last one starts within the cap of every stagger however large the grid is.
 */
export declare function staggerFrom(items: Element[], origin: Element | {
  x: number
  y: number
}, options?: StaggerFromOptions): Promise<void>
/**
 * An empty list introduces itself once: the lines of its drawing (`path[pathLength="1"]`) draw one after another, then
 * the text and the button rise. A re-render does not play it again (`data-mw-seen`).
 */
export declare function emptyState(el: HTMLElement): Stop
/**
 * The cover over an app that is starting. It is only shown when `ready` takes longer than 200 ms, and then leaves
 * upward, removes itself, and hands the focus to `<main>`. When `ready` fails the cover leaves as well, so whatever the
 * page has to say about it can be seen; the error is passed on.
 */
export declare function curtain(cover: HTMLElement, ready: Promise<unknown>): Promise<void>

/* ---------- Typography ---------- */

/**
 * A departure board: every letter that differs flips through two others to its new one, from left to right, the whole
 * change within 420 ms. A screen reader gets the new text at once. The element holds plain text again afterwards.
 */
export declare function splitFlap(el: HTMLElement, text: string): Promise<void>
/**
 * Text that was edited shows what changed: words that left fade out struck, new ones fade in on a tint, and the ones
 * that stayed glide to their new place. Then the element holds plain text again. Beyond 80 words it only crossfades.
 */
export declare function diffText(el: HTMLElement, next: string): Promise<void>
export interface PlaceholderOptions {
  /** Ms per typed letter, and how long an example stands. */
  letter?: number
  hold?: number
  /** How often the examples go round before the field rests with its own placeholder. */
  rounds?: number
}
/**
 * An empty field shows what can be typed into it: its placeholder types an example, holds it, erases it, and takes the
 * next. It stops for good the moment the field gets the focus or a value, and after `rounds` turns. It pauses off
 * screen and in a hidden tab. Calm: whole examples, one every four seconds.
 */
export declare function typePlaceholder(input: HTMLInputElement | HTMLTextAreaElement, examples: string[], options?: PlaceholderOptions): Stop
export interface LiveTimeOptions {
  locale?: string
  /** What the first minute says. */
  now?: string
}
/**
 * "2 menit lalu" that stays true. A `<time datetime>` reads as an age for a day, then "kemarin", then its date. There
 * is one timer, set for the moment the words change, never a ticking interval; a tab that comes back is brought up to
 * date. `title` holds the full date and time.
 */
export declare function liveTime(el: HTMLTimeElement, options?: LiveTimeOptions): Stop
export interface SecretOptions {
  /** It covers itself again after this many ms. */
  hideAfter?: number
  /** Name of the button. The state is told by `aria-pressed`. */
  label?: string
}
/**
 * A value that stays covered until it is asked for. `el` holds `[data-mw-secret]` with the covered text
 * (`•••• 4821`) and a `<button>`. The real value is fetched on the press, is in the page only while it is shown, and is
 * covered again after ten seconds, when the window loses the focus, and when the tab is hidden.
 */
export declare function secret(el: HTMLElement, getValue: () => string | Promise<string>, options?: SecretOptions): Stop
export interface FitNumberOptions {
  locale?: string
  /** Written before the figure: `Rp `. */
  prefix?: string
  suffix?: string
}
/**
 * A figure that is never cut off. It is written in full while that fits its box, and in the short form ("Rp 1,25 jt")
 * when it does not. A screen reader always gets the full figure, and so does `title`.
 */
export declare function fitNumber(el: HTMLElement, value: number, options?: FitNumberOptions): Stop
/** One band of light crosses the text of a `.mw-shine`, once, when it is first seen. The CSS draws it. */
export declare function shineOnce(el: HTMLElement): Stop
export type AnnotateKind = 'circle' | 'underline' | 'box' | 'strike'
export interface AnnotateOptions {
  /** A token (`--danger`) or any CSS colour. */
  tone?: string
  /** Another number gives another hand. The same number always gives the same stroke. */
  seed?: number
  /** Width of the stroke in px. */
  width?: number
}
/**
 * A pen stroke around or under a few words, drawn once when they are seen. The irregular line comes from `seed`, not
 * from chance, so it is the same at every visit. Text that wraps is underlined line by line. A change of size draws
 * the stroke again at once, without the animation.
 */
export declare function annotate(el: HTMLElement, kind: AnnotateKind, options?: AnnotateOptions): Stop
export interface MarkOptions {
  /** Text inside these is left alone. */
  skip?: string
  /** Most matches that are marked. */
  limit?: number
}
/**
 * Marks every place where `query` occurs in the text of `root`: literally, whatever the case or accents. Where the
 * browser can paint ranges the page itself is not touched; elsewhere each match is wrapped in `<mark>` until the next
 * call. A new call for the same `root` replaces the old marks. A match has to lie inside one text node.
 */
export declare function markMatches(root: Element, query: string, options?: MarkOptions): {
  count: number
  clear: () => void
}

/* ---------- Pointer ---------- */

export interface CompareOptions {
  /** Where the divider starts, 0 to 100. */
  at?: number
  /** Name of the handle, and what it says: "62% sesudah". */
  label?: string
  say?: (percent: number) => string
  onChange?: (percent: number) => void
}
/**
 * Two pictures on top of each other with a divider between them. Dragging anywhere on the picture moves it, the handle
 * is a slider for the keyboard (arrows 2 %, with Shift 10 %, Home, End), and a double click brings it back to the
 * middle. One number, `--mw-at`, drives the clip of the upper picture and the place of the handle.
 */
export declare function compare(root: HTMLElement, options?: CompareOptions): Stop
export interface LensOptions {
  zoom?: number
  /** Across, in px. */
  size?: number
}
/**
 * A round magnifier over a picture. It follows the pointer, a pressed finger (and then sits above it), and the arrow
 * keys while the picture has the focus; Escape puts it away. `data-zoom-src` names a sharper file.
 */
export declare function lens(img: HTMLImageElement, options?: LensOptions): Stop
export interface HoverPillOptions {
  /** Which children count. Default `[data-mw-item]`, or all of them. */
  items?: string
}
/**
 * One soft highlight that glides to the item under the pointer or with the keyboard focus, and leaves with it. It
 * marks attention; the chosen item keeps its own look. It lies behind the items as the first child of the list.
 */
export declare function hoverPill(list: HTMLElement, options?: HoverPillOptions): Stop
/**
 * For people who use the keyboard: one ring glides from the control that had the focus to the one that has it now.
 * The browser's own outline is taken off only the element the ring is drawn on (`data-mw-focus`), so without the
 * script every control has its ring again. The first press of the pointer puts it away.
 */
export declare function focusGlide(root?: HTMLElement): Stop
export interface SplitterOptions {
  /** Smallest and largest size of the first pane, in px. */
  min?: number
  max?: number
  /** Where it starts, and where a double click brings it back to. Default: the size it has. */
  start?: number
  label?: string
  /** Remembers the size in localStorage under this key. */
  storageKey?: string
  onChange?: (size: number) => void
}
/**
 * The divider between two panes. It writes one number, `--mw-split` in px, on its parent; the page uses it for the
 * first pane (`grid-template-columns: var(--mw-split) auto 1fr`). Drag it, or focus it and press the arrows (16 px, with
 * Shift 64), Home, End; a double click or Enter puts it back.
 */
export declare function splitter(handle: HTMLElement, options?: SplitterOptions): Stop
/**
 * The label of a number field is a handle: dragging it sideways changes the value one `step` per 4 px, ten times
 * faster with Shift, ten times finer with Alt, within `min` and `max`. The field sends `input` on the way and `change`
 * at the end. A press without movement focuses the field, as a label does.
 */
export declare function scrubNumber(label: HTMLElement, input: HTMLInputElement): Stop
export interface LongPressOptions {
  /** How long the finger has to rest, in ms. */
  ms?: number
  /** How far it may slip, in px. */
  slip?: number
}
/**
 * A finger that rests on something. A ring fills at the fingertip and `onLongPress` runs when it is full. The right
 * mouse button, Shift+F10 and the menu key do the same at once, so it is never the only way.
 */
export declare function longPress(el: HTMLElement, onLongPress: (point: {
  x: number
  y: number
}) => void, options?: LongPressOptions): Stop

/* ---------- Manipulate ---------- */

export interface DragSelectOptions {
  onChange?: (selected: HTMLElement[]) => void
}
/**
 * A rectangle that picks up what it touches. It starts on empty space, never on a button or a field. Shift keeps what
 * was chosen, Ctrl or Command switches it over. The items (`[data-mw-item]`) are the options of a list box: the arrows
 * walk, Space switches, Shift and an arrow extend, Ctrl+A takes all, Escape none.
 */
export declare function dragSelect(root: HTMLElement, options?: DragSelectOptions): Stop
export interface CardMove {
  card: HTMLElement
  from: HTMLElement
  to: HTMLElement
  fromIndex: number
  index: number
}
export type Told = 'lifted' | 'moved' | 'dropped' | 'cancelled'
export interface DragBetweenOptions {
  /** Change your data here; it may return a promise. Without it the card itself is moved. */
  onMove?: (move: CardMove) => unknown
  say?: (what: Told, list: string, position: number, count: number) => string
}
/**
 * Cards that move between columns. A gap opens where the card would land and the others step aside; the order itself
 * changes once, at the drop, through `onMove`, so whoever owns the lists stays in charge of them. With the keyboard:
 * Space lifts, up and down move in the list, left and right go to the next one, Space drops, Escape puts it back.
 * Lists are `[data-mw-list]` (named by `aria-label`), cards `[data-mw-card]`.
 */
export declare function dragBetween(board: HTMLElement, options?: DragBetweenOptions): Stop
export interface WheelPickerOptions {
  /** Which option starts in the middle: its index. */
  start?: number
  label?: string
  /** After the wheel has come to rest. `value` is `data-value`, or the text. */
  onChange?: (value: string, index: number) => void
}
/**
 * A column that is turned like a wheel. The browser scrolls and snaps; the option resting in the middle is the chosen
 * one, and its neighbours grow smaller with their distance (`--mw-far`, written only while it scrolls). Arrows, Home,
 * End and typing the first letters work on the focused list, and a press brings an option to the middle.
 */
export declare function wheelPicker(list: HTMLElement, options?: WheelPickerOptions): Stop
export interface SwipePanesOptions {
  start?: number
  onChange?: (index: number) => void
}
/**
 * Panes side by side in a track. A sideways drag moves them with the finger, gives way softly at both ends, and lets
 * go to the neighbour when it passed a third of the way or was quick. The parent gets `--mw-pane`, the place between
 * the panes as a number, for an indicator that moves along. Panes out of view are `inert`.
 */
export declare function swipePanes(track: HTMLElement, options?: SwipePanesOptions): {
  stop: Stop
  goTo: (index: number) => void
}
export interface SwipeBackOptions {
  /** The page underneath: it follows at a third of the way. */
  under?: HTMLElement
  /** Width of the edge that starts it, in px. */
  edge?: number
}
/**
 * A page that is pushed back from its left edge. It follows the finger, the page underneath comes along more slowly;
 * let go past 40 % or quickly it leaves and `onBack` runs, otherwise it springs home. The back button stays: this is
 * only a second way.
 */
export declare function swipeBack(page: HTMLElement, onBack: () => void, options?: SwipeBackOptions): Stop
export interface PanZoomOptions {
  max?: number
  label?: string
  onChange?: (scale: number) => void
}
/**
 * A plan that is looked at closely. Ctrl and the wheel (a pinch on a trackpad) or two fingers zoom around the place
 * they point at, a drag moves the plan, and a double press switches between whole and twice as large. The focused
 * viewport takes `+`, `-`, `0` and the arrows. The plan never leaves its frame, and at its own size a finger on it still
 * scrolls the page.
 */
export declare function panZoom(viewport: HTMLElement, content: HTMLElement, options?: PanZoomOptions): {
  stop: Stop
  reset: () => void
  zoomTo: (scale: number) => void
}
export type Corner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'
export interface SnapCornerOptions {
  corner?: Corner
  /** Distance from the edges, in px. */
  margin?: number
  storageKey?: string
  onChange?: (corner: Corner) => void
}
/**
 * A floating button that lives in a corner. Thrown or dropped, it flies to the corner it was heading for, at the speed
 * of the hand. At rest it is held by the corner itself, so a window that changes size takes it along. Less than 4 px of
 * movement is a press. With the keyboard, Alt and an arrow move it. Its area is its positioned parent, or the window.
 */
export declare function snapCorner(el: HTMLElement, options?: SnapCornerOptions): Stop

/* ---------- Fields ---------- */

export interface RatingOptions {
  /** "4 dari 5" */
  say?: (value: number, of: number) => string
}
/**
 * Stars over real radio buttons (`.mw-rating > label > input + svg`), so the arrow keys, the form and a page without
 * script work. The word previews the fill under the pointer, pops the star that was chosen and fills the ones before it
 * in turn. `[data-mw-rating-text]` inside says the value in words.
 */
export declare function rating(fieldset: HTMLElement, options?: RatingOptions): Stop
/**
 * One checkbox for many. It is checked, mixed or empty as the boxes are, and pressing it sets them all at once: the
 * values change and tell `change` immediately, only the drawing of the checks runs down the list.
 */
export declare function selectAll(master: HTMLInputElement, boxes: HTMLInputElement[] | (() => HTMLInputElement[])): Stop
export interface TagInputOptions {
  /** Tags that are there from the start. */
  tags?: string[]
  onChange?: (tags: string[]) => void
  /** Name of a tag's button, and what is announced. */
  remove?: (tag: string) => string
  say?: (what: 'added' | 'removed' | 'double' | 'marked', tag: string) => string
}
/**
 * A field that turns what is typed into tags. Enter or a comma adds one, a pasted list adds several, Backspace in the
 * empty field marks the last tag and a second one removes it. A tag that is already there shakes instead of doubling.
 * With `data-name` on the root every tag carries a hidden input, so a plain form posts them.
 */
export declare function tagInput(root: HTMLElement, options?: TagInputOptions): Stop
export interface PeekOptions {
  labels?: {
    show?: string
    hide?: string
  }
  /** Covers itself again after this many ms. */
  hideAfter?: number
}
/**
 * The eye beside a password. Its slash draws and undraws, the caret stays where it was, and the password covers
 * itself again when the form is sent, when the focus leaves both, and after half a minute.
 */
export declare function peekPassword(input: HTMLInputElement, button: HTMLButtonElement, options?: PeekOptions): Stop
export type FieldCheck = 'idle' | 'checking' | 'valid' | 'invalid'
/**
 * What a server says about one field. `.mw-field` holds the input and a `[data-mw-slot]` at its end; the page puts its
 * own waiting mark in the slot (`[data-mw-busy]`), which shows once a check takes longer than 300 ms. Then a check
 * draws, or a cross with the message below, tied to the field for a screen reader. `idle` leaves nothing behind.
 */
export declare function fieldState(field: HTMLElement, state: FieldCheck, message?: string): void
export interface CharLimitOptions {
  /** The count shows from this many letters left. */
  from?: number
  say?: (left: number) => string
}
/**
 * How full a text field with `maxlength` is: a small ring, the count of letters left when it gets close, a warning
 * tone from 90 %, and one shake when a key is refused. A screen reader hears two moments, not every letter.
 */
export declare function charLimit(field: HTMLTextAreaElement | HTMLInputElement, counter?: HTMLElement, options?: CharLimitOptions): Stop
export interface AutoGrowOptions {
  minRows?: number
  maxRows?: number
}
/**
 * A textarea as tall as its text, between two heights. The browser sizes it where it can (`field-sizing`), a
 * measurement does elsewhere. The box takes its new height at once, so the caret never lags; what lies below glides.
 * A value written by a script counts from its next `input` event where the browser cannot size it.
 */
export declare function autoGrow(area: HTMLTextAreaElement, options?: AutoGrowOptions): Stop
export interface ClearableOptions {
  label?: string
  onClear?: () => void
}
/**
 * A field that can be emptied with one press or with Escape. The button exists only while there is something to clear,
 * the room for it is always kept, and the focus stays in the field. The field needs a parent of its own.
 */
export declare function clearable(input: HTMLInputElement, options?: ClearableOptions): Stop

/* ---------- Forms ---------- */

export interface InlineEditOptions {
  /** Name of the field. Default: the element's own `aria-label`, or "Nilai". */
  label?: string
  /** Extra attributes of the field: `inputmode`, `maxlength`, `required`, `pattern`. */
  attributes?: Record<string, string>
  saved?: string
  /** Shown when `onSave` rejects with an error that has no message. */
  failed?: string
}
/**
 * A value on the page that becomes a field where it stands, in the same type, so nothing around it moves. Enter or
 * leaving the field saves, Escape puts the old value back. When `onSave` rejects the field stays open and says why.
 */
export declare function inlineEdit(el: HTMLElement, onSave: (value: string) => unknown, options?: InlineEditOptions): Stop
export interface RevealOptions {
  onChange?: (open: boolean) => void
}
/**
 * Fields that belong to one answer. They show while `control` is checked, or while its value is one of those in
 * `data-mw-when` (separated by commas) on the region. Closed they are disabled, so they are not posted and not
 * checked, but what was typed in them is still there when they come back.
 */
export declare function revealFields(control: HTMLInputElement | HTMLSelectElement, region: HTMLElement, options?: RevealOptions): Stop
export interface UploadRowOptions {
  /** Shows "Coba lagi" after a failure. */
  onRetry?: () => void
  labels?: {
    retry?: string
    done?: string
  }
}
/**
 * One file on its way. The row holds `[data-mw-name]` with its name; the word adds the bar, the percentage, and in the
 * end a check that draws or the reason with a way to try again. Progress that runs backwards is ignored.
 */
export declare function uploadRow(row: HTMLElement, options?: UploadRowOptions): {
  progress: (share: number) => void
  done: () => void
  fail: (message: string) => void
  stop: Stop
}
export interface FirstErrorOptions {
  /** Height of a header that covers the top of the page, in px. */
  offset?: number
  /** Heading of the summary: "2 kolom perlu diperbaiki" */
  title?: (count: number) => string
}
/**
 * A refused form says what is wrong. The browser's bubbles make way for a message below each field (the browser's own
 * words, or `data-error`), `[data-mw-errors]` lists them as links, and the first field is scrolled to and focused, its
 * ring pulsing once. A message leaves the moment its field is right.
 */
export declare function firstError(form: HTMLFormElement, options?: FirstErrorOptions): Stop
export interface AutosaveOptions {
  /** Quiet time after the last change, in ms. */
  wait?: number
  locale?: string
  labels?: {
    saving?: string
    saved?: (time: string) => string
    failed?: string
    retry?: string
  }
}
/**
 * A form that saves itself: a moment after the last change, at once when the focus leaves it or the tab is hidden.
 * Never two saves at a time; a change made during one is saved after it. `[data-mw-autosave]` says how it stands. The
 * browser asks before leaving only while something is not saved.
 */
export declare function autosave(form: HTMLFormElement, save: (data: FormData) => Promise<unknown>, options?: AutosaveOptions): {
  stop: Stop
  flush: () => Promise<void>
}
export interface UnsavedBarOptions {
  onChange?: (dirty: boolean) => void
}
/**
 * A bar that is there only while the form differs from how it started. Typing a value back puts it away again.
 * `[data-mw-undo]` in the bar brings the old values back; the save button is the page's own and calls `markSaved()`.
 * `guard()` before leaving says whether that is safe, and shakes the bar when it is not.
 */
export declare function unsavedBar(form: HTMLFormElement, bar: HTMLElement, options?: UnsavedBarOptions): {
  stop: Stop
  markSaved: () => void
  guard: () => boolean
}
export interface WizardOptions {
  start?: number
  onChange?: (index: number) => void
}
/**
 * A long form in steps. The panes are `[data-mw-step]`; going forward first checks the fields of the one that shows,
 * then the next comes in from the right while the old one leaves to the left, and the other way round going back. A
 * hidden pane is still part of the form and is posted with it. `[data-mw-steps] > *` marks the current step.
 */
export declare function wizard(root: HTMLElement, options?: WizardOptions): {
  stop: () => void
  go: (index: number) => boolean
  next: () => boolean
  back: () => boolean
}

/* ---------- Progress ---------- */

export interface ConnectionOptions {
  /** Said while there is no connection. */
  offline?: string
  /** Said when it is back. */
  back?: string
  /** How long the good news stays before the banner folds away, in ms. */
  hold?: number
  /**
   * Real reachability: `navigator.onLine` only knows about the network cable. Resolves `true` when the server
   * answers (a HEAD request to a small file, say). Asked at the start, when the browser says it is online again,
   * and every `every` ms while the banner says there is no connection.
   */
  probe?: () => boolean | Promise<boolean>
  every?: number
  onChange?: (online: boolean) => void
}
/**
 * A banner that says the connection is gone and folds away once it is back (`.mw-offline`, one child that holds the
 * row). It listens to `online` and `offline`, starts in the state the page is really in, and takes the success tone
 * for a moment on the way out. The text goes into `[data-mw-text]`, made when the banner has none. A request that
 * failed can ask it to look again at once: `banner.dispatchEvent(new CustomEvent('mw-check'))`.
 */
export declare function connection(banner: HTMLElement, options?: ConnectionOptions): Stop
export interface RetryOptions {
  /** Seconds before each automatic try. After the last one only the button is left. */
  delays?: number[]
  /** `false`: no automatic tries, only the button. */
  auto?: boolean
  /** Where the focus goes when the panel leaves with the focus inside. Default: the nearest control after it. */
  returnTo?: HTMLElement
  onSuccess?: () => void
  text?: Partial<RetryText>
}
export interface RetryText {
  trying: string
  waiting: (seconds: number) => string
  failed: string
  gaveUp: string
  cancelled: string
  success: string
}
/**
 * An error panel that tries again. The panel holds a `[data-mw-retry]` button and may hold `[data-mw-cancel]`,
 * `[data-mw-retry-icon]` and `[data-mw-countdown]` (made when missing). The next automatic try waits 2, then 5, then
 * 15 seconds with the seconds counting down in sight; the button tries at once, cancel ends the automatic tries.
 * The countdown rests while the tab is hidden, there is never a second try while one is under way, every turn is
 * said to a screen reader, and when `attempt` resolves the panel fades out and is hidden. `data-state` on the panel
 * is `waiting`, `trying`, `failed` or `idle` for the page's own styling.
 */
export declare function retry(panel: HTMLElement, attempt: () => Promise<unknown>, options?: RetryOptions): {
  stop: Stop
  now: () => void
}
/**
 * The data is there: the skeleton fades out while the content fades in, in the one grid cell they share
 * (`.mw-skeleton-swap`), and when their heights differ what follows the wrapper glides to its new place.
 *
 *   <div class="mw-skeleton-swap" aria-busy="true"><div aria-hidden="true">…</div><div hidden>…</div></div>
 *
 * Call it the moment the data arrives: there is no minimum time. To load again, the page sets the three attributes
 * back. `follow` names what glides when it is not simply the wrapper's following siblings.
 */
export declare function swapSkeleton(skeleton: HTMLElement, content: HTMLElement, { follow }?: {
  follow?: HTMLElement[]
}): Promise<void>
/**
 * One bar in named segments (`.mw-stages`, each child a stage with its name as text): `set(1, 0.4)` says the second
 * stage is 40% done. The stages before it are full and take the success tone with a small tick, the running one's
 * name is in full ink, and a jump over several stages fills them one after another. The fill is a `scaleX` driven by
 * `--mw-share` on each stage, so server HTML can render any moment of it. The whole is one `progressbar`: the
 * overall share as `aria-valuenow`, the stage and its own share as `aria-valuetext` ("Periksa, 40%").
 */
export declare function stages(el: HTMLElement, { doneText }?: {
  doneText?: string
}): {
  set: (index: number, share: number) => void
  stop: Stop
}
export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'
/**
 * A status chip moves to its new state (`.mw-status`): the colours crossfade, the dot pulses once, the old label
 * fades into the new one and the surface of the chip follows to its new size (a clipped copy of the surface, never
 * the width). `data-tone` is the rest state: `<span class="mw-status" data-tone="info"><i></i><span data-mw-label>…`
 * looks right without script. Called again half way, it goes on from the size the chip shows at that moment.
 */
export declare function setStatus(chip: HTMLElement, tone: StatusTone, label: string): Promise<void>
export type SyncState = 'idle' | 'syncing' | 'done' | 'offline' | 'error'
/**
 * The state of a sync in one icon box and a few words (`.mw-sync`, `role="status"`): two arrows that turn while it
 * syncs, a check that draws when it is done and gives way to the resting state after two seconds, a struck cloud
 * when there is no connection, a warning when it failed. The turning is the only loop: it ends with the state and
 * rests while the element is off screen or the tab is hidden. `data-state` is the rest state, so server HTML with
 * the same parts shows it without script.
 */
export declare function setSync(el: HTMLElement, state: SyncState, label?: string): void
export interface TaskListOptions {
  /** Said after the name of a step: "Menyimpan: sedang berjalan". */
  running?: string
  done?: string
  failed?: string
}
/**
 * The steps of one long job (`.mw-tasks`, an `<ol>` of steps): a step that waits is muted, the one that runs has the
 * waiting mark, full ink and `aria-current="step"`, a finished one draws its check, a failed one shows a cross and
 * says why underneath, and what follows glides down for it. Each change is said once, politely. The marks are made
 * here; a step that brings its own `[data-mw-mark]` keeps it. The steps are looked up by position at every call.
 */
export declare function taskList(list: HTMLElement, options?: TaskListOptions): {
  start: (index: number) => void
  done: (index: number) => void
  fail: (index: number, message?: string) => void
  stop: Stop
}
export interface ThresholdOptions {
  /** Written after the limit: "°C", "%", "kg". */
  unit?: string
  /** How a limit is written. Default: the Indonesian way (`1.250,5`). */
  format?: (limit: number) => string
  above?: (limit: string) => string
  below?: (limit: string) => string
}
/**
 * A figure card that crosses its limit: `data-mw-breach="max"` or `"min"` gives it the danger edge and tint, it
 * pulses once and says why in `[data-mw-reason]` ("Di atas 30 °C"; the slot is a `status`, made when the card has
 * none). Back inside the limits it clears without a sound. Call it with every new value: only a crossing moves or is
 * announced, so a card that stays outside stands still, and the first call only sets the state the card is in.
 */
export declare function threshold(card: HTMLElement, value: number, limits: {
  min?: number
  max?: number
}, options?: ThresholdOptions): void

/* ---------- Sensors ---------- */

export interface LevelOptions {
  /** Said to a screen reader and shown in `[data-mw-figure]` after the percentage: "3,2 ton". */
  detail?: string
  /** Under this share the content takes the warning tone. */
  low?: number
}
/**
 * How full a silo or a tank is. The content rises or sinks to the level; its surface moves only while it does, and for
 * a moment after, then lies flat. `[data-mw-figure]` inside shows the percentage.
 */
export declare function setLevel(el: HTMLElement, share: number, options?: LevelOptions): void
/**
 * Four bars of reception, 0 to 4. The bars that come on rise one after another, those that go drop together, and no
 * reception at all shows a cross instead of four empty bars.
 */
export declare function setSignal(el: HTMLElement, level: number, options?: {
  say?: (level: number) => string
}): void
/**
 * The battery of a sensor, 0 to 1. Under 20 % it takes the danger tone; charging fades in a bolt and lets one band of
 * light cross each time the level rises.
 */
export declare function setBattery(el: HTMLElement, level: number, charging?: boolean): void
/**
 * A padlock, for posted periods and locked records. Unlocking lifts the shackle and turns it aside, locking drops it
 * in. `[data-mw-label]` inside carries the state in words; without it the element is named instead.
 */
export declare function setLock(el: HTMLElement, locked: boolean, options?: {
  labels?: {
    locked?: string
    open?: string
  }
}): void
/** Something locked was pressed: the padlock shakes its head once. Say why nearby; the shake alone explains nothing. */
export declare function denyLock(el: HTMLElement): void
/**
 * Something is being recorded: a dot that breathes, and the time since the start read from the clock, so a tab that
 * slept shows the right time when it comes back. `data-since` (ms or a date) starts it earlier. The breathing rests
 * while nobody can see it.
 */
export declare function recording(el: HTMLElement): Stop
/**
 * Five bars that follow how loud something is, from an `AnalyserNode` or any function that answers 0 to 1. It reads
 * only while it can be seen, rises fast and falls slowly as a level meter does, and lies flat in silence. Calm: the
 * bars stand still and grow stronger or fainter.
 */
export declare function voiceLevel(el: HTMLElement, source: AnalyserNode | (() => number)): Stop
export interface FavoriteOptions {
  labels?: {
    on?: string
    off?: string
  }
}
/**
 * A star that is switched on and off. On: it fills with a pop and six short rays leave once. Off: it just empties. The
 * button keeps `aria-pressed`; its name says what it is about and does not change.
 */
export declare function favorite(button: HTMLElement, onChange?: (on: boolean) => void, options?: FavoriteOptions): Stop
export interface HeartbeatOptions {
  /** Silent for this long, in ms: the dot goes grey and says since when. */
  staleAfter?: number
  locale?: string
  labels?: {
    live?: string
    stale?: (ago: string) => string
  }
}
/**
 * The sign of life of a sensor. `beat()` on every reading sends one ring from the dot; readings in quick succession
 * share it. When none came for a while the dot goes grey and `[data-mw-beat-text]` says how long it has been.
 */
export declare function heartbeat(el: HTMLElement, options?: HeartbeatOptions): {
  beat: () => void
  stop: Stop
}

/* ---------- Wayfinding ---------- */

export interface KeyHintsOptions {
  /** Called once for every full chord, with the chord as written in the markup (`mod+k`) and its cap. */
  onShortcut?: (combo: string, kbd: HTMLElement) => void
  /** Keep the browser from acting on a chord that was handled. Default: true. */
  prevent?: boolean
  /** Draw and read `mod` as Command. Default: found out from the device. */
  apple?: boolean
}
/**
 * Key caps that go down with the real keys. `data-mw-key` is the key (`k`, `/`, `enter`, `esc`, `shift`, or `mod`);
 * `data-mw-mod` lists the keys that must be held with it (`mod`, `shift`, `alt`, `ctrl`). `mod` is Command on Apple
 * devices and Ctrl elsewhere, and a cap whose key is `mod` is drawn that way. `onShortcut` fires once per chord, not
 * again while the keys repeat. Typing in a field is left alone unless the chord has Ctrl, Command or Alt in it.
 * The hints are for the eye: every action they name needs a button as well.
 */
export declare function keyHints(root?: ParentNode, options?: KeyHintsOptions): Stop
export interface JumpToOptions {
  /** Room to leave above the target, in px: the height of a sticky bar. A function is asked at each jump. */
  offset?: number | (() => number)
  /** A sticky bar to measure instead: the target lands just under it. */
  bar?: Element
  /** Write the hash to the address, so Back returns to where the reader was. Default: true. */
  history?: boolean
  /** Tone of the flash on the target, a token name. `false` for none. */
  tone?: string | false
}
/**
 * Links inside a page (`a[href^="#"]`) that bring their target into view under any sticky bar, hand it the keyboard
 * focus, and flash it once so the eye finds it. The hash goes into the history, and Back returns to the place the
 * reader jumped from. A link whose target does not exist, and a click with a modifier key, are left to the browser.
 */
export declare function jumpTo(root?: ParentNode, options?: JumpToOptions): Stop
export interface LoadMoreOptions {
  /** How near the end must come before the next page is asked for. */
  rootMargin?: string
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Said to a screen reader after each page, for example `() => '20 baris lagi dimuat'`. */
  say?: string | (() => string)
  /** The words of the button and the states. */
  labels?: Partial<Record<'more' | 'loading' | 'end' | 'failed', string>>
}
/**
 * A list without page numbers. `sentinel` is an element after the last row: when it comes within 400 px of the view,
 * `load()` is called for the next page. Never twice at once. The sentinel holds a real button, so the next page can
 * also be asked for without scrolling; while loading it shows the waiting mark (its own `[data-mw-load-busy]` child,
 * or one the word adds). `'end'` leaves the words "Semua sudah dimuat" and the word stops. A rejection turns the
 * button into "Gagal memuat. Coba lagi" and waits for the press. State: `data-mw-state` on the sentinel.
 */
export declare function loadMore(sentinel: HTMLElement, load: () => Promise<'more' | 'end'>, options?: LoadMoreOptions): Stop
export interface ReturnPlaceOptions {
  /** The box that scrolls. Default: the nearest one around the list, or the page. */
  scroller?: HTMLElement
  /** How long to wait for the row to exist again, in ms. */
  wait?: number
  /** Minutes after which a remembered place is too old to return to. */
  maxAge?: number
  /** Tone of the flash on the row, a token name. `false` for none. */
  tone?: string | false
  /** Return `true` when this showing of the list is a new visit, not a return. Default: a page loaded by a link or by reload after the place was saved. */
  fresh?: () => boolean
}
/**
 * A list that takes the reader back to where they were. When a row (`[data-mw-id]`) is opened, its id and the scroll
 * position are kept in `sessionStorage` under `key`. The next time the list is shown the position is restored as soon
 * as that row exists (it may still be loading; the word gives up after two seconds), the row is flashed, and it takes
 * the keyboard focus if nothing else has it. A place is used once, and a new visit forgets it.
 */
export declare function returnPlace(list: HTMLElement, key: string, options?: ReturnPlaceOptions): Stop
export interface BackToTopOptions {
  /** Screens to scroll before the button appears. */
  after?: number
  /** It leaves again above this many screens. */
  near?: number
  /** Where the focus goes after the press. Default: the first heading, or `<main>`. */
  focus?: HTMLElement
}
/**
 * A button back to the top. It appears after two screens and leaves near the top; a `[data-mw-ring]` circle inside
 * it (`pathLength="1"`) is drawn as far as the page is read. Pressing scrolls up and moves the focus to the first
 * heading, so the keyboard continues from the top too. While away the button is `inert`.
 */
export declare function backToTop(button: HTMLElement, scroller?: HTMLElement, options?: BackToTopOptions): Stop
/**
 * A large title that becomes the small title of its bar while the first screenful scrolls away. The header holds
 * `[data-mw-title-bar]` with `[data-mw-title-small]` in it, and `[data-mw-title-big]` under the bar. One number,
 * `--mw-title-p` (0 at the top, 1 once the large row is gone), drives everything in the CSS: where the browser has
 * scroll timelines it comes from the scroll position itself, elsewhere it is written once per frame. In calm mode the
 * large title does not travel: the small one fades in when the large row has left (`data-mw-collapsed`).
 */
export declare function largeTitle(header: HTMLElement, scroller?: HTMLElement): Stop
export interface StickyCtaOptions {
  /** The end of the page: once it is in view the bar leaves, since the real button, or the footer, is there. */
  until?: Element
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Gets `--mw-sticky-cta`, the height the bar covers. Default: `root`, or `<html>`. */
  host?: HTMLElement
}
/**
 * The page's main action, kept in reach. While `anchor` (the real button) is out of view, `bar` rises at the foot of
 * the view; it leaves when the button is back, or when `until` shows. Away, the bar is `inert`. Its height is
 * published as `--mw-sticky-cta` (0px while away), so `padding-block-end: var(--mw-sticky-cta)` keeps the last row
 * clear. A bar that holds the keyboard focus stays until the focus has left it.
 */
export declare function stickyCta(bar: HTMLElement, anchor: Element, options?: StickyCtaOptions): Stop
export interface ScrollStepsOptions {
  /** The box that scrolls, when it is not the page. */
  root?: HTMLElement
  /** Called when another step becomes the current one. */
  onStep?: (index: number, step: HTMLElement) => void
}
/**
 * A pinned picture that follows the text beside it. The `[data-mw-step-item]` nearest the middle of the view is the
 * current step: it gets `data-mw-current` and `aria-current="step"`, the root gets `data-mw-step="n"`, and the nth
 * `[data-mw-step-layer]` gets `data-mw-current`, which the CSS crossfades. Steps should be buttons: pressing one
 * makes it current and brings it to the middle. The page is never scrolled for the reader otherwise.
 */
export declare function scrollSteps(root: HTMLElement, options?: ScrollStepsOptions): Stop
/**
 * A chevron at the edge of a box that scrolls (`.mw-scroll-hint`). It shows only while there is something to scroll
 * to, nudges twice when it is first seen, and then rests. The first scroll takes it away for good: the reader knows.
 * Sideways with `data-axis="x"`. In calm mode the chevron is there without the nudge.
 */
export declare function scrollHint(el: HTMLElement, scroller?: HTMLElement): Stop
/**
 * The tab bar of a phone (`.mw-tabbar`): links, of which the open one carries `aria-current="page"`. The word does
 * not decide which page is open; it watches the attribute. When it moves, a soft pill glides from the old icon to
 * the new one and that icon hops once. In calm mode the pill fades in at its new place.
 */
export declare function tabBar(nav: HTMLElement): Stop
export interface TabOverflowOptions {
  /** The word on the menu button. */
  label?: string
  /** Which item is the chosen one and therefore always stays in the row. */
  selected?: string
}
/**
 * A row of tabs or tool buttons that never wraps and never scrolls (`.mw-tab-overflow`, in a flex row with room for
 * the button after it). What does not fit is taken out of the row, in order from the end, and offered in a "Lainnya"
 * menu: a real button with `aria-haspopup="menu"`, arrow keys inside, Escape to leave. A menu entry presses the
 * control it stands for, so the page needs to know nothing about the menu. The chosen item always stays in the row,
 * and everything comes back when there is room. All widths are read first, then the row changes once.
 */
export declare function tabOverflow(list: HTMLElement, options?: TabOverflowOptions): Stop
export interface TreeOptions {
  /** Called when a row is chosen: by a press, or by Enter or Space. */
  onSelect?: (row: HTMLElement) => void
  /** Called after a branch opened or closed. */
  onToggle?: (row: HTMLElement, open: boolean) => void
}
/**
 * Nested lists as a `role="tree"`. Up and Down walk the rows in view, Right opens a branch or steps into it, Left
 * closes it or goes to its parent, Home and End jump, a letter goes to the next row that starts with it, and `*`
 * opens every branch beside the current row. One row is in the tab order (roving `tabindex`). A branch that is closed
 * is `inert`, so nothing inside it can be reached. Rows that start out with `aria-expanded="true"` stay open, and a
 * row with `aria-selected="true"` or `aria-current` starts as the chosen one.
 */
export declare function tree(root: HTMLElement, options?: TreeOptions): Stop

/* ---------- Data ---------- */

export interface DonutValue {
  value: number
  label: string /** A token (`--chart-2`) or any CSS colour. */
  tone?: string
}
export interface DonutOptions {
  /** Name of the chart for a screen reader, when the svg has no `aria-label` of its own. */
  label?: string
  /** The caption in the centre while no segment is read. Default "Total". */
  total?: string
  format?: (value: number) => string
  /** Width of the ring and the gap between segments, in the 100-unit box the donut draws in. */
  thickness?: number
  gap?: number
}
/**
 * Draws into an empty `<svg class="mw-donut">` (the word sets `viewBox="0 0 100 100"`). Segments are focusable: Tab
 * reaches the donut, the arrows walk round it, and the centre names the segment under the pointer or the focus.
 * A hidden list after the svg carries every figure.
 */
export declare function donut(svg: SVGSVGElement, values: DonutValue[], options?: DonutOptions): {
  update: (values: DonutValue[]) => void
  stop: () => void
}
export interface GaugeZone {
  to: number /** A token (`--success`) or any CSS colour. */
  tone: string /** Read out with the value: "normal", "terlalu panas". */
  label?: string
}
export interface GaugeOptions {
  min?: number
  max?: number
  /** Zones from low to high. The arc takes the tone of the zone the value is in. */
  zones?: GaugeZone[]
  format?: (value: number) => string
  /** Written after the figure: " °C", "%". */
  unit?: string
}
/**
 * Sets a gauge. The first call draws it inside `el` (`<div class="mw-gauge">`), every call turns the needle and fills
 * the arc from where they are on screen to the value, with one small overshoot, while the figure rolls. `el` becomes a
 * `role="meter"`. There is nothing to stop: the animation ends by itself and the gauge is the element's content.
 */
export declare function gauge(el: HTMLElement, value: number, options?: GaugeOptions): void
/**
 * Sets a bullet bar (`<div class="mw-bullet">`): `value` and `target` are shares from 0 to 1. The bar glides to the
 * value and the tick to the target (CSS, from where they are); the tone is the warning one under the target and the
 * success one on or over it. The element becomes a `role="meter"` that reads "82% dari target 90%".
 */
export declare function setBullet(el: HTMLElement, value: number, target: number, say?: (value: string, target: string) => string): void
export interface MorphLineOptions {
  /** The box the line is drawn in. Default: the viewBox of the path's svg. */
  width?: number
  height?: number
  /** A second path that gets the same line closed down to the bottom of the box. */
  area?: SVGPathElement
  /** The scale. Default: the lowest and highest of `values`. */
  min?: number
  max?: number
  /** Space kept free above and below the line. Default 4. */
  pad?: number
  duration?: number
}
/**
 * Draws `values` as a line in `path`. The first call simply draws. Every later call lets the line on screen become the
 * new one: both are read at the corners of either, so a week can turn into a month and back without a corner jumping.
 * A call during a morph starts from the shape of that moment. Calm mode draws at once and fades the new line in.
 */
export declare function morphLine(path: SVGPathElement, values: number[], options?: MorphLineOptions): Playing
export interface LiveLineOptions {
  /** Readings on screen. Default 30. */
  points?: number
  /** Milliseconds between two readings, until the line has measured it itself. Default 1000. */
  interval?: number
  /** The box the line is drawn in. Default: the viewBox of the svg. */
  width?: number
  height?: number
  /** A fixed scale. Without it the scale follows the readings on screen. */
  min?: number
  max?: number
  pad?: number
}
/**
 * A line that grows on the right with every `push(value)` and slides left one step in the time between two readings,
 * so it never stands still while data comes and never runs when none does. The newest reading carries a dot. When the
 * readings leave the scale, the scale eases to fit them. While the svg is off screen or the tab is hidden the
 * readings are only kept; back in view the line is drawn as it is now, without replaying what was missed. Calm mode
 * redraws in steps.
 */
export declare function liveLine(svg: SVGSVGElement, options?: LiveLineOptions): {
  push: (value: number) => void
  stop: () => void
}
export interface LegendOptions {
  /** Ids of the series on screen after every change. */
  onChange?: (visible: string[]) => void
  /** What a screen reader hears when the last series is asked to leave. */
  refused?: string
}
/**
 * A legend whose entries are switches. Inside `root` (`class="mw-legend"`), a `<button data-mw-for="id">` hides and
 * shows every `[data-mw-series="id"]`: a hidden series sinks to the baseline and fades, and its button reads as
 * `aria-pressed="false"`. The last series on screen stays: its button shakes its head instead.
 */
export declare function legend(root: HTMLElement, options?: LegendOptions): Stop
export interface RaceOptions {
  /** The value of a full bar. Default: the highest value of each update. */
  max?: number
  format?: (value: number) => string
  /** The page owns the order (it may return a promise): the word then only animates what it rendered. */
  onOrder?: (ids: string[]) => unknown
}
/**
 * Bars that re-rank. Each child of `list` (`class="mw-race"`) with `data-mw-id` is one row; inside it `[data-mw-bar]`
 * is the bar, `[data-mw-figure]` the figure and `[data-mw-rank]` the place. `update({ id: value })` stretches each bar
 * to its value from where it is, rolls the figures, and lets the rows glide to their new places. Equal values keep
 * the order they had.
 */
export declare function barRace(list: HTMLElement, options?: RaceOptions): {
  update: (values: Record<string, number>) => void
  stop: () => void
}
/**
 * A pin lands on the map. `el` (`class="mw-pin"`) marks the spot on the ground and holds the pin as its one child: the
 * child falls and squashes once, the shadow gathers and one ring spreads (CSS, while `data-mw-drop` is set). For
 * several pins pass each one's `index` and the `count`: they land one after another, the last within 240 ms of the
 * first. Calm mode fades the pin in.
 */
export declare function dropPin(el: HTMLElement, index?: number, count?: number): Playing
export interface HeatValue {
  value: number
  label: string
}
export interface HeatOptions {
  /** Name of the picture for a screen reader, when `el` has no `aria-label`. */
  label?: string
  /** The one token every cell is mixed from. Default `--primary`. */
  tone?: string
  /** What the line under the grid says while no day is read. */
  hint?: string
  /** `false` leaves out the line with the read-out and the scale. */
  legend?: boolean
  format?: (value: number) => string
}
/**
 * Fills `<div class="mw-heat">` with one cell per value, seven to a column (a week), each with its label
 * ("12 Des, 27.450 butir") and its share of the range in `--mw-v`. One cell is in the tab order; the arrows move by a
 * day or a week, Home and End go to the ends. The line under the grid names the day under the pointer or the focus,
 * next to a scale from the lowest to the highest value.
 */
export declare function heatmap(el: HTMLElement, values: HeatValue[], options?: HeatOptions): Stop
export interface CrossPoint {
  x: number
  y: number
  label: string
}
export interface CrossOptions {
  /** The space `x` and `y` are given in: the viewBox of the chart. Default 1 × 1, shares of the box. */
  width?: number
  height?: number
  /** Name of the chart for a screen reader, when `chart` has no `aria-label`. */
  label?: string
  /** The point being read, or -1 when the line has left. */
  onPoint?: (index: number) => void
}
/**
 * A reading line over a line chart. `chart` is the box around the drawing (`<div class="mw-crosshair">`): the pointer
 * moves the line to the nearest point, a finger drags it sideways while the page still scrolls up and down, and with
 * the focus on the chart the arrows step through the points (Home, End, Escape). The chart is exposed as a slider over
 * its points, so a screen reader reads each label as the line lands on it.
 */
export declare function crosshair(chart: HTMLElement, points: CrossPoint[], options?: CrossOptions): Stop
export type SortDirection = 'ascending' | 'descending'
export interface SortOptions {
  /** The page or the server sorts (it may return a promise). The word then only animates the new order. */
  onSort?: (column: number, direction: SortDirection) => unknown
  /** Most rows on screen that still glide. With more, the order simply changes. Default 40. */
  limit?: number
  /** The sentence for a screen reader. */
  say?: (column: string, direction: SortDirection) => string
}
/**
 * Sort by a header. Each sortable `<th data-mw-sort data-mw-type="number|date|text">` holds one `<button>`; a cell may
 * give its real value in `data-mw-value`. A `tr[data-mw-detail]` travels with the row above it. Empty cells go last
 * in both directions and equal rows keep their order.
 */
export declare function sortable(table: HTMLTableElement, options?: SortOptions): Stop
/**
 * A button in a row (`[data-mw-expand]`) opens the detail row under it (`tr[data-mw-detail]`, `hidden` while closed).
 * The cell of the detail row holds one wrapper with one child: the wrapper unfolds (CSS, `.mw-row-expand`).
 * `data-mw-single` on the table keeps one detail open at a time.
 */
export declare function rowExpand(table: HTMLElement): Stop
export interface BulkOptions {
  /** The text of the count. Default: "3 dipilih". */
  label?: (count: number) => string
  /** What a screen reader hears when the selection is emptied. */
  cleared?: string
  onChange?: (selected: HTMLInputElement[]) => void
}
/**
 * The bar of actions for ticked rows. Checkboxes are `input[data-mw-select]` inside `scope`, the master box is
 * `input[data-mw-select-all]`, the count is written into `[data-mw-count]` inside the bar. Shift+click (or Shift+Space)
 * takes the range from the last box touched, Escape empties the selection. The bar never takes the focus, and gives
 * it back to the table when it leaves with the focus inside.
 */
export declare function bulkBar(bar: HTMLElement, scope: HTMLElement, options?: BulkOptions): Stop
export interface ResizeOptions {
  /** Narrowest and widest a column may get, in px. Default 64 and 960. */
  min?: number
  max?: number
  /** Remembers the widths in localStorage under this key. */
  storageKey?: string
  /** The name of a grip for a screen reader. Default: "Lebar kolom Kandang". */
  label?: (column: string) => string
  onResize?: (widths: number[]) => void
}
/**
 * A grip at the end of every header cell sets the width of its column: drag it, or focus it and press the arrows
 * (16 px, with Shift 64), Home for the narrowest, Enter or a double click to fit the content. The word keeps the table
 * at `table-layout: fixed` with a `<colgroup>` of its own, so a change is one style write and nothing animates.
 */
export declare function resizeColumns(table: HTMLTableElement, options?: ResizeOptions): Stop

/* ---------- Backdrop ---------- */

export declare function dotGrid(el: HTMLElement): Stop
export interface EnvOptions {
  /** The colour of the state: a status tone or the primary colour. Default `warning`. */
  tone?: 'warning' | 'info' | 'danger' | 'success' | 'primary'
  /** Which edge the tab hangs from. Default `top`. */
  at?: 'top' | 'bottom'
}
/**
 * Shows the frame (`.mw-env`) and its tab (`role="status"`, so the label is spoken once). `stop()` fades it out, a
 * little faster than it came, and removes it. Inside the safe areas of a phone.
 */
export declare function envFrame(label: string, { tone, at }?: EnvOptions): Stop
/**
 * The mark (`.mw-stamp`) lands: from 1.6 times its size and unseen to its place, at the tilt the class gives it, with
 * one short ring of ink spreading from its edge. 240 ms in all. Calm mode fades it in. The tilt is the `rotate`
 * property, so the landing never fights it.
 */
export declare function stamp(el: HTMLElement): Playing
/**
 * The slip (`.mw-receipt`) feeds out of a slot at its top edge: the paper travels down at one speed while the slot
 * line stays where it is, as a printer does it. Longer slips take longer, never more than 420 ms. Calm mode fades.
 */
export declare function printReceipt(el: HTMLElement): Playing
export interface SpotOptions {
  /** Milliseconds until it lets go by itself. Default 2400. */
  hold?: number
  /** Room around the target inside the hole, in px. Default 6. */
  pad?: number
  /** Said to a screen reader when the light goes on, for example "Faktur 0412 dibuat". */
  label?: string
  /** Called once when the light is gone, however it ended. */
  onRelease?: () => void
}
/**
 * After an action the page dims except `target`: a fixed layer with a hole on the target's box that follows scroll
 * and resize, and lets go on any key, any press, a scroll of more than a screen, or after `hold`. It takes no pointer
 * events and moves no focus, so nothing has to be dismissed. In calm mode the target gets an outline instead.
 */
export declare function spotOn(target: Element, { hold, pad, label, onRelease }?: SpotOptions): Stop
export interface ScrimOptions {
  /** Milliseconds before the waiting mark shows. Work that ends sooner never shows one. Default 300. */
  delay?: number
}
/**
 * Veils a region that is being worked on (`.mw-scrim`): its content dims and cannot be used (`inert`), the region is
 * `aria-busy`, and only after `delay` its `[data-mw-scrim-mark]` child, supplied by the page, shows in the middle.
 * The focus rests on the region meanwhile and returns to where it was when the veil lifts, which happens at once.
 * Children a framework renders during the wait are veiled as they come.
 */
export declare function scrim(region: HTMLElement, on: boolean, { delay }?: ScrimOptions): void
/**
 * The surface (`.mw-tone`) takes a tone: a token name (`--chart-2`) or any CSS colour. A second call during the first
 * continues from the mix on screen. The text keeps 4.5:1: `data-mw-ink="light" | "dark"` follows the tone's
 * luminance. `setTone(el, '')` fades the tone out and leaves the element as it was found.
 */
export declare function setTone(el: HTMLElement, tone: string): Promise<void>
export interface AmbientOptions {
  /** Share of the photo's colour in the surface, 0 to 100. The rest is `--card`. Default 18. */
  share?: number
  /** Told the sampled colour (`rgb(r g b)`), or `null` when the photo could not be read. */
  onSample?: (colour: string | null) => void
}
/**
 * The surface behind a photo (`.mw-ambient`) takes the photo's average colour, softened toward `--card`, and
 * crossfades when the photo changes. The sample is taken once per loaded picture on a 16 px canvas and written to
 * `--mw-ambient` for the page to use. A picture that cannot be read (another origin without CORS) leaves the token
 * colour in place.
 */
export declare function ambientFrom(img: HTMLImageElement, surface: HTMLElement, { share, onSample }?: AmbientOptions): Stop
