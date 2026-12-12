import '@testing-library/jest-dom/vitest'

// Mock ResizeObserver for bits-ui components (Slider, etc.)
global.ResizeObserver = class ResizeObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Mock pointer capture APIs for bits-ui Select
if (typeof Element !== 'undefined') {
  Element.prototype.hasPointerCapture = function () {
    return false
  }
  Element.prototype.setPointerCapture = function () {}
  Element.prototype.releasePointerCapture = function () {}
  Element.prototype.scrollIntoView = function () {}
}
