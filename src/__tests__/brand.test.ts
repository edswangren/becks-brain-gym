import { describe, it, expect } from 'vitest'
import { brand, pick, storageKey } from '../config/brand'

describe('brand config', () => {
  it('storage keys are namespaced with bbg-', () => {
    expect(storageKey('progress')).toBe('bbg-progress')
    expect(storageKey('sessions')).toBe('bbg-sessions')
  })

  it('message arrays are non-empty', () => {
    for (const arr of [brand.greetings, brand.correctMessages, brand.wrongMessages, ...Object.values(brand.sessionComplete)]) {
      expect(arr.length).toBeGreaterThan(0)
      expect(arr).toContain(pick(arr))
    }
  })
})
