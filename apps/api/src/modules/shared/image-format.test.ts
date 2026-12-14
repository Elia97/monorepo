import { describe, expect, it } from 'vitest'

import { detectImageFormat } from './image-format.ts'

const bytes = (...values: number[]) => new Uint8Array(values)

const webp = bytes(...[0x52, 0x49, 0x46, 0x46], ...[0x24, 0x00, 0x00, 0x00], ...[0x57, 0x45, 0x42, 0x50])

describe('riconoscimento del formato', () => {
  it.each([
    ['jpeg', bytes(0xff, 0xd8, 0xff, 0xe0, 0x00)],
    ['png', bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00)],
    ['webp', webp],
  ])('riconosce un %s dai primi byte', (formato, contenuto) => {
    expect(detectImageFormat(contenuto)).toBe(formato)
  })

  it.each([
    ['un file vuoto', bytes()],
    ['un GIF', new TextEncoder().encode('GIF89a')],
    ['un RIFF che non è WebP', bytes(0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45)],
    ['un PNG troncato', bytes(0x89, 0x50, 0x4e, 0x47)],
  ])('rifiuta %s', (_caso, contenuto) => {
    expect(detectImageFormat(contenuto)).toBeNull()
  })
})
