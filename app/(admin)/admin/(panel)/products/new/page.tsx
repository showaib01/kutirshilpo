import { requireAdmin } from "@/lib/guard";
import ProductForm from "../form";
export default async function New() {
  await requireAdmin();
  return (
    <main>
      <h1>Add New Product</h1>
      <ProductForm p={null} />
    </main>
  );
}
