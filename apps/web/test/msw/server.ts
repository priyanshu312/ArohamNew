import { setupServer } from 'msw/node'

// One fake backend for all unit tests. Each test adds the handlers it needs:
//   server.use(http.get('*/api/addresses', () => HttpResponse.json([...])))
// Any request without a handler fails the test (see setup.ts), so a hook can
// never quietly reach the real backend or Supabase.
export const server = setupServer()
