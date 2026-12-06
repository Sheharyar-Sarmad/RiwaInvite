// components/providers/SunkenPage.tsx  (SERVER component, no "use client")
import Image from "next/image";
import { AmbientBackground } from "./AmbientBackground";
import { SunkenTank } from "./SunkenTank";
import { AddressPill } from "./AddressPill";
import { BackButton } from "./BackButton";

type SunkenPageProps = {
  ariaLabel: string;
  digits: readonly [string, string];
  title: string;
  description: string;
  /** leave empty on 404 to show the current path */
  address?: string;
  level?: number;
  tilts?: readonly [number, number, number];
  children: React.ReactNode;
};

export function SunkenPage({
  ariaLabel,
  digits,
  title,
  description,
  address,
  level,
  tilts,
  children,
}: SunkenPageProps) {
  return (
    <div
      data-bare-page
      className="relative isolate h-[100dvh] min-h-[32rem] w-full overflow-y-auto overflow-x-hidden bg-white px-4 py-4 font-[family-name:var(--font-body)] text-neutral-900 sm:py-6"
    >
      <AmbientBackground interactive={false} />

      {/* fills the viewport: header on top, the tank takes whatever height is left */}
      <main className="relative mx-auto flex h-full w-full max-w-6xl flex-col text-center">
        <div className="mb-2 flex items-center justify-center gap-2.5">
          <div className="relative shrink-0">
            <div aria-hidden className="absolute inset-0 rounded-lg bg-orange-400/25 blur-md" />
            <div className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg border border-orange-100 bg-gradient-to-b from-white to-orange-50 shadow-[inset_0_1px_0_#fff,0_6px_12px_-6px_rgba(249,115,22,0.6)]">
              <Image src="/logo.png" alt="" width={20} height={20} className="object-contain" />
            </div>
          </div>
          <span className="text-base font-bold tracking-tight text-neutral-900 font-[family-name:var(--font-display)]">
            Riwainvite
          </span>
        </div>

        <h1 className="mb-1 text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl font-[family-name:var(--font-display)]">
          {title}
        </h1>
        <p className="mx-auto mb-3 max-w-md text-sm leading-relaxed text-neutral-500">
          {description}
        </p>

        {/* Window */}
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.5rem] border border-white bg-white/80 shadow-[inset_0_1px_0_#fff,0_1px_2px_rgba(15,23,42,0.05),0_40px_80px_-30px_rgba(249,115,22,0.45)]">
          <div className="flex h-9 shrink-0 items-center gap-3 border-b border-orange-100/80 bg-white/70 px-4">
            <div className="flex w-9 gap-1.5" aria-hidden>
              <span className="h-2.5 w-2.5 rounded-full bg-orange-200" />
              <span className="h-2.5 w-2.5 rounded-full bg-orange-300" />
              <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
            </div>
            <AddressPill address={address} />
            <span className="w-9" aria-hidden />
          </div>

          <SunkenTank ariaLabel={ariaLabel} digits={digits} level={level} tilts={tilts} />
        </div>

        <div className="mt-3 flex shrink-0 flex-col items-center justify-center gap-2 sm:flex-row sm:gap-3">
          {children}
        </div>

        <BackButton />
      </main>
    </div>
  );
}