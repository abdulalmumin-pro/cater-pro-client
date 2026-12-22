"use client";

import { useCallback, useEffect, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  BadgeCheck,
  Building2,
  Globe,
  Mail,
  MapPin,
  Phone,
  RotateCcw,
  Save,
  UserRound,
} from "lucide-react";
import { FormField } from "@/components/auth/FormField";
import { DashboardPageHeader } from "@/components/dashboard/DashboardPageHeader";
import { ImageUploadField } from "@/components/packages/ImageUploadField";
import { ErrorState } from "@/components/shared/ErrorState";
import { Skeleton } from "@/components/shared/Skeleton";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ManagerProfile as ManagerProfileData } from "@/types";

const textareaFieldClass =
  "w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";

interface ProfileApiResponse {
  success?: boolean;
  data?: ManagerProfileData;
  message?: string;
}

type ProfileState =
  | { status: "loading" }
  | { status: "success"; profile: ManagerProfileData }
  | { status: "error"; message: string };

function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const profileFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .min(1, "Business name is required")
    .max(120, "Business name must be at most 120 characters"),
  name: z
    .string()
    .trim()
    .max(100, "Contact name must be at most 100 characters"),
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
  businessDescription: z
    .string()
    .trim()
    .max(1200, "Business description must be at most 1200 characters"),
  address: z
    .string()
    .trim()
    .max(240, "Address must be at most 240 characters"),
  city: z.string().trim().max(80, "City must be at most 80 characters"),
  area: z.string().trim().max(80, "Area must be at most 80 characters"),
  website: z
    .string()
    .trim()
    .max(240, "Website URL must be at most 240 characters")
    .refine(
      (value) => !value || isValidHttpUrl(value),
      "Enter a valid http(s) website URL",
    ),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

function toFormValues(profile: ManagerProfileData): ProfileFormValues {
  return {
    businessName: profile.businessName ?? "",
    name: profile.name ?? "",
    phone: profile.phone ?? "",
    image: profile.image ?? "",
    businessDescription: profile.businessDescription ?? "",
    address: profile.address ?? "",
    city: profile.city ?? "",
    area: profile.area ?? "",
    website: profile.website ?? "",
  };
}

async function readProfileResponse(
  response: Response,
): Promise<{ profile?: ManagerProfileData; message?: string }> {
  const payload = (await response
    .json()
    .catch(() => null)) as ProfileApiResponse | null;

  if (!response.ok || !payload?.success || !payload.data) {
    return {
      message:
        payload?.message ||
        `Request failed with status ${response.status}. Please try again.`,
    };
  }

  return { profile: payload.data };
}

