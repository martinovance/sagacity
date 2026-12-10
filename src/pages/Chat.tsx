import Composer from "@/components/chat/Composer";
import MessageList from "@/components/chat/MessageList";
import SourcesPanel from "@/components/chat/SourcesPanel";
import { ROUTES } from "@/constants";
import { useChatStream } from "@/hooks/useChatSteam";
import { useDocuments } from "@/hooks/useDocuments";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

const SUGGESTIONS = [
  "What are the key dates and deadlines",
  "Simmarise the main requirements",
  "Which documents mention fees or costs",
];

export default function Chat() {
  const { messages, isStreaming, send, stop } = useChatStream({
    useRerank: true,
  });
  const { data: documents } = useDocuments();
  const [activeMessageId, setActiveMessageId] = useState<string>();
  const [activeSourceId, setActiveSourceId] = useState<string>();
  const endRef = useRef<HTMLDivElement>(null);

  const readyCount = documents?.filter((d) => d.status === "ready").length ?? 0;
  const isEmpty = messages.length === 0;

  const lastAnswer = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");
  const shown = messages.find((m) => m.id === activeMessageId) ?? lastAnswer;
  const sources = shown?.sources ?? [];

  const handleCitation = (messageId: string, index: number) => {
    setActiveMessageId(messageId);
    const source = messages.find((m) => m.id === messageId)?.sources?.[
      index - 1
    ];
    if (source) setActiveSourceId(source.id);
  };

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  const panel = (
    <SourcesPanel
      sources={sources}
      activeId={activeSourceId}
      onSelect={setActiveSourceId}
    />
  );

  return (
    <div className="flex h-full">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b px-4 py-3.5 sm:px-7">
          <h1 className="font-semibold">New Conversation</h1>
        </header>

        {isEmpty ? (
          <div className="custom-scrollbar flex flex-1 flex-col items-center justify-center gap-8 overflow-y-auto px-4 py-10">
            <div className="text-center">
              <h2 className="font-answer text-3xl font-semibold sm:text-4xl">
                What would you like to know?
              </h2>
              <p className="mt-2 text-muted-foreground">
                {readyCount > 0 ? (
                  `Ask anhthing across your ${readyCount} indexed document${readyCount === 1 ? "" : "s"}`
                ) : (
                  <>
                    Add a document in the{" "}
                    <Link
                      to={ROUTES.library}
                      className="text-primary underline"
                    >
                      Library
                    </Link>{" "}
                    to get started
                  </>
                )}
              </p>
            </div>

            <div className="w-full max-w-2xl">
              <Composer isStreaming={isStreaming} onSend={send} onStop={stop} />
            </div>

            {readyCount > 0 && (
              <div className="flex max-w-2xl flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="rounded-full border bg-card px-3.5 py-1.5 text-sm text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="custom-scrollbar flex-1 overflow-y-auto">
              {/* // Message list */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-4 sm:p-7">
                <MessageList
                  messages={messages}
                  onCitationClick={handleCitation}
                />
                <div ref={endRef} />
              </div>
            </div>
            {/* Composer (input field) */}
            <div className="p-4 sm:px-7 sm:pb-6">
              <Composer isStreaming={isStreaming} onSend={send} onStop={stop} />
            </div>
          </>
        )}
      </section>

      {sources.length > 0 && (
        <aside className="hidden w-85 shrink-0 overflow-y-auto custom-scrollbar border-l p-5 overflow-x-hidden xl:block">
          {panel}
        </aside>
      )}
    </div>
  );
}
