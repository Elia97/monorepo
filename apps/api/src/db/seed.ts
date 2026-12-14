import { articleRepository, writeArticles } from '#modules/articles'
import { createAuth } from '#modules/identity'
import { systemClock } from '#modules/shared'

import { announcePublication } from '../authors/publication.ts'
import { loadDotEnv, loadEnv, loadSeedEnv } from '../env.ts'
import { connect } from './index.ts'

const AUTHOR = { email: 'autrice@example.test', name: 'Autrice di prova' }

const PUBLISHED = [
  {
    title: 'Benvenuti',
    body: 'Questo articolo arriva dal seed: il web lo legge dall’API e lo mostra fra i pubblicati.',
  },
  {
    title: 'Come nasce un articolo',
    body: 'Si scrive nel back office come bozza, si pubblica, e la pubblicazione passa dall’outbox al worker.',
  },
]

const DRAFT = { title: 'Una bozza', body: 'Le bozze le vede solo chi le scrive, nel back office.' }

loadDotEnv()
const env = loadEnv()

if (env.NODE_ENV === 'production') {
  console.error('il seed non gira in produzione')
  process.exit(1)
}

const access = loadSeedEnv()
if (!access) {
  console.error("SEED_PASSWORD manca: è la password dell'autrice di prova")
  process.exit(1)
}

const { db, close } = connect(env.DATABASE_URL)
const auth = createAuth(db, {
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: env.CORS_ORIGINS,
})
const { internalAdapter } = await auth.$context

if (await internalAdapter.findUserByEmail(AUTHOR.email)) {
  console.log(`seed già applicato: ${AUTHOR.email} esiste`)
} else {
  const { user } = await auth.api.signUpEmail({ body: { ...AUTHOR, password: access.password } })
  const write = writeArticles({ articles: articleRepository(db, announcePublication), clock: systemClock })
  for (const text of PUBLISHED) await write.publish(user.id, (await write.create(user.id, text)).id)
  await write.create(user.id, DRAFT)
  console.log(`seed applicato: si entra nel back office come ${AUTHOR.email}`)
}

await close()
