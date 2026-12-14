import { fetchMock } from '@test/fetch'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

afterEach(cleanup)

// Better Auth legge fetch una volta sola, quando nasce il client (customFetchImpl in
// better-auth/dist/client/config.mjs): il finto deve esserci prima che le rotte si carichino.
vi.stubGlobal('fetch', fetchMock)
afterEach(() => {
  fetchMock.mockReset()
})
