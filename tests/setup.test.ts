/**
 * Package setup smoke test (#1): proves the build toolchain actually
 * works - a real .svelte component mounts via @testing-library/svelte,
 * and the package's root export resolves.
 */
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/svelte'
import Hello from './fixtures/Hello.svelte'
import { VERSION } from '../src/lib/index'

describe('package setup', () => {
  it('exports a VERSION string', () => {
    expect(VERSION).toBe('0.1.0-alpha.1')
  })

  it('mounts a real .svelte component via @testing-library/svelte', () => {
    render(Hello, { props: { name: 'A2UI' } })
    expect(screen.getByText('Hello, A2UI')).toBeInTheDocument()
  })
})
