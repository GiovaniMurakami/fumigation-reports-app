import { QueryClient } from "@tanstack/react-query";

/** Creates the app QueryClient (exported as a factory so tests get isolated caches). */
export function createQueryClient(overrides = {}) {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: true,
        retry: 1,
        ...overrides.queries,
      },
      mutations: {
        retry: 0,
        ...overrides.mutations,
      },
    },
  });
}

export const queryClient = createQueryClient();
