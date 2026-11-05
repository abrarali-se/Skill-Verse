import { NewSkillView } from "@/app/(app)/_components/views/skill-form-view";

export const metadata = { title: "Add a skill" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string; skill?: string }> }) {
  const { type, skill } = await searchParams;

  return <NewSkillView initialSkillId={skill} initialType={type === "learn" ? "learn" : "teach"} />;
}
