import { describe, it, expect } from 'vitest'
import { resolveIcon, ICON_MAP } from '../src/lib/icon-map'

describe('resolveIcon', () => {
  it('resolves a known name to its mapped icon', () => {
    expect(resolveIcon('check')).toBe(ICON_MAP['check'])
  })

  it('falls back to the question-mark icon for an unknown name', () => {
    const fallback = resolveIcon('not-a-real-icon-name')
    expect(fallback).not.toBe(ICON_MAP['check'])
    expect(fallback).toBeDefined()
  })
})
