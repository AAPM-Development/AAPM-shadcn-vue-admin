/** Words for files: the place a file is dropped on. */
import { play } from './play'

export type Stop = () => void

/**
 * A drop zone. `data-mw-near` while files are dragged anywhere over the page (the zone says "here"), `data-mw-over`
 * while they are over the zone itself; a file of the wrong kind is refused with `data-mw-refused` and one shake. Text,
 * links and pictures dragged from the page are not files and are ignored. Put an `<input type="file">` inside: it is
 * the way in for a keyboard and a phone, and its `accept` and `multiple` are the rules for dropped files too.
 */
export function dropZone(zone: HTMLElement, onFiles: (files: File[]) => void, options: { accept?: string } = {}): Stop {
  const input = zone.querySelector<HTMLInputElement>('input[type="file"]')
  const kinds = (options.accept ?? input?.accept ?? '').split(',').map(kind => kind.trim().toLowerCase()).filter(Boolean)
  const fits = (file: File) => !kinds.length || kinds.some(kind =>
    kind.startsWith('.') ? file.name.toLowerCase().endsWith(kind) : kind.endsWith('/*') ? file.type.startsWith(kind.slice(0, -1)) : file.type === kind)
  const carriesFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes('Files')
  let depth = 0
  let refused: ReturnType<typeof setTimeout> | undefined

  function take(list: Iterable<File>) {
    const files = [...list]
    const good = files.filter(fits)
    if (good.length < files.length) {
      clearTimeout(refused)
      zone.dataset.mwRefused = ''
      refused = setTimeout(() => delete zone.dataset.mwRefused, 1200)
      play(zone, { transform: ['none', 'translateX(-5px)', 'translateX(4px)', 'translateX(-2px)', 'none'] }, { duration: 320 })
    }
    if (good.length)
      onFiles(input && !input.multiple ? good.slice(0, 1) : good)
  }
  const leaveZone = () => {
    depth = 0
    delete zone.dataset.mwOver
  }
  const enter = (e: DragEvent) => {
    if (!carriesFiles(e))
      return
    e.preventDefault()
    // Every child fires its own enter and leave: only the first enter and the last leave count.
    if (++depth === 1)
      zone.dataset.mwOver = ''
  }
  const over = (e: DragEvent) => {
    if (!carriesFiles(e))
      return
    e.preventDefault()
    e.dataTransfer!.dropEffect = 'copy'
  }
  const leave = (e: DragEvent) => {
    if (carriesFiles(e) && --depth <= 0)
      leaveZone()
  }
  const drop = (e: DragEvent) => {
    if (!carriesFiles(e))
      return
    e.preventDefault()
    leaveZone()
    delete zone.dataset.mwNear
    take(e.dataTransfer!.files)
  }
  const picked = () => take(input!.files ?? [])
  const near = (e: DragEvent) => {
    if (carriesFiles(e))
      zone.dataset.mwNear = ''
  }
  const far = (e: DragEvent) => {
    // A leave without a next element left the window; a drop or an end let go.
    if (e.type !== 'dragleave' || !e.relatedTarget)
      delete zone.dataset.mwNear
  }

  const own = { dragenter: enter, dragover: over, dragleave: leave, drop } as const
  for (const [name, fn] of Object.entries(own))
    zone.addEventListener(name, fn as EventListener)
  input?.addEventListener('change', picked)
  const page = { dragenter: near, dragleave: far, drop: far, dragend: far } as const
  for (const [name, fn] of Object.entries(page))
    addEventListener(name, fn as EventListener)
  return () => {
    for (const [name, fn] of Object.entries(own))
      zone.removeEventListener(name, fn as EventListener)
    input?.removeEventListener('change', picked)
    for (const [name, fn] of Object.entries(page))
      removeEventListener(name, fn as EventListener)
    clearTimeout(refused)
    for (const mark of ['mwOver', 'mwNear', 'mwRefused'])
      delete zone.dataset[mark]
  }
}
