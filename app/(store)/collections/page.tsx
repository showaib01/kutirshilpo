import { getCollections } from "@/lib/products";
import Tiles from "../tiles";
export const dynamic = "force-dynamic";
export default async function Page() { return <main><h1>Collections</h1><Tiles items={await getCollections()} /></main>; }
