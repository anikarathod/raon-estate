import CityLandingPage, { cityMetadata } from "@/components/CityLandingPage";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = cityMetadata("bangalore");

export default function Page() {
  return <CityLandingPage cityKey="bangalore" />;
}