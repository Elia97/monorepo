import { uuidv7 } from 'uuidv7'

// v7 e non v4: il prefisso temporale li rende ordinabili, quindi come chiave primaria non
// frammentano l'indice B-tree come farebbe un valore casuale. crypto.randomUUID genera solo v4.
export const newId = (): string => uuidv7()
