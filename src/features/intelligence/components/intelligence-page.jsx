"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/authContext";
import { api } from "@/lib/api/client";
import { ErrorState, LoadingState } from "@/components/shared";
import { Card } from "@/components/ui/card";
import { canUseIntelligence } from "../lib/permissions.mjs";
import { useIntelligence } from "../hooks/use-intelligence";
import IntelligenceHeader from "./intelligence-header";
import ChatContainer from "./chat-container";
import ChatComposer from "./chat-composer";
function WorkspaceChat() {
  const [messages, setMessages] = useState([]),
    mutation = useIntelligence();
  async function ask(prompt) {
    if (mutation.isPending) return;
    const id = crypto.randomUUID();
    setMessages((previous) => [
      ...previous.slice(-9),
      { id, prompt, loading: true },
    ]);
    try {
      const result = await mutation.mutateAsync({ prompt });
      setMessages((previous) =>
        previous.map((message) =>
          message.id === id ? { ...message, result, loading: false } : message,
        ),
      );
    } catch (error) {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === id
            ? {
                ...message,
                loading: false,
                error: error.message,
                code: error.code,
              }
            : message,
        ),
      );
    } finally {
      mutation.reset();
    }
  }
  async function page(id, continuation, pageNumber) {
    if (mutation.isPending) return;
    try {
      const result = await mutation.mutateAsync({
        continuation,
        page: pageNumber,
      });
      setMessages((previous) =>
        previous.map((message) =>
          message.id === id ? { ...message, result, error: null } : message,
        ),
      );
    } catch (error) {
      setMessages((previous) =>
        previous.map((message) =>
          message.id === id
            ? { ...message, error: error.message, code: error.code }
            : message,
        ),
      );
    } finally {
      mutation.reset();
    }
  }
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <IntelligenceHeader
        hasMessages={messages.length > 0}
        pending={mutation.isPending}
        onClear={() => setMessages([])}
      />
      <ChatContainer
        messages={messages}
        onSubmit={ask}
        onPage={page}
        pending={mutation.isPending}
      />
      <ChatComposer
        pending={mutation.isPending}
        onSubmit={ask}
        onCancel={mutation.cancel}
      />
      <p className="type-caption text-muted-foreground">
        Chat stays in memory on this page and clears when you leave. Ask
        complete questions; earlier messages are not sent to Gemini.
      </p>
    </div>
  );
}
export default function IntelligencePage() {
  const { currentUser } = useAuth();
  const access = useQuery({
    queryKey: [
      "intelligence-access",
      currentUser?.id,
      currentUser?.organizationId,
    ],
    queryFn: ({ signal }) => api("me", { signal }),
    enabled: Boolean(currentUser),
    staleTime: 0,
    refetchInterval: 60000,
    retry: false,
  });
  if (access.isPending)
    return <LoadingState label="Checking Intelligence access..." />;
  if (access.error)
    return (
      <ErrorState message={access.error.message} onRetry={access.refetch} />
    );
  if (!canUseIntelligence(access.data))
    return (
      <Card className="space-y-3 p-6" role="alert">
        <h1 className="type-page">Access denied</h1>
        <p className="text-sm text-muted-foreground">
          Teamly Intelligence is available to Super Admin and HR / Manager
          accounts. Your personal leave, calendar and profile remain available
          through the workspace.
        </p>
      </Card>
    );
  return (
    <WorkspaceChat
      key={`${access.data.id}:${access.data.organizationId}:${access.data.role}`}
    />
  );
}
