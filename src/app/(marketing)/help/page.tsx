import { HelpPage } from "@/features/marketing/components/help-page";
import { publicPageMetadata } from "@/features/marketing/metadata/site-metadata";

export const metadata = publicPageMetadata("help");
export default function Page() { return <HelpPage />; }
