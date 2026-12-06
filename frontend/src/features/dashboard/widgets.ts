// Suvestinės valdiklių registras. Naujas valdiklis – nauja eilutė čia ir komponentas DashboardWidgets.tsx.
import { SUPPORT_ROLES } from "@/app/components/staff/staffNav";

export type WidgetId = "issue" | "return" | "action" | "fleet" | "availability" | "revenue" | "service" | "branches";
export type WidgetSize = "S" | "M" | "L";

export type WidgetDef = {
  id: WidgetId;
  title: string;
  description: string;
  // Kiek 12 stulpelių tinklelio stulpelių užima kiekvienas leidžiamas dydis.
  sizes: Partial<Record<WidgetSize, number>>;
  defaultSize: WidgetSize;
  // Nenurodyta – matomas visiems darbuotojams.
  roles?: ReadonlySet<string>;
};

// Tas pats rinkinys kaip backend ROLE_PERMS su Perm.VIEW (permissions.py): jiems GET /invoices leidžiamas.
export const INVOICE_ROLES: ReadonlySet<string> = new Set(["Administratorius", "Vadybininkas", "Mechanikas", "Klientų aptarnavimas"]);

const LIST = { S: 3, M: 4, L: 6 };

export const WIDGETS: readonly WidgetDef[] = [
  { id: "issue", title: "Išduodama šiandien", description: "Sąrašas pagal valandą", sizes: LIST, defaultSize: "M" },
  { id: "return", title: "Grąžinama šiandien", description: "Vėluojantys viršuje", sizes: LIST, defaultSize: "M" },
  { id: "action", title: "Reikia veiksmo", description: "Patvirtinimai ir pokalbiai", sizes: LIST, defaultSize: "M" },
  { id: "fleet", title: "Parkas dabar", description: "Laisvi, išnuomoti, servise", sizes: { S: 3, M: 4 }, defaultSize: "S" },
  { id: "availability", title: "Laisvų automobilių artimiausias 7 dienas", description: "Kiek dar galima išnuomoti", sizes: { M: 5, L: 8 }, defaultSize: "M" },
  { id: "revenue", title: "Pajamos", description: "Tik su teise matyti sąskaitas", sizes: { S: 4, M: 6 }, defaultSize: "S", roles: INVOICE_ROLES },
  { id: "service", title: "Servise", description: "Automobiliai servise ir remonte", sizes: { S: 4, M: 6, L: 12 }, defaultSize: "M" },
  { id: "branches", title: "Padaliniai šiandien", description: "Visų miestų suvestinė", sizes: { M: 6, L: 12 }, defaultSize: "M" },
];

const byId = new Map(WIDGETS.map((widget) => [widget.id, widget]));

export const widgetDef = (id: WidgetId): WidgetDef => byId.get(id)!;
export const isWidgetId = (value: unknown): value is WidgetId => typeof value === "string" && byId.has(value as WidgetId);

export function canSeeWidget(def: WidgetDef, pareigos: string | undefined): boolean {
  return !def.roles || (pareigos !== undefined && def.roles.has(pareigos));
}

export const sizesOf = (def: WidgetDef) => (["S", "M", "L"] as const).filter((size) => def.sizes[size] !== undefined);

// Pokalbių eilutės „Reikia veiksmo“ valdiklyje – tik tiems, kuriems backend leidžia /support.
export const canSeeConversations = (pareigos: string | undefined) => pareigos !== undefined && SUPPORT_ROLES.has(pareigos);
