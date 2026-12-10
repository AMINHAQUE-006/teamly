"use client";

import { Skeleton } from "@/components/ui/skeleton";

export default function UserDashboardLoader() {
  return (
    <main className="container px-4 py-12 pb-36 w-full space-y-8">
      <section className="space-y-3">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-5 w-80 max-w-full" />
        <div className="flex gap-3 pt-3">
          <Skeleton className="h-10 w-36" />
          <Skeleton className="h-10 w-32" />
        </div>
      </section>
      <Skeleton className="h-52 w-full max-w-xl rounded-xl" />
    </main>
  );
}
