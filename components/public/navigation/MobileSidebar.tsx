"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
  type Variants,
} from "framer-motion";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { useLenis } from "lenis/react";

import { cn } from "@/lib/utils";
import { NAV_LINKS, type NavCategory, type NavUser } from "./NavData";

interface MobileSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  categories: NavCategory[];
  user: NavUser | null;
  isLoadingCategories: boolean;
  isLoadingAuth: boolean;
}

const LEGAL_HREF = "/legal";

const display = "font-[family-name:var(--font-display)]";
const body = "font-[family-name:var(--font-body)]";

const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.14 } },
};
const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 320, damping: 28 },
  },
};

const rowClass =
  "group flex w-full items-center justify-between py-4 text-left text-[1.65rem] font-bold leading-none tracking-tight transition-colors focus-visible:outline-none focus-visible:text-orange-600";

function MenuLink({
  href,
  label,
  active,
  onClose,
}: {
  href: string;
  label: string;
  active: boolean;
  onClose: () => void;
}) {
  return (
    <motion.li variants={itemVariants} className="border-b border-stone-100">
      <Link
        href={href}
        onClick={onClose}
        aria-current={active ? "page" : undefined}
        className={cn(
          rowClass,
          "active:text-orange-600",
          active ? "text-orange-600" : "text-stone-900",
          display,
        )}
      >
        <span className="transition-transform duration-300 group-active:translate-x-1">
          {label}
        </span>
        <ArrowRight
          aria-hidden
          className={cn(
            "h-5 w-5 transition-all duration-300 group-active:translate-x-1.5",
            active ? "text-orange-500" : "text-stone-300",
          )}
        />
      </Link>
    </motion.li>
  );
}

