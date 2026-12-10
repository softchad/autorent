import { afterEach, describe, expect, it, vi } from "vitest";
import { customerFetch, isExpiredCustomerResponse, onCustomerSessionExpired, setCustomerSession } from "./customerSession";

afterEach(() => {
  setCustomerSession(null);
  vi.unstubAllGlobals();
});

describe("kliento sesijos pasibaigimas", () => {
  it("atpažįsta 401 tik tos pačios sesijos užklausai", () => {
    const session = { token: "kliento-raktas" };
    expect(isExpiredCustomerResponse(401, session, session)).toBe(true);
    expect(isExpiredCustomerResponse(401, { ...session }, session)).toBe(false);
    expect(isExpiredCustomerResponse(401, session, null)).toBe(false);
    expect(isExpiredCustomerResponse(403, session, session)).toBe(false);
  });

  it("apie dabartinės sesijos 401 praneša vieną kartą", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 401 }));
    vi.stubGlobal("fetch", fetchMock);
    const expired = vi.fn();
    const unsubscribe = onCustomerSessionExpired(expired);
    try {
      setCustomerSession("kliento-raktas");
      await Promise.all([customerFetch("kliento-raktas", "/me"), customerFetch("kliento-raktas", "/reservations")]);
      expect(expired).toHaveBeenCalledTimes(1);
      expect(expired).toHaveBeenCalledWith("kliento-raktas");
      expect(fetchMock.mock.calls[0][1].headers.get("Authorization")).toBe("Bearer kliento-raktas");
    } finally {
      unsubscribe();
    }
  });

  it("vėluojantis 401 neatjungia iš naujo pradėtos sesijos su tokiu pačiu raktu", async () => {
    const expired = vi.fn();
    const unsubscribe = onCustomerSessionExpired(expired);
    let resolve!: (response: Response) => void;
    vi.stubGlobal("fetch", () => new Promise<Response>((done) => { resolve = done; }));
    try {
      setCustomerSession("kliento-raktas");
      const pending = customerFetch("kliento-raktas", "/me");
      setCustomerSession("kliento-raktas");
      resolve(new Response(null, { status: 401 }));
      await pending;
      expect(expired).not.toHaveBeenCalled();
    } finally {
      unsubscribe();
    }
  });
});
