"use client";
import { useState } from "react";
import { Send, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { INTELLIGENCE } from "../constants.mjs";
export default function ChatComposer({ onSubmit, pending, onCancel }) {
  const [prompt, setPrompt] = useState("");
  function submit(event) {
    event.preventDefault();
    if (prompt.trim().length < 3 || pending) return;
    onSubmit(prompt.trim());
    setPrompt("");
  }
  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border bg-card p-4">
      <label htmlFor="intelligence-question" className="text-sm font-medium">
        Your workforce question
      </label>
      <Textarea
        id="intelligence-question"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        maxLength={INTELLIGENCE.promptLimit}
        rows={3}
        disabled={pending}
        placeholder="Who is on leave today?"
        aria-describedby="intelligence-privacy"
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="type-caption text-muted-foreground">
          {prompt.length}/{INTELLIGENCE.promptLimit} characters | Ctrl/Cmd +
          Enter to send
        </p>
        {pending ? (
          <Button type="button" variant="outline" onClick={onCancel}>
            <Square aria-hidden="true" className="mr-2 size-4" />
            Cancel
          </Button>
        ) : (
          <Button disabled={prompt.trim().length < 3}>
            <Send aria-hidden="true" className="mr-2 size-4" />
            Ask Intelligence
          </Button>
        )}
      </div>
      <p
        id="intelligence-privacy"
        className="type-caption text-muted-foreground"
      >
        Only supported question terms and temporary entity references are sent
        to Gemini. Do not enter credentials, contact details, medical
        information or private leave reasons. Sanitization does not guarantee
        anonymity.
      </p>
    </form>
  );
}
