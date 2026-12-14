import { describe, expect, it } from 'vitest'

import { fixedClock, systemClock } from './clock.ts'

describe('clock', () => {
  it('fixedClock resta fermo sullo stesso istante', () => {
    const clock = fixedClock(new Date('2026-09-04T10:00:00.000Z'))
    expect(clock.now().toISOString()).toBe('2026-09-04T10:00:00.000Z')
    expect(clock.now().toISOString()).toBe('2026-09-04T10:00:00.000Z')
  })

  it('non si sposta se chi lo riceve muta la Date restituita', () => {
    const clock = fixedClock(new Date('2026-09-04T10:00:00.000Z'))
    clock.now().setFullYear(2000)
    expect(clock.now().getFullYear()).toBe(2026)
  })

  it('systemClock avanza', () => {
    expect(systemClock.now().getTime()).toBeGreaterThan(Date.now() - 1000)
  })
})
