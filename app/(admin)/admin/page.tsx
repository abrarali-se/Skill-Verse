import AdminPanel from "../_components/admin-panel";
import { getAdminUser } from "@/lib/admin-auth";

export const metadata = {
    title: "Admin Portal | Skill-Verse",
    description: "Skill-Verse Administration Panel and User Directory.",
};

export default async function AdminPage() {
    const adminUser = await getAdminUser();

    return <AdminPanel initialAuthenticated={Boolean(adminUser)} />;
}
