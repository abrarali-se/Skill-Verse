import { NewSkillView } from "@/app/(app)/_components/views/skill-form-view";

export const metadata = { title: "Add a skill" };

export default async function Page({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;

  return <NewSkillView initialType={type === "learn" ? "learn" : "teach"} />;
}
