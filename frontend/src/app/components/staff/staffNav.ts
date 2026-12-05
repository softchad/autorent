// Portalo navigacija: moduliai → skyriai → puslapiai. Naujas puslapis – nauja eilutė čia.

// Tas pats rinkinys kaip backend SUPPORT_ROLES (support_service.py): kitiems /support grąžina 403.
export const SUPPORT_ROLES = new Set(["Administratorius", "Vadybininkas", "Klientų aptarnavimas"]);

export type StaffPage = {
  label: string;
  href: string;
  description: string;
  roles?: ReadonlySet<string>;
};

export type StaffSection = { label: string; pages: StaffPage[] };

export type StaffModule = {
  id: string;
  label: string;
  sections: StaffSection[];
};

export const staffNav: StaffModule[] = [
  { id: "today", label: "Šiandien", sections: [{ label: "Šiandien", pages: [
    { label: "Šiandien", href: "/dashboard", description: "Dienos suvestinė" },
  ] }] },
  { id: "reservations", label: "Rezervacijos", sections: [{ label: "Sąrašai", pages: [
    { label: "Rezervacijos", href: "/reservations", description: "Patvirtinimas, išdavimas, atšaukimas" },
    { label: "Užsakymai", href: "/orders", description: "Vykdomos ir užbaigtos nuomos" },
  ] }] },
  { id: "fleet", label: "Parkas", sections: [{ label: "Parkas", pages: [
    { label: "Parkas", href: "/fleet", description: "Automobiliai ir jų būsenos" },
  ] }] },
  { id: "clients", label: "Klientai", sections: [{ label: "Klientai", pages: [
    { label: "Klientai", href: "/clients", description: "Klientų registras" },
  ] }] },
  { id: "finance", label: "Finansai", sections: [{ label: "Finansai", pages: [
    { label: "Sąskaitos", href: "/invoices", description: "Sąskaitos ir jų PDF" },
  ] }] },
  { id: "support", label: "Pagalba", sections: [{ label: "Pagalba", pages: [
    { label: "Pagalba", href: "/support", description: "Klientų pokalbiai", roles: SUPPORT_ROLES },
  ] }] },
  { id: "employees", label: "Darbuotojai", sections: [{ label: "Darbuotojai", pages: [
    { label: "Darbuotojai", href: "/employees", description: "Darbuotojų sąrašas ir teisės" },
  ] }] },
];

export const PROFILE_HREF = "/profile";

// Palieka tik tuos puslapius, kuriuos darbuotojas gali atidaryti; tušti skyriai ir moduliai išmetami.
export function visibleNav(pareigos: string | undefined, nav: StaffModule[] = staffNav): StaffModule[] {
  return nav
    .map((module) => ({
      ...module,
      sections: module.sections
        .map((section) => ({
          ...section,
          pages: section.pages.filter((page) => !page.roles || (pareigos !== undefined && page.roles.has(pareigos))),
        }))
        .filter((section) => section.pages.length > 0),
    }))
    .filter((module) => module.sections.length > 0);
}

export const modulePages = (module: StaffModule) => module.sections.flatMap((section) => section.pages);

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + "/");

// Modulis aktyvus, kai dabartinis kelias priklauso vienam iš jo puslapių.
export function activeModuleId(pathname: string, nav: StaffModule[] = staffNav): string | null {
  return nav.find((module) => modulePages(module).some((page) => matches(pathname, page.href)))?.id ?? null;
}

export const isCurrentPage = (pathname: string, href: string) => matches(pathname, href);