export function MobileSidebar({
  isOpen,
  onClose,
  categories,
  user,
  isLoadingCategories,
  isLoadingAuth,
}: MobileSidebarProps) {
  const pathname = usePathname();
  const lenis = useLenis();
  const reduce = !!useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Freeze the page behind the drawer. Lenis is stopped so it stops hijacking
  // wheel and touch, and the drawer's own list scrolls natively.
  useEffect(() => {
    if (!isOpen) return;
    lenis?.stop();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
      lenis?.start();
    };
  }, [isOpen, lenis]);

  useEffect(() => {
    if (!isOpen) {
      setTemplatesOpen(false);
      return;
    }
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Close after navigating
  useEffect(() => {
    onClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.x > 90 || info.velocity.x > 500) onClose();
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : !!pathname?.startsWith(href);

  const primaryButton =
    "relative flex h-12 items-center justify-center overflow-hidden rounded-xl bg-orange-500 px-5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgba(249,115,22,0.7)] transition-colors active:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2";

  const shine = !reduce && (
    <motion.span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-0 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent"
      animate={{ x: ["-120%", "380%"] }}
      transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 2.2, ease: "easeInOut" }}
    />
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            aria-hidden
            data-lenis-prevent
            className="fixed inset-0 z-[110] bg-stone-900/40 backdrop-blur-sm md:hidden"
          />

          <motion.aside
            key="drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Main menu"
            data-lenis-prevent
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={{ left: 0, right: 0.5 }}
            onDragEnd={onDragEnd}
            className="fixed right-0 top-0 z-[120] flex h-[100dvh] w-[88vw] max-w-sm flex-col overflow-hidden border-l border-stone-200 bg-white shadow-[-24px_0_60px_-24px_rgba(154,52,18,0.35)] md:hidden"
          >
            {/* soft glow behind the header */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute -right-16 -top-20 h-60 w-60 rounded-full bg-orange-200/60 blur-3xl"
              animate={reduce ? undefined : { scale: [1, 1.18, 1], opacity: [0.6, 1, 0.6] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            />

            {/* Header */}
            <div className="relative z-10 flex h-16 shrink-0 items-center justify-between px-5">
              <Link
                href="/"
                onClick={onClose}
                className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
              >
                <Image src="/logo.png" alt="" width={32} height={32} className="h-8 w-8 object-contain" />
                <span className={cn("text-xl font-bold tracking-tight text-stone-900", display)}>
                  Riwainvite
                </span>
              </Link>
              <motion.button
                ref={closeRef}
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                whileTap={{ rotate: 90, scale: 0.9 }}
                transition={{ type: "spring", stiffness: 400, damping: 20 }}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition-colors hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
              >
                <X className="h-5 w-5" />
              </motion.button>
            </div>

            {/* Menu: same links as the desktop navbar, in the same order */}
            <motion.nav
              aria-label="Primary"
              data-lenis-prevent
              variants={listVariants}
              initial="hidden"
              animate="show"
              className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-6 pt-2 [-webkit-overflow-scrolling:touch]"
            >
              <ul>
                <motion.li variants={itemVariants} className="border-b border-stone-100">
                  <button
                    type="button"
                    aria-expanded={templatesOpen}
                    aria-controls="m-templates"
                    onClick={() => setTemplatesOpen((v) => !v)}
                    className={cn(
                      rowClass,
                      isActive("/templates") || templatesOpen ? "text-orange-600" : "text-stone-900",
                      display,
                    )}
                  >
                    Templates
                    <ChevronDown
                      aria-hidden
                      className={cn(
                        "h-5 w-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                        templatesOpen ? "rotate-180 text-orange-500" : "text-stone-300",
                      )}
                    />
                  </button>

                  <AnimatePresence initial={false}>
                    {templatesOpen && (
                      <motion.div
                        id="m-templates"
                        key="panel"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: [0.32, 0.72, 0, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="pb-5 pt-1">
                          {isLoadingCategories ? (
                            <div className="grid grid-cols-2 gap-2.5">
                              {Array.from({ length: 4 }).map((_, i) => (
                                <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-stone-100" />
                              ))}
                            </div>
                          ) : categories.length === 0 ? (
                            <p className={cn("text-sm text-stone-500", body)}>
                              Templates couldn’t be loaded. Refresh to try again.
                            </p>
                          ) : (
                            <ul className="grid grid-cols-2 gap-2.5">
                              {categories.map((cat, i) => (
                                <motion.li
                                  key={cat.id}
                                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  transition={{
                                    delay: 0.08 + i * 0.04,
                                    type: "spring",
                                    stiffness: 300,
                                    damping: 24,
                                  }}
                                >
                                  <motion.div whileTap={{ scale: 0.96 }}>
                                    <Link
                                      href={`/templates?category=${cat.slug}`}
                                      onClick={onClose}
                                      className="relative block aspect-[4/3] overflow-hidden rounded-xl bg-orange-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                                    >
                                      {cat.thumbnail_url && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img
                                          src={cat.thumbnail_url}
                                          alt=""
                                          loading="lazy"
                                          className="absolute inset-0 h-full w-full object-cover"
                                        />
                                      )}
                                      <span className="absolute inset-0 bg-gradient-to-t from-stone-900/70 via-stone-900/5 to-transparent" />
                                      <span className="absolute inset-x-2.5 bottom-2 flex items-end justify-between gap-2">
                                        <span className={cn("truncate text-sm font-semibold text-white", display)}>
                                          {cat.name}
                                        </span>
                                        {typeof cat.template_count === "number" && (
                                          <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold leading-none text-orange-600">
                                            {cat.template_count}
                                          </span>
                                        )}
                                      </span>
                                    </Link>
                                  </motion.div>
                                </motion.li>
                              ))}
                            </ul>
                          )}

                          <Link
                            href="/templates"
                            onClick={onClose}
                            className={cn(
                              "mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600",
                              display,
                            )}
                          >
                            Browse all templates
                            <ArrowRight className="h-4 w-4" aria-hidden />
                          </Link>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.li>

                {NAV_LINKS.map((link) => (
                  <MenuLink
                    key={link.href}
                    href={link.href}
                    label={link.label}
                    active={isActive(link.href)}
                    onClose={onClose}
                  />
                ))}
                <MenuLink href={LEGAL_HREF} label="Privacy" active={isActive(LEGAL_HREF)} onClose={onClose} />
              </ul>
            </motion.nav>

            {/* Auth pinned to the bottom */}
            <div className="relative z-10 shrink-0 border-t border-stone-100 bg-white px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">
              {isLoadingAuth ? (
                <div className="h-12 animate-pulse rounded-xl bg-stone-100" />
              ) : user ? (
                <Link href="/dashboard" onClick={onClose} className={cn(primaryButton, "w-full", display)}>
                  {shine}
                  <span className="relative">Go to dashboard</span>
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    href="/login"
                    onClick={onClose}
                    className={cn(
                      "flex h-12 items-center justify-center rounded-xl border border-stone-200 bg-white px-4 text-sm font-semibold text-stone-800 transition-colors active:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60",
                      display,
                    )}
                  >
                    Log in
                  </Link>
                  <Link href="/register" onClick={onClose} className={cn(primaryButton, display)}>
                    {shine}
                    <span className="relative">Get started</span>
                  </Link>
                </div>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}