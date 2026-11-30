import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy",
  description: "BucketFox privacy policy — no analytics, no credential logging, no cookies. Your files go directly to your storage.",
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
