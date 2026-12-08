import { notFound } from "next/navigation";
import ReservationDetails from "@/app/components/public/ReservationDetails";
import { positiveId } from "@/features/booking/confirmation";

export default async function ReservationPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pateikta?: string }>;
}) {
  const id = positiveId((await params).id);
  if (id === null) notFound();
  return <ReservationDetails id={id} submitted={(await searchParams).pateikta === "1"} />;
}