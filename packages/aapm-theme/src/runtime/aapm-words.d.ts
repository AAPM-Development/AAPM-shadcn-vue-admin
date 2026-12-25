/* @aapm/theme: types for aapm-words.mjs (and window.AapmWords from aapm-words.js). */

/** Ends what a word started: listeners, frames and styles it set. */
export type Stop = () => void

/* ---------- Pages rendered by a server ---------- */

/**
 * Mounts every `data-aapm-ribbon` and `data-aapm-word` on the page, now and as it changes (HTMX, Turbo, Livewire).
 * Calling it again returns the same cleanup; nothing is mounted twice. Does nothing on a server.
 */
export declare function startAapmWords(): Stop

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

/* ---------- Text ---------- */

export declare function morphText(el: HTMLElement, next: string): Promise<void>
/** Loads anime.js on first use, as do `scramble`, `drawLines` and `travel`. Resolves to its revert. */
export declare function revealText(el: HTMLElement, options?: { by?: 'lines' | 'words' | 'chars', delay?: number }): Promise<Stop>
export declare function scramble(el: HTMLElement, text: string): Promise<void>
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

/* ---------- Feedback ---------- */

export type ActionState = 'idle' | 'busy' | 'done' | 'failed'
/** Shows the button's `[data-state-for]` part for this state; the box glides to its width. */
export declare function setActionState(button: HTMLElement, state: ActionState): Promise<void>
export declare function celebrate(origin: HTMLElement, colors?: string[]): Promise<void>
export declare function layoutDeck(region: HTMLElement, options?: { gap?: number, peek?: number, open?: boolean }): void

/* ---------- Scroll, flow and drawing ---------- */

export declare function scrollProgress(bar: HTMLElement, scroller?: HTMLElement): Stop
export declare function parallax(frame: HTMLElement, scroller?: HTMLElement): Stop
export declare function autoHide(bar: HTMLElement, scroller?: HTMLElement): Stop
export declare function connectorPath(root: Element, a: Element, b: Element, bend?: number): string
export declare function flowLines(root: HTMLElement): { draw: () => Promise<void>, pulse: (from: HTMLElement) => Promise<void>, place: () => void, isDrawn: () => boolean, stop: Stop }
export declare function drawLines(svg: SVGElement, options?: { duration?: number, gap?: number }): Promise<void>
export declare function travel(el: HTMLElement | SVGElement, path: SVGPathElement, options?: { duration?: number, from?: number, to?: number }): Promise<void>

type AnimeName = 'animate' | 'createTimeline' | 'createDraggable' | 'createDrawable' | 'createMotionPath' | 'splitText' | 'scrambleText' | 'stagger'
/** anime.js 5 itself, for a timeline or a word of your own; its types are in the `animejs` package. */
export declare function loadAnime(): Promise<Record<AnimeName, (...args: any[]) => any>>
