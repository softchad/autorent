import { customerFetch } from "./customerSession";
import type { CalendarDay } from "@/features/booking/calendarLogic";
import type {
  BookingRulesOut,
  LocationOut,
  RentalInfoOut,
  CancelRequest,
  CarCalendarOut,
  CustomerReservationOut,
  ExtraOut,
  HoldConfirmRequest,
  HoldCreate,
  HoldOut,
  QuoteOut,
  QuoteRequest,
  TermsOut,
} from "@/store/autorentApi";
import { extractErrorMessage } from "@/utils/extractErrorMessage";

const API = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export type CarCalendar = Omit<CarCalendarOut, "dienos"> & { dienos: CalendarDay[] };

type BookingPeriod = { carId: number; from: string; to: string };
type ConfirmInput = {
  holdId: number;
  idempotencyKey: string;
  extras: string[];
  pickupHour: number;
  termsVersion: string;
  expectedTotal?: number;
};

type RequestOptions = {
  method?: "POST" | "DELETE";
  token?: string;
  body?: QuoteRequest | HoldCreate | HoldConfirmRequest | CancelRequest;
  idempotencyKey?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
};

export class BookingApiError extends Error {
  constructor(
    public readonly kind: "http" | "network" | "timeout",
    message: string,
    public readonly status: number | null = null,
  ) {
    super(message);
    this.name = "BookingApiError";
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers({ Accept: "application/json" });
  if (options.body) headers.set("Content-Type", "application/json");
  if (options.idempotencyKey !== undefined) headers.set("Idempotency-Key", options.idempotencyKey);

  const controller = new AbortController();
  const abort = () => controller.abort();
  let timedOut = false;
  options.signal?.addEventListener("abort", abort);
  if (options.signal?.aborted) abort();
  const timer = setTimeout(() => {
    if (controller.signal.aborted) return;
    timedOut = true;
    abort();
  }, options.timeoutMs ?? 10_000);

  try {
    const url = `${API}/api/v1${path}`;
    const init: RequestInit = {
      method: options.method ?? "GET",
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
      cache: "no-store",
    };
    const response = await (options.token ? customerFetch(options.token, url, init) : fetch(url, init));

    if (!response.ok) {
      const body: unknown = await response.json().catch((error: unknown) => {
        if (controller.signal.aborted) throw error;
        return null;
      });
      throw new BookingApiError("http", extractErrorMessage(body, "Nepavyko įvykdyti rezervavimo užklausos."), response.status);
    }
    if (response.status === 204) return null as T;
    return await response.json();
  } catch (error) {
    if (error instanceof BookingApiError) throw error;
    if (timedOut) throw new BookingApiError("timeout", "Baigėsi užklausos laukimo laikas.");
    if (options.signal?.aborted) throw new DOMException("Užklausa atšaukta.", "AbortError");
    throw new BookingApiError("network", "Nepavyko susisiekti su serveriu.");
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", abort);
  }
}

function periodBody({ carId, from, to }: BookingPeriod): HoldCreate {
  return { automobilio_id: carId, date_from: from, date_to: to };
}

export function fetchBookingRules(signal?: AbortSignal): Promise<BookingRulesOut> {
  return request("/public/booking-rules", { signal });
}

export function fetchCalendar(carId: number, year: number, month: number, signal?: AbortSignal): Promise<CarCalendar> {
  const query = new URLSearchParams({ metai: String(year), menuo: String(month) });
  return request(`/public/cars/${carId}/calendar?${query}`, { signal });
}

export function fetchExtras(signal?: AbortSignal): Promise<ExtraOut[]> {
  return request("/public/extras", { signal });
}

export function fetchQuote(input: BookingPeriod & { extras: string[] }, signal?: AbortSignal): Promise<QuoteOut> {
  return request("/public/quote", {
    method: "POST",
    body: { ...periodBody(input), paslaugos: input.extras },
    signal,
  });
}

export function fetchTerms(signal?: AbortSignal): Promise<TermsOut> {
  return request("/public/terms", { signal });
}

function normalizeHold(hold: HoldOut): HoldOut {
  // Skirtingi naršyklių varikliai laiko žymas gali nuskaityti tik iki milisekundžių tikslumo.
  const milliseconds = (value: string) => value.replace(/(\.\d{3})\d+/, "$1");
  return {
    ...hold,
    galioja_iki: milliseconds(hold.galioja_iki),
    serverio_laikas: milliseconds(hold.serverio_laikas),
  };
}

export async function createHold(token: string, input: BookingPeriod, signal?: AbortSignal): Promise<HoldOut> {
  const hold = await request<HoldOut>("/customer/holds", {
    method: "POST", token, body: periodBody(input), signal,
  });
  return normalizeHold(hold);
}

export async function fetchHold(token: string, holdId: number, signal?: AbortSignal): Promise<HoldOut> {
  const hold = await request<HoldOut>(`/customer/holds/${holdId}`, { token, signal });
  return normalizeHold(hold);
}

export function releaseHold(token: string, holdId: number, signal?: AbortSignal): Promise<null> {
  return request(`/customer/holds/${holdId}`, { method: "DELETE", token, signal });
}

export function confirmHold(token: string, input: ConfirmInput, signal?: AbortSignal): Promise<CustomerReservationOut> {
  return request(`/customer/holds/${input.holdId}/confirm`, {
    method: "POST",
    token,
    idempotencyKey: input.idempotencyKey,
    body: {
      paslaugos: input.extras,
      paemimo_valanda: input.pickupHour,
      salygu_versija: input.termsVersion,
      sutinku_su_salygomis: true,
      tiketina_kaina: input.expectedTotal,
    },
    signal,
    timeoutMs: 15_000,
  });
}

export function fetchCustomerReservation(token: string, id: number, signal?: AbortSignal): Promise<CustomerReservationOut> {
  return request(`/customer/reservations/${id}`, { token, signal });
}

export function cancelCustomerReservation(token: string, id: number, expectedFee: number): Promise<CustomerReservationOut> {
  return request(`/customer/reservations/${id}/cancel`, {
    method: "POST", token, body: { tiketinas_mokestis: expectedFee },
  });
}

export function fetchPublicLocations(signal?: AbortSignal): Promise<LocationOut[]> {
  return request("/public/locations", { signal });
}

export function fetchRentalInfo(signal?: AbortSignal): Promise<RentalInfoOut> {
  return request("/public/rental-info", { signal });
}
