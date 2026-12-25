import { describe, expect, it } from 'vitest'

import type { TechItem } from '@/data/profile'
import { toolsIn } from '@/lib/stack-tools'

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
