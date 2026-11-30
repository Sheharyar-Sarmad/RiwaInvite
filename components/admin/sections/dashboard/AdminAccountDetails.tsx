"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api/api_base";

interface AdminAccountDetailsProps {
  adminId: string;
  email: string | null;
}

interface AdminDetails {
  first_name?: string;
  account_name?: string;
}

export function AdminAccountDetails({
  adminId,
  email,
}: AdminAccountDetailsProps) {
  const [adminDetails, setAdminDetails] =
    useState<AdminDetails | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchAdminDetails() {
      try {
        const res = await apiClient.get(
          "/admin/dashboard/account_settings",
          {
            headers: {
              "x-admin-id": adminId,
            },
          }
        );

        if (!cancelled) {
          setAdminDetails(res.data.admin);
        }
      } catch (error) {
        console.error(
          "Error fetching admin details via API:",
          error
        );
      }
    }

    fetchAdminDetails();

    return () => {
      cancelled = true;
    };
  }, [adminId]);

  const displayName =
    adminDetails?.first_name ||
    email?.split("@")[0] ||
    "Admin";

  const accountName =
    adminDetails?.account_name || "Workspace";

  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight text-neutral-900 sm:text-4xl">
        Welcome back, {displayName}
      </h1>

      <p className="text-sm text-neutral-500">
        Here is what is happening with{" "}
        <span className="font-medium text-orange-600">
          {accountName}
        </span>{" "}
        today.
      </p>
    </div>
  );
}
