/**
 * LLM Service
 * -----------
 * Wraps the Anthropic SDK. Supports both streaming and non-streaming.
 * Reads config from configStore so prompt/model changes apply live.
 */

import Anthropic from "@anthropic-ai/sdk";
import { getConfig } from "./configStore.js";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

/**
 * Stream a chat response to an Express `res` object using Server-Sent Events.
 * @param {Array} messages - [{role, content}] conversation history
 * @param {import('express').Response} res
 */
export async function streamChat(messages, res) {
  const config = getConfig();

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  const send = (event, data) =>
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

  try {
    const stream = await client.messages.stream({
      model: config.model,
      max_tokens: config.maxTokens,
      system: config.systemPrompt,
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
  } catch (err) {
    send("error", { message: err.message });
  } finally {
    res.end();
  }
}

/**
 * Non-streaming chat — returns full response text.
 */
export async function chat(messages) {
  const config = getConfig();
  const response = await client.messages.create({
    model: config.model,
    max_tokens: config.maxTokens,
    system: config.systemPrompt,
    messages,
  });
  return response.content[0].text;
}
