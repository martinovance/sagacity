import { env } from "../config/env";
import { Source } from "../types";
import { cohere } from "./cohere";

const SYSTEM =
  "You answer questions using only the numbered sources provided. " +
  "Cite sources inline with their number in square brackets, like [1], right after the claim they support. " +
  "If the sources do not contain the answer, say you could not find it in the documents. Keep answers concise.";

function buildMessages(question: string, sources: Source[]) {
  const context = sources
    .map(
      (s, i) =>
        `[${i + 1}] ${s.documentName}${s.page ? `, ${s.page}` : ""}\n${s.passage}`,
    )
    .join("\n\n");
  return [
    { role: "system" as const, content: SYSTEM },
    {
      role: "user" as const,
      content: `Sources:\n\n${context || "(none found)"}\n\nQuestion: ${question}`,
    },
  ];
}

export async function* streamAnswer(
  question: string,
  sources: Source[],
): AsyncGenerator<string> {
  const stream = await cohere.chatStream({
    model: env.COHERE_CHAT_MODEL,
    messages: buildMessages(question, sources),
  });
  for await (const event of stream) {
    if (event.type === "content-delta") {
      const text = event.delta?.message?.content?.text;
      if (text) yield text;
    }
  }
}

export async function answerOnce(
  question: string,
  sources: Source[],
): Promise<string> {
  const res = await cohere.chat({
    model: env.COHERE_CHAT_MODEL,
    messages: buildMessages(question, sources),
  });
  return (res.message.content ?? [])
    .map((c) => (c.type === "text" ? c.text : ""))
    .join("");
}
