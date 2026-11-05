import { SkillDetailView } from "@/app/(app)/_components/views/skill-detail-view";

export const metadata = { title: "Skill details" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return <SkillDetailView id={id} />;
}
