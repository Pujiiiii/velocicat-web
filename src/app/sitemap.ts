import type { MetadataRoute } from "next";
import { supabase } from "../utils/supabase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://velocicat.cat").replace(/\/$/, "");

  const routes = [
    "/",
    "/escuderia",
    "/uneix-te",
    "/pilots",
    "/flota",
    "/rallys",
    "/live",
    "/resultats",
    "/noticies",
    "/galeria",
    "/patrocinadors",
    "/contacte",
    "/privacitat",
    "/avis-legal",
  ];

  const [{ data: pilots }, { data: news }, { data: cars }, { data: events }] = await Promise.all([
    supabase.from("drivers").select("slug").eq("published", true),
    supabase.from("news_posts").select("slug,published_at").eq("published", true),
    supabase.from("rally_cars").select("id"),
    supabase.from("rally_events").select("id"),
  ]);

  return [
    ...routes.map((url) => ({
      url: base + url,
      changeFrequency:
        url === "/" || url === "/live"
          ? ("daily" as const)
          : url === "/privacitat" || url === "/avis-legal"
          ? ("monthly" as const)
          : ("weekly" as const),
      priority:
        url === "/"
          ? 1
          : url === "/live" || url === "/uneix-te"
          ? 0.9
          : url === "/privacitat" || url === "/avis-legal"
          ? 0.3
          : 0.7,
    })),
    ...(pilots || []).map((x) => ({
      url: `${base}/pilots/${x.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...(news || []).map((x) => ({
      url: `${base}/noticies/${x.slug}`,
      lastModified: x.published_at || undefined,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...(cars || []).map((x) => ({
      url: `${base}/flota/${x.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    ...(events || []).map((x) => ({
      url: `${base}/rallys/${x.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
