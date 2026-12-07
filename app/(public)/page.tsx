import type { Metadata, Viewport } from "next";

// --- Sections ---
import { HomeHero } from "@/components/public/sections/home/HomeHero";
import { WhyRiwainvite } from "@/components/public/sections/home/WhyRiwainvite";
import { TemplatesMarquee } from "@/components/public/sections/home/TemplatesMarquee";
import HowItWorks from "@/components/public/sections/home/HowItWorks";
import { PricingPreview } from "@/components/public/sections/home/PricingPreview";
import { FAQ } from "@/components/public/sections/home/FAQ";
import { CinematicShowcase } from "@/components/public/sections/home/CinematicShowcase";
import settings from "@/config/settings_config";
import { CraftTeaser } from "@/components/public/sections/home/CraftTeaser";

const config = settings();

const siteName = "RiwaInvite";

const homeTitle = "RiwaInvite | Digital Wedding & Event Invitations";

const homeDescription =
  "Create beautiful digital wedding and event invitations with RiwaInvite. Customize elegant designs, share your invitation online, and collect guest RSVPs in one place."
  
export const metadata: Metadata = {
  metadataBase: new URL(config.appUrl),

  title: {
    default: homeTitle,
    template: "%s | RiwaInvite",
  },

  description: homeDescription,

  keywords: [
    // Brand
    "RiwaInvite",
    "RiwaInvite digital invitations",
    "RiwaInvite wedding invitations",

    // Core invitation searches
    "digital wedding invitations",
    "digital wedding invite",
    "online wedding invitations",
    "digital event invitations",
    "online event invitations",
    "digital invitation maker",
    "online invitation maker",
    "wedding invitation maker",
    "online wedding invitation maker",

    // Templates and customization
    "wedding invitation templates",
    "wedding invite templates",
    "digital wedding invitation templates",
    "digital invitation templates",
    "wedding invitation template",
    "custom wedding invitations",
    "custom digital invitations",
    "personalized digital invitations",
    "personalized wedding invitations",
    "online wedding invitation design",
    "wedding invitation card design",

    // Premium and design intent
    "luxury digital wedding invitations",
    "premium digital invitations",
    "elegant wedding invitations",
    "modern wedding invitations",
    "custom event invitation designs",

    // Events
    "birthday invitation maker",
    "birthday invitations online",
    "engagement invitations online",
    "anniversary invitations online",
    "party invitation maker",
    "online party invitations",
    "digital event invitation maker",

    // RSVP and sharing
    "wedding invitations with RSVP",
    "digital invitations with RSVP",
    "online RSVP invitations",
    "wedding RSVP tracking",
    "online RSVP management",
    "guest RSVP management",
    "wedding invitation website",
    "shareable wedding invitations",
    "paperless wedding invitations",
    "electronic wedding invitations",

    // Product features
    "AI invitation design",
    "AI wedding invitation maker",
    "personalized event invitations",
  ],
  authors: [
    {
      name: siteName,
      url: config.appUrl,
    },
  ],

  creator: siteName,
  publisher: siteName,

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  openGraph: {
    type: "website",
    title: homeTitle,
    description: homeDescription,
    url: new URL("/", config.appUrl).toString(),
    siteName,
    images: [
      {
        url: "/og-home-image.jpg",
        width: 1200,
        height: 630,
        alt: "RiwaInvite — Beautiful Digital Wedding and Event Invitations",
        type: "image/jpeg",
      },
    ],
    locale: "en_US",
  },

  twitter: {
    card: "summary_large_image",
    title: homeTitle,
    description: homeDescription,
    images: ["/og-home-image.jpg"],
  },

  applicationName: siteName,

  appleWebApp: {
    capable: true,
    title: siteName,
    statusBarStyle: "default",
  },

  formatDetection: {
    telephone: false,
  },

  category: "technology",
};

export const viewport: Viewport = {
  themeColor: "#fdeadb",
  colorScheme: "light",
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#fffafb]">
      <HomeHero />
      <WhyRiwainvite />
      <TemplatesMarquee />

      <CraftTeaser />

      <CinematicShowcase />

      <HowItWorks />

      <PricingPreview />
      <FAQ />
    </main>
  );
}
