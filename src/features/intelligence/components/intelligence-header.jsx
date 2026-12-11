"use client";
import { Sparkles, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
export default function IntelligenceHeader({ onClear, hasMessages, pending }) {
  return (
    <PageHeader
      eyebrow="Workforce insights"
      title="Teamly Intelligence"
      description="Ask a workforce question. Get a clear answer from your authorized Teamly data."
    >
      <Badge variant="secondary">
        <Sparkles aria-hidden="true" className="mr-1.5 size-3.5" />
        Read-only assistant
      </Badge>
      {hasMessages && (
        <Button
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={onClear}
        >
          <Trash2 aria-hidden="true" className="mr-2 size-4" />
          Clear chat
        </Button>
      )}
    </PageHeader>
  );
}
