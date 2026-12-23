"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { ImagePlus, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

interface UploadResponse {
  success?: boolean;
  url?: string;
  message?: string;
}

export interface ImageUploadFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  name?: string;
  error?: string;
  hint?: string;
  disabled?: boolean;
  compact?: boolean;
}

export function ImageUploadField({
  id,
  label,
  value,
  onChange,
  onBlur,
  name,
  error,
  hint,
  disabled = false,
  compact = false,
}: ImageUploadFieldProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const describedBy =
    uploadError || error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  function showUploadError(message: string) {
    setUploadError(message);
    toast.error("Image upload failed", {
      id: "image-upload-error",
      description: message,
    });
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      showUploadError("Choose a JPG, PNG, WebP, or GIF image.");
      return;
    }

    if (file.size > MAX_IMAGE_BYTES) {
      showUploadError("Image must be 5 MB or smaller.");
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      const body = new FormData();
      body.append("file", file);

      const response = await fetch("/api/uploads", {
        method: "POST",
        body,
      });

      const data = (await response.json().catch(() => null)) as
        | UploadResponse
        | null;

      if (!response.ok || !data?.success || !data.url) {
        throw new Error(
          data?.message || "Image upload failed. Please try again.",
        );
      }

      onChange(data.url);
      toast.success("Image uploaded successfully.", {
        id: "image-upload-success",
        description: "Your new image is ready to use.",
      });
    } catch (uploadFailure) {
      showUploadError(
        uploadFailure instanceof Error
          ? uploadFailure.message
          : "Image upload failed. Please try again.",
      );
    } finally {
      setUploading(false);
    }
  }

  function handleRemove() {
    if (uploading) return;
    setUploadError(null);
    onChange("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    toast.success("Image removed.", {
      id: "image-upload-success",
      description: "Upload a new file or paste an image URL anytime.",
    });
  }

  const controlsDisabled = disabled || uploading;
  const hasPreview = Boolean(value.trim());

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-sm font-medium text-foreground"
      >
        {label}
      </label>

      <div
        className={cn(
          "rounded-xl border border-border bg-background/50 p-3",
          compact && "p-2.5",
        )}
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "relative shrink-0 overflow-hidden rounded-lg border border-border bg-accent/40",
              compact ? "size-16" : "size-20",
            )}
          >
            {hasPreview ? (
              <div
                role="img"
                aria-label={`${label} preview`}
                className="size-full bg-cover bg-center"
                style={{
                  backgroundImage: `url("${value.trim().replace(/"/g, "%22")}")`,
                }}
              />
            ) : (
              <div
                aria-hidden="true"
                className="flex size-full items-center justify-center text-primary/70"
              >
                <ImagePlus className={compact ? "size-5" : "size-6"} />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={controlsDisabled}
              >
                {uploading ? (
                  <Spinner size="sm" />
                ) : (
                  <Upload aria-hidden="true" />
                )}
                {uploading
                  ? "Uploading..."
                  : hasPreview
                    ? "Replace image"
                    : "Upload image"}
              </Button>

              {value.trim() && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleRemove}
                  disabled={controlsDisabled}
                  className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                >
                  <X aria-hidden="true" />
                  Remove
                </Button>
              )}
            </div>

            <p className="text-xs leading-relaxed text-muted-foreground">
              {uploading
                ? "Uploading to the image host..."
                : "JPG, PNG, WebP, or GIF up to 5 MB. You can also paste a public image URL below."}
            </p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          id={`${id}-file`}
          type="file"
          accept={[...ALLOWED_IMAGE_TYPES].join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Upload ${label.toLowerCase()}`}
          onChange={handleFileChange}
          disabled={controlsDisabled}
        />

        <div className="mt-3">
          <input
            id={id}
            name={name}
            type="url"
            value={value}
            onChange={(event) => {
              setUploadError(null);
              onChange(event.target.value);
            }}
            onBlur={onBlur}
            placeholder="https://... or upload an image"
            disabled={controlsDisabled}
            aria-invalid={error || uploadError ? true : undefined}
            aria-describedby={describedBy}
            className={cn(
              "h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60",
              (error || uploadError) &&
                "border-destructive focus:border-destructive focus:ring-destructive/20",
            )}
          />
        </div>

        {(uploadError || error) && (
          <p
            id={`${id}-error`}
            role="alert"
            className="mt-2 text-sm font-medium text-destructive"
          >
            {uploadError || error}
          </p>
        )}
        {hint && !uploadError && !error && (
          <p id={`${id}-hint`} className="mt-2 text-xs text-muted-foreground">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}
