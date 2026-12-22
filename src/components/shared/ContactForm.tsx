"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const CONTACT_EMAIL = "hello@caterpro.com";

const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .max(254, "Email must be at most 254 characters")
    .email("Enter a valid email address"),
  subject: z
    .string()
    .trim()
    .min(1, "Subject is required")
    .max(150, "Subject must be at most 150 characters"),
  message: z
    .string()
    .trim()
    .min(10, "Please share at least 10 characters")
    .max(2000, "Message must be at most 2000 characters"),
});

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactForm() {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
    mode: "onTouched",
  });

  function onSubmit(values: ContactFormValues) {
    const subject = encodeURIComponent(`[CaterPro] ${values.subject.trim()}`);
    const body = encodeURIComponent(
      `Name: ${values.name.trim()}\nEmail: ${values.email.trim()}\n\n${values.message.trim()}`,
    );
    const mailtoUrl = `mailto:${CONTACT_EMAIL}?subject=${subject}&body=${body}`;

    try {
      window.location.assign(mailtoUrl);
      toast.success("Email draft ready", {
        id: "contact-form-success",
        description:
          "Your email app should open with the message ready to send. You can also email us directly at hello@caterpro.com.",
      });
      reset();
    } catch {
      toast.error("We couldn't open your email app", {
        id: "contact-form-error",
        description: `You can email us directly at ${CONTACT_EMAIL} with your message.`,
      });
    }
  }

  function onInvalid() {
    toast.error("Please check your message details", {
      id: "contact-form-validation",
      description:
        "Some fields need your attention before we can prepare your email draft.",
    });
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, onInvalid)}
      noValidate
      aria-busy={isSubmitting}
      className="rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8"
    >
      <div className="mb-6 space-y-2">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
          Send a message
        </p>
        <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
          Tell us about your event
        </h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Share your date, guest count, and any questions. Submitting this form
          opens your email app with the message ready to send to our team.
        </p>
      </div>

      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="contact-name"
            label="Full name"
            placeholder="Your name"
            autoComplete="name"
            maxLength={100}
            error={errors.name?.message}
            disabled={isSubmitting}
            {...register("name")}
          />
          <FormField
            id="contact-email"
            type="email"
            label="Email address"
            placeholder="you@example.com"
            autoComplete="email"
            maxLength={254}
            error={errors.email?.message}
            disabled={isSubmitting}
            {...register("email")}
          />
        </div>

        <FormField
          id="contact-subject"
          label="Subject"
          placeholder="e.g. Wedding catering for 150 guests"
          autoComplete="off"
          maxLength={150}
          error={errors.subject?.message}
          disabled={isSubmitting}
          {...register("subject")}
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="contact-message"
              className="block text-sm font-medium text-foreground"
            >
              Message
            </label>
            <span
              id="contact-message-hint"
              className="text-xs text-muted-foreground"
            >
              10&ndash;2000 characters
            </span>
          </div>
          <textarea
            id="contact-message"
            rows={5}
            placeholder="Tell us about your event, preferred date, location, and guest count..."
            maxLength={2000}
            aria-invalid={errors.message ? true : undefined}
            aria-describedby={
              errors.message
                ? "contact-message-error contact-message-hint"
                : "contact-message-hint"
            }
            disabled={isSubmitting}
            className={cn(
              "w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60",
              errors.message &&
                "border-destructive focus:border-destructive focus:ring-destructive/20",
            )}
            {...register("message")}
          />
          {errors.message && (
            <p
              id="contact-message-error"
              role="alert"
              className="text-sm font-medium text-destructive"
            >
              {errors.message.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-border/70 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <Button type="submit" size="lg" className="w-full sm:w-auto">
            <Send aria-hidden="true" />
            Open email draft
          </Button>
          <p className="text-xs leading-relaxed text-muted-foreground sm:max-w-xs sm:text-right">
            No account needed. We only use your details to reply to your
            question.
          </p>
        </div>
      </div>
    </form>
  );
}
