"use client";
import { Sparkles, ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert";
import { LoadingState } from "@/components/shared";
import ResultTable from "./result-table";
import ResultStats from "./result-stats";
import ResultAvailability from "./result-availability";
export default function ChatMessage({ message, onPage, onRetry, pending }) {
  const result = message.result,
    pagination = result?.pagination;
  return (
    <article className="space-y-3">
      <div className="ml-auto max-w-2xl rounded-xl bg-secondary px-4 py-3 text-sm text-secondary-foreground">
        <p className="type-caption mb-1 font-medium">You</p>
        <p className="whitespace-pre-wrap break-words">{message.prompt}</p>
      </div>
      <Card className="space-y-4 p-4 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Sparkles aria-hidden="true" className="size-4 text-primary" />
          Teamly Intelligence
        </div>
        {message.loading && (
          <LoadingState label="Checking your authorized workforce data..." />
        )}
        {message.error && (
          <Alert variant="destructive">
            <AlertTitle>
              {message.code === "AI_CANCELLED"
                ? "Request cancelled"
                : "Unable to answer"}
            </AlertTitle>
            <AlertDescription>{message.error}</AlertDescription>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              className="mt-3"
              onClick={() => onRetry(message.prompt)}
            >
              <RefreshCw aria-hidden="true" className="mr-2 size-4" />
              Try again
            </Button>
          </Alert>
        )}
        {result && (
          <>
            <div>
              <h3 className="type-section">{result.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {result.summary}
              </p>
              {result.context && (
                <p className="type-caption mt-2 text-muted-foreground">
                  {result.context.from
                    ? `${result.context.from} to ${result.context.to}`
                    : `Current data | ${result.context.year}`}{" "}
                  | {result.context.timeZone}
                </p>
              )}
            </div>
            <ResultStats stats={result.stats} />
            {result.type === "availability" ? (
              <ResultAvailability rows={result.rows} />
            ) : result.type === "table" ? (
              <ResultTable
                columns={result.columns}
                rows={result.rows}
                title={result.title}
              />
            ) : null}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                <span>
                  Page {pagination.currentPage} of {pagination.totalPages} |{" "}
                  {pagination.totalCount} results
                </span>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={pending || pagination.currentPage <= 1}
                    onClick={() =>
                      onPage(
                        message.id,
                        pagination.continuation,
                        pagination.currentPage - 1,
                      )
                    }
                  >
                    <ChevronLeft aria-hidden="true" className="mr-1 size-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={
                      pending ||
                      pagination.currentPage >=
                        Math.min(pagination.totalPages, pagination.maxPage)
                    }
                    onClick={() =>
                      onPage(
                        message.id,
                        pagination.continuation,
                        pagination.currentPage + 1,
                      )
                    }
                  >
                    Next
                    <ChevronRight aria-hidden="true" className="ml-1 size-4" />
                  </Button>
                </div>
              </div>
            )}
            {result.notes?.map((note) => (
              <p className="type-caption text-muted-foreground" key={note}>
                {note}
              </p>
            ))}
          </>
        )}
      </Card>
    </article>
  );
}
