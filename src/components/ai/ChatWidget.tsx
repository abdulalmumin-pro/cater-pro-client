"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/shared/Spinner";
import { api } from "@/lib/api";
import { extractApiList } from "@/lib/data";
import { normalizePackage } from "@/lib/normalizers";
import { cn } from "@/lib/utils";

interface ChatLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  content: string;
  links?: ChatLink[];
}

const quickPrompts = [
  "Find wedding packages",
  "How does payment work?",
  "How do I book an event?",
];

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "can",
  "catering",
  "cater",
  "do",
  "event",
  "events",
  "find",
  "for",
  "from",
  "get",
  "give",
  "help",
  "i",
  "in",
  "is",
  "it",
  "me",
  "my",
  "need",
  "of",
  "on",
  "or",
  "package",
  "packages",
  "please",
  "recommend",
  "show",
  "some",
  "the",
  "to",
  "want",
  "with",
  "you",
  "your",
]);

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function extractSearchKeywords(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1 && !STOP_WORDS.has(word))
    .slice(0, 4);
}

async function buildReply(text: string): Promise<Omit<ChatMessage, "id" | "role">> {
  const normalized = text.toLowerCase();

  if (
    normalized.includes("pay") ||
    normalized.includes("payment") ||
    normalized.includes("advance") ||
    normalized.includes("refund") ||
    normalized.includes("price")
  ) {
    return {
      content:
        "CaterPro uses full payment only after a booking is marked Completed. There are no advances or partial payments. The estimated total is price per person × guest count, and the server confirms the final amount.",
      links: [
        { label: "Browse packages", href: "/packages" },
        { label: "Go to dashboard", href: "/dashboard" },
      ],
    };
  }

  if (
    normalized.includes("book") ||
    normalized.includes("reschedul") ||
    normalized.includes("cancel")
  ) {
    return {
      content:
        "Open any package page, choose Book this package, and share your event type, date, venue, and guest count. Customers can cancel only while a booking is still Pending; after that the manager manages the event status.",
      links: [
        { label: "Browse packages", href: "/packages" },
        { label: "My bookings", href: "/dashboard" },
      ],
    };
  }

  if (
    normalized.includes("contact") ||
    normalized.includes("support") ||
    normalized.includes("call") ||
    normalized.includes("email")
  ) {
    return {
      content:
        "You can reach the CaterPro team by email at hello@caterpro.com, by phone at +880 1700-000000, or through the contact page.",
      links: [{ label: "Contact CaterPro", href: "/contact" }],
    };
  }

  if (
    normalized.includes("hi") &&
    normalized.split(/\s+/).length <= 2
  ) {
    return {
      content:
        "Hello! I can help you find packages, explain booking steps, or answer questions about payments. What are you planning?",
      links: [{ label: "Browse all packages", href: "/packages" }],
    };
  }

  const keywords = extractSearchKeywords(text);
  const searchTerm = keywords[0] ?? text.trim();

  try {
    const payload = await api.get<unknown>("/packages", {
      query: { search: searchTerm, limit: 3, sort: "newest" },
      token: null,
      cache: "no-store",
    });

    const packages = extractApiList(payload)
      .map((item, index) => normalizePackage(item, index))
      .filter((item) => item !== null)
      .slice(0, 3);

    if (packages.length > 0) {
      return {
        content: `I found ${packages.length} package${packages.length === 1 ? "" : "s"} matching "${searchTerm}". Open one to see the full menu and book your event.`,
        links: [
          ...packages.map((pkg) => ({
            label: pkg.name,
            href: `/packages/${encodeURIComponent(pkg._id)}`,
          })),
          { label: "See all packages", href: "/packages" },
        ],
      };
    }
  } catch {
    // Fall through to the helpful browse response when the API is unavailable.
  }

  const categoryLinks = keywords.includes("wedding")
    ? [{ label: "Wedding packages", href: "/packages?category=wedding" }]
    : keywords.includes("corporate")
      ? [{ label: "Corporate packages", href: "/packages?category=corporate" }]
      : keywords.includes("birthday")
        ? [{ label: "Birthday packages", href: "/packages?category=birthday" }]
        : [];

  return {
    content:
      "I couldn't find a matching package right now. You can browse all catering packages and filter by category, price, or guest count. I can also explain booking or payment rules.",
    links: [
      ...categoryLinks,
      { label: "Browse all packages", href: "/packages" },
    ],
  };
}

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Hi! I'm the CaterPro assistant. Ask me about packages, booking steps, or payments, and I'll point you in the right direction.",
    },
  ]);
  const listEndRef = useRef<HTMLDivElement>(null);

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
    listEndRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading, open]);

  async function sendMessage(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = {
      id: makeId("user"),
      role: "user",
      content: text,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const reply = await buildReply(text);
      setMessages((current) => [
        ...current,
        { id: makeId("assistant"), role: "assistant", ...reply },
      ]);
    } catch {
      setMessages((current) => [
        ...current,
        {
          id: makeId("assistant"),
          role: "assistant",
          content:
            "I'm having trouble reaching the package catalog right now. Please try browsing the packages page directly.",
          links: [{ label: "Browse packages", href: "/packages" }],
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-3 sm:right-6 sm:bottom-6">
      {open && (
        <section
          id="caterpro-chat-panel"
          role="dialog"
          aria-label="CaterPro assistant"
          className="flex max-h-[min(34rem,calc(100dvh-6rem))] w-[min(23rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg animate-in fade-in-0 slide-in-from-bottom-2 duration-200"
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
                  Package search &amp; quick answers
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-primary-foreground transition-colors hover:bg-primary-foreground/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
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
                    "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                    message.role === "user"
                      ? "rounded-br-sm bg-primary text-primary-foreground"
                      : "rounded-bl-sm border border-border bg-background text-foreground",
                  )}
                >
                  <p>{message.content}</p>
                  {message.links && message.links.length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {message.links.map((link) => (
                        <Link
                          key={`${message.id}-${link.href}-${link.label}`}
                          href={link.href}
                          onClick={() => setOpen(false)}
                          className="rounded-full border border-primary/25 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                        >
                          {link.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-sm border border-border bg-background px-3.5 py-2.5 text-sm text-muted-foreground">
                  <Spinner size="sm" label="Assistant is replying" />
                  Searching packages...
                </div>
              </div>
            )}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendMessage(prompt)}
                    className="rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs font-medium text-foreground transition-colors hover:border-primary/30 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-border bg-background/60 p-3"
          >
            <label htmlFor="caterpro-chat-input" className="sr-only">
              Ask CaterPro assistant
            </label>
            <input
              id="caterpro-chat-input"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about packages or bookings..."
              autoComplete="off"
              disabled={loading}
              className="h-10 min-w-0 flex-1 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:opacity-60"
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
          open ? "Close CaterPro assistant" : "Open CaterPro assistant"
        }
        aria-expanded={open}
        aria-controls="caterpro-chat-panel"
        onClick={() => setOpen((current) => !current)}
        className="group flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform duration-200 hover:scale-105 hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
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
