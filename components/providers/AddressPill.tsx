// components/providers/AddressPill.tsx
"use client";

import { usePathname } from "next/navigation";

export function AddressPill({ address }: { address?: string }) {
  const pathname = usePathname();
  return (
    <code className="mx-auto max-w-[70%] truncate rounded-full border border-orange-100 bg-white/90 px-3 py-0.5 text-[11px] text-neutral-500 shadow-[inset_0_1px_0_#fff]">
      {address ?? (pathname || "riwainvite.com")}
    </code>
  );
}