/**
 * LLM Service
 * -----------
 * Multi-provider wrapper: routes to Anthropic Claude or OpenAI GPT depending
 * on the configured model name. Supports both streaming and non-streaming.
 * Reads config from configStore so prompt/model changes apply live.
 */

import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { getConfig } from "./configStore.js";

const anthropicClient = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
const openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/** Models that route to OpenAI instead of Anthropic. */
const OPENAI_MODELS = new Set(["gpt-4", "gpt-4o", "gpt-4o-mini", "gpt-4-turbo"]);

function isOpenAiModel(model) {
  return OPENAI_MODELS.has(model) || model?.startsWith("gpt-");
}

/**
 * Build the effective system prompt, optionally augmented with retrieved
 * knowledge-base context (RAG). `retrievedChunks` is the array returned by
 * knowledgeStore.retrieve() — each item has { text, score }.
 */
function buildSystemPrompt(basePrompt, retrievedChunks) {
  if (!retrievedChunks || !retrievedChunks.length) return basePrompt;
  const context = retrievedChunks
    .map((c, i) => `[${i + 1}] ${c.text}`)
    .join("\n\n");
  return (
    `${basePrompt}\n\n` +
    `You have been given the following excerpts from the business's own documents/FAQs. ` +
    `Use them to answer the user's question when relevant. If the excerpts don't contain ` +
    `the answer, say you don't have that information rather than guessing.\n\n` +
    `--- Retrieved context ---\n${context}\n--- End retrieved context ---`
  );
}

/**
 * Stream a chat response to an Express `res` object using Server-Sent Events.
 * @param {Array} messages - [{role, content}] conversation history
 * @param {import('express').Response} res
 * @param {Array} [retrievedChunks] - optional RAG context from knowledgeStore.retrieve()
 */
export async function streamChat(messages, res, retrievedChunks) {
  const config = getConfig();
  const system = buildSystemPrompt(config.systemPrompt, retrievedChunks);

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event, data) =>
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  try {
    if (isOpenAiModel(config.model)) {
      await streamOpenAi(config, system, messages, send);
    } else {
      await streamAnthropic(config, system, messages, send);
    }
  } catch (err) {
    send("error", { message: err.message });
  } finally {
    res.end();
  }
}

async function streamAnthropic(config, system, messages, send) {
  const stream = await anthropicClient.messages.stream({
    model: config.model,
    max_tokens: config.maxTokens,
    system,
    messages,
  });

  for await (const chunk of stream) {
    if (chunk.type === "content_block_delta" && chunk.delta?.type === "text_delta") {
      send("delta", { text: chunk.delta.text });
    }
  }

  const final = await stream.finalMessage();
  send("done", {
    inputTokens: final.usage.input_tokens,
    outputTokens: final.usage.output_tokens,
  });
}

async function streamOpenAi(config, system, messages, send) {
  const stream = await openaiClient.chat.completions.create({
    model: config.model,
    max_tokens: config.maxTokens,
    stream: true,
    stream_options: { include_usage: true },
    messages: [{ role: "system", content: system }, ...messages],
  });

  let usage = null;
  for await (const chunk of stream) {
    const text = chunk.choices?.[0]?.delta?.content;
    if (text) send("delta", { text });
    if (chunk.usage) usage = chunk.usage;
  }

  send("done", {
    inputTokens: usage?.prompt_tokens ?? 0,
    outputTokens: usage?.completion_tokens ?? 0,
  });
}

/**
 * Non-streaming chat — returns full response text.
 */
export async function chat(messages) {
  const config = getConfig();

  if (isOpenAiModel(config.model)) {
    const response = await openaiClient.chat.completions.create({
      model: config.model,
      max_tokens: config.maxTokens,
      messages: [{ role: "system", content: config.systemPrompt }, ...messages],
    });
    return response.choices[0].message.content;
  }

  const response = await anthropicClient.messages.create({
    model: config.model,
    max_tokens: config.maxTokens,
    system: config.systemPrompt,
    messages,
  });
  return response.content[0].text;
}
