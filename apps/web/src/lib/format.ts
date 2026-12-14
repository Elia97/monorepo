const DESCRIPTION_LENGTH = 160

// Le funzioni di Vercel girano in UTC: senza il fuso, un articolo pubblicato a mezzanotte e mezza
// a Roma porta la data del giorno prima.
const dateFormat = new Intl.DateTimeFormat('it-IT', { dateStyle: 'long', timeZone: 'Europe/Rome' })

export const formatDate = (iso: string) => dateFormat.format(new Date(iso))

export function excerpt(text: string) {
  const flat = text.replace(/\s+/g, ' ').trim()
  if (flat.length <= DESCRIPTION_LENGTH) return flat
  return `${flat.slice(0, DESCRIPTION_LENGTH - 1).trimEnd()}…`
}
