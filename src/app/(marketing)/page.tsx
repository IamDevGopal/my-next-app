import { HomePage } from "@/features/marketing/components/home-page";
import { publicPageMetadata } from "@/features/marketing/metadata/site-metadata";

export const metadata = publicPageMetadata("home");
export default function Page() { return <HomePage />; }
