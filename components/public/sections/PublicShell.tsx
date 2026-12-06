"use client";

import { usePathname } from "next/navigation";
import { Navbar } from "@/components/public/navigation/Navbar";
import { Footer } from "@/components/public/navigation/Footer";

// Pages that render their own full-screen layout (no public Navbar/Footer)
const BARE_ROUTES = ["/admin", "/dashboard", "/login", "/register", "/invite"];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";

  const isBare = BARE_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (isBare) return <>{children}</>;

  return (
    <div className="flex min-h-screen flex-col">
      {/* hidden by globals.css when a page marks itself data-bare-page (404 / error) */}
      <div data-public-chrome className="contents">
        <Navbar />
      </div>
      <main data-public-main className="flex-1 pt-20">
        {children}
      </main>
      <div data-public-chrome className="contents">
        <Footer />
      </div>
    </div>
  );
}