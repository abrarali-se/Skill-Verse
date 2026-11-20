"use client";

import { Check, Copy, ExternalLink, Globe, ImagePlus, Link2, Loader2, Plus, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { toast } from "sonner";

import { isLocalImage } from "@/lib/image-src";
import { Card, CardHeader, ErrorNote, RowsSkeleton } from "@/components/app-ui/primitives";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { cn } from "@/lib/utils";
import { Select } from "@/components/app-ui/select";
import { LINK_LABELS, linkKind, MAX_LINKS, MAX_PROJECTS, MAX_TAGS, normalizeUrl, PORTFOLIO_KINDS, type PortfolioData, type PortfolioItem, type PortfolioKind, type ProfileLink } from "@/shared/account/portfolio";
import { uploadToStorage } from "@/shared/uploads/storage-upload";

const BANNER_TYPES = ["image/png", "image/jpeg", "image/webp"];
const BANNER_MAX = 4 * 1024 * 1024;

/** Banner, links, projects and the public page, for your own profile. */
export function PortfolioEditor() {
  const load = useCallback(() => appFetch<PortfolioData>("/api/me/portfolio"), []);
  const { data, error, loading } = useApiData(load, "/api/me/portfolio");

  if (error) return <ErrorNote message={error} />;
  if (loading && !data) return <Card><RowsSkeleton label="Loading your portfolio" rows={3} /></Card>;
  if (!data) return null;
  return <Editor initial={data} key={data.username} />;
}

function Editor({ initial }: { initial: PortfolioData }) {
  const [banner, setBanner] = useState(initial.bannerUrl);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [links, setLinks] = useState<ProfileLink[]>(initial.links);
  const [projects, setProjects] = useState<PortfolioItem[]>(initial.portfolio);
  const [isPublic, setIsPublic] = useState(initial.portfolioPublic);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const publicUrl = typeof window === "undefined" ? `/u/${initial.username}` : `${window.location.origin}/u/${initial.username}`;

  async function pickBanner(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!BANNER_TYPES.includes(file.type)) return void toast.error("Choose a PNG, JPG or WebP image.");
    if (file.size > BANNER_MAX) return void toast.error("Banners can be up to 4 MB.");
    setBannerBusy(true);
    try {
      const url = await uploadToStorage(() => appFetch("/api/me/banner", { method: "POST", body: { contentType: file.type, size: file.size } }), file);
      await appFetch("/api/me/banner", { method: "PUT", body: { bannerUrl: url } });
      setBanner(url);
      toast.success("Banner updated.");
    } catch (bannerError) {
      toast.error(bannerError instanceof Error ? bannerError.message : "The banner couldn't be uploaded.");
    } finally {
      setBannerBusy(false);
    }
  }

  async function removeBanner() {
    setBannerBusy(true);
    try {
      await appFetch("/api/me/banner", { method: "PUT", body: { bannerUrl: null } });
      setBanner(null);
    } finally {
      setBannerBusy(false);
    }
  }

  async function save() {
    setSaving(true);
    setSaveError("");
    try {
      const cleanLinks = links.filter((link) => link.url.trim()).map((link) => {
        const url = normalizeUrl(link.url);
        return { url, label: link.label.trim() || LINK_LABELS[linkKind(url)] };
      });
      const cleanProjects = projects
        .filter((item) => item.title.trim())
        .map((item) => ({ ...item, title: item.title.trim(), url: normalizeUrl(item.url), description: item.description.trim(), year: item.year.trim(), tags: [...new Set(item.tags.map((tag) => tag.trim()).filter(Boolean))].slice(0, MAX_TAGS) }));
      await appFetch("/api/me/portfolio", { method: "PATCH", body: { links: cleanLinks, portfolio: cleanProjects, portfolioPublic: isPublic } });
      setLinks(cleanLinks);
      setProjects(cleanProjects);
      toast.success("Portfolio saved.");
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Your portfolio couldn't be saved.");
    } finally {
      setSaving(false);
    }
  }

  function change(index: number, patch: Partial<PortfolioItem>) {
    setProjects((current) => current.map((entry, at) => (at === index ? { ...entry, ...patch } : entry)));
  }

  function copyLink() {
    void navigator.clipboard.writeText(publicUrl).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    });
  }

  return (
    <Card className="mt-4 scroll-mt-24" id="portfolio">
      <CardHeader description="Show your work: a banner, your links, projects, experience, certificates and achievements. They all appear on your public page." title="Portfolio" />
      <div className="grid gap-6 p-5">
        {saveError && <ErrorNote message={saveError} />}

        {/* Banner */}
        <section className="grid gap-2">
          <Label className="text-[13.5px] font-semibold">Banner</Label>
          <div className="group relative aspect-[4/1] overflow-hidden rounded-xl border border-(--line) bg-(--surface-2)">
            {banner ? (
              <Image alt="Your profile banner" className="object-cover" fill sizes="(min-width: 1024px) 60vw, 100vw" src={banner} unoptimized={isLocalImage(banner)} />
            ) : (
              <div className="grid size-full place-items-center bg-[repeating-linear-gradient(135deg,var(--surface-2)_0_12px,var(--surface-3)_12px_13px)] text-[13px] text-(--text-muted)">A wide image works best, about 1500 × 375.</div>
            )}
            <div className="absolute right-2 bottom-2 flex gap-1.5">
              <input accept={BANNER_TYPES.join(",")} className="sr-only" onChange={(event) => void pickBanner(event)} ref={fileRef} tabIndex={-1} type="file" />
              <Button disabled={bannerBusy} onClick={() => fileRef.current?.click()} size="sm" type="button" variant="outline">
                {bannerBusy ? <Loader2 className="animate-spin" size={14} /> : <ImagePlus size={14} />} {banner ? "Change" : "Add banner"}
              </Button>
              {banner && <Button aria-label="Remove banner" disabled={bannerBusy} onClick={() => void removeBanner()} size="icon-sm" type="button" variant="outline"><X size={14} /></Button>}
            </div>
          </div>
        </section>

        {/* Links */}
        <section className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-[13.5px] font-semibold">Links</Label>
            <span className="text-xs text-(--text-subtle)">{links.length}/{MAX_LINKS}</span>
          </div>
          <ul className="grid gap-2">
            {links.map((link, index) => (
              <li className="flex items-center gap-2" key={index}>
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-(--surface-2) text-(--text-muted)"><Link2 size={15} /></span>
                <Input aria-label="Link" className="min-w-0 flex-[2]" onChange={(event) => setLinks((current) => current.map((item, at) => (at === index ? { ...item, url: event.target.value } : item)))} placeholder="github.com/you" value={link.url} />
                <Input aria-label="Label" className="min-w-0 flex-1" maxLength={40} onChange={(event) => setLinks((current) => current.map((item, at) => (at === index ? { ...item, label: event.target.value } : item)))} placeholder={link.url ? LINK_LABELS[linkKind(normalizeUrl(link.url))] : "Label"} value={link.label} />
                <Button aria-label="Remove link" onClick={() => setLinks((current) => current.filter((_, at) => at !== index))} size="icon-sm" type="button" variant="ghost"><Trash2 size={15} /></Button>
              </li>
            ))}
          </ul>
          {links.length < MAX_LINKS && (
            <Button className="w-fit" onClick={() => setLinks((current) => [...current, { label: "", url: "" }])} size="sm" type="button" variant="outline"><Plus size={14} /> Add a link</Button>
          )}
        </section>

        {/* Projects */}
        <section className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-[13.5px] font-semibold">Projects, experience and certificates</Label>
            <span className="text-xs text-(--text-subtle)">{projects.length}/{MAX_PROJECTS}</span>
          </div>
          <ul className="grid gap-3">
            {projects.map((item, index) => (
              <li className="grid gap-2 rounded-xl border border-(--line) p-3" key={item.id}>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_8rem]">
                  <Select ariaLabel="What is it?" onChange={(value) => change(index, { kind: value as PortfolioKind })} options={PORTFOLIO_KINDS} size="sm" value={item.kind} />
                  <Input aria-label="When" className="h-9" maxLength={20} onChange={(event) => change(index, { year: event.target.value })} placeholder="Year, e.g. 2025" value={item.year} />
                </div>
                <div className="flex gap-2">
                  <Input aria-label="Project title" className="min-w-0 flex-1 font-semibold" maxLength={80} onChange={(event) => setProjects((current) => current.map((entry, at) => (at === index ? { ...entry, title: event.target.value } : entry)))} placeholder="Project title" value={item.title} />
                  <Button aria-label="Remove project" onClick={() => setProjects((current) => current.filter((_, at) => at !== index))} size="icon-sm" type="button" variant="ghost"><Trash2 size={15} /></Button>
                </div>
                <Input aria-label="Project link" onChange={(event) => setProjects((current) => current.map((entry, at) => (at === index ? { ...entry, url: event.target.value } : entry)))} placeholder="Link (optional): live demo, repo, case study" value={item.url} />
                <textarea
                  aria-label="Project description"
                  className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2 text-sm outline-none transition duration-150 placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
                  maxLength={400}
                  onChange={(event) => setProjects((current) => current.map((entry, at) => (at === index ? { ...entry, description: event.target.value } : entry)))}
                  placeholder="What it is, what you did, and what you learned."
                  rows={2}
                  value={item.description}
                />
                <Input aria-label="Skills used" onChange={(event) => change(index, { tags: event.target.value.split(",").slice(0, MAX_TAGS) })} placeholder="Skills used, separated by commas: React, Figma" value={item.tags.join(",")} />
              </li>
            ))}
          </ul>
          {projects.length < MAX_PROJECTS && (
            <Button className="w-fit" onClick={() => setProjects((current) => [...current, { id: crypto.randomUUID(), kind: "project", title: "", url: "", description: "", year: "", tags: [] }])} size="sm" type="button" variant="outline"><Plus size={14} /> Add an entry</Button>
          )}
        </section>

        {/* Public page */}
        <section className={cn("grid gap-3 rounded-xl border p-4 transition-colors duration-200", isPublic ? "border-(--primary-soft-line) bg-(--primary-soft)/40" : "border-(--line)")}>
          <label className="flex items-center justify-between gap-4">
            <span className="flex items-start gap-3">
              <Globe className="mt-0.5 shrink-0 text-(--primary-text)" size={18} />
              <span>
                <strong className="block text-sm font-bold">Public portfolio page</strong>
                <small className="text-[13px] text-(--text-muted)">Anyone with the link can view your portfolio, skills and reviews, even without an account. They can&apos;t message you.</small>
              </span>
            </span>
            <Switch checked={isPublic} onCheckedChange={setIsPublic} />
          </label>
          {isPublic && (
            <div className="flex flex-wrap items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-lg border border-(--line) bg-(--surface) px-3 py-2 text-[13px]">{publicUrl}</code>
              <Button onClick={copyLink} size="sm" type="button" variant="outline">{copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}</Button>
              {initial.portfolioPublic && <Button asChild size="sm" variant="outline"><a href={`/u/${initial.username}`} rel="noopener" target="_blank"><ExternalLink size={14} /> Open</a></Button>}
            </div>
          )}
          {isPublic && !initial.portfolioPublic && <p className="text-xs text-(--text-muted)">Save to turn the page on.</p>}
        </section>

        <div className="flex justify-end">
          <Button disabled={saving} onClick={() => void save()} type="button">{saving && <Loader2 className="animate-spin" size={15} />} Save portfolio</Button>
        </div>
      </div>
    </Card>
  );
}
