import { searchChunks } from "../db/chunk";
import { Source } from "../types";
import { embedTexts, rerank } from "./cohere";

// Vector search for the closest chunks
export async function findCandidates(
  question: string,
  limit = 20,
): Promise<Source[]> {
  const [vector] = await embedTexts([question], "search_query");
  if (!vector) return [];
  const hits = await searchChunks(vector, limit);
  return hits.map((h) => ({
    id: h.id,
    documentId: h.document_id,
    documentName: h.document_name,
    page: h.page ?? undefined,
    passage: h.content,
    relevance: Number(h.similarity),
  }));
}

// keep the few, optionally reordered by Cohere Rerank
export async function pickSources(
  question: string,
  candidates: Source[],
  useRerank: boolean,
  topN = 5,
): Promise<Source[]> {
  if (candidates.length === 0) return [];
  if (!useRerank) return candidates.slice(0, topN);
  const ranked = await rerank(
    question,
    candidates.map((c) => c.passage),
    topN,
  );
  return ranked.map((r) => ({ ...candidates[r.index]!, relevance: r.score }));
}
