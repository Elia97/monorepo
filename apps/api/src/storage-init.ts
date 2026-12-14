import { ensurePublicBucket } from '#modules/shared'

import { loadDotEnv, loadStorageEnv } from './env.ts'

loadDotEnv()
const storage = loadStorageEnv()
await ensurePublicBucket(storage)
console.log(`bucket ${storage.bucket} pronto: leggibile senza firma`)
