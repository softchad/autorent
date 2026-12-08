import { BookingApiError } from "@/api/booking";

export function confirmErrorKind(error: unknown) {
  if (!(error instanceof BookingApiError) || error.kind !== "http" || (error.status ?? 0) >= 500) return "uncertain";
  if (error.status === 410) return "expired";
  if (error.status === 429) return "limited";
  if (error.status === 409) return "conflict";
  return "rejected";
}
