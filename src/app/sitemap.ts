import type { MetadataRoute } from "next";
import { supabase } from "../utils/supabase";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.veloci.cat").replace(/\/$/, "");

  const routes = [
    "/",
    "/pilots",
    "/junior-racing-team",
    "/junior-racing-team/ford-focus",
    "/rallys",
    "/live",
    "/contacte",
    "/privacitat",
    "/avis-legal",
    "/cookies",
  ];

  const [{ data: pilots }, { data: events }] = await Promise.all([
    supabase.from("drivers").select("slug").eq("published", true),
    supabase.from("rally_events").select("id"),
  ]);

  return [
    ...routes.map((url) => ({
      url: base + url,
      changeFrequency:
        url === "/" || url === "/live"
          ? ("daily" as const)
          : url === "/privacitat" || url === "/avis-legal" || url === "/cookies"
          ? ("monthly" as const)
          : ("weekly" as const),
      priority:
        url === "/"
          ? 1
          : url === "/junior-racing-team" || url === "/live"
          ? 0.9
          : url === "/privacitat" || url === "/avis-legal" || url === "/cookies"
          ? 0.3
          : 0.7,
    })),
    ...(pilots || []).map((x) => ({
      url: `${base}/pilots/${x.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
    ...(events || []).map((x) => ({
      url: `${base}/rallys/${x.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
