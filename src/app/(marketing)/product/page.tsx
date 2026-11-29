import { ProductPage } from "@/features/marketing/components/product-page";
import { publicPageMetadata } from "@/features/marketing/metadata/site-metadata";

export const metadata = publicPageMetadata("product");
export default function Page() { return <ProductPage />; }
