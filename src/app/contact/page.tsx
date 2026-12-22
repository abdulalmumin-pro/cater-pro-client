import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  Mail,
  MapPin,
  MessageSquareText,
  Phone,
} from "lucide-react";
import { ContactForm } from "@/components/shared/ContactForm";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with CaterPro for help choosing a catering package, planning an event, or managing a booking.",
};

const contactDetails = [
  {
    icon: Mail,
    label: "Email",
    value: "hello@caterpro.com",
    href: "mailto:hello@caterpro.com",
    description: "For package questions, bookings, and general support.",
  },
  {
    icon: Phone,
    label: "Phone",
    value: "+880 1700-000000",
    href: "tel:+8801700000000",
    description: "Available during business hours for urgent event needs.",
  },
  {
    icon: MapPin,
    label: "Location",
    value: "Dhaka, Bangladesh",
    href: undefined,
    description: "Serving celebrations and corporate events across Bangladesh.",
  },
  {
    icon: Clock,
    label: "Support hours",
    value: "Sun–Thu, 9:00 AM – 6:00 PM",
    href: undefined,
    description: "We reply to emails within one business day.",
  },
];

export default function ContactPage() {
  return (
    <main className="flex-1 bg-background">
      <section className="border-b border-border bg-secondary/25 py-12 sm:py-16">
        <Container>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            Contact CaterPro
          </p>
          <h1 className="mt-3 font-heading text-4xl font-semibold leading-tight tracking-tight text-foreground sm:text-5xl">
            We&apos;re here to help your event come together
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Have a question about a package, a booking, or planning your menu?
            Reach out and our team will help you find the right next step.
          </p>
        </Container>
      </section>

      <section className="py-12 sm:py-16 lg:py-20">
        <Container>
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-12">
            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
                    <MessageSquareText
                      className="size-5"
                      aria-hidden="true"
                    />
                  </span>
                  <div>
                    <h2 className="font-heading text-xl font-semibold text-foreground">
                      Get in touch
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      Pick the channel that works best for you.
                    </p>
                  </div>
                </div>

                <ul className="mt-5 space-y-5">
                  {contactDetails.map((item) => {
                    const Icon = item.icon;
                    const valueContent = item.href ? (
                      <a
                        href={item.href}
                        className="rounded-sm font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
                      >
                        {item.value}
                      </a>
                    ) : (
                      <span className="font-semibold text-foreground">
                        {item.value}
                      </span>
                    );

                    return (
                      <li key={item.label} className="flex items-start gap-3">
                        <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                          <Icon className="size-4" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                            {item.label}
                          </p>
                          <p className="mt-0.5 text-sm">{valueContent}</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            {item.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-2xl border border-border bg-card p-6 shadow-xs">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  What happens next
                </h2>
                <ol className="mt-4 space-y-4 text-sm">
                  {[
                    {
                      title: "We read your message",
                      description:
                        "Our support team reviews your question and matches it to the right package or booking detail.",
                    },
                    {
                      title: "We reply within one business day",
                      description:
                        "You'll hear back by email, or by phone if your event is coming up soon.",
                    },
                    {
                      title: "We help you plan the next step",
                      description:
                        "Whether that's comparing menus or connecting with a caterer, we'll point you in the right direction.",
                    },
                  ].map((step, index) => (
                    <li key={step.title} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="font-medium text-foreground">
                          {step.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-6">
                <h2 className="font-heading text-lg font-semibold text-foreground">
                  Looking to book quickly?
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  Browse the latest menus and send a booking request directly
                  from any package page.
                </p>
                <Button asChild className="mt-4" variant="outline">
                  <Link href="/packages">
                    Browse packages
                    <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>

            <ContactForm />
          </div>
        </Container>
      </section>
    </main>
  );
}
