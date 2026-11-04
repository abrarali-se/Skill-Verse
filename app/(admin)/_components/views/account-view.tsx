"use client";

import { generateReactHelpers } from "@uploadthing/react";
import { Camera, ChevronRight, Eye, EyeOff, KeyRound, ShieldCheck, Trash2, UploadCloud, UserRoundPen, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";

import { AuthAlert } from "@/components/shared/auth-alert";
import { getPasswordRules, PasswordRules } from "@/components/shared/password-rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { adminFetch } from "@/lib/admin-api";
import { ACCESS_DESCRIPTIONS, ACCESS_LABELS } from "@/lib/admin-permissions";
import type { OurFileRouter } from "@/server/uploadthing";
import { useAdmin } from "../shell/admin-context";
import { Modal } from "../ui/modal";
import { Avatar, Badge, Card, CardHeader, PageHeader } from "../ui/primitives";

const { useUploadThing } = generateReactHelpers<OurFileRouter>();

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

type Option = "profile" | "photo" | "password";

interface FormProps {
  onDone: (message: string) => void;
  onCancel: () => void;
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

function ProfileForm({ onDone, onCancel }: FormProps) {
  const admin = useAdmin();
  const [name, setName] = useState(admin.name);
  const [username, setUsername] = useState(admin.username);
  const [bio, setBio] = useState(admin.bio);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await adminFetch("/api/admin/profile", { method: "PATCH", body: { name, username, bio } });
      onDone("Your profile was saved.");
    } catch (saveError) {
      setError(errorText(saveError));
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {error && <AuthAlert message={error} tone="error" />}

      <div className="grid gap-1.5">
        <Label className="text-[13.5px] font-semibold" htmlFor="account-name">Display name</Label>
        <Input id="account-name" maxLength={60} minLength={2} onChange={(event) => setName(event.target.value)} required value={name} />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-[13.5px] font-semibold" htmlFor="account-username">Username</Label>
        <Input id="account-username" maxLength={30} minLength={3} onChange={(event) => setUsername(event.target.value)} pattern="[A-Za-z0-9._]+" required value={username} />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-[13.5px] font-semibold" htmlFor="account-bio">Bio</Label>
        <textarea
          className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
          id="account-bio"
          maxLength={500}
          onChange={(event) => setBio(event.target.value)}
          rows={3}
          value={bio}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving} type="submit">
          {saving && <Spinner />}
          Save profile
        </Button>
      </div>
    </form>
  );
}

function PhotoForm({ onDone, onCancel }: FormProps) {
  const admin = useAdmin();
  const inputRef = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function savePhoto(avatarUrl: string | null) {
    setSaving(true);
    setError("");

    try {
      await adminFetch("/api/admin/profile", { method: "PUT", body: { avatarUrl } });
      onDone(avatarUrl ? "Your profile picture was changed." : "Your profile picture was removed.");
    } catch (saveError) {
      setError(errorText(saveError));
      setSaving(false);
    }
  }

  const { startUpload, isUploading } = useUploadThing("profileAvatar", {
    onUploadError: (uploadError) => setError(uploadError.message || "The upload failed. Please try again."),
    onClientUploadComplete: (files) => {
      const url = files?.[0]?.ufsUrl;

      if (url) void savePhoto(url);
      else setError("The upload finished, but no image came back. Please try again.");
    },
  });

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setError("Choose a PNG or JPG image.");
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      setError("Choose an image smaller than 4 MB.");
      return;
    }

    setError("");
    void startUpload([file]);
  }

  const busy = saving || isUploading;

  return (
    <div className="grid gap-4">
      {error && <AuthAlert message={error} tone="error" />}

      <div className="flex items-center gap-4">
        <Avatar initials={admin.initials} size="lg" url={admin.avatarUrl} />
        <p className="text-[13.5px] text-(--text-muted)">PNG or JPG, up to 4 MB.</p>
      </div>

      <input accept="image/png,image/jpeg" className="sr-only" onChange={handleFile} ref={inputRef} tabIndex={-1} type="file" />

      <div className="flex flex-wrap justify-end gap-2">
        {admin.avatarUrl && (
          <Button className="mr-auto" disabled={busy} onClick={() => void savePhoto(null)} type="button" variant="ghost">
            <Trash2 size={16} /> Remove
          </Button>
        )}
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button disabled={busy} onClick={() => inputRef.current?.click()} type="button">
          {busy ? <Spinner /> : <UploadCloud size={16} />}
          {busy ? "Uploading..." : "Choose a photo"}
        </Button>
      </div>
    </div>
  );
}

