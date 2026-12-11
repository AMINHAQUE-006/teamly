"use client";
import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { Sparkles } from "lucide-react";
import SuggestedPrompts from "./suggested-prompts";
import ChatMessage from "./chat-message";
export default function ChatContainer({ messages, onSubmit, onPage, pending }) {
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "instant", block: "nearest" });
  }, [messages.length]);
  return (
    <section
      className="space-y-5"
      aria-label="Intelligence conversation"
      aria-live="polite"
      aria-relevant="additions text"
    >
      {messages.length ? (
        messages.map((message) => (
          <ChatMessage
            key={message.id}
            message={message}
            onPage={onPage}
            onRetry={onSubmit}
            pending={pending}
          />
        ))
      ) : (
        <Card className="space-y-6 p-5 sm:p-8">
          <div className="space-y-3">
            <div className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
              <Sparkles aria-hidden="true" className="size-6" />
            </div>
            <h2 className="type-section">A clearer view of your workforce</h2>
            <p className="max-w-prose text-sm text-muted-foreground">
              Explore people, leave, holidays and staffing with a focused
              question. Your existing access rules apply to every result.
            </p>
          </div>
          <SuggestedPrompts onSelect={onSubmit} disabled={pending} />
        </Card>
      )}
      <div ref={end} />
    </section>
  );
}
