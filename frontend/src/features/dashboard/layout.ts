// Suvestinės išdėstymas: grynosios funkcijos be React ir localStorage.
import { WIDGETS, canSeeWidget, isWidgetId, widgetDef, type WidgetId, type WidgetSize } from "./widgets";

export type LayoutItem = { id: WidgetId; size: WidgetSize; visible: boolean };
export type Layout = LayoutItem[];

export type TemplateId = "vadybininkas" | "isdavimas" | "aptarnavimas";

export const TEMPLATES: readonly { id: TemplateId; label: string; widgets: readonly WidgetId[] }[] = [
  { id: "vadybininkas", label: "Vadybininkas", widgets: ["issue", "return", "action", "fleet", "availability", "revenue", "service", "branches"] },
  { id: "isdavimas", label: "Išdavimo punktas", widgets: ["issue", "return", "fleet", "availability", "service", "branches"] },
  { id: "aptarnavimas", label: "Klientų aptarnavimas", widgets: ["action", "issue", "return", "availability", "fleet"] },
];

export const storageKey = (darbuotojoId: number) => `autorent.dashboard.v1.${darbuotojoId}`;

export function templateForRole(pareigos: string | undefined): TemplateId {
  if (pareigos === "Administratorius" || pareigos === "Vadybininkas") return "vadybininkas";
  if (pareigos === "Klientų aptarnavimas") return "aptarnavimas";
  return "isdavimas";
}

// Šablono valdikliai – pirmi ir matomi; likę registro valdikliai – gale, paslėpti, kad juos būtų galima įjungti.
export function layoutFromTemplate(templateId: TemplateId): Layout {
  const template = TEMPLATES.find((t) => t.id === templateId)!;
  const shown = template.widgets.map((id) => ({ id, size: widgetDef(id).defaultSize, visible: true }));
  const rest = WIDGETS.filter((w) => !template.widgets.includes(w.id)).map((w) => ({ id: w.id, size: w.defaultSize, visible: false }));
  return [...shown, ...rest];
}

export const defaultLayout = (pareigos: string | undefined) => layoutFromTemplate(templateForRole(pareigos));

// Išsaugotą išdėstymą suderina su dabartiniu registru: nežinomi ir pasikartojantys id išmetami, netinkamas dydis
// pakeičiamas numatytu, nauji registro valdikliai pridedami gale (matomi, jei jie yra pareigų šablone).
export function reconcileLayout(saved: unknown, pareigos: string | undefined): Layout {
  if (!Array.isArray(saved)) return defaultLayout(pareigos);
  const seen = new Set<WidgetId>();
  const items: Layout = [];
  for (const raw of saved) {
    if (!raw || typeof raw !== "object") continue;
    const { id, size, visible } = raw as Record<string, unknown>;
    if (!isWidgetId(id) || seen.has(id)) continue;
    seen.add(id);
    const def = widgetDef(id);
    const validSize = typeof size === "string" && def.sizes[size as WidgetSize] !== undefined;
    items.push({ id, size: validSize ? (size as WidgetSize) : def.defaultSize, visible: visible !== false });
  }
  const fallback = defaultLayout(pareigos);
  for (const item of fallback) {
    if (!seen.has(item.id)) items.push(item);
  }
  return items;
}

// Rodomi tik įjungti valdikliai, kuriuos šios pareigos gali matyti, net jei išsaugotame išdėstyme jie įjungti.
export const shownItems = (layout: Layout, pareigos: string | undefined) =>
  layout.filter((item) => item.visible && canSeeWidget(widgetDef(item.id), pareigos));

export const setVisible = (layout: Layout, id: WidgetId, visible: boolean): Layout =>
  layout.map((item) => (item.id === id ? { ...item, visible } : item));

export const setSize = (layout: Layout, id: WidgetId, size: WidgetSize): Layout =>
  layout.map((item) => (item.id === id && widgetDef(id).sizes[size] !== undefined ? { ...item, size } : item));

// Perkelia valdiklį prieš kitą arba po jo (tempiant). Tas pats ar nežinomas id – išdėstymas nekeičiamas.
export function moveNextTo(layout: Layout, id: WidgetId, targetId: WidgetId, side: "before" | "after"): Layout {
  if (id === targetId) return layout;
  const moving = layout.find((item) => item.id === id);
  if (!moving || !layout.some((item) => item.id === targetId)) return layout;
  const rest = layout.filter((item) => item.id !== id);
  const at = rest.findIndex((item) => item.id === targetId) + (side === "after" ? 1 : 0);
  return [...rest.slice(0, at), moving, ...rest.slice(at)];
}

// Perkelia valdiklį viena vieta aukštyn (-1) ar žemyn (+1) tarp rodomų; paslėpti tarpe nesvarbūs.
export function moveBy(layout: Layout, id: WidgetId, delta: -1 | 1, pareigos: string | undefined): Layout {
  const shown = shownItems(layout, pareigos);
  const index = shown.findIndex((item) => item.id === id);
  const neighbour = shown[index + delta];
  if (index < 0 || !neighbour) return layout;
  const from = layout.findIndex((item) => item.id === id);
  const to = layout.findIndex((item) => item.id === neighbour.id);
  const next = [...layout];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

// Ar dabartinis išdėstymas sutampa su šablonu (pagal rodomus valdiklius, jų tvarką ir dydį).
export function matchesTemplate(layout: Layout, templateId: TemplateId, pareigos: string | undefined): boolean {
  const key = (items: Layout) => shownItems(items, pareigos).map((item) => `${item.id}:${item.size}`).join();
  return key(layout) === key(layoutFromTemplate(templateId));
}
