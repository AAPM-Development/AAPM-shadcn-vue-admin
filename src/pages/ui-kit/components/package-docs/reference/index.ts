import { APPLICATION } from './application'
import { DISCLOSURE } from './disclosure'
import { MORE_DISCLOSURE, MORE_FORMS, MORE_FOUNDATIONS } from './essentials'
import { FORMS } from './forms'
import { FOUNDATIONS } from './foundations'

export const PACKAGE_SECTIONS = [
  { name: 'Aplikasi', families: APPLICATION },
  { name: 'Dasar', families: [...FOUNDATIONS, ...MORE_FOUNDATIONS] },
  { name: 'Formulir', families: [...FORMS, ...MORE_FORMS] },
  { name: 'Navigasi & overlay', families: [...DISCLOSURE, ...MORE_DISCLOSURE] },
]

export const PACKAGE_FAMILIES = PACKAGE_SECTIONS.flatMap(section => section.families)

const normalize = (value: string) => value.normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase().trim()

const searchableFamilies = new Map(PACKAGE_FAMILIES.map(family => [family.id, normalize([
  family.id,
  family.name,
  family.description,
  family.note,
  ...family.parts.flatMap(part => [part.name, part.summary]),
  ...(family.helpers ?? []).flatMap(helper => [helper.name, helper.typeName]),
].join(' '))]))

export function filterPackageSections(query: string) {
  const text = normalize(query)
  if (!text)
    return PACKAGE_SECTIONS

  const words = text.split(/\s+/)
  const id = words.join('')
  const exact = new Set(PACKAGE_FAMILIES.filter(family => [
    family.id,
    ...family.parts.map(part => part.name),
    ...(family.helpers ?? []).flatMap(helper => [helper.name, helper.typeName]),
  ].some(name => normalize(name) === id)).map(family => family.id))
  return PACKAGE_SECTIONS.map(({ name, families }) => ({
    name,
    families: families.filter(family => exact.size
      ? exact.has(family.id)
      : words.every(word => searchableFamilies.get(family.id)?.includes(word))),
  })).filter(section => section.families.length)
}
