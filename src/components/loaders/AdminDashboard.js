"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function AdminDashboardLoader() {
  return (
    <main className="container px-4 py-12 w-full space-y-8">
      <section className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-80 max-w-full" />
      </section>
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-36 w-full rounded-xl" />
        ))}
      </section>
    </main>
  );
}
