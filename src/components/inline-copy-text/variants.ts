/** Text style classes for the variants `InlineCopyText` supports. */
export const inlineCopyTextVariants = {
  variant: {
    'body': 'text-foreground',
    'secondary': 'text-muted-foreground',
    'success': 'text-success',
    'error': 'text-danger',
    'mono': 'font-mono text-foreground',
    'mono-secondary': 'font-mono text-muted-foreground group-hover/inline-copy:text-foreground group-focus-visible/inline-copy:text-foreground',
  },
  size: {
    xs: 'text-xs/[inherit]',
    sm: 'text-sm/[inherit]',
    base: 'text-base/[inherit]',
    lg: 'text-lg/[inherit]',
  },
} as const

export type InlineCopyTextVariant = keyof typeof inlineCopyTextVariants.variant
export type InlineCopyTextSize = keyof typeof inlineCopyTextVariants.size

export interface InlineCopyTextLabels {
  /** Accessible name of the button. @default "Salin" + the value */
  copyAction?: string
  /** Announced after copying. @default "Tersalin" */
  copied?: string
  /** Accessible name when the browser cannot copy. */
  unsupported?: string
}

export function isMonospaceVariant(variant: InlineCopyTextVariant) {
  return variant === 'mono' || variant === 'mono-secondary'
}

/** Monospace runs wide, so it renders one step smaller than the size asked for (`xs` stays `xs`). */
export function resolveInlineCopyTextSize(variant: InlineCopyTextVariant, size: InlineCopyTextSize = 'base') {
  if (!isMonospaceVariant(variant) || size === 'xs')
    return inlineCopyTextVariants.size[size]
  return size === 'lg' ? inlineCopyTextVariants.size.base : inlineCopyTextVariants.size.sm
}
