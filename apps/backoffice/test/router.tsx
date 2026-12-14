import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'

import { type Session, sessionQuery } from '@/lib/auth'
import { createQueryClient } from '@/lib/query'
import { routeTree } from '@/routeTree.gen'

export function renderRoute(path: string, session?: Session | null) {
  const queryClient = createQueryClient()
  // Il secondo tentativo parte dopo un secondo, oltre il tempo che findBy concede.
  queryClient.setDefaultOptions({ queries: { ...queryClient.getDefaultOptions().queries, retry: false } })
  if (session !== undefined) queryClient.setQueryData(sessionQuery.queryKey, session)
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}
