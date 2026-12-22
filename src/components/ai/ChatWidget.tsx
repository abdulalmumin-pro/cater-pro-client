"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { sendAssistantMessage, type AssistantChatTurn } from "@/lib/ai";
import { getApiErrorMessage } from "@/lib/data";
import { cn } from "@/lib/utils";

type ChatRole = "user" | "assistant";

interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

interface ChatError {
  message: string;
  text: string;
  history: AssistantChatTurn[];
}

const WELCOME_ID = "caterpro-assistant-welcome";

const STARTER_PROMPTS = [
  "Plan a birthday party for 80 guests",
  "I have a 40,000 BDT budget — what packages fit?",
  "What's included in a wedding package?",
  "How do booking and payment work?",
];

const WELCOME_MESSAGE =
  "Hi! I'm the **CaterPro Assistant**. Tell me your event type, guest count, and budget, and I'll help you plan the menu and choose a package.";

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toHistory(messages: ChatMessage[]): AssistantChatTurn[] {
  return messages
    .filter((message) => message.id !== WELCOME_ID)
    .map(({ role, content }) => ({ role, content }));
}

interface AssistantMarkdownProps {
  content: string;
  onNavigate: () => void;
}

function AssistantMarkdown({ content, onNavigate }: AssistantMarkdownProps) {
  return (
    <div className="min-w-0 break-words">
      <Markdown
        remarkPlugins={[remarkGfm]}
        components={{
          p: ({ children }) => (
            <p className="mb-2 leading-relaxed last:mb-0">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-2 list-disc space-y-1 pl-4 last:mb-0">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2 list-decimal space-y-1 pl-4 last:mb-0">
              {children}
            </ol>
          ),
          li: ({ children }) => (
            <li className="pl-0.5 [&>p]:mb-0">{children}</li>
          ),
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">
              {children}
            </strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          a: ({ href, children }) => {
            const className =
              "font-medium text-primary underline underline-offset-2 hover:text-primary-hover";
            if (href && href.startsWith("/")) {
              return (
                <Link href={href} className={className} onClick={onNavigate}>
                  {children}
                </Link>
              );
            }
            return (
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className={className}
              >
                {children}
              </a>
            );
          },
          code: ({ className, children }) => (
            <code
              className={cn(
                "font-mono",
                className
                  ? "block"
                  : "rounded bg-muted px-1 py-0.5 text-[0.8125rem] text-foreground",
              )}
            >
              {children}
            </code>
          ),
          pre: ({ children }) => (
            <pre className="mb-2 overflow-x-auto rounded-lg bg-foreground/95 p-3 text-xs text-background last:mb-0 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit">
              {children}
            </pre>
          ),
          h1: ({ children }) => (
            <h3 className="mb-1.5 font-heading text-base font-semibold text-foreground">
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h4 className="mb-1.5 font-heading text-sm font-semibold text-foreground">
              {children}
            </h4>
          ),
          h3: ({ children }) => (
            <h5 className="mb-1 font-semibold text-foreground">{children}</h5>
          ),
          blockquote: ({ children }) => (
            <blockquote className="mb-2 border-l-2 border-primary/30 pl-3 italic text-muted-foreground last:mb-0">
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-3 border-border" />,
          table: ({ children }) => (
            <div className="relative mb-2 overflow-x-auto last:mb-0">
              <table className="w-full border-collapse text-left text-xs">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-border bg-muted/60 px-2 py-1 font-semibold text-foreground">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-border px-2 py-1 align-top">
              {children}
            </td>
          ),
          input: ({ checked, ...props }) => (
            <input
              type="checkbox"
              checked={checked}
              readOnly
              className="mr-1.5 align-middle accent-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              {...props}
            />
          ),
        }}
      >
        {content}
      </Markdown>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div
      role="status"
      aria-label="CaterPro Assistant is typing"
      className="flex justify-start"
    >
      <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-background px-3.5 py-2.5">
        <span className="flex items-center gap-1" aria-hidden="true">
          <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s] motion-reduce:animate-none" />
          <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s] motion-reduce:animate-none" />
          <span className="size-1.5 animate-bounce rounded-full bg-primary motion-reduce:animate-none" />
        </span>
        <span className="text-xs text-muted-foreground">
          CaterPro Assistant is typing…
        </span>
      </div>
    </div>
  );
}

interface ErrorNoticeProps {
  message: string;
  onRetry: () => void;
}

