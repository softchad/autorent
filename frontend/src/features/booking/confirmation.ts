import { draftFromParams } from "./bookingDraft";
import { generateIdempotencyKey } from "./idempotency";

export function positiveId(value: string | null) {
  const id = value && /^[1-9]\d*$/.test(value) ? Number(value) : NaN;
  return Number.isSafeInteger(id) ? id : null;
}

export function confirmationParams(carId: number, params: URLSearchParams, dates?: { from: string; to: string }) {
  const values = (name: string) => {
    const all = params.getAll(name);
    return all.length > 1 ? all : all[0];
  };
  const holdId = positiveId(params.getAll("laikymas").length === 1 ? params.get("laikymas") : null);
  const draft = draftFromParams({
    carId: String(carId), from: dates?.from ?? values("dateFrom"), to: dates?.to ?? values("dateTo"),
    pickupHour: values("valanda"), extras: values("paslaugos"),
  });
  return { holdId, draft, location: params.get("location") ?? undefined };
}

export type ConfirmationInput = {
  holdId: number;
  extras: string[];
  pickupHour: number;
  termsVersion: string;
  expectedTotal: number;
};

export function confirmationAttempt(
  input: ConfirmationInput,
  previous?: { fingerprint: string; idempotencyKey: string },
) {
  const fingerprint = JSON.stringify([input.holdId, [...input.extras].sort(), input.pickupHour, input.termsVersion, input.expectedTotal]);
  return { ...input, fingerprint, idempotencyKey: previous?.fingerprint === fingerprint ? previous.idempotencyKey : generateIdempotencyKey() };
}
