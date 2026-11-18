"use client";

import { Camera, ChevronRight, KeyRound, LogOut, Mail, Monitor, Moon, Smartphone, Sun, type LucideIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useRouter } from "next/navigation";
import { useCallback, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Modal } from "@/components/app-ui/modal";
import { PasswordChangeForm } from "@/components/app-ui/password-change-form";
import { PhotoPicker } from "@/shared/uploads/photo-picker";
import { Avatar, Badge, Card, CardHeader, ErrorNote, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { Select } from "@/components/app-ui/select";
import { ThemeSelect } from "@/components/shared/theme-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { PreferencesInput } from "@/shared/account/schemas";
import { useAppUser } from "@/shared/auth/app-user-context";
import { profileCompleteness } from "@/shared/account/completeness";
import type { SignedInDevice } from "@/shared/account/devices";
import { nextUsernameChange, normalizeUsername, USERNAME_CHANGE_DAYS } from "@/shared/account/username";

const errorText = (error: unknown) => (error instanceof Error ? error.message : "Something went wrong. Please try again.");

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-1.5">
      <Label className="text-[13.5px] font-semibold" htmlFor={id}>{label}</Label>
      {children}
      {hint && <small className="text-xs text-(--text-subtle)">{hint}</small>}
    </div>
  );
}

