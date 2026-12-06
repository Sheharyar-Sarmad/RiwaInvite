import settings from "@/config/settings_config";

const SITE_URL = settings().appUrl;

const ORGANIZATION_ID = `${SITE_URL}/#organization`;
const WEBSITE_ID = `${SITE_URL}/#website`;
const SOFTWARE_ID = `${SITE_URL}/#software`;

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    // --------------------------------------------------
    // 1. Organization
    // --------------------------------------------------
    {
      "@type": "Organization",
      "@id": ORGANIZATION_ID,
      name: "RiwaInvite",
      url: SITE_URL,
      description:
        "RiwaInvite is a digital invitation and event-management platform that helps people create personalized invitations, share event pages, collect RSVPs, and manage their guests.",
      knowsAbout: [
        "Digital invitations",
        "Online event invitations",
        "Event management",
        "RSVP management",
        "Guest management",
        "Invitation templates",
        "Event planning",
        "Personalized invitations",
      ],
    },

    // --------------------------------------------------
    // 2. Website
    // --------------------------------------------------
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      url: SITE_URL,
      name: "RiwaInvite",
      description:
        "Create, personalize, and share digital invitations with RiwaInvite. Manage event guests, collect RSVPs, and organize your invitations from one platform.",
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
      about: {
        "@id": SOFTWARE_ID,
      },
    },

    // --------------------------------------------------
    // 3. Software Application
    // --------------------------------------------------

    {
      "@type": "SoftwareApplication",
      "@id": SOFTWARE_ID,
      name: "RiwaInvite",
      url: SITE_URL,
      description:
        "RiwaInvite is a digital invitation and event-management platform where users can explore and edit invitation templates for free, then purchase individual templates or subscribe to a suitable plan to publish invitations, share event links, collect RSVPs, and manage their events.",
      applicationCategory: "LifestyleApplication",
      applicationSubCategory: "Digital Invitation and Event Management",
      operatingSystem: "Web",
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      provider: {
        "@id": ORGANIZATION_ID,
      },
      mainEntityOfPage: {
        "@id": `${SITE_URL}/#webpage`,
      },
      featureList: [
        "Free access to the platform",
        "Free invitation template exploration",
        "Free invitation template editing",
        "Individual invitation template purchases",
        "Subscription-based access to eligible features",
        "Digital invitation creation",
        "Personalized invitation design",
        "Shareable invitation pages",
        "Online RSVP collection",
        "RSVP tracking and management",
        "Event guest management",
        "Guest organization",
        "Seating organization",
        "Event analytics and reporting",
        "AI-assisted invitation creation",
        "Invitation management dashboard",
      ],
    },
    // --------------------------------------------------
    // 4. Homepage
    // --------------------------------------------------
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: SITE_URL,
      name: "RiwaInvite | Digital Invitations and Event Management",
      description:
        "Create beautiful personalized digital invitations, share event pages, collect RSVPs, and manage your guests with RiwaInvite.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      about: {
        "@id": SOFTWARE_ID,
      },
      mainEntity: {
        "@id": SOFTWARE_ID,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },

    // --------------------------------------------------
    // 5. Invitation Templates Page
    // --------------------------------------------------
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}/templates#webpage`,
      url: `${SITE_URL}/templates`,
      name: "Digital Invitation Templates | RiwaInvite",
      description:
        "Explore RiwaInvite's collection of digital invitation templates and find a design for your event.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      about: {
        "@id": SOFTWARE_ID,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },

    // --------------------------------------------------
    // 6. Craft Page
    // --------------------------------------------------
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/craft#webpage`,
      url: `${SITE_URL}/craft`,
      name: "Custom Invitation Crafting | RiwaInvite",
      description:
        "Discover RiwaInvite's custom invitation crafting service for personalized invitation designs.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      about: {
        "@id": SOFTWARE_ID,
      },
      mainEntity: {
        "@id": `${SITE_URL}/#craft-service`,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },

    {
      "@type": "Service",
      "@id": `${SITE_URL}/#craft-service`,
      name: "Custom Invitation Crafting",
      serviceType: "Custom Digital Invitation Design",
      description:
        "A personalized invitation crafting service for customers seeking custom-designed digital invitations.",
      provider: {
        "@id": ORGANIZATION_ID,
      },
      url: `${SITE_URL}/craft`,
    },

    // --------------------------------------------------
    // 7. Plans Page
    // --------------------------------------------------
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/plans#webpage`,
      url: `${SITE_URL}/plans`,
      name: "Plans and Pricing | RiwaInvite",
      description:
        "Explore RiwaInvite's available plans and pricing for digital invitations and event-management features.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      about: {
        "@id": SOFTWARE_ID,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },

    // --------------------------------------------------
    // 8. Ethos Page
    // --------------------------------------------------
    {
      "@type": "AboutPage",
      "@id": `${SITE_URL}/ethos#webpage`,
      url: `${SITE_URL}/ethos`,
      name: "About RiwaInvite",
      description:
        "Learn about RiwaInvite, its purpose, and its approach to digital invitations and event management.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      about: {
        "@id": ORGANIZATION_ID,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },

    // --------------------------------------------------
    // 9. Legal Page
    // --------------------------------------------------
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/legal#webpage`,
      url: `${SITE_URL}/legal`,
      name: "Legal Information | RiwaInvite",
      description:
        "Read the legal information and policies governing the use of RiwaInvite.",
      isPartOf: {
        "@id": WEBSITE_ID,
      },
      publisher: {
        "@id": ORGANIZATION_ID,
      },
      inLanguage: "en",
    },
  ],
};

export function JsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
