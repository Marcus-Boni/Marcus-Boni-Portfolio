import type { TechItem } from '@/data/profile'

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
/** `Java` is not in "JavaScript", nor `C` in "C#". */
const whole = (name: string, flags = '') =>
  new RegExp(`(?<![\\p{L}\\p{N}])${escape(name)}(?![\\p{L}\\p{N}#+])`, `gu${flags}`)
const bare = (name: string) => name.toLowerCase().replace(/\.js$/, '')

/**
 * The tools a delivery names, in its stack or in its own description. Longer
 * names are read first and struck out, so "Azure DevOps" is not also "Azure".
 * Prose is matched by case: a tool called Go is not the verb.
 */
export function toolsIn(stack: string[], prose: string, techs: TechItem[]): string[] {
  let entries = stack.join(' | ')
  const found = new Set<string>()
  for (const { name } of [...techs].sort((a, b) => b.name.length - a.name.length)) {
    const listed = entries.replace(whole(name, 'i'), ' ')
    const told = prose.replace(whole(name), ' ')
    if (listed !== entries || told !== prose || stack.some((entry) => bare(entry) === bare(name))) {
      found.add(name)
    }
    entries = listed
    prose = told
  }
  return techs.filter((tech) => found.has(tech.name)).map((tech) => tech.name)
}
