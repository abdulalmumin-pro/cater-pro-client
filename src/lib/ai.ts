import { api } from "@/lib/api";
import { extractApiRecord } from "@/lib/data";

export type AssistantChatRole = "user" | "assistant";

export interface AssistantChatTurn {
  role: AssistantChatRole;
  content: string;
}

interface SendAssistantMessageInput {
  message: string;
  history?: AssistantChatTurn[];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }
  return value as Record<string, unknown>;
}

function extractText(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  const record = asRecord(value);
  if (!record) return null;

  for (const key of [
    "content",
    "text",
    "reply",
    "message",
    "answer",
    "response",
  ]) {
    const text = extractText(record[key]);
    if (text) return text;
  }

  return null;
}

export function normalizeAssistantReply(payload: unknown): string | null {
  if (typeof payload === "string") {
    return payload.trim() || null;
  }

  const record = extractApiRecord(payload);
  if (!record) return null;

  for (const key of [
    "reply",
    "message",
    "content",
    "answer",
    "response",
    "text",
    "data",
  ]) {
    const text = extractText(record[key]);
    if (text) return text;
  }

  const choices = record.choices;
  if (Array.isArray(choices) && choices.length > 0) {
    const text = extractText(choices[0]);
    if (text) return text;
  }

  return null;
}

const MAX_MESSAGES = 50;
const MAX_CONTENT_LENGTH = 4000;

function sanitizeTurn(turn: AssistantChatTurn): AssistantChatTurn | null {
  const content = turn.content.trim().slice(0, MAX_CONTENT_LENGTH);
  if (!content) return null;
  return {
    role: turn.role === "assistant" ? "assistant" : "user",
    content,
  };
}

export async function sendAssistantMessage({
  message,
  history = [],
}: SendAssistantMessageInput): Promise<string> {
  const trimmedMessage = message.trim().slice(0, MAX_CONTENT_LENGTH);
  if (!trimmedMessage) {
    throw new Error("Enter a message to ask the CaterPro Assistant.");
  }

  const priorTurns = history
    .map(sanitizeTurn)
    .filter((turn): turn is AssistantChatTurn => turn !== null)
    .slice(-(MAX_MESSAGES - 1));

  const payload = await api.post<unknown>(
    "/ai/chat",
    {
      messages: [...priorTurns, { role: "user", content: trimmedMessage }],
    },
    { cache: "no-store" },
  );
  const reply = normalizeAssistantReply(payload);

  if (!reply) {
    throw new Error(
      "The CaterPro Assistant returned an empty response. Please try again.",
    );
  }

  return reply;
}
