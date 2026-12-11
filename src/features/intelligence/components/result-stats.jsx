"use client";
import { Card } from "@/components/ui/card";
export default function ResultStats({ stats }) {
  if (!stats?.length) return null;
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {stats.map((stat) => (
        <Card key={stat.label} variant="subtle" className="p-4">
          <dt className="type-caption text-muted-foreground">{stat.label}</dt>
          <dd className="mt-2 text-2xl font-medium tabular-nums">
            {new Intl.NumberFormat().format(stat.value)}
          </dd>
        </Card>
      ))}
    </dl>
  );
}
