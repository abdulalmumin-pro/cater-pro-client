"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/AuthShell";
import { FormField } from "@/components/auth/FormField";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/shared/Spinner";
import { signInWithGoogle, signUpWithEmail } from "@/lib/auth-client";

const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be 80 characters or fewer"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .regex(/[A-Z]/, "Password must include at least one uppercase letter")
    .regex(/[a-z]/, "Password must include at least one lowercase letter"),
  image: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || z.string().url().safeParse(value).success,
      "Enter a valid image URL",
    )
    .optional(),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.88c2.27-2.09 3.54-5.17 3.54-8.87Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.71-4.96H1.29v3.09A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.29A7.2 7.2 0 0 1 4.92 12c0-.8.14-1.57.37-2.29V6.62H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.09Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.62l4 3.09C6.23 6.86 8.88 4.75 12 4.75Z"
      />
    </svg>
  );
}

export default function RegisterPage() {
  const router = useRouter();
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      image: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      await signUpWithEmail({
        name: values.name,
        email: values.email,
        password: values.password,
        image: values.image || undefined,
      });
      toast.success("Account created successfully.");
      router.replace("/");
      router.refresh();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to create your account. Please try again.",
      );
    }
  }

  async function handleGoogleSignIn() {
    setIsGoogleLoading(true);
    try {
      await signInWithGoogle("/");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to continue with Google. Please try again.",
      );
    } finally {
      setIsGoogleLoading(false);
    }
  }

  const isBusy = isSubmitting || isGoogleLoading;

  return (
    <AuthShell
      eyebrow="Join CaterPro"
      title="Create your account"
      description="Start discovering catering packages and managing your event bookings."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-busy={isSubmitting}
        className="space-y-4"
      >
        <FormField
          id="name"
          type="text"
          label="Full name"
          placeholder="Your full name"
          autoComplete="name"
          error={errors.name?.message}
          disabled={isBusy}
          {...register("name")}
        />

        <FormField
          id="email"
          type="email"
          label="Email address"
          placeholder="you@example.com"
          autoComplete="email"
          error={errors.email?.message}
          disabled={isBusy}
          {...register("email")}
        />

        <FormField
          id="password"
          type="password"
          label="Password"
          placeholder="Create a password"
          autoComplete="new-password"
          hint="At least 6 characters, including uppercase and lowercase letters."
          error={errors.password?.message}
          disabled={isBusy}
          {...register("password")}
        />

        <FormField
          id="image"
          type="url"
          label="Profile image URL (optional)"
          placeholder="https://example.com/avatar.jpg"
          autoComplete="url"
          error={errors.image?.message}
          disabled={isBusy}
          {...register("image")}
        />

        <Button
          type="submit"
          size="lg"
          className="w-full"
          disabled={isBusy}
        >
          {isSubmitting && (
            <Spinner size="sm" className="text-primary-foreground" />
          )}
          {isSubmitting ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          or
        </span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <Button
        type="button"
        variant="outline"
        size="lg"
        className="w-full"
        onClick={handleGoogleSignIn}
        disabled={isBusy}
      >
        {isGoogleLoading ? (
          <Spinner size="sm" />
        ) : (
          <GoogleIcon />
        )}
        {isGoogleLoading ? "Connecting to Google..." : "Continue with Google"}
      </Button>
    </AuthShell>
  );
}
