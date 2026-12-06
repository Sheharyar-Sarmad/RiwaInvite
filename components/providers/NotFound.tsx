// components/providers/NotFound.tsx  (SERVER component)
import Link from "next/link";
import { Home } from "lucide-react";
import { SunkenPage } from "./SunkenPage";
import { PRIMARY_BTN, FOCUS } from "./ui";

export function NotFound() {
  return (
    <SunkenPage
      ariaLabel="Error 404"
      digits={["4", "4"]}
      title="Page not found"
      description="This page sank to the bottom, drifted away, or isn't available to you."
    >
      <Link href="/" className={`${PRIMARY_BTN} sm:px-8 ${FOCUS}`}>
        <Home className="h-4 w-4" strokeWidth={1.75} aria-hidden />
        Go to home
      </Link>
    </SunkenPage>
  );
}