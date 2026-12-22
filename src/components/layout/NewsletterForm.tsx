"use client";

import { useId, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function NewsletterForm() {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const statusId = `${inputId}-status`;
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();

    if (!trimmed) {
      setError("Enter your email address to subscribe.");
      setStatus("");
      return;
    }

    if (!EMAIL_PATTERN.test(trimmed)) {
      setError("Enter a valid email address, such as you@example.com.");
      setStatus("");
      return;
    }

    setError("");
    setStatus(
      "This newsletter form is UI-only in this build, so your email was not stored.",
    );
    toast("Newsletter signup is not connected yet", {
      description:
        "This newsletter form is UI-only and your email address was not stored.",
    });
    setEmail("");
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit}
      className="w-full max-w-md"
      aria-label="Newsletter signup"
    >
      <div className="flex w-full flex-col gap-2 sm:flex-row">
        <label htmlFor={inputId} className="sr-only">
          Email address
        </label>
        <input
          id={inputId}
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (error) setError("");
          }}
          placeholder="you@example.com"
          autoComplete="email"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : status ? statusId : undefined}
          className="h-11 w-full rounded-lg border border-background/20 bg-background px-3.5 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/30 aria-[invalid=true]:border-destructive"
        />
        <Button type="submit" className="shrink-0">
          Subscribe
        </Button>
      </div>
      {error && (
        <p
          id={errorId}
          role="alert"
          className="mt-2 text-sm font-medium text-primary-foreground"
        >
          {error}
        </p>
      )}
      {status && !error && (
        <p
          id={statusId}
          role="status"
          className="mt-2 text-sm leading-relaxed text-background/75"
        >
          {status}
        </p>
      )}
    </form>
  );
}
