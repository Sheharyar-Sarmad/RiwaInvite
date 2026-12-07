import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/login",
          "/register",
          "/templates",
          "/template/",
          "/craft",
          "/plans",
          "/ethos",
          "/legal",
        ],
        disallow: [
          "/api/",
          "/dashboard/",
          "/admin/",
          "/checkout/",
          "/invite/",
          "/preview/",
        ],
      },
    ],
    sitemap: "https://www.riwainvite.com/sitemap.xml",
  };
}