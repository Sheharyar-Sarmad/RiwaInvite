// app/error.tsx
"use client";

import { ErrorClient } from "@/components/providers/ErrorClient";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return <ErrorClient error={error} reset={reset} />;
}