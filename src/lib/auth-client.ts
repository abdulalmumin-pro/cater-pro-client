"use client";

export type UserRole = "admin" | "manager" | "customer";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  image?: string | null;
}

export interface AuthSession {
  user: AuthUser;
}

export interface UseSessionResult {
  data: AuthSession | null;
  isPending: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
}

const MOCK_SESSION: AuthSession = {
  user: {
    id: "mock-customer",
    name: "Demo Customer",
    email: "customer@caterpro.local",
    role: "customer",
    image: null,
  },
};

// TODO(manual): replace this placeholder with the real BetterAuth client hook.
export function useSession(): UseSessionResult {
  return {
    data: MOCK_SESSION,
    isPending: false,
    error: null,
    refetch: async () => {
      // TODO(manual): refetch the real BetterAuth session.
    },
  };
}