function getInitials(value: string): string {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CP";
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function toBackgroundImage(value: string): string {
  return `url("${value.replace(/"/g, "%22")}")`;
}

function ProfileSkeleton() {
  return (
    <div
      className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
      aria-label="Loading business profile"
      aria-busy="true"
    >
      <div className="min-w-0 space-y-6">
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-11 w-full" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-lg" />
        </div>
        <div className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <Skeleton className="h-5 w-40" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full sm:col-span-2" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        </div>
      </div>
      <Skeleton className="h-[26rem] w-full rounded-2xl" />
    </div>
  );
}

interface BusinessProfileFormProps {
  profile: ManagerProfileData;
  onSaved: (profile: ManagerProfileData) => void;
}

function BusinessProfileForm({ profile, onSaved }: BusinessProfileFormProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: toFormValues(profile),
    mode: "onTouched",
  });

  const values = useWatch({
    control,
    defaultValue: toFormValues(profile),
  });

  async function onSubmit(formValues: ProfileFormValues) {
    const payload: ProfileFormValues = {
      businessName: formValues.businessName.trim(),
      name: formValues.name.trim(),
      phone: formValues.phone.trim(),
      image: formValues.image.trim(),
      businessDescription: formValues.businessDescription.trim(),
      address: formValues.address.trim(),
      city: formValues.city.trim(),
      area: formValues.area.trim(),
      website: formValues.website.trim(),
    };

    try {
      const response = await fetch("/api/manager/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await readProfileResponse(response);

      if (!result.profile) {
        toast.error(
          result.message ??
            "Unable to save your business profile. Please try again.",
        );
        return;
      }

      reset(toFormValues(result.profile));
      onSaved(result.profile);
      toast.success("Business profile updated.", {
        description: "Your business details are now up to date.",
      });
    } catch {
      toast.error(
        "Unable to reach the server. Please check your connection and try again.",
      );
    }
  }

  function handleReset() {
    reset(toFormValues(profile));
  }

  const preview = {
    image: values.image ?? "",
    businessName: values.businessName ?? "",
    area: values.area ?? "",
    city: values.city ?? "",
    businessDescription: values.businessDescription ?? "",
    phone: values.phone ?? "",
    website: values.website ?? "",
  };
  const previewImage = /^https?:\/\//i.test(preview.image.trim())
    ? preview.image.trim()
    : "";
  const displayName =
    preview.businessName.trim() || profile.name?.trim() || "Your business";
  const location = [preview.area.trim(), preview.city.trim()]
    .filter(Boolean)
    .join(", ");

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      aria-busy={isSubmitting}
      className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]"
    >
      <div className="min-w-0 space-y-6">
        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="mb-5 flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Business information
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Tell customers who you are and what kind of events you cater.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <FormField
                id="profile-business-name"
                label="Business name"
                placeholder="e.g. Dhaka Royal Catering"
                error={errors.businessName?.message}
                disabled={isSubmitting}
                {...register("businessName")}
              />
            </div>

            <div className="sm:col-span-2">
              <Controller
                control={control}
                name="image"
                render={({ field }) => (
                  <ImageUploadField
                    id="profile-image"
                    label="Business image"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    name={field.name}
                    error={errors.image?.message}
                    hint="Optional. Upload a logo or cover image, or paste a public image URL."
                    disabled={isSubmitting}
                  />
                )}
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="profile-business-description"
                className="block text-sm font-medium text-foreground"
              >
                Business description
              </label>
              <textarea
                id="profile-business-description"
                rows={4}
                placeholder="Describe your cuisine, service style, and the occasions you specialize in..."
                aria-invalid={errors.businessDescription ? true : undefined}
                aria-describedby={
                  errors.businessDescription
                    ? "profile-business-description-error"
                    : undefined
                }
                disabled={isSubmitting}
                className={cn(
                  textareaFieldClass,
                  errors.businessDescription &&
                    "border-destructive focus:border-destructive focus:ring-destructive/20",
                )}
                {...register("businessDescription")}
              />
              {errors.businessDescription && (
                <p
                  id="profile-business-description-error"
                  role="alert"
                  className="text-sm font-medium text-destructive"
                >
                  {errors.businessDescription.message}
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="mb-5 flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Location &amp; contact
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Help customers understand where you operate and how to reach
                you.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="profile-phone"
              type="tel"
              label="Phone number"
              placeholder="e.g. +8801711000001"
              error={errors.phone?.message}
              disabled={isSubmitting}
              {...register("phone")}
            />

            <FormField
              id="profile-website"
              type="url"
              label="Website"
              placeholder="https://yourbusiness.com"
              error={errors.website?.message}
              hint="Optional. Include http:// or https://"
              disabled={isSubmitting}
              {...register("website")}
            />

            <div className="sm:col-span-2">
              <FormField
                id="profile-address"
                label="Street address"
                placeholder="House, road, and landmark"
                error={errors.address?.message}
                disabled={isSubmitting}
                {...register("address")}
              />
            </div>

            <FormField
              id="profile-area"
              label="Area"
              placeholder="e.g. Gulshan"
              error={errors.area?.message}
              disabled={isSubmitting}
              {...register("area")}
            />

            <FormField
              id="profile-city"
              label="City"
              placeholder="e.g. Dhaka"
              error={errors.city?.message}
              disabled={isSubmitting}
              {...register("city")}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
          <div className="mb-5 flex items-start gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <UserRound className="size-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-xl font-semibold text-foreground">
                Contact person
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                The primary person customers can ask for when they book with
                you.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="profile-name"
              label="Contact person name"
              placeholder="Your full name"
              error={errors.name?.message}
              disabled={isSubmitting}
              {...register("name")}
            />

            <div className="space-y-1.5">
              <label
                htmlFor="profile-email"
                className="block text-sm font-medium text-foreground"
              >
                Account email
              </label>
              <input
                id="profile-email"
                type="email"
                value={profile.email ?? ""}
                readOnly
                disabled
                className="h-11 w-full cursor-not-allowed rounded-lg border border-input bg-muted/40 px-3.5 text-sm text-muted-foreground opacity-80 shadow-xs outline-none"
              />
              <p className="text-xs leading-relaxed text-muted-foreground">
                Your sign-in email is managed by your CaterPro account and
                can&apos;t be changed here.
              </p>
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {isDirty && (
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              disabled={isSubmitting}
            >
              <RotateCcw aria-hidden="true" />
              Reset changes
            </Button>
          )}
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              <Spinner size="sm" className="text-primary-foreground" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {isSubmitting ? "Saving changes..." : "Save changes"}
          </Button>
        </div>
      </div>

      <aside className="min-w-0 xl:sticky xl:top-6">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-xs">
          <div className="relative h-28 bg-gradient-to-br from-primary/25 via-accent/60 to-primary/10">
            {previewImage && (
              <div
                role="img"
                aria-label="Business cover preview"
                className="absolute inset-0 bg-cover bg-center"
                style={{ backgroundImage: toBackgroundImage(previewImage) }}
              />
            )}
          </div>

          <div className="px-5 pb-5">
            <div className="-mt-9 flex items-end justify-between gap-3">
              <div className="flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-card bg-primary text-xl font-semibold text-primary-foreground shadow-sm">
                {previewImage ? (
                  <div
                    role="img"
                    aria-label="Business image preview"
                    className="size-full bg-cover bg-center"
                    style={{ backgroundImage: toBackgroundImage(previewImage) }}
                  />
                ) : (
                  <span aria-hidden="true">{getInitials(displayName)}</span>
                )}
              </div>
              <span className="mb-1 inline-flex items-center gap-1 rounded-full border border-primary/20 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
                <BadgeCheck className="size-3.5" aria-hidden="true" />
                Manager
              </span>
            </div>

            <h2 className="mt-3 font-heading text-xl font-semibold tracking-tight break-words text-foreground">
              {displayName}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed break-words text-muted-foreground">
              {preview.businessDescription.trim() ||
                "Add a short description so customers know what makes your catering service special."}
            </p>

            <dl className="mt-4 space-y-2.5 text-sm">
              {location && (
                <div className="flex items-start gap-2">
                  <MapPin
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">Location</dt>
                  <dd className="min-w-0 break-words text-muted-foreground">
                    {location}
                  </dd>
                </div>
              )}
              {preview.phone.trim() && (
                <div className="flex items-start gap-2">
                  <Phone
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">Phone</dt>
                  <dd className="min-w-0 break-words text-muted-foreground">
                    {preview.phone.trim()}
                  </dd>
                </div>
              )}
              {preview.website.trim() && (
                <div className="flex items-start gap-2">
                  <Globe
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">Website</dt>
                  <dd className="min-w-0 break-all text-muted-foreground">
                    {preview.website.trim()}
                  </dd>
                </div>
              )}
              {profile.email && (
                <div className="flex items-start gap-2">
                  <Mail
                    className="mt-0.5 size-4 shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <dt className="sr-only">Email</dt>
                  <dd className="min-w-0 break-all text-muted-foreground">
                    {profile.email}
                  </dd>
                </div>
              )}
            </dl>

            <p className="mt-5 rounded-xl border border-border bg-background/60 p-3 text-xs leading-relaxed text-muted-foreground">
              Customers see your business name, image, description, and contact
              details on your public package pages.
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

export function ManagerProfile() {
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
        const response = await fetch("/api/manager/profile", {
          cache: "no-store",
        });
        const result = await readProfileResponse(response);
        if (!active) return;

        if (!result.profile) {
          setState({
            status: "error",
            message:
              result.message ??
              "We couldn't load your business profile. Please try again.",
          });
          return;
        }

        setState({ status: "success", profile: result.profile });
      } catch {
        if (!active) return;
        setState({
          status: "error",
          message:
            "Unable to reach the server. Please check your connection and try again.",
        });
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [refreshKey]);

  return (
    <div className="space-y-6">
      <DashboardPageHeader
        role="manager"
        title="Business Profile"
        description="Manage the business information customers see when they browse your catering packages."
      />

      {state.status === "loading" && <ProfileSkeleton />}

      {state.status === "error" && (
        <ErrorState
          title="We couldn't load your business profile"
          description={state.message}
          onRetry={refresh}
        />
      )}

      {state.status === "success" && (
        <BusinessProfileForm
          profile={state.profile}
          onSaved={(profile) => setState({ status: "success", profile })}
        />
      )}
    </div>
  );
}
