// Statiniai vieši puslapiai svetainės žemėlapiui (sitemap.ts).
export const PUBLIC_ROUTES = [
  "/",
  "/apie-mus",
  "/karjera",
  "/nuomos-taisykles",
  "/privatumo-politika",
  "/automobiliai",
  "/paskyra",
  "/kontaktai",
  "/kelioniu-patarimai",
];

// Darbuotojų portalo keliai – app/(staff) aplankai (sutapimą tikrina publicRoutes.test.ts). Tik jiems reikia prisijungti;
// visi kiti adresai vieši, todėl neegzistuojantis rodo „Puslapis nerastas“, o ne prisijungimo langą. Naudoja middleware.ts, AuthGuard.tsx ir Layout.tsx.
export const STAFF_ROUTES = [
  "/clients",
  "/dashboard",
  "/employees",
  "/fleet",
  "/invoices",
  "/orders",
  "/profile",
  "/reservations",
  "/support",
];

export function isStaffPath(pathname: string): boolean {
  return STAFF_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}
