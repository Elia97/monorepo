export interface Clock {
  now(): Date
}

export const systemClock: Clock = { now: () => new Date() }

// Restituisce una copia a ogni chiamata: chi riceve l'orologio non può spostare l'istante
// fissato mutando la Date che gli è stata data.
export const fixedClock = (instant: Date): Clock => ({
  now: () => new Date(instant),
})
