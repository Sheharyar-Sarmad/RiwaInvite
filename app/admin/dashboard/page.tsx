import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { DashboardAnalytics } from "@/components/admin/sections/dashboard/DashboardAnalytics";
import { AdminAccountDetails } from "@/components/admin/sections/dashboard/AdminAccountDetails";

export const metadata: Metadata = {
  title: "Admin Dashboard | RiwaInvite",
  description:
    "Manage your RiwaInvite workspace with an overview of business performance, revenue, users, subscriptions, templates, and invitation analytics.",
};


export default async function DashboardPage() {
  const headersList = await headers();
  const adminId = headersList.get("x-admin-id");
  const email = headersList.get("x-admin-email");

  if (!adminId) redirect("/admin/login");

  return (
    <div className="space-y-8 pb-10">
      {/* Page Header */}
      <AdminAccountDetails
        adminId={adminId}
        email={email}
      />

      {/* Analytics Section */}
      <DashboardAnalytics />
    </div>
  );
}