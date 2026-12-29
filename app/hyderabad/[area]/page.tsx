import type { Metadata } from "next";
import AreaLandingPage, { areaMetadata } from "@/components/AreaLandingPage";

export const revalidate = 60;
export const dynamicParams = true;

type Props = { params: Promise<{ area: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return areaMetadata("hyderabad", (await params).area);
}

export default async function Page({ params }: Props) {
  return <AreaLandingPage cityKey="hyderabad" slug={(await params).area} />;
}
