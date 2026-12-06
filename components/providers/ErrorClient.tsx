// components/providers/ErrorClient.tsx
// error.tsx MUST be a client component in Next.js (needs reset()), but it is
// still server-rendered on the first request.
"use client";

import Link from "next/link";
import { Home, RefreshCw } from "lucide-react";
import { SunkenPage } from "./SunkenPage";
import { PRIMARY_BTN, SECONDARY_BTN, FOCUS } from "./ui";

type ErrorClientProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export function ErrorClient({ error, reset }: ErrorClientProps) {
  return (
    <SunkenPage
      ariaLabel="Error 500"
      digits={["5", "0"]}
      title="Something went wrong"
      description="An unexpected error pulled this page under. Try again, or head back to RiwaInvite."
      address={error.digest ? `Reference: ${error.digest}` : "riwainvite.com"}
      level={58}
      tilts={[-14, 0, 12]}
    >
      <button type="button" onClick={reset} className={`${PRIMARY_BTN} ${FOCUS}`}>
        <RefreshCw className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Try again
      </button>
      <Link href="/" className={`${SECONDARY_BTN} ${FOCUS}`}>
        <Home className="h-4 w-4 text-orange-500" strokeWidth={1.75} aria-hidden />
        Go to home
      </Link>
    </SunkenPage>
  );
}