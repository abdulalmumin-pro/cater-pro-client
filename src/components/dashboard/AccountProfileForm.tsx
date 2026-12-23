"use client";

import { useCallback, useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Mail, RotateCcw, Save, UserRound } from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { ImageUploadField } from "@/components/packages/ImageUploadField";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import { getApiErrorMessage } from "@/lib/data";
import {
  fetchMyProfile,
  updateMyProfile,
  type AccountProfile,
  type UpdateAccountProfileInput,
} from "@/lib/profile";

type ProfileState =
  | { status: "loading" }
  | { status: "success"; profile: AccountProfile }
  | { status: "error"; message: string };

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const accountProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be at most 100 characters"),
  phone: z
    .string()
    .trim()
    .max(30, "Phone number must be at most 30 characters")
    .refine(
      (value) => !value || /^[+]?[\d\s().-]{6,24}$/.test(value),
      "Enter a valid phone number",
    ),
  image: z
    .string()
    .trim()
    .max(2048, "Image URL must be at most 2048 characters")
    .refine(
      (value) => !value || isValidHttpUrl(value),
      "Enter a valid http(s) image URL",
    ),
});

type AccountProfileFormValues = z.infer<typeof accountProfileSchema>;

function toFormValues(profile: AccountProfile): AccountProfileFormValues {
  return {
    name: profile.name,
    phone: profile.phone,
    image: profile.image,
  };
}

function ProfileFormSkeleton() {
  return (
    <div
      className="space-y-4 rounded-2xl border border-border bg-card p-6 shadow-xs"
      aria-label="Loading profile form"
      aria-busy="true"
    >
      <Skeleton className="h-6 w-48" />
      <Skeleton className="h-4 w-72 max-w-full" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-full" />
      </div>
      <Skeleton className="h-36 w-full rounded-xl" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
}

interface ProfileEditorProps {
  profile: AccountProfile;
  onSaved: (profile: AccountProfile) => void;
}

function ProfileEditor({ profile, onSaved }: ProfileEditorProps) {
  const { refetch } = useSession();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<AccountProfileFormValues>({
    resolver: zodResolver(accountProfileSchema),
    defaultValues: toFormValues(profile),
    mode: "onTouched",
  });

  async function onSubmit(formValues: AccountProfileFormValues) {
    const payload: UpdateAccountProfileInput = {
      name: formValues.name.trim(),
      phone: formValues.phone.trim(),
      image: formValues.image.trim(),
    };

    try {
      const saved = await updateMyProfile(payload);
      reset(toFormValues(saved));
      onSaved(saved);
      await refetch();
      toast.success("Profile updated.", {
        description: "Your personal details are now up to date.",
      });
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          "Unable to save your profile. Please try again.",
        ),
      );
    }
  }

  function handleReset() {
    reset(toFormValues(profile));
  }

  return (
    <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <UserRound className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-heading text-lg font-semibold text-foreground">
            Edit profile
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your display name, contact number, and profile picture.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-busy={isSubmitting}
        className="mt-5 space-y-5"
      >
        <div className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3.5 py-3 text-sm">
          <Mail
            className="size-4 shrink-0 text-muted-foreground"
            aria-hidden="true"
          />
          <span className="text-muted-foreground">Email address</span>
          <span className="min-w-0 truncate font-medium text-foreground sm:ml-auto">
            {profile.email || "Not available"}
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="account-profile-name"
            label="Full name"
            placeholder="Your full name"
            autoComplete="name"
            error={errors.name?.message}
            disabled={isSubmitting}
            {...register("name")}
          />
          <FormField
            id="account-profile-phone"
            type="tel"
            label="Phone number"
            placeholder="e.g. +8801711000000"
            autoComplete="tel"
            error={errors.phone?.message}
            hint="Optional. Used so caterers can reach you about bookings."
            disabled={isSubmitting}
            {...register("phone")}
          />
        </div>

        <Controller
          control={control}
          name="image"
          render={({ field }) => (
            <ImageUploadField
              id="account-profile-image"
              label="Profile image"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              error={errors.image?.message}
              hint="Optional. Upload a photo or paste a public image URL."
              disabled={isSubmitting}
              compact
            />
          )}
        />

        <p className="text-xs leading-relaxed text-muted-foreground">
          Your email address is tied to your sign-in method and can only be
          changed through account recovery.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isSubmitting || !isDirty}>
            {isSubmitting ? (
              <Spinner size="sm" className="text-current" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {isSubmitting ? "Saving..." : "Save changes"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={handleReset}
            disabled={isSubmitting || !isDirty}
          >
            <RotateCcw aria-hidden="true" />
            Reset
          </Button>
        </div>
      </form>
    </section>
  );
}

export function AccountProfileForm() {
  const [state, setState] = useState<ProfileState>({ status: "loading" });
  const [refreshKey, setRefreshKey] = useState(0);

  const refresh = useCallback(() => {
    setRefreshKey((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setState({ status: "loading" });
      try {
        const profile = await fetchMyProfile();
        if (!active) return;
        setState({ status: "success", profile });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          message: getApiErrorMessage(
            error,
            "We couldn't load your profile. Please try again.",
          ),
        });
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (state.status === "loading") {
    return <ProfileFormSkeleton />;
  }

  if (state.status === "error") {
    return (
      <ErrorState
        title="We couldn't load your profile"
        description={state.message}
        onRetry={refresh}
      />
    );
  }

  return (
    <ProfileEditor
      profile={state.profile}
      onSaved={(profile) => setState({ status: "success", profile })}
    />
  );
}