export function ProfileView() {
  const user = useAppUser();
  const router = useRouter();
  const [values, setValues] = useState({ name: user.name, username: user.username, headline: user.headline, location: user.location, bio: user.bio });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [photoOpen, setPhotoOpen] = useState(false);
  const nextChange = nextUsernameChange(user.usernameChangedAt);
  const completeness = profileCompleteness({ ...values, avatarUrl: user.avatarUrl });

  const set = (key: keyof typeof values) => (event: { target: { value: string } }) => setValues((current) => ({ ...current, [key]: event.target.value }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await appFetch("/api/me/profile", { method: "PATCH", body: values });
      toast.success("Your profile was saved.");
      router.refresh();
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader description="This is how other people see you on Skill-Verse." title="Profile" />

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)]">
        <Card className="overflow-hidden">
          <div className="bg-linear-to-b from-(--primary-soft) to-transparent p-5 dark:bg-none">
            <div className="relative w-fit">
              <Avatar initials={user.initials} size="lg" url={user.avatarUrl} />
              <button
                aria-label="Change profile picture"
                className="absolute -right-1.5 -bottom-1.5 grid size-7 place-items-center rounded-lg border border-(--line) bg-(--surface) text-(--text-muted) shadow-(--shadow-sm) transition-colors duration-150 hover:text-(--text)"
                onClick={() => setPhotoOpen(true)}
                type="button"
              >
                <Camera size={14} />
              </button>
            </div>
            <h2 className="mt-4 font-heading text-lg font-extrabold wrap-anywhere">{values.name || "Your name"}</h2>
            {values.headline && <p className="mt-0.5 text-sm wrap-anywhere text-(--text-muted)">{values.headline}</p>}
            {values.username && <p className="mt-0.5 text-[13px] wrap-anywhere text-(--text-subtle)">@{values.username}</p>}
            {values.location && <p className="mt-0.5 text-[13px] wrap-anywhere text-(--text-subtle)">{values.location}</p>}
          </div>
          {values.bio && <p className="border-t border-(--line) p-5 text-sm leading-relaxed wrap-anywhere text-(--text-muted)">{values.bio}</p>}
          <div className="border-t border-(--line) p-5">
            <div className="mb-1.5 flex items-center justify-between text-[13px]">
              <span className="font-semibold">Profile strength</span>
              <span className="font-bold tabular-nums">{completeness.percent}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-(--surface-3)">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", completeness.low ? "bg-(--warning)" : "bg-(--primary-solid)")} style={{ width: `${completeness.percent}%` }} />
            </div>
            {completeness.missing.length > 0 && <p className="mt-2 text-[12.5px] text-(--text-muted)">Still missing: {completeness.missing.map((item) => item.label.toLowerCase()).join(", ")}.</p>}
          </div>
        </Card>

        <Card>
          <CardHeader title="Your details" />
          <form className="grid gap-4 p-5" onSubmit={handleSubmit}>
            {error && <ErrorNote message={error} />}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field id="profile-name" label="Display name">
                <Input id="profile-name" maxLength={60} minLength={2} onChange={set("name")} required value={values.name} />
              </Field>
              <Field
                hint={nextChange ? `You can change it again on ${nextChange.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.` : `Lowercase letters, numbers and _. Once every ${USERNAME_CHANGE_DAYS} days.`}
                id="profile-username"
                label="Username"
              >
                <Input
                  disabled={Boolean(nextChange)}
                  id="profile-username"
                  maxLength={30}
                  minLength={3}
                  onChange={(event) => setValues((current) => ({ ...current, username: normalizeUsername(event.target.value).replace(/[^a-z0-9_]/g, "") }))}
                  pattern="[a-z0-9_]+"
                  required
                  value={values.username}
                />
              </Field>
              <Field id="profile-headline" label="Headline">
                <Input id="profile-headline" maxLength={100} onChange={set("headline")} placeholder="For example: CS graduate learning backend" value={values.headline} />
              </Field>
              <Field id="profile-location" label="Location">
                <Input id="profile-location" maxLength={80} onChange={set("location")} placeholder="City, country" value={values.location} />
              </Field>
            </div>

            <Field hint={`${values.bio.length}/500`} id="profile-bio" label="Bio">
              <textarea
                className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
                id="profile-bio"
                maxLength={500}
                onChange={set("bio")}
                placeholder="What are you working towards?"
                rows={4}
                value={values.bio}
              />
            </Field>

            <div>
              <Button disabled={saving} type="submit">
                {saving && <Spinner />}
                Save profile
              </Button>
            </div>
          </form>
        </Card>
      </div>

      <Modal description="Shown beside your name across Skill-Verse." onClose={() => setPhotoOpen(false)} open={photoOpen} title="Change profile picture">
        <PhotoPicker
          avatarUrl={user.avatarUrl}
          initials={user.initials}
          onCancel={() => setPhotoOpen(false)}
          onSave={async (avatarUrl) => {
            await appFetch("/api/me/profile", { method: "PUT", body: { avatarUrl } });
            setPhotoOpen(false);
            toast.success(avatarUrl ? "Your profile picture was changed." : "Your profile picture was removed.");
            router.refresh();
          }}
        />
      </Modal>
    </>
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

const ago = (value: string | null) => {
  if (!value) return "a while ago";
  const minutes = Math.round((Date.now() - Date.parse(value)) / 60_000);
  if (minutes < 2) return "just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} hours ago`;
  return `${Math.round(minutes / 1440)} days ago`;
};

