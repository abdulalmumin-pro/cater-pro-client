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

export async function signInWithEmail(
  input: SignInWithEmailInput,
): Promise<void> {
  void input;
  // TODO(manual): call authClient.signIn.email(...) and handle the session redirect.
}

export async function signUpWithEmail(
  input: SignUpWithEmailInput,
): Promise<void> {
  void input;
  // TODO(manual): call authClient.signUp.email(...) without sending a role field.
}

export async function signInWithGoogle(): Promise<void> {
  // TODO(manual): call authClient.signIn.social({ provider: "google", ... }).
}
