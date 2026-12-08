import { Suspense } from "react";
import { notFound } from "next/navigation";
import ConfirmBookingClient from "@/app/components/public/ConfirmBookingClient";
import { positiveId } from "@/features/booking/confirmation";

export default async function ConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
  const carId = positiveId((await params).id);
  if (carId === null) notFound();
  return <Suspense fallback={null}><ConfirmBookingClient key={carId} carId={carId} /></Suspense>;
}
