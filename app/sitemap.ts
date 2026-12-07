import type { MetadataRoute } from "next";
import settings from "@/config/settings_config";
import { sql } from "@/db/connections/postgres_connection";

const BASE_URL = settings().appUrl.replace(/\/$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const templates = await sql`
    SELECT id
    FROM templates
    WHERE status = 'published'
  `;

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
    {
      url: `${BASE_URL}/login`,
    },
    {
      url: `${BASE_URL}/register`,
    },
  ];

  const templatePages: MetadataRoute.Sitemap = templates.map(
    (template) => ({
      url: `${BASE_URL}/template/${encodeURIComponent(String(template.id))}`,
    }),
  );

  return [...staticPages, ...templatePages];
}