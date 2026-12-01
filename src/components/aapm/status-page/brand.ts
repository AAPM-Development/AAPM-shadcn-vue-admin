/**
 * The official AAPM icon (D:\SA\ASSET\aapm-static-pages\src\brand\AAPM_Main_Icon.svg, copied verbatim):
 * its two paths are sampled by the particle logo (coming soon).
 */
import iconSvg from './brand/AAPM_Main_Icon.svg?raw'

function iconPath(cls: string): string {
  return new RegExp(`class="${cls}" d="([^"]+)"`).exec(iconSvg)?.[1] ?? ''
}

export const ICON_PATHS = {
  orange: iconPath('cls-2'),
  green: iconPath('cls-1'),
}
