import Link from "next/link";
import { Mail, MapPin, Phone, UtensilsCrossed } from "lucide-react";
import { Container } from "@/components/shared/Container";
import { Button } from "@/components/ui/button";

const quickLinks = [
  { label: "Home", href: "/" },
  { label: "Catering Services", href: "/packages" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const importantLinks = [
  { label: "Browse Packages", href: "/packages" },
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
  { label: "Dashboard", href: "/dashboard" },
];

function XLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4"
      fill="currentColor"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.451-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

function FacebookLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4"
      fill="currentColor"
    >
      <path d="M24 12.073C24 5.446 18.627.073 12 .073S0 5.446 0 12.073c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z" />
    </svg>
  );
}

function InstagramLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function LinkedInLogo() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4V8h4v2a6 6 0 0 1 4-2Z" />
      <rect width="4" height="12" x="2" y="9" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

const socialLinks = [
  { label: "CaterPro on X", href: "https://x.com", icon: <XLogo /> },
  {
    label: "CaterPro on Facebook",
    href: "https://facebook.com",
    icon: <FacebookLogo />,
  },
  {
    label: "CaterPro on Instagram",
    href: "https://instagram.com",
    icon: <InstagramLogo />,
  },
  {
    label: "CaterPro on LinkedIn",
    href: "https://linkedin.com",
    icon: <LinkedInLogo />,
  },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-foreground text-background">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 rounded-lg transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70 focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
            >
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <UtensilsCrossed className="size-5" aria-hidden="true" />
              </span>
              <span className="font-heading text-2xl font-semibold tracking-tight text-background">
                CaterPro
              </span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-background/75">
              Thoughtfully curated catering packages for weddings, corporate
              events, and celebrations across Bangladesh. Book with clarity and
              pay only when the service is complete.
            </p>

            <div className="mt-6 flex items-center gap-2">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={social.label}
                  className="inline-flex size-9 items-center justify-center rounded-lg border border-background/20 bg-background/5 text-background transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70 focus-visible:ring-offset-2 focus-visible:ring-offset-foreground"
                >
                  {social.icon}
                </a>
              ))}
            </div>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-base font-semibold text-background">
              Quick links
            </h3>
            <ul className="mt-4 space-y-2.5">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="rounded-sm text-sm text-background/75 transition-colors hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="font-heading text-base font-semibold text-background">
              Important pages
            </h3>
            <ul className="mt-4 space-y-2.5">
              {importantLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    href={link.href}
                    className="rounded-sm text-sm text-background/75 transition-colors hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h3 className="font-heading text-base font-semibold text-background">
              Contact info
            </h3>
            <ul className="mt-4 space-y-3.5 text-sm text-background/75">
              <li className="flex items-start gap-3">
                <Mail
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <a
                  href="mailto:hello@caterpro.com"
                  className="rounded-sm transition-colors hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                >
                  hello@caterpro.com
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Phone
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <a
                  href="tel:+8801700000000"
                  className="rounded-sm transition-colors hover:text-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-foreground/70"
                >
                  +880 1700-000000
                </a>
              </li>
              <li className="flex items-start gap-3">
                <MapPin
                  className="mt-0.5 size-4 shrink-0 text-primary"
                  aria-hidden="true"
                />
                <span>Dhaka, Bangladesh</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-5 rounded-2xl border border-background/15 bg-background/5 p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-md">
            <h3 className="font-heading text-xl font-semibold text-background">
              Stay in the loop
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-background/75">
              Get occasional updates on seasonal menus, new packages, and
              catering tips.
            </p>
          </div>
          <div className="flex w-full max-w-md flex-col gap-2 sm:flex-row">
            <label htmlFor="newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="newsletter-email"
              type="email"
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-background/20 bg-background px-3.5 text-sm text-foreground shadow-xs outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-primary/30"
            />
            <Button type="button" className="shrink-0">
              Subscribe
            </Button>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-background/15 pt-6 text-sm text-background/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 CaterPro. All rights reserved.</p>
          <p>Made with care for gatherings across Bangladesh.</p>
        </div>
      </Container>
    </footer>
  );
}
