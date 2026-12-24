import { describe, expect, it } from 'vitest'

import { practices } from '@/data/practices'
import { experience, projects, techStack } from '@/data/profile'
import { provenPractices, stackThreads } from '@/lib/stack-threads'

const records = new Map([
  ...projects.map((project) => [project.title, project.description.pt] as const),
  ...experience.projects.map((entry) => [entry.id, entry.scope.pt] as const),
])

describe('the practices the stack section claims', () => {
  it.each(practices.flatMap(({ id, proof }) => proof.map((entry) => ({ practice: id, ...entry }))))(
    '$practice: the record of $ref says so', ({ ref, cites }) => {
      expect(records.get(ref)).toContain(cites)
    },
  )

  it('shows every proof, two to four to a practice', () => {
    const shown = provenPractices(stackThreads({ techStack, projects, experience }, 'en'), 'en')
    expect(shown.map(({ shown }) => shown.length)).toEqual(practices.map(({ proof }) => proof.length))
    for (const { proof } of practices) {
      expect(proof.length).toBeGreaterThanOrEqual(2)
      expect(proof.length).toBeLessThanOrEqual(4)
    }
  })
})
