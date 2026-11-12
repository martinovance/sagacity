import { Context } from "hono";
import { streamSSE } from "hono/streaming";
import z from "zod";
import { ChatStreamEvent } from "../types";
import { findCandidates, pickSources } from "../utils/retrieval";
import { streamAnswer } from "../utils/answer";

const schema = z.object({
  question: z.string().trim().min(1).max(2000),
  conversationId: z.string().optional(),
  useRerank: z.boolean().default(true),
});

export const streamChat = async (c: Context) => {
  const { question, useRerank } = schema.parse(await c.req.json());

  return streamSSE(c, async (stream) => {
    let aborted = false;
    stream.onAbort(() => {
      aborted = true;
    });
    const send = (event: ChatStreamEvent) =>
      stream.writeSSE({ data: JSON.stringify(event) });

    try {
      const candidates = await findCandidates(question);
      const sources = await pickSources(question, candidates, useRerank);
      await send({ type: "sources", sources });

      for await (const text of streamAnswer(question, sources)) {
        if (aborted) break;
        await send({ type: "token", text });
      }
      await send({ type: "done" });
    } catch (error) {
      console.log("Chat failed:", error);
      await send({
        type: "error",
        message: "Could not generate an answer. Please try again.",
      });
    }
  });
};
