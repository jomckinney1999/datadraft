import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your account — DataDraft",
  description: "Sign in with your email and password or with Google, and your progress follows you from device to device.",
  robots: { index: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
