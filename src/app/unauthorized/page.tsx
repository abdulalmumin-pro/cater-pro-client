import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { UnauthorizedActions } from "@/components/auth/UnauthorizedActions";

export const metadata: Metadata = {
  title: "Access denied",
  description:
    "You do not have permission to open this CaterPro dashboard workspace.",
};

export default function UnauthorizedPage() {
  return (
    <main className="flex min-h-[70vh] flex-1 items-center justify-center bg-background px-6 py-16">
      <div className="mx-auto flex max-w-lg flex-col items-center text-center">
        <div className="mb-6 flex size-20 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-9" aria-hidden="true" />
        </div>

        <p className="text-sm font-semibold uppercase tracking-widest text-destructive">
          Error 403
        </p>

        <h1 className="mt-2 font-heading text-3xl font-semibold text-foreground sm:text-4xl">
          You don&apos;t have access to this workspace
        </h1>

        <p className="mt-3 max-w-md text-muted-foreground">
          Your account role doesn&apos;t have permission to open this dashboard.
          Head back to your own workspace, or sign in with a different account.
        </p>

        <UnauthorizedActions />
      </div>
    </main>
  );
}
