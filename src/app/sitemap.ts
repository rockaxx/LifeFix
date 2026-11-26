import type { MetadataRoute } from "next";
import { catalog } from "@/lib/tools";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/tools", "/scan", "/privacy", ...catalog.map((tool) => tool.path)].map((path) => ({
    url: `${siteUrl()}${path === "/" ? "" : path}`,
  }));
}
