import type { SiteContent } from '@/content/types'
import { practices, type Practice } from '@/data/practices'
import type { TechItem } from '@/data/profile'
import type { Locale } from '@/i18n/translations'

/** One delivery, and the published tools its own record names. */
export interface StackThread {
  id: string
  /** What a practice cites it by: a project's title, a delivery's id. */
  ref: string
  name: string
  detail: string
  tools: string[]
}

/** Tools a row holds before a layer takes another one. */
const PER_ROW = 6

/** Tools in each row of a layer on the wide layout, as even as they divide. */
export const perRow = (count: number) => Math.ceil(count / Math.ceil(count / PER_ROW))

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

/**
 * Every published delivery as a thread through the stack, ordered by where its
 * tools sit so that neighbours on the beam run side by side. Deliveries that
 * name no published tool have nothing to be threaded through and are left out.
 */
export function stackThreads(
  { techStack, projects, experience }: Pick<SiteContent, 'techStack' | 'projects' | 'experience'>,
  locale: Locale,
): StackThread[] {
  const prose = (text: Record<Locale, string>) => Object.values(text).join(' ')
  const centre = new Map<string, number>()
  for (const tech of techStack) {
    const layer = techStack.filter((other) => other.category === tech.category)
    const across = perRow(layer.length)
    centre.set(tech.name, ((layer.indexOf(tech) % across) + 0.5) / across)
  }
  const lean = ({ tools }: StackThread) =>
    tools.reduce((sum, tool) => sum + (centre.get(tool) ?? 0.5), 0) / tools.length

  return [
    ...projects.map((project) => ({
      id: `project-${project.id ?? project.title}`,
      ref: project.title,
      name: project.title,
      detail: project.year,
      tools: toolsIn(project.stack, prose(project.description), techStack),
    })),
    ...experience.projects.map((entry) => {
      // an in-house product is known by its own name, client work by the client's
      const inHouse = entry.client === experience.company
      return {
        id: `delivery-${entry.id}`,
        ref: entry.id,
        name: inHouse ? entry.title[locale] : entry.client,
        detail: inHouse ? entry.sector[locale] : entry.title[locale],
        tools: toolsIn(entry.stack, prose(entry.scope), techStack),
      }
    }),
  ]
    .filter((thread) => thread.tools.length > 0)
    .sort((a, b) => lean(a) - lean(b))
}

export interface Shown extends StackThread {
  /** What this delivery did, in a line. */
  note: string
}

/**
 * The practices the published content still proves, each with its deliveries.
 * One that lost all of them to an edit in the CMS is not claimed.
 */
export function provenPractices(threads: StackThread[], locale: Locale): (Practice & { shown: Shown[] })[] {
  return practices.map((practice) => ({
    ...practice,
    shown: practice.proof.flatMap(({ ref, note }) => {
      const thread = threads.find((entry) => entry.ref === ref)
      return thread ? [{ ...thread, note: note[locale] }] : []
    }),
  })).filter(({ shown }) => shown.length > 0)
}
