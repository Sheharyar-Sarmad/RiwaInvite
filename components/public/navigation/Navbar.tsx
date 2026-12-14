"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type SVGProps,
  type SyntheticEvent,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChevronDown, Menu } from "lucide-react";

import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api/api_base";
import { MobileSidebar } from "./MobileSidebar";
import { NAV_LINKS, type NavCategory, type NavUser } from "./NavData";

const USER_ENDPOINT = "/user/dashboard/account_settings";
const CATEGORIES_ENDPOINT = "/public/templates/categories";
const LEGAL_HREF = "/legal";

const display = "font-[family-name:var(--font-display)]";
const body = "font-[family-name:var(--font-body)]";

/* Any modal, lightbox or dialog marks itself with one of these (Radix dialogs are covered too) */
const OVERLAY_SELECTOR =
  '[aria-modal="true"], [data-scroll-lock], dialog[open], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]';

/* True while any overlay is open anywhere on the page */
function useOverlayOpen() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      setOpen(!!document.querySelector(OVERLAY_SELECTOR));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        if (r.type === "attributes") {
          schedule();
          return;
        }
        for (const list of [r.addedNodes, r.removedNodes]) {
          for (let i = 0; i < list.length; i++) {
            const n = list[i] as Element;
            if (n.nodeType === 1 && (n.matches(OVERLAY_SELECTOR) || n.querySelector(OVERLAY_SELECTOR))) {
              schedule();
              return;
            }
          }
        }
      }
    });
    mo.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "data-scroll-lock", "open", "data-state"],
    });
    return () => {
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return open;
}

/* ---------- Socials ---------- */

type IconProps = SVGProps<SVGSVGElement>;

