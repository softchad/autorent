import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  BookingApiError,
  confirmHold,
  createHold,
  fetchBookingRules,
  fetchCalendar,
  fetchExtras,
  fetchHold,
  fetchQuote,
  fetchTerms,
  releaseHold,
} from "./booking";

const request = vi.fn<typeof fetch>();
const period = { carId: 7, from: "2027-01-03", to: "2027-01-05" };
const payload = { automobilio_id: 7, date_from: period.from, date_to: period.to };
const hold = { galioja_iki: "2027-01-01T10:10:00.123456Z", serverio_laikas: "2027-01-01T10:00:00.987654Z" };
const confirm = {
  holdId: 12, idempotencyKey: "test-key-00000001", extras: ["vaikiska_kedute"],
  pickupHour: 17, termsVersion: "2026-11-24", expectedTotal: 98,
};

function respond(body: unknown, status = 200) {
  request.mockResolvedValueOnce(Response.json(body, { status }));
}

function sent(index = 0) {
  const [url, options] = request.mock.calls[index];
  return {
    url: new URL(String(url)),
    method: options?.method,
    headers: new Headers(options?.headers),
    body: typeof options?.body === "string" ? JSON.parse(options.body) : undefined,
  };
}

beforeEach(() => {
  request.mockReset();
  vi.stubGlobal("fetch", request);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("viešasis rezervavimo API", () => {
  it.each([
    [fetchBookingRules, "/booking-rules"],
    [fetchExtras, "/extras"],
    [fetchTerms, "/terms"],
  ] as const)("grąžina %s atsakymą be kliento sesijos", async (fetchPublic, path) => {
    respond({ example: true });
    await expect(fetchPublic()).resolves.toEqual({ example: true });
    expect(sent().url.pathname).toBe(`/api/v1/public${path}`);
    expect(sent().method).toBe("GET");
    expect(sent().headers.has("Authorization")).toBe(false);
  });

  it("siunčia kalendoriaus metus ir mėnesį", async () => {
    respond({ dienos: [] });
    await expect(fetchCalendar(7, 2027, 1)).resolves.toEqual({ dienos: [] });
    expect(sent().url.pathname).toBe("/api/v1/public/cars/7/calendar");
    expect(Object.fromEntries(sent().url.searchParams)).toEqual({ metai: "2027", menuo: "1" });
  });

  it("siunčia pasiūlymo pasirinkimus ir grąžina serverio sumą", async () => {
    respond({ viso: 98 });
    await expect(fetchQuote({ ...period, extras: confirm.extras })).resolves.toEqual({ viso: 98 });
    expect(sent().url.pathname).toBe("/api/v1/public/quote");
    expect(sent().method).toBe("POST");
    expect(sent().headers.get("Content-Type")).toBe("application/json");
    expect(sent().body).toEqual({ ...payload, paslaugos: confirm.extras });
  });

  it("perduoda kvietėjo atšaukimą", async () => {
    const caller = new AbortController();
    request.mockImplementationOnce(async (_url, init) => {
      expect(init?.signal?.aborted).toBe(false);
      caller.abort();
      init?.signal?.throwIfAborted();
      throw new Error("Užklausa turėjo būti atšaukta");
    });
    await expect(fetchBookingRules(caller.signal)).rejects.toMatchObject({ name: "AbortError" });
  });
});

describe("rezervavimo ryšio klaidos", () => {
  it("tinklo klaidą pateikia lietuviškai be HTTP kodo", async () => {
    request.mockRejectedValueOnce(new TypeError("fetch failed"));
    const response = fetchExtras();
    await expect(response).rejects.toBeInstanceOf(BookingApiError);
    await expect(response).rejects.toMatchObject({
      kind: "network", status: null, message: "Nepavyko susisiekti su serveriu.",
    });
  });

  it.each([
    ["vieša užklausa", 10_000, () => fetchBookingRules()],
    ["laikymo patvirtinimas", 15_000, () => confirmHold("kliento-bilietas", confirm)],
  ] as const)("%s nutraukiama po %i ms", async (_label, timeoutMs, send) => {
    vi.useFakeTimers();
    request.mockImplementationOnce((_url, options) => new Promise((_resolve, reject) => {
      options?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")), { once: true });
    }));

    const failure = expect(send()).rejects.toMatchObject({
      name: "BookingApiError", kind: "timeout", status: null, message: "Baigėsi užklausos laukimo laikas.",
    });
    await vi.advanceTimersByTimeAsync(timeoutMs - 1);
    expect(request.mock.calls[0][1]?.signal?.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await failure;
  });
});

describe("kliento laikymo API", () => {
  it("sukuria ir nuskaito laikymą su sesija bei milisekundžių tikslumu", async () => {
    respond(hold, 201);
    respond(hold);
    const normalized = { galioja_iki: "2027-01-01T10:10:00.123Z", serverio_laikas: "2027-01-01T10:00:00.987Z" };
    await expect(createHold("kliento-bilietas", period)).resolves.toEqual(normalized);
    await expect(fetchHold("kliento-bilietas", 12)).resolves.toEqual(normalized);
    expect(sent().url.pathname).toBe("/api/v1/customer/holds");
    expect(sent().method).toBe("POST");
    expect(sent().body).toEqual(payload);
    expect(sent(1).url.pathname).toBe("/api/v1/customer/holds/12");
    expect(sent(1).method).toBe("GET");
    expect(sent().headers.get("Authorization")).toBe("Bearer kliento-bilietas");
    expect(sent(1).headers.get("Authorization")).toBe("Bearer kliento-bilietas");
  });

  it("atleidžia laikymą ir priima 204 atsakymą be kūno", async () => {
    request.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(releaseHold("kliento-bilietas", 12)).resolves.toBeNull();
    expect(sent().url.pathname).toBe("/api/v1/customer/holds/12");
    expect(sent().method).toBe("DELETE");
    expect(sent().headers.get("Authorization")).toBe("Bearer kliento-bilietas");
  });

  it("pakartojant patvirtinimą siunčia tą patį pateiktą raktą ir užklausos kūną", async () => {
    respond({ rezervacijos_id: 21 }, 201);
    respond({ rezervacijos_id: 21 });
    await expect(confirmHold("kliento-bilietas", confirm)).resolves.toEqual({ rezervacijos_id: 21 });
    await expect(confirmHold("kliento-bilietas", confirm)).resolves.toEqual({ rezervacijos_id: 21 });
    expect(sent()).toEqual(sent(1));
    expect(sent().url.pathname).toBe("/api/v1/customer/holds/12/confirm");
    expect(sent().method).toBe("POST");
    expect(sent().headers.get("Idempotency-Key")).toBe(confirm.idempotencyKey);
    expect(sent().headers.get("Authorization")).toBe("Bearer kliento-bilietas");
    expect(sent().body).toEqual({
      paslaugos: confirm.extras, paemimo_valanda: 17, salygu_versija: confirm.termsVersion,
      sutinku_su_salygomis: true, tiketina_kaina: 98,
    });
  });

  it.each([401, 409, 410, 429])("išsaugo HTTP %i ir serverio pranešimą", async (status) => {
    respond({ detail: "Serverio paaiškinimas." }, status);
    const response = confirmHold("kliento-bilietas", confirm);
    await expect(response).rejects.toBeInstanceOf(BookingApiError);
    await expect(response).rejects.toMatchObject({ kind: "http", status, message: "Serverio paaiškinimas." });
  });

  it("išsaugo HTTP kodą, kai serverio atsakyme nėra JSON", async () => {
    request.mockResolvedValueOnce(new Response("Service unavailable", { status: 503 }));
    await expect(fetchExtras()).rejects.toMatchObject({
      status: 503, message: "Nepavyko įvykdyti rezervavimo užklausos.",
    });
  });
});
