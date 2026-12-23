import CityLandingPage, { cityMetadata } from "@/components/CityLandingPage";
import type { Metadata } from "next";

export const dynamic = "force-dynamic";
export const metadata: Metadata = cityMetadata("hyderabad");

export default function Page() {
  return <CityLandingPage cityKey="hyderabad" />;
}
