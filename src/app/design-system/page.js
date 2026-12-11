import { notFound } from "next/navigation";
import Showcase from "@/components/design-system/Showcase";
export const metadata = { title: "Design system", robots: { index: false, follow: false } };
export default function DesignSystemPage() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <Showcase />;
}
