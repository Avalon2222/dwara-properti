import type { MetadataRoute } from "next";
import { site } from "@/content/site";

export default function robots(): MetadataRoute.Robots {
  // Selama masih demo, seluruh situs ditutup dari mesin pencari.
  return { rules: site.official ? { userAgent: "*", allow: "/" } : { userAgent: "*", disallow: "/" } };
}
