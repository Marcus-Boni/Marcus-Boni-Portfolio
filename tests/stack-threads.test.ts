import { describe, expect, it } from 'vitest'

import { experience, projects, techStack, type TechItem } from '@/data/profile'
import { perRow, stackThreads, toolsIn } from '@/lib/stack-threads'

const techs = (...names: string[]): TechItem[] =>
  names.map((name) => ({ name, category: 'backend' }))

describe('the tools a delivery names', () => {
  it('reads versions, casing and the short form of a .js name', () => {
    expect(toolsIn(['Tauri 2', 'N8N', 'Node'], '', techs('Tauri', 'n8n', 'Node.js')))
      .toEqual(['Tauri', 'n8n', 'Node.js'])
  })

  it('does not count a tool inside a longer name', () => {
    const stack = techs('Azure', 'Azure DevOps', 'React', 'React Native', 'Java', 'C')
    expect(toolsIn(['Azure DevOps', 'React Native', 'JavaScript', 'C#'], '', stack))
      .toEqual(['Azure DevOps', 'React Native'])
  })

  it('takes the description as evidence, but never a common word for a tool', () => {
    expect(toolsIn([], 'Built on PostgreSQL; teams go live in a day.', techs('PostgreSQL', 'Go')))
      .toEqual(['PostgreSQL'])
  })
})

describe('the threads of the published content', () => {
  const threads = stackThreads({ techStack, projects, experience }, 'pt')

  it('threads only tools that are published, and only deliveries that name one', () => {
    const published = new Set(techStack.map((tech) => tech.name))
    expect(threads.length).toBeGreaterThan(20)
    for (const thread of threads) {
      expect(thread.tools.length).toBeGreaterThan(0)
      expect(thread.tools.filter((tool) => !published.has(tool))).toEqual([])
    }
  })

  it('has one thread per delivery and the same order in both languages', () => {
    const ids = threads.map((thread) => thread.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(stackThreads({ techStack, projects, experience }, 'en').map((thread) => thread.id))
      .toEqual(ids)
  })
})

it.each([[1, 1], [6, 6], [7, 4], [9, 5], [11, 6], [13, 5]])(
  'breaks a layer of %i names into rows of %i',
  (count, across) => expect(perRow(count)).toBe(across),
)
