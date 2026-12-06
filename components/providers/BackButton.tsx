// components/providers/BackButton.tsx
"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FOCUS } from "./ui";

export function BackButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.back()}
      className={`group mx-auto mt-6 flex cursor-pointer items-center justify-center gap-2 rounded-lg px-2 py-1 text-sm font-medium text-neutral-400 transition-colors hover:text-orange-600 ${FOCUS}`}
    >
      <ArrowLeft
        className="h-4 w-4 transition-transform group-hover:-translate-x-1"
        strokeWidth={1.75}
        aria-hidden
      />
      Go back
    </button>
  );
}