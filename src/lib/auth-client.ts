"use client";

import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import type { auth } from "./auth";

export const authClient = createAuthClient({
  plugins: [jwtClient(), inferAdditionalFields<typeof auth>()],
});

export const { signIn, signUp, signOut, useSession } = authClient;

export async function getToken(): Promise<string | null> {
  try {
    const { data, error } = await authClient.token();
    if (error || !data?.token) {
      return null;
    }
    return data.token;
  } catch {
    return null;
  }
}

export interface SignInWithEmailInput {
  email: string;
  password: string;
}

export interface SignUpWithEmailInput {
  name: string;
  email: string;
  password: string;
  image?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string | null;
}

function getAuthErrorMessage(
  error: { message?: string } | null | undefined,
  fallback: string,
) {
  const message = error?.message?.trim();
  return message || fallback;
}

export async function signInWithEmail(
  input: SignInWithEmailInput,
): Promise<AuthUser> {
  const { data, error } = await authClient.signIn.email({
    email: input.email.trim(),
    password: input.password,
  });

  if (error) {
    throw new Error(
      getAuthErrorMessage(error, "Unable to sign in. Please try again."),
    );
  }

  if (!data?.user) {
    throw new Error("Signed in, but your account details could not be loaded.");
  }

  return data.user;
}

export async function signUpWithEmail(
  input: SignUpWithEmailInput,
): Promise<AuthUser> {
  const { data, error } = await authClient.signUp.email({
    name: input.name.trim(),
    email: input.email.trim(),
    password: input.password,
    ...(input.image ? { image: input.image } : {}),
  });

  if (error) {
    throw new Error(
      getAuthErrorMessage(
        error,
        "Unable to create your account. Please try again.",
      ),
    );
  }

  if (!data?.user) {
    throw new Error(
      "Account created, but your account details could not be loaded.",
    );
  }

  return data.user;
}

export async function signInWithGoogle(callbackURL = "/"): Promise<void> {
  const { data, error } = await authClient.signIn.social({
    provider: "google",
    callbackURL,
  });

  if (error) {
    throw new Error(
      getAuthErrorMessage(
        error,
        "Unable to continue with Google. Please try again.",
      ),
    );
  }

  if (!data?.url) {
    throw new Error("Unable to start Google sign-in. Please try again.");
  }
}
