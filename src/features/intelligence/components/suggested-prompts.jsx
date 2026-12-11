"use client";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SUGGESTED_PROMPTS } from "../constants.mjs";
export default function SuggestedPrompts({ onSelect, disabled }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2" aria-label="Suggested questions">
      {SUGGESTED_PROMPTS.map((prompt) => (
        <Button
          key={prompt}
          variant="outline"
          disabled={disabled}
          className="h-auto justify-between gap-3 whitespace-normal py-3 text-left font-normal"
          onClick={() => onSelect(prompt)}
        >
          {prompt}
          <ArrowUpRight
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
        </Button>
      ))}
    </div>
  );
}
