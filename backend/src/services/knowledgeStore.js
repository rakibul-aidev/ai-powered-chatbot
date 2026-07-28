/**
 * Knowledge Store — lightweight Retrieval-Augmented Generation (RAG)
 * --------------------------------------------------------------------
 * Lets the admin add plain-text documents (FAQs, product docs, policies).
 * Documents are split into chunks and indexed with TF-IDF (term
 * frequency / inverse document frequency) — a sparse, keyword-based
 * retrieval method. No external embedding API or vector database is
 * required, which keeps this dependency-free and free to run.
 *
 * This is intentionally simple: good enough to find the 2-4 most
 * relevant chunks for a user's question and hand them to Claude as
 * context, which is the core of what RAG does. It is not a
 * production-grade semantic search system (no synonym handling, no
 * dense embeddings) — for larger knowledge bases you'd want to swap
 * this module for a real vector store.
 */

const STOPWORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "to", "of", "in", "on", "at", "for", "with", "by", "and", "or", "but",
  "if", "then", "so", "as", "it", "its", "this", "that", "these", "those",
  "i", "you", "he", "she", "we", "they", "do", "does", "did", "can",
  "will", "would", "should", "could", "not", "no", "yes", "what", "how",
  "when", "where", "why", "who", "which",
]);

let documents = []; // { id, title, addedAt }
let chunks = [];    // { id, docId, text, tokens: {term: count} }
let docfreq = {};   // term -> number of chunks containing it
let idCounter = 1;

/**
 * Very light suffix-stripping stemmer — just enough to match plurals and
 * common verb endings (returns/return, shipping/ship) without pulling in a
 * full stemming library. Not linguistically rigorous, but it materially
 * improves recall for a keyword-based retriever like this one.
 */
function stem(word) {
  if (word.length > 5 && word.endsWith("ies")) return word.slice(0, -3) + "y";
  if (word.length > 4 && word.endsWith("ing")) return word.slice(0, -3);
  if (word.length > 4 && word.endsWith("ed")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("es")) return word.slice(0, -2);
  if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

function tokenize(text) {
  return (text.toLowerCase().match(/[a-z0-9']+/g) || [])
    .filter((t) => t.length > 1 && !STOPWORDS.has(t))
    .map(stem);
}

function splitIntoChunks(text, maxChars = 600) {
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  for (const para of paragraphs) {
    if (para.length <= maxChars) {
      out.push(para);
      continue;
    }
    // paragraph too long — split on sentence boundaries into ~maxChars pieces
    const sentences = para.match(/[^.!?]+[.!?]+|\S+$/g) || [para];
    let buf = "";
    for (const s of sentences) {
      if ((buf + s).length > maxChars && buf) {
        out.push(buf.trim());
        buf = s;
      } else {
        buf += s;
      }
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out;
}

function termCounts(tokens) {
  const counts = {};
  for (const t of tokens) counts[t] = (counts[t] || 0) + 1;
  return counts;
}

/** Add a document to the knowledge base. Returns the stored doc record. */
export function addDocument(title, text) {
  const docId = idCounter++;
  documents.push({ id: docId, title: title || `Document ${docId}`, addedAt: new Date().toISOString() });

  const pieces = splitIntoChunks(text);
  for (const piece of pieces) {
    const tokens = tokenize(piece);
    if (!tokens.length) continue;
    const tokens_set = new Set(tokens);
    for (const t of tokens_set) docfreq[t] = (docfreq[t] || 0) + 1;
    chunks.push({ id: idCounter++, docId, text: piece, tokens: termCounts(tokens) });
  }

  return documents[documents.length - 1];
}

export function listDocuments() {
  return documents.map((d) => ({
    ...d,
    chunkCount: chunks.filter((c) => c.docId === d.id).length,
  }));
}

export function removeDocument(docId) {
  const before = chunks.length;
  const removedChunks = chunks.filter((c) => c.docId === docId);
  chunks = chunks.filter((c) => c.docId !== docId);
  documents = documents.filter((d) => d.id !== docId);
  // recompute document frequencies from scratch — simplest correct approach
  docfreq = {};
  for (const c of chunks) {
    for (const t of Object.keys(c.tokens)) docfreq[t] = (docfreq[t] || 0) + 1;
  }
  return { removed: before - chunks.length };
}

function cosineSim(queryCounts, chunkTokens, totalChunks) {
  let dot = 0, qNorm = 0, cNorm = 0;
  const idf = (term) => Math.log((totalChunks + 1) / ((docfreq[term] || 0) + 1)) + 1;

  for (const [term, qCount] of Object.entries(queryCounts)) {
    const qWeight = qCount * idf(term);
    qNorm += qWeight * qWeight;
    if (chunkTokens[term]) {
      const cWeight = chunkTokens[term] * idf(term);
      dot += qWeight * cWeight;
    }
  }
  for (const [term, cCount] of Object.entries(chunkTokens)) {
    const cWeight = cCount * idf(term);
    cNorm += cWeight * cWeight;
  }
  if (qNorm === 0 || cNorm === 0) return 0;
  return dot / (Math.sqrt(qNorm) * Math.sqrt(cNorm));
}

/**
 * Retrieve the top-k chunks most relevant to a query.
 * Returns [] if the knowledge base is empty or nothing scores above the floor.
 */
export function retrieve(query, k = 3, minScore = 0.05) {
  if (!chunks.length) return [];
  const queryCounts = termCounts(tokenize(query));
  if (!Object.keys(queryCounts).length) return [];

  const scored = chunks.map((c) => ({
    text: c.text,
    docId: c.docId,
    score: cosineSim(queryCounts, c.tokens, chunks.length),
  }));

  return scored
    .filter((s) => s.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

export function getStats() {
  return { documents: documents.length, chunks: chunks.length };
}