const stroke = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const FacebookIcon = (props: IconProps) => (
  <svg {...stroke} aria-hidden {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const InstagramIcon = (props: IconProps) => (
  <svg {...stroke} aria-hidden {...props}>
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

const WhatsAppIcon = (props: IconProps) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden {...props}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
  </svg>
);

const YoutubeIcon = (props: IconProps) => (
  <svg {...stroke} aria-hidden {...props}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.33 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "";

const SOCIALS = [
  {
    label: "Facebook",
    href: process.env.NEXT_PUBLIC_FACEBOOK_URL || "https://facebook.com",
    icon: FacebookIcon,
  },
  {
    label: "Instagram",
    href: process.env.NEXT_PUBLIC_INSTAGRAM_URL || "https://instagram.com",
    icon: InstagramIcon,
  },
  {
    label: "WhatsApp",
    href: WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}` : "https://wa.me/",
    icon: WhatsAppIcon,
  },
  {
    label: "YouTube",
    href: process.env.NEXT_PUBLIC_YOUTUBE_URL || "https://youtube.com",
    icon: YoutubeIcon,
  },
];

// Short description and icon tint for each entry in the shared SOCIALS list.
const SOCIAL_META: Record<string, { note: string; tone: string }> = {
  WhatsApp: { note: "Chat with us", tone: "bg-emerald-50 text-emerald-600" },
  Instagram: { note: "Designs and updates", tone: "bg-pink-50 text-pink-600" },
  Facebook: { note: "News and community", tone: "bg-blue-50 text-blue-600" },
  YouTube: { note: "Tutorials and demos", tone: "bg-red-50 text-red-600" },
};

function SocialMenu({ className, disabled = false }: { className?: string; disabled?: boolean }) {
  const [openRaw, setOpen] = useState(false);
  const open = openRaw && !disabled;
  const rootRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const byMouse = useRef(false);

  const show = () => {
    if (disabled) return;
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  // small delay so the pointer can cross from the button to the panel
  const hideSoon = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 140);
  };

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // a modal opening closes the menu and keeps it from reopening on hover
  useEffect(() => {
    if (disabled) setOpen(false);
  }, [disabled]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}
      onPointerEnter={(e) => {
        if (e.pointerType !== "mouse") return;
        byMouse.current = true;
        show();
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") hideSoon();
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls="social-menu"
        onClick={(e) => {
          // a real mouse click while hover already opened it should not close it
          if (disabled) return;
          if (e.detail > 0 && byMouse.current) return;
          setOpen((v) => !v);
        }}
        className={cn(
          "inline-flex h-10 items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 text-[15px] font-semibold tracking-tight text-stone-700 transition-colors hover:border-orange-300 hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60",
          open && "border-orange-300 text-orange-600",
          display,
        )}
      >
        <span aria-hidden className="hidden items-center -space-x-1.5 lg:flex">
          {[
            [WhatsAppIcon, "bg-emerald-100 text-emerald-600"],
            [InstagramIcon, "bg-pink-100 text-pink-600"],
            [YoutubeIcon, "bg-red-100 text-red-600"],
          ].map(([Icon, tone], i) => {
            const I = Icon as typeof WhatsAppIcon;
            return (
              <span
                key={i}
                className={cn("flex h-5 w-5 items-center justify-center rounded-full ring-2 ring-white", tone as string)}
              >
                <I className="h-2.5 w-2.5" />
              </span>
            );
          })}
        </span>
        <span className="hidden sm:inline">Connect</span>
        <WhatsAppIcon className="h-4 w-4 sm:hidden" />
        <ChevronDown
          className={cn(
            "h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
            open && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {/* The wrapper's top padding bridges the gap so hover never drops */}
      <div
        className={cn(
          "absolute right-0 top-full z-50 pt-2",
          open ? "pointer-events-auto" : "pointer-events-none",
        )}
      >
        <ul
          id="social-menu"
          data-open={open}
          className={cn(
            "relative w-64 origin-top-right rounded-xl border border-stone-200 bg-white p-1.5 shadow-[0_18px_40px_-16px_rgba(154,52,18,0.35)] transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] motion-reduce:transition-none",
            open
              ? "visible translate-y-0 scale-100 opacity-100"
              : "pointer-events-none invisible -translate-y-3 scale-95 opacity-0",
          )}
        >
          <span
            aria-hidden
            className="absolute -top-[7px] right-5 h-3 w-3 rotate-45 border-l border-t border-stone-200 bg-white"
          />
          {SOCIALS.map(({ label, href, icon: Icon }, i) => {
            const { note, tone } = SOCIAL_META[label];
            return (
              <li
                key={label}
                style={{ transitionDelay: open ? `${70 + i * 55}ms` : "0ms" }}
                className={cn(
                  "transition-[opacity,transform] duration-300 ease-out motion-reduce:transition-none",
                  open ? "translate-y-0 opacity-100" : "translate-y-2 opacity-0",
                )}
              >
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={open ? 0 : -1}
                  onClick={() => setOpen(false)}
                  className="group relative flex items-center gap-3 overflow-hidden rounded-lg p-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
                >
                  <span
                    aria-hidden
                    className="absolute inset-0 origin-left scale-x-0 bg-gradient-to-r from-orange-50 to-transparent transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                  />
                  <span
                    className={cn(
                      "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-6 group-hover:scale-110",
                      tone,
                    )}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </span>
                  <span className="relative flex min-w-0 flex-1 flex-col">
                    <span className={cn("text-sm font-semibold text-stone-900", display)}>
                      {label}
                    </span>
                    <span className={cn("text-xs text-stone-500", body)}>{note}</span>
                  </span>
                  <ArrowUpRight
                    aria-hidden
                    className="relative h-4 w-4 -translate-x-1 translate-y-1 text-orange-500 opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100"
                  />
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

/* ---------- Nav pieces ---------- */

// Same display face as the logo and the mobile drawer, so the whole bar reads as one voice.
const linkClass = cn(
  navigationMenuTriggerStyle(),
  "relative z-10 h-9 rounded-lg bg-transparent px-3.5 text-[15px] font-semibold tracking-tight text-stone-600 hover:bg-transparent hover:text-stone-900 focus:bg-transparent focus:text-stone-900 data-[state=open]:bg-transparent data-[state=open]:text-stone-900 data-[active=true]:bg-transparent",
  display,
);

type Track = (e: SyntheticEvent<HTMLElement>) => void;

function NavItem({
  href,
  label,
  active,
  onTrack,
}: {
  href: string;
  label: string;
  active: boolean;
  onTrack: Track;
}) {
  return (
    <NavigationMenuItem className="relative" onPointerEnter={onTrack} onFocus={onTrack}>
      <NavigationMenuLink asChild>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(
            linkClass,
            active &&
              "text-orange-600 hover:text-orange-600 after:absolute after:bottom-1 after:left-1/2 after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-orange-500",
          )}
        >
          {label}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
}

function CategoryThumb({ cat }: { cat: NavCategory }) {
  return (
    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-orange-50 ring-1 ring-orange-100">
      {cat.thumbnail_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={cat.thumbnail_url}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
      ) : (
        <span className={cn("flex h-full w-full items-center justify-center text-base font-bold text-orange-500", display)}>
          {cat.name.charAt(0)}
        </span>
      )}
    </span>
  );
}

function PrimaryCta({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cn(
        "group relative inline-flex h-10 items-center overflow-hidden rounded-lg bg-orange-500 px-4 text-[15px] font-semibold tracking-tight text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_8px_18px_-8px_rgba(249,115,22,0.85)] transition-all duration-300 hover:-translate-y-px hover:bg-orange-600 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_12px_22px_-8px_rgba(249,115,22,0.9)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 focus-visible:ring-offset-2",
        display,
      )}
    >
      <span className="relative">{children}</span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[120%] group-hover:opacity-100"
      />
    </Link>
  );
}

/* ---------- Navbar ---------- */

type Pill = { x: number; w: number; show: boolean; snap: boolean };

export function Navbar() {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [categories, setCategories] = useState<NavCategory[]>([]);
  const [user, setUser] = useState<NavUser | null>(null);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [pill, setPill] = useState<Pill>({ x: 0, w: 0, show: false, snap: true });
  const overlayOpen = useOverlayOpen();
  const progressRef = useRef<HTMLDivElement>(null);

  // The white pill glides to whichever link is hovered or focused.
  const track: Track = (e) => {
    const { offsetLeft: x, offsetWidth: w } = e.currentTarget;
    setPill((p) => ({ x, w, show: true, snap: !p.show }));
  };
  const untrack = () => setPill((p) => ({ ...p, show: false }));

  // One passive scroll listener, throttled to animation frames.
  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
      }
      setScrolled(y > 16);
      if (y > last && y > 120) setHidden(true);
      else if (y < last) setHidden(false);
      last = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    apiClient
      .get<{ user?: NavUser | null }>(USER_ENDPOINT, { signal })
      .then(({ data }) => setUser(data?.user ?? null))
      .catch(() => {}) // signed-out visitors end up here
      .finally(() => {
        if (!signal.aborted) setLoadingAuth(false);
      });

    apiClient
      .get<{ data?: NavCategory[] }>(CATEGORIES_ENDPOINT, { signal })
      .then(({ data }) => {
        if (Array.isArray(data?.data)) setCategories(data.data);
      })
      .catch(() => {})
      .finally(() => {
        if (!signal.aborted) setLoadingCategories(false);
      });

    return () => controller.abort();
  }, []);

  const isActive = useCallback(
    (href: string) => (href === "/" ? pathname === "/" : !!pathname?.startsWith(href)),
    [pathname],
  );

  // Slide away on scroll-down, and whenever a modal, lightbox or dialog is open.
  const away = (hidden || overlayOpen) && !mobileOpen;

  return (
    <>
      <header
        inert={away}
        className={cn(
          "pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center transition-transform duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          away && "-translate-y-[140%]",
        )}
      >
        {/* The bar morphs from a full-width strip into a floating island on scroll */}
        <div
          className={cn(
            "pointer-events-auto relative border backdrop-blur-md transition-[width,max-width,margin-top,border-radius,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
            scrolled
              ? "mt-3 w-[calc(100%-1.5rem)] max-w-6xl rounded-2xl border-stone-200/80 bg-white/80 shadow-[0_14px_34px_-14px_rgba(28,25,23,0.32)]"
              : "mt-0 w-full max-w-[120rem] rounded-none border-transparent border-b-stone-200/60 bg-white/70",
          )}
        >
          <div
            className={cn(
              "mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 transition-[height] duration-500 sm:px-6 lg:px-8",
              scrolled ? "h-14" : "h-[72px]",
            )}
          >
            <Link
              href="/"
              aria-label="Riwainvite home"
              className="group flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
            >
              <span className="relative inline-flex">
                <span
                  aria-hidden
                  className="absolute inset-0 rounded-full bg-orange-400/50 opacity-0 blur-md transition-opacity duration-500 group-hover:opacity-100"
                />
                <Image
                  src="/logo.png"
                  alt=""
                  width={36}
                  height={36}
                  priority
                  className="relative h-9 w-9 object-contain transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-rotate-6 group-hover:scale-110"
                />
              </span>
              <span className={cn("text-[1.45rem] font-bold tracking-tight text-stone-900", display)}>
                Riwainvite
              </span>
            </Link>

            {/* Desktop navigation */}
            <NavigationMenu viewport={false} className="hidden md:flex">
              <NavigationMenuList
                onMouseLeave={untrack}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node)) untrack();
                }}
                className="relative gap-0.5 rounded-xl bg-stone-100/70 p-1 ring-1 ring-stone-200/60"
              >
                {/* sliding hover pill */}
                <li
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-y-1 left-0 rounded-lg bg-white shadow-sm ring-1 ring-stone-200/70 motion-reduce:transition-none",
                    pill.snap
                      ? "transition-opacity duration-150"
                      : "transition-[transform,width,opacity] duration-300 ease-[cubic-bezier(0.34,1.2,0.64,1)]",
                  )}
                  style={{ width: pill.w, transform: `translateX(${pill.x}px)`, opacity: pill.show ? 1 : 0 }}
                />

                <NavigationMenuItem className="relative" onPointerEnter={track} onFocus={track}>
                  <NavigationMenuTrigger className={cn(linkClass, isActive("/templates") && "text-orange-600")}>
                    Templates
                  </NavigationMenuTrigger>
                  <NavigationMenuContent className="rounded-2xl border-stone-200 bg-white p-3 shadow-[0_24px_50px_-20px_rgba(154,52,18,0.35)]">
                    <div className="w-[520px]">
                      {loadingCategories ? (
                        <ul className="grid grid-cols-2 gap-1">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <li key={i} className="flex items-center gap-3 p-2">
                              <div className="h-12 w-12 animate-pulse rounded-xl bg-stone-100" />
                              <div className="h-3 w-24 animate-pulse rounded bg-stone-100" />
                            </li>
                          ))}
                        </ul>
                      ) : categories.length === 0 ? (
                        <p className={cn("w-[240px] p-2 text-sm text-stone-500", body)}>
                          Templates couldn’t be loaded. Refresh to try again.
                        </p>
                      ) : (
                        <ul className="grid grid-cols-2 gap-1">
                          {categories.map((cat) => (
                            <li key={cat.id}>
                              <NavigationMenuLink asChild>
                                <Link
                                  href={`/templates?category=${cat.slug}`}
                                  className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-orange-50/70 focus-visible:bg-orange-50/70 focus-visible:outline-none"
                                >
                                  <CategoryThumb cat={cat} />
                                  <span className="flex min-w-0 flex-col">
                                    <span
                                      className={cn(
                                        "truncate text-sm font-semibold text-stone-900 transition-colors group-hover:text-orange-600",
                                        display,
                                      )}
                                    >
                                      {cat.name}
                                    </span>
                                    {typeof cat.template_count === "number" && (
                                      <span className={cn("text-xs text-stone-500", body)}>
                                        {cat.template_count} {cat.template_count === 1 ? "template" : "templates"}
                                      </span>
                                    )}
                                  </span>
                                </Link>
                              </NavigationMenuLink>
                            </li>
                          ))}
                        </ul>
                      )}
                      <div className="mt-2 flex items-center justify-between border-t border-stone-100 px-2 pt-3">
                        <span className={cn("text-sm text-stone-500", body)}>Not sure yet?</span>
                        <NavigationMenuLink asChild>
                          <Link
                            href="/templates"
                            className={cn(
                              "text-sm font-semibold text-orange-600 hover:text-orange-700 focus-visible:outline-none focus-visible:underline",
                              display,
                            )}
                          >
                            Browse all templates
                          </Link>
                        </NavigationMenuLink>
                      </div>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>

                {NAV_LINKS.map((link) => (
                  <NavItem
                    key={link.href}
                    href={link.href}
                    label={link.label}
                    active={isActive(link.href)}
                    onTrack={track}
                  />
                ))}
                <NavItem href={LEGAL_HREF} label="Privacy" active={isActive(LEGAL_HREF)} onTrack={track} />
              </NavigationMenuList>
            </NavigationMenu>

            {/* Desktop actions */}
            <div className="hidden items-center gap-2 md:flex">
              <SocialMenu disabled={overlayOpen} />
              {loadingAuth ? (
                <div className="h-10 w-32 animate-pulse rounded-lg bg-stone-100" />
              ) : user ? (
                <PrimaryCta href="/dashboard">Dashboard</PrimaryCta>
              ) : (
                <>
                  <Link
                    href="/login"
                    className={cn(
                      "inline-flex h-10 items-center rounded-lg px-3 text-[15px] font-semibold tracking-tight text-stone-600 transition-colors hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60",
                      display,
                    )}
                  >
                    Log in
                  </Link>
                  <PrimaryCta href="/register">Get started</PrimaryCta>
                </>
              )}
            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-2 md:hidden">
              <SocialMenu disabled={overlayOpen} />
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                aria-expanded={mobileOpen}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-700 transition-colors hover:text-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400/60"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Reading progress, tucked into the bottom edge of the bar */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-5 bottom-0 h-0.5 overflow-hidden rounded-full"
          >
            <div
              ref={progressRef}
              className="h-full origin-left scale-x-0 bg-gradient-to-r from-orange-400 to-orange-600"
            />
          </div>
        </div>
      </header>

      <MobileSidebar
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        categories={categories}
        user={user}
        isLoadingCategories={loadingCategories}
        isLoadingAuth={loadingAuth}
      />
    </>
  );
}