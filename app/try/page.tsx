import type { Metadata } from "next";
import TryPage from "./try-client";
import { SITE_URL } from "@/lib/site";
import { SITE_CARD } from "@/lib/site-meta";

export const metadata: Metadata = {
  title: "Try DataDraft — free beta",
  description:
    "Free beta. Create an account and learn SQL through real NFL data in your browser.",
  openGraph: {
    title: "Try DataDraft — free beta",
    description:
      "Free beta. Create an account and learn SQL through real NFL data in your browser.",
    url: `${SITE_URL}/try`,
    images: [SITE_CARD],
  },
};

export default function TryRoute() {
  return <TryPage />;
}
