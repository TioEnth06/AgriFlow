import type { Metadata } from "next";
import { DealDetail } from "@/components/deal-detail";

export const metadata: Metadata = {
  title: "Deal",
};

export default function DealPage({ params }: { params: { id: string } }) {
  return <DealDetail id={params.id} />;
}
