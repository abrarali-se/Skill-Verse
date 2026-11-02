"use client";

import { useRef, useState, type ChangeEvent, useEffect } from "react";
import Image from "next/image";
import { Loader2, UploadCloud } from "lucide-react";
import { generateReactHelpers } from "@uploadthing/react";

import type { OurFileRouter } from "@/server/uploadthing";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/client";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

function initialsFor(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "SV"
  );
}

// 1. Add `onUploadingChange` to the interface
interface AvatarUploaderProps {
  displayName: string;
  avatarUrl: string;
  onAvatarChange: (url: string) => void;
  onUploadingChange: (uploading: boolean) => void;
}

export function AvatarUploader({
  displayName,
  avatarUrl,
  onAvatarChange,
  onUploadingChange,
}: AvatarUploaderProps) {
  const client = createClient();
  const photoInput = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState("");

  const { startUpload, isUploading } = useUploadThing("profileAvatar", {
    onUploadBegin: () => {
      onUploadingChange(true);
      setPhotoError("");
    },
    onUploadError: (error) => {
      onUploadingChange(false);
      setPhotoError(error.message || "Avatar upload failed.");
    },
    onClientUploadComplete: async (files) => {
      onUploadingChange(false);

      const uploadedFile = files?.[0];
      const uploadedUrl = (uploadedFile as any)?.ufsUrl ?? uploadedFile?.url;

      if (!uploadedUrl) {
        setPhotoError("Upload completed but no image URL was returned.");
        return;
      }

      onAvatarChange(uploadedUrl);

      const {
        data: { user },
      } = await client.auth.getUser();

      if (user) {
        await client.from("profiles").upsert(
          {
            id: user.id,
            avatar_url: uploadedUrl,
            updated_at: new Date().toISOString(),
          },
          { onConflict: "id" }
        );
      }
    },
  });

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setPhotoError("Choose a PNG or JPG image.");
      event.target.value = "";
      return;
    }

    if (file.size > 4 * 1024 * 1024) {
      setPhotoError("Choose an image smaller than 4 MB.");
      event.target.value = "";
      return;
    }

    if (previewRef.current) {
      URL.revokeObjectURL(previewRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    previewRef.current = previewUrl;
    setPhotoPreview(previewUrl);
    setPhotoError("");

    void startUpload([file]);
  }

  return (
    <div className="rounded-2xl border bg-muted/30 p-4">
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-primary/10 text-xl font-extrabold text-primary">
          {photoPreview || avatarUrl ? (
            <Image
              src={photoPreview || avatarUrl}
              alt="Profile photo preview"
              fill
              className="object-cover"
              unoptimized
            />
          ) : (
            initialsFor(displayName)
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="font-bold">Profile photo</p>
          <p className="mt-1 text-xs text-muted-foreground">
            PNG or JPG, maximum 4 MB.
          </p>
        </div>

        <input
          ref={photoInput}
          type="file"
          accept="image/png,image/jpeg"
          className="sr-only"
          onChange={handlePhotoChange}
        />

        <Button
          type="button"
          variant="outline"
          disabled={isUploading}
          onClick={() => photoInput.current?.click()}
        >
          {isUploading ? (
            <Loader2 className="mr-2 animate-spin" size={16} />
          ) : (
            <UploadCloud className="mr-2" size={16} />
          )}
          {isUploading ? "Uploading…" : "Upload photo"}
        </Button>
      </div>

      {photoError && (
        <p className="mt-3 text-xs font-medium text-destructive">{photoError}</p>
      )}
    </div>
  );
}