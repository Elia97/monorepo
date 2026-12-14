export const IMAGE_FORMATS = {
  jpeg: { contentType: 'image/jpeg', extension: 'jpg' },
  png: { contentType: 'image/png', extension: 'png' },
  webp: { contentType: 'image/webp', extension: 'webp' },
} as const

export type ImageFormat = keyof typeof IMAGE_FORMATS

const startsWith = (bytes: Uint8Array, signature: readonly number[], offset = 0) =>
  signature.every((byte, index) => bytes[offset + index] === byte)

const SIGNATURES: ReadonlyArray<{
  format: ImageFormat
  parts: ReadonlyArray<{ bytes: readonly number[]; offset: number }>
}> = [
  { format: 'jpeg', parts: [{ bytes: [0xff, 0xd8, 0xff], offset: 0 }] },
  // La firma PNG di otto byte è in RFC 2083 §3.1.
  { format: 'png', parts: [{ bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], offset: 0 }] },
  {
    format: 'webp',
    parts: [
      { bytes: [0x52, 0x49, 0x46, 0x46], offset: 0 },
      { bytes: [0x57, 0x45, 0x42, 0x50], offset: 8 },
    ],
  },
]

export const detectImageFormat = (bytes: Uint8Array): ImageFormat | null =>
  SIGNATURES.find(({ parts }) => parts.every((part) => startsWith(bytes, part.bytes, part.offset)))?.format ?? null
