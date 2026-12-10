"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools"; // dev only
import { useState } from "react";

export function ReactQueryClientProvider({ children }) {
  const [queryClient] = useState(() => new QueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {process.env.NODE_ENV === "development" && (
        <ReactQueryDevtools
          initialIsOpen={
            process.env.NEXT_PUBLIC_REACT_QUERY_DEVTOOLS_INITIAL_OPEN === "true"
          }
        />
      )}
    </QueryClientProvider>
  );
}
