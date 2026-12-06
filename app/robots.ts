
import type { MetadataRoute } from "next";
import { sql } from "@/db/connections/postgres_connection";
import settings from "@/config/settings_config";

const config = settings();
const BASE_URL = config.appUrl.replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: BASE_URL,
    },
    {
      url: `${BASE_URL}/templates`,
    },
    {
      url: `${BASE_URL}/craft`,
    },
    {
      url: `${BASE_URL}/plans`,
    },
    {
      url: `${BASE_URL}/ethos`,
    },
    {
      url: `${BASE_URL}/legal`,
    },
  ];

  try {
    const templates = await sql`
      SELECT
        id,
        updated_at AS "updatedAt"
      FROM templates
      WHERE status = 'published'
      ORDER BY updated_at DESC
    `;

    const templatePages: MetadataRoute.Sitemap =
      templates.map((template) => ({
        url: `${BASE_URL}/template/${template.id}`,
        lastModified: template.updatedAt
          ? new Date(template.updatedAt)
          : undefined,
      }));

    return [...staticPages, ...templatePages];
  } catch (error) {
    console.error("Failed to generate template sitemap:", error);

    // Still provide the static public pages if the
    // template query fails.
    return staticPages;
  }
}
