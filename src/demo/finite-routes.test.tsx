// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { App } from './App.tsx'

afterEach(cleanup)
it.each([['classifications', 3], ['correspondence', 4], ['particles', 1]] as const)('opens the bilingual %s demo from its public URL', (slug, count) => {
  window.history.replaceState(null, '', `/#/ground/${slug}?lang=en`)
  render(<App />)
  expect(document.querySelectorAll('main figure[lang="en"]')).toHaveLength(count)
  expect(screen.getByRole('link', { name: '中文' }).getAttribute('href')).toBe(`#/ground/${slug}`)
})