function PasswordForm({ onDone, onCancel }: FormProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const strong = getPasswordRules(next).every((rule) => rule.valid);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!strong) return;

    setSaving(true);
    setError("");

    try {
      await adminFetch("/api/admin/account/password", { method: "POST", body: { currentPassword: current, newPassword: next } });
      onDone("Your password was changed.");
    } catch (saveError) {
      setError(errorText(saveError));
      setSaving(false);
    }
  }

  return (
    <form className="grid gap-4" onSubmit={handleSubmit}>
      {error && <AuthAlert message={error} tone="error" />}

      <div className="grid gap-1.5">
        <Label className="text-[13.5px] font-semibold" htmlFor="account-current">Current password</Label>
        <Input autoComplete="current-password" autoFocus id="account-current" onChange={(event) => setCurrent(event.target.value)} required type={show ? "text" : "password"} value={current} />
      </div>
      <div className="grid gap-1.5">
        <Label className="text-[13.5px] font-semibold" htmlFor="account-new">New password</Label>
        <div className="relative">
          <Input autoComplete="new-password" className="pr-11" id="account-new" onChange={(event) => setNext(event.target.value)} required type={show ? "text" : "password"} value={next} />
          <Button aria-label={show ? "Hide passwords" : "Show passwords"} className="absolute top-1.5 right-1.5" onClick={() => setShow((value) => !value)} size="icon-sm" type="button" variant="ghost">
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </Button>
        </div>
      </div>

      {next && <PasswordRules password={next} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancel} type="button" variant="outline">Cancel</Button>
        <Button disabled={saving || !strong || !current} type="submit">
          {saving && <Spinner />}
          Change password
        </Button>
      </div>
    </form>
  );
}

function OptionRow({ icon: Icon, title, text, onClick, disabled }: { icon: LucideIcon; title: string; text: string; onClick: () => void; disabled?: boolean }) {
  return (
    <li>
      <button
        className="group flex w-full items-center gap-3.5 px-5 py-4 text-left transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--primary-solid) disabled:pointer-events-none disabled:opacity-60"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
          <Icon size={17} />
        </span>
        <span className="grid min-w-0 flex-1">
          <strong className="text-sm font-bold">{title}</strong>
          <small className="text-[13px] text-(--text-muted)">{text}</small>
        </span>
        <ChevronRight className="shrink-0 text-(--text-subtle) transition-transform duration-200 group-hover:translate-x-0.5" size={16} />
      </button>
    </li>
  );
}

const MODALS: Record<Option, { title: string; description: string; form: (props: FormProps) => React.JSX.Element }> = {
  profile: { title: "Edit profile", description: "How you appear to other administrators.", form: ProfileForm },
  photo: { title: "Change profile picture", description: "Shown beside your name in this panel.", form: PhotoForm },
  password: { title: "Change password", description: "You'll need your current password.", form: PasswordForm },
};

export function AccountView() {
  const admin = useAdmin();
  const router = useRouter();
  const [option, setOption] = useState<Option | null>(null);
  const [notice, setNotice] = useState("");
  const close = () => setOption(null);
  const modal = option ? MODALS[option] : null;
  const Form = modal?.form;

  function handleDone(message: string) {
    setOption(null);
    setNotice(message);
    router.refresh();
  }

  return (
    <>
      <PageHeader description="Your details, sign-in and access level." title="My account" />

      {notice && (
        <div className="mb-4">
          <AuthAlert message={notice} tone="success" />
        </div>
      )}

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Card className="overflow-hidden">
          <div className="bg-linear-to-b from-(--primary-soft) to-transparent p-5 dark:bg-none">
            <div className="relative w-fit">
              <Avatar initials={admin.initials} size="lg" url={admin.avatarUrl} />
              <button
                aria-label="Change profile picture"
                className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-lg border border-(--line) bg-(--surface) text-(--text-muted) shadow-(--shadow-sm) transition-colors duration-150 hover:text-(--text)"
                onClick={() => setOption("photo")}
                type="button"
              >
                <Camera size={14} />
              </button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-extrabold wrap-anywhere">{admin.name}</h2>
            <p className="mt-0.5 text-sm wrap-anywhere text-(--text-muted)">{admin.email}</p>
            {admin.username && <p className="mt-0.5 text-[13px] text-(--text-subtle)">@{admin.username}</p>}
            <div className="mt-3">
              <Badge tone="primary">{ACCESS_LABELS[admin.access]}</Badge>
            </div>
          </div>
          {admin.bio && <p className="border-t border-(--line) p-5 text-sm leading-relaxed text-(--text-muted)">{admin.bio}</p>}
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader title="Account settings" />
            <ul className="divide-y divide-(--line)">
              <OptionRow icon={UserRoundPen} onClick={() => setOption("profile")} text="Display name, username and bio" title="Edit profile" />
              <OptionRow icon={Camera} onClick={() => setOption("photo")} text="Upload a new photo or remove it" title="Change profile picture" />
              <OptionRow
                disabled={!admin.hasPassword}
                icon={KeyRound}
                onClick={() => setOption("password")}
                text={admin.hasPassword ? "Update the password you sign in with" : "You sign in with Google, so there's no password here"}
                title="Change password"
              />
            </ul>
          </Card>

          <Card>
            <div className="flex items-start gap-3.5 p-5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
                <ShieldCheck size={17} />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-bold">Your access: {ACCESS_LABELS[admin.access]}</h2>
                <p className="mt-0.5 text-[13.5px] text-(--text-muted)">
                  {admin.access === "root" ? "Can do everything, including managing other administrators." : ACCESS_DESCRIPTIONS[admin.access]}
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal description={modal?.description} onClose={close} open={Boolean(option)} title={modal?.title ?? ""}>
        {Form && <Form onCancel={close} onDone={handleDone} />}
      </Modal>
    </>
  );
}
