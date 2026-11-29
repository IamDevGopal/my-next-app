import { AboutPage } from "@/features/marketing/components/about-page";
import { publicPageMetadata } from "@/features/marketing/metadata/site-metadata";

export const metadata = publicPageMetadata("about");
export default function Page() { return <AboutPage />; }
