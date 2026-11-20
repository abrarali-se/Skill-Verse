"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useCallback } from "react";

import { Card, ErrorNote, PageHeader, RowsSkeleton } from "@/components/app-ui/primitives";
import { useApiData } from "@/lib/api-client";
import { appFetch } from "@/lib/app-api";
import { type SkillCatalog, type SkillListing } from "@/modules/peer-to-peer/lib/skills";
import { SkillForm } from "./skill-form";

function useFormData() {
  const loadCatalog = useCallback(() => appFetch<SkillCatalog>("/api/me/skills/catalog"), []);
  const loadMine = useCallback(() => appFetch<SkillListing[]>("/api/me/skills"), []);
  const catalog = useApiData(loadCatalog, "/api/me/skills/catalog");
  const mine = useApiData(loadMine, "/api/me/skills");
  return { catalog: catalog.data, mine: mine.data ?? [], error: catalog.error || mine.error, ready: Boolean(catalog.data && mine.data) };
}

export function NewSkillView({ initialSkillId, initialWantId }: { initialSkillId?: string; initialWantId?: string }) {
  const { catalog, mine, error, ready } = useFormData();

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href="/skills">
        <ArrowLeft size={15} /> My skills
      </Link>
      <PageHeader description="One post, both sides of the swap: the skill you teach, and what you want to learn back. It goes live straight away." title="Create a swap post" />
      {error && <ErrorNote message={error} />}
      {ready ? <SkillForm catalog={catalog} initialSkillId={initialSkillId} initialWantId={initialWantId} mine={mine} /> : <Card><RowsSkeleton label="Loading" rows={6} /></Card>}
    </>
  );
}

export function EditSkillView({ id }: { id: string }) {
  const load = useCallback(() => appFetch<SkillListing>(`/api/me/skills/${id}`), [id]);
  const { data, error, loading } = useApiData(load, `/api/me/skills/${id}`);
  const form = useFormData();

  return (
    <>
      <Link className="mb-4 inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-(--text-muted) transition-colors duration-150 hover:text-(--text)" href={`/skills/${id}`}>
        <ArrowLeft size={15} /> Back to post
      </Link>
      <PageHeader description={data ? `${data.type === "teach" ? "Teaching" : "Request"}: ${data.skillName}` : "Update this post."} title="Edit post" />
      {(error || form.error) && <ErrorNote message={error || form.error} />}
      {(loading && !data) || !form.ready ? <Card><RowsSkeleton label="Loading" rows={6} /></Card> : null}
      {data && form.ready && <SkillForm catalog={form.catalog} key={data.id} listing={data} mine={form.mine} />}
    </>
  );
}