function ErrorNotice({ message, onRetry }: ErrorNoticeProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-destructive/25 bg-destructive/5 p-3"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle
          className="mt-0.5 size-4 shrink-0 text-destructive"
          aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            I couldn&apos;t answer that.
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            {message}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={onRetry}
          >
            <RotateCcw aria-hidden="true" />
            Try again
          </Button>
        </div>
      </div>
    </div>
  );
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<ChatError | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: WELCOME_ID,
      role: "assistant",
      content: WELCOME_MESSAGE,
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const node = listRef.current;
    if (!node) return;

    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)")
      .matches
      ? "auto"
      : "smooth";

    node.scrollTo({ top: node.scrollHeight, behavior });
  }, [messages, loading, error, open]);

  async function requestReply(text: string, history: AssistantChatTurn[]) {
    sendingRef.current = true;
    setLoading(true);
    setError(null);

    try {
      const reply = await sendAssistantMessage({ message: text, history });
      setMessages((current) => [
        ...current,
        {
          id: makeId("assistant"),
          role: "assistant",
          content: reply,
        },
      ]);
    } catch (requestError) {
      const message = getApiErrorMessage(
        requestError,
        "I couldn't reach the CaterPro Assistant. Please check your connection and try again.",
      );
      setError({
        message,
        text,
        history,
      });
      toast.error("CaterPro Assistant couldn't reply", {
        id: "ai-chat-error",
        description: message,
      });
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  }

  function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || sendingRef.current) return;

    const history = toHistory(messages);

    setMessages((current) => [
      ...current,
      {
        id: makeId("user"),
        role: "user",
        content: text,
      },
    ]);
    setInput("");
    setError(null);
    void requestReply(text, history);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    sendMessage(input);
  }

  function retryLastMessage() {
    if (!error || sendingRef.current) return;
    void requestReply(error.text, error.history);
  }

  const hasUserMessages = messages.some((message) => message.role === "user");

  return (
    <div className="pointer-events-none fixed right-4 bottom-4 left-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6 sm:left-auto">
      {open && (
        <section
          id="caterpro-chat-panel"
          role="dialog"
          aria-label="CaterPro Assistant"
          aria-busy={loading}
          className="pointer-events-auto flex max-h-[min(38rem,calc(100dvh-7rem))] w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg animate-in fade-in-0 slide-in-from-bottom-2 duration-200 sm:w-[24rem]"
        >
          <header className="flex items-center justify-between gap-3 border-b border-border bg-primary px-4 py-3 text-primary-foreground">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-foreground/15">
                <Bot className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-base font-semibold">
                  CaterPro Assistant
                </p>
                <p className="truncate text-xs text-primary-foreground/80">
                  Menus, budgets &amp; booking help
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close CaterPro Assistant"
              onClick={() => setOpen(false)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-primary-foreground transition-colors hover:bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            aria-atomic="false"
            className="flex-1 space-y-3 overflow-y-auto px-4 py-4"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={cn(
                  "flex",
                  message.role === "user" ? "justify-end" : "justify-start",
                )}
              >
                <div
                  className={cn(
                    "min-w-0 max-w-[86%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    message.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm border border-border bg-background text-foreground",
                  )}
                >
                  {message.role === "assistant" ? (
                    <AssistantMarkdown
                      content={message.content}
                      onNavigate={() => setOpen(false)}
                    />
                  ) : (
                    <p className="break-words whitespace-pre-wrap">
                      {message.content}
                    </p>
                  )}
                </div>
              </div>
            ))}

            {loading && <TypingIndicator />}

            {error && !loading && (
              <ErrorNotice
                message={error.message}
                onRetry={retryLastMessage}
              />
            )}

            {!hasUserMessages && !loading && (
              <div className="space-y-2 pt-1">
                <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  Try asking
                </p>
                <div className="flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:outline-none"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-background/60 p-3"
          >
            <label htmlFor="caterpro-chat-input" className="sr-only">
              Ask CaterPro Assistant
            </label>
            <input
              id="caterpro-chat-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={
                loading
                  ? "CaterPro Assistant is replying…"
                  : "Ask about menus, budgets, or bookings…"
              }
              autoComplete="off"
              maxLength={2000}
              className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 sm:text-sm"
            />
            <Button
              type="submit"
              size="icon"
              aria-label="Send message"
              disabled={loading || !input.trim()}
            >
              <Send aria-hidden="true" />
            </Button>
          </form>
        </section>
      )}

      <button
        type="button"
        aria-label={
          open ? "Close CaterPro Assistant" : "Open CaterPro Assistant"
        }
        aria-expanded={open}
        aria-controls="caterpro-chat-panel"
        onClick={() => setOpen((current) => !current)}
        className="group pointer-events-auto flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-primary-hover focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
      >
        {open ? (
          <X className="size-6" aria-hidden="true" />
        ) : (
          <span className="relative flex items-center justify-center">
            <MessageCircle className="size-6" aria-hidden="true" />
            <Sparkles
              className="absolute -top-1 -right-1.5 size-3.5 text-accent"
              aria-hidden="true"
            />
          </span>
        )}
      </button>
    </div>
  );
}
