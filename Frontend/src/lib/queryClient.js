import { QueryClient } from '@tanstack/react-query';

// Server errors (4xx/5xx) are shown to the user as they are; only network failures are retried once.
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        refetchOnWindowFocus: false,
        retry: (count, error) => !error?.response && count < 1,
      },
    },
  });