/** Every device signed in to this account, so you know what you're signing out before you do. */
function DevicesCard() {
  const load = useCallback(() => appFetch<SignedInDevice[]>("/api/me/sessions"), []);
  const { data, error, loading, reload } = useApiData(load, "/api/me/sessions");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const others = (data ?? []).filter((device) => !device.current);

  async function signOutOne(device: SignedInDevice) {
    setBusy(device.id);
    try {
      await appFetch("/api/me/sessions", { method: "DELETE", body: { id: device.id } });
      toast.success(`Signed out ${device.browser} on ${device.os}.`);
      await reload();
    } catch (signOutError) {
      toast.error(signOutError instanceof Error ? signOutError.message : "That didn't work. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function signOutOthers() {
    setBusy("all");
    const { error: signOutError } = await createClient().auth.signOut({ scope: "others" });
    setBusy(null);
    setConfirmAll(false);
    if (signOutError) toast.error("That didn't work. Please try again.");
    else {
      toast.success("You were signed out on your other devices.");
      await reload();
    }
  }

  return (
    <Card>
      <CardHeader description="Where your account is signed in right now." title="Your devices" />
      {error && <div className="p-5"><ErrorNote message={error} /></div>}
      {loading && !data && <RowsSkeleton label="Loading your devices" rows={2} />}
      {data && (
        <ul className="divide-y divide-(--line)">
          {data.map((device) => (
            <li className="flex items-center gap-3.5 px-5 py-3.5" key={device.id}>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", device.current ? "bg-(--primary-soft) text-(--on-primary-soft)" : "bg-(--surface-2) text-(--text-muted)")}>
                {device.mobile ? <Smartphone size={17} /> : <Monitor size={17} />}
              </span>
              <span className="grid min-w-0 flex-1">
                <strong className="flex items-center gap-2 text-sm font-bold">{device.browser} on {device.os} {device.current && <Badge tone="success">This device</Badge>}</strong>
                <small className="truncate text-[12.5px] text-(--text-muted)">
                  {device.current ? "Active now" : `Last active ${ago(device.lastActiveAt)}`}
                  {device.ip && ` · ${device.ip}`} · signed in {new Date(device.signedInAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </small>
              </span>
              {!device.current && (
                <Button disabled={Boolean(busy)} onClick={() => void signOutOne(device)} size="sm" type="button" variant="outline">
                  {busy === device.id ? "Signing out" : "Sign out"}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {data && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-(--line) px-5 py-3.5">
          <small className="text-[13px] text-(--text-muted)">{others.length ? `${others.length} other ${others.length === 1 ? "device" : "devices"} signed in.` : "Only this device is signed in."}</small>
          {others.length > 0 &&
            (confirmAll ? (
              <span className="flex gap-2">
                <Button onClick={() => setConfirmAll(false)} size="sm" type="button" variant="ghost">Keep them</Button>
                <Button disabled={busy === "all"} onClick={() => void signOutOthers()} size="sm" type="button" variant="destructive"><LogOut size={14} /> Sign out {others.length}</Button>
              </span>
            ) : (
              <Button onClick={() => setConfirmAll(true)} size="sm" type="button" variant="outline"><LogOut size={14} /> Sign out all others</Button>
            ))}
        </div>
      )}
    </Card>
  );
}

export function SecurityView() {
  const user = useAppUser();
  const [passwordOpen, setPasswordOpen] = useState(false);

  return (
    <>
      <PageHeader description="How you sign in, and how your account stays safe." title="Sign-in and security" />

      <div className="grid max-w-3xl gap-4">
        <Card className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div className="flex min-w-0 items-center gap-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--primary-soft) text-(--on-primary-soft)">
              <Mail size={17} />
            </span>
            <span className="grid min-w-0">
              <strong className="text-sm font-bold wrap-anywhere">{user.email}</strong>
              <small className="text-[13px] text-(--text-muted)">Your sign-in email</small>
            </span>
          </div>
          <Badge tone={user.emailVerified ? "success" : "warning"}>{user.emailVerified ? "Verified" : "Not verified"}</Badge>
        </Card>

        <Card>
          <ul className="divide-y divide-(--line)">
            <OptionRow
              disabled={!user.hasPassword}
              icon={KeyRound}
              onClick={() => setPasswordOpen(true)}
              text={user.hasPassword ? "Update the password you sign in with" : "You sign in with Google, so there's no password here"}
              title="Change password"
            />
          </ul>
        </Card>

        <DevicesCard />
      </div>

      <Modal description="You'll need your current password." onClose={() => setPasswordOpen(false)} open={passwordOpen} title="Change password">
        <PasswordChangeForm
          onCancel={() => setPasswordOpen(false)}
          onSave={async (body) => {
            await appFetch("/api/me/password", { method: "POST", body });
            setPasswordOpen(false);
            toast.success("Your password was changed.");
          }}
        />
      </Modal>
    </>
  );
}

const MODES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const TIME_ZONES = ["UTC", "Asia/Karachi", "Asia/Dubai", "Asia/Riyadh", "Europe/London", "Europe/Berlin", "America/New_York", "America/Los_Angeles"];

const subscribeNever = () => () => undefined;

function ToggleRow({ title, text, checked, onChange }: { title: string; text: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4">
      <span className="grid min-w-0">
        <strong className="text-sm font-semibold">{title}</strong>
        <small className="text-[13px] text-(--text-muted)">{text}</small>
      </span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </label>
  );
}

export function PreferencesView() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const load = useCallback(() => appFetch<PreferencesInput>("/api/me/preferences"), []);
  const { data, setData, error, loading } = useApiData(load, "/api/me/preferences");

  async function save(change: Partial<PreferencesInput>) {
    if (!data) return;

    const previous = data;
    const next = { ...data, ...change };

    setData(next);
    try {
      await appFetch("/api/me/preferences", { method: "PATCH", body: next });
    } catch (saveError) {
      setData(previous);
      toast.error(errorText(saveError));
    }
  }

  const zones = data && !TIME_ZONES.includes(data.timezone) ? [data.timezone, ...TIME_ZONES] : TIME_ZONES;

  return (
    <>
      <PageHeader description="Changes save straight away." title="Preferences" />

      <div className="grid max-w-3xl gap-4">
        <Card>
          <CardHeader description="Saved on this device" title="Appearance" />
          <div className="grid gap-4 p-5">
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Appearance">
              {MODES.map(({ value, label, icon: Icon }) => {
                const active = mounted && theme === value;

                return (
                  <button
                    aria-checked={active}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-lg border py-3 text-[13px] font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-(--primary-solid)",
                      active ? "border-(--primary-solid) bg-(--primary-soft) text-(--on-primary-soft)" : "border-(--line-strong) text-(--text-muted) hover:bg-(--surface-2) hover:text-(--text)",
                    )}
                    key={value}
                    onClick={() => setTheme(value)}
                    role="radio"
                    type="button"
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="grid min-w-0">
                <strong className="text-sm font-semibold">Colour theme</strong>
                <small className="text-[13px] text-(--text-muted)">Saved to your account</small>
              </span>
              <ThemeSelect />
            </div>
          </div>
        </Card>

        {error && <ErrorNote message={error} />}
        {loading && !data && (
          <Card>
            <RowsSkeleton label="Loading preferences" rows={4} />
          </Card>
        )}

        {data && (
          <>
            <Card>
              <CardHeader title="Notifications" />
              <div className="divide-y divide-(--line)">
                <ToggleRow checked={data.emailNotifications} onChange={(emailNotifications) => void save({ emailNotifications })} text="Swap requests and important updates" title="Email" />
                <ToggleRow checked={data.inappNotifications} onChange={(inappNotifications) => void save({ inappNotifications })} text="The bell at the top of the page" title="In the app" />
              </div>
            </Card>

            <Card>
              <CardHeader title="Privacy" />
              <div className="divide-y divide-(--line)">
                <ToggleRow checked={data.profileVisibility === "public"} onChange={(checked) => void save({ profileVisibility: checked ? "public" : "private" })} text="Let other people find and open your profile" title="Public profile" />
                <ToggleRow checked={data.showOnlineStatus} onChange={(showOnlineStatus) => void save({ showOnlineStatus })} text="Show others when you're active" title="Online status" />
              </div>
            </Card>

            <Card>
              <CardHeader description="Used to show session times" title="Time zone" />
              <div className="p-5">
                <Select ariaLabel="Time zone" onChange={(timezone) => void save({ timezone })} options={zones.map((zone) => zone)} value={data.timezone} />
              </div>
            </Card>
          </>
        )}
      </div>
    </>
  );
}
