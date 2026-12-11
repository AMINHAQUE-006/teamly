"use client";
import { AvailabilityProgress, EmptyState } from "@/components/shared";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
export default function ResultAvailability({ rows }) {
  if (!rows.length)
    return (
      <EmptyState
        title="No matching availability"
        description="Choose another date range or department."
      />
    );
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {rows.map((row, index) => (
        <Card key={index} className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-medium">{row.department}</h4>
            {row.date && (
              <span className="type-caption text-muted-foreground">
                {row.date}
              </span>
            )}
          </div>
          {row.nonWorking ? (
            <Badge variant="secondary">Non-working day</Badge>
          ) : (
            <AvailabilityProgress
              label={row.date ? "Available workforce" : "Available worker-days"}
              available={row.available}
              total={row.working}
              minimum={row.minimum || 0}
            />
          )}
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">
                {row.date ? "On leave" : "Leave worker-days"}
              </dt>
              <dd>{row.onLeave}</dd>
            </div>
            {row.pending !== undefined && (
              <div>
                <dt className="text-muted-foreground">Pending requests</dt>
                <dd>{row.pending}</dd>
              </div>
            )}
            {row.minimum !== undefined && (
              <div>
                <dt className="text-muted-foreground">Minimum staffing</dt>
                <dd>{row.minimum}</dd>
              </div>
            )}
            {row.coverage !== undefined && (
              <div>
                <dt className="text-muted-foreground">Coverage</dt>
                <dd>
                  {row.coverage === null
                    ? "Non-working period"
                    : `${row.coverage}%`}
                </dd>
              </div>
            )}
          </dl>
          {(row.conflict || row.conflicts > 0) && (
            <Badge variant="warning">
              {row.conflicts !== undefined
                ? `${row.conflicts} conflict days`
                : "Staffing conflict"}
            </Badge>
          )}
          {row.holidays && (
            <p className="type-caption text-muted-foreground">
              Holidays: {row.holidays}
            </p>
          )}
        </Card>
      ))}
    </div>
  );
}
