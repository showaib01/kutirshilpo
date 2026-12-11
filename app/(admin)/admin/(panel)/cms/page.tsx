import { requireAdmin } from "@/lib/guard";
import { getSettings } from "@/lib/settings";
import CmsForm from "./form";
export const dynamic = "force-dynamic";
export default async function Cms() {
  await requireAdmin();
  return <main><h1>Storefront CMS</h1><CmsForm s={await getSettings()} /></main>;
}
