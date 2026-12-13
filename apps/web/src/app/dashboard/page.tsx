import { redirect } from "next/navigation";
import { retrieveMyOrganizationFromAPI } from "@/features/organization/organization-helpers.server";

export default async function DashboardPage() {
  const orgs = await retrieveMyOrganizationFromAPI();
  // console.log("ORGS", orgs);
  if (orgs.length === 1) {
    redirect(`/organizations/${orgs[0].slug}/projects`);
  }
  redirect("/organizations");
}
