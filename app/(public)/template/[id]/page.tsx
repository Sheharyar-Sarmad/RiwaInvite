import type { Metadata } from "next";
import { SingleTemplateClient } from "@/components/public/sections/templates/SingleTemplateClient";
import { sql } from "@/db/connections/postgres_connection";
import settings from "@/config/settings_config";
import { BreadcrumbJsonLd } from "@/components/seo/BreadcrumbJsonLd";

const config = settings();

const BASE_URL = config.appUrl.replace(/\/$/, "");
const FALLBACK_OG_IMAGE = "/og-single-template-image.png";

// 1. Enhanced Dynamic Metadata
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const canonicalUrl = `${BASE_URL}/template/${id}`;

  try {
    const [template] = await sql`
      SELECT
        t.id,
        t.name,
        t.description,
        t.thumbnail_url AS "thumbnailUrl",
        c.name AS "categoryName"
      FROM templates t
      JOIN template_categories c
        ON t.category_id = c.id
      WHERE
        t.id = ${id}
        AND t.status = 'published'
      LIMIT 1
    `;

    // Do not index missing or unpublished templates.
    if (!template) {
      return {
        title: "Template Not Found | RiwaInvite",
        description:
          "This invitation template is unavailable or has been removed.",
        robots: {
          index: false,
          follow: true,
          googleBot: {
            index: false,
            follow: true,
          },
        },
      };
    }

    const templateName = template.name;
    const categoryName = template.categoryName;

    const title = `${templateName} ${categoryName} Invitation Template | RiwaInvite`;

    const description = template.description?.trim()
      ? template.description.trim().slice(0, 160)
      : `Explore the ${templateName} ${categoryName.toLowerCase()} invitation template on RiwaInvite. Customize your digital invitation and create a memorable event experience.`;

    // Resolve relative image paths into absolute URLs.
    const imageUrl = new URL(
      template.thumbnailUrl || FALLBACK_OG_IMAGE,
      BASE_URL,
    ).toString();

    const keywords = [
      templateName,
      `${templateName} invitation`,
      `${categoryName} invitation`,
      `${categoryName} invitation template`,
      "digital invitation",
      "online invitation",
      "customizable invitation",
      "RiwaInvite",
    ];

    return {
      metadataBase: new URL(BASE_URL),

      title: {
        absolute: title,
      },

      description,

      keywords,

      applicationName: "RiwaInvite",

      category: "Digital Invitations",

      alternates: {
        canonical: canonicalUrl,
      },

      // Explicitly allow indexing and following links.
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      },

      openGraph: {
        type: "website",
        locale: "en_PK",
        url: canonicalUrl,
        siteName: "RiwaInvite",
        title,
        description,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: `${templateName} ${categoryName} invitation template`,
          },
        ],
      },

      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [
          {
            url: imageUrl,
            alt: `${templateName} invitation template`,
          },
        ],
        creator: "@riwainvite",
      },
    };
  } catch (error) {
    console.error(`Failed to generate metadata for template ${id}:`, error);

    // Avoid indexing a page when its published template
    // information could not be verified.
    return {
      title: "Invitation Template | RiwaInvite",
      description:
        "Discover customizable digital invitation templates on RiwaInvite.",
      robots: {
        index: false,
        follow: true,
        googleBot: {
          index: false,
          follow: true,
        },
      },
    };
  }
}

export default async function SingleTemplatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  type TemplateBreadcrumb = {
    id: string;
    name: string;
  };

  let template: TemplateBreadcrumb | undefined;

  try {
    const [result] = await sql`
      SELECT
        id,
        name
      FROM templates
      WHERE
        id = ${id}
        AND status = 'published'
      LIMIT 1
    `;

    if (result) {
      template = result as unknown as TemplateBreadcrumb;
    }
  } catch (error) {
    console.error(`Failed to fetch template breadcrumb for ${id}:`, error);
  }

  const baseUrl = config.appUrl.replace(/\/$/, "");

  return (
    <main className="min-h-screen w-full bg-[#fdeadb]">
      {template && (
        <BreadcrumbJsonLd
          items={[
            {
              name: "Home",
              url: baseUrl,
            },
            {
              name: "Templates",
              url: `${baseUrl}/templates`,
            },
            {
              name: template.name,
            },
          ]}
        />
      )}

      <SingleTemplateClient id={id} />
    </main>
  );
}
