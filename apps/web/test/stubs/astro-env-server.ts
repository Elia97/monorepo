import process from 'node:process'

// Rispecchia lo schema env di astro.config, default compresi: astro:env/server è un modulo
// virtuale che esiste solo dentro il build di Astro, e da vitest non si risolve.
const { API_URL: fromEnvironment } = process.env

export const API_URL = fromEnvironment ?? 'http://localhost:3000'
