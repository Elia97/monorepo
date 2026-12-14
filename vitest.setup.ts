import { existsSync } from 'node:fs'

// Le variabili le carica il runner, non i singoli test: un test dentro un modulo non può
// importare la radice dell'applicazione senza uscire dai confini che il lint fa rispettare.
if (existsSync('.env')) process.loadEnvFile('.env')
