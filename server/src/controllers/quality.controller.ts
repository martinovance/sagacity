import { Context } from "hono";
import z from "zod";
import { findCandidates, pickSources } from "../utils/retrieval";
import { answerOnce } from "../utils/answer";

const schema = z.object({ question: z.string().trim().min(1).max(2000) });

export const compare = async (c: Context) => {
  const { question } = schema.parse(await c.req.json());
  const candidates = await findCandidates(question);

  const [plain, reranked] = await Promise.all([
    pickSources(question, candidates, false),
    pickSources(question, candidates, true),
  ]);
  const [plainAnswer, rerankedAnswer] = await Promise.all([
    answerOnce(question, plain),
    answerOnce(question, reranked),
  ]);

  return c.json({
    withoutRerank: { answer: plainAnswer, sources: plain },
    withRerank: { answer: rerankedAnswer, sources: reranked },
  });
};
