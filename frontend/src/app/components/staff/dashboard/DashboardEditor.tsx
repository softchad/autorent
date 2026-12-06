import { clsx } from "clsx";
import { TEMPLATES, matchesTemplate, type Layout, type TemplateId } from "@/features/dashboard/layout";
import { WIDGETS, canSeeWidget, type WidgetId } from "@/features/dashboard/widgets";

type Props = {
  layout: Layout;
  pareigos: string | undefined;
  onTemplate: (id: TemplateId) => void;
  onToggle: (id: WidgetId, visible: boolean) => void;
};

const label = "mb-0.5 mt-4 text-[10.5px] font-bold uppercase tracking-[0.12em] text-dim";

// Tvarkymo režimo skydelis: pareigų šablonai ir jungiklis kiekvienam valdikliui, kurį darbuotojas gali matyti.
export default function DashboardEditor({ layout, pareigos, onTemplate, onToggle }: Props) {
  const widgets = WIDGETS.filter((def) => canSeeWidget(def, pareigos));
  const visible = new Set(layout.filter((item) => item.visible).map((item) => item.id));

  return (
    <aside aria-label="Mano suvestinė" className="self-start rounded-xl border border-line bg-s1 p-4">
      <h2 className="text-[17px] font-bold text-fg">Mano suvestinė</h2>

      <p className={label}>Pradėti nuo šablono</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {TEMPLATES.map((template) => {
          const active = matchesTemplate(layout, template.id, pareigos);
          return (
            <button
              key={template.id}
              type="button"
              aria-pressed={active}
              onClick={() => onTemplate(template.id)}
              className={clsx(
                "rounded-full border px-2.5 py-1 text-[11.5px] transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky",
                active ? "border-sky text-sky" : "border-line text-muted hover:text-fg",
              )}
            >
              {template.label}
            </button>
          );
        })}
      </div>

      <p className={label}>Valdikliai</p>
      <ul>
        {widgets.map((def) => {
          const on = visible.has(def.id);
          return (
            <li key={def.id} className="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
              <span id={`valdiklis-${def.id}`} className="min-w-0 text-[13px] text-fg">
                {def.title}
                <small className="block text-[11px] text-dim">{def.description}</small>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-labelledby={`valdiklis-${def.id}`}
                onClick={() => onToggle(def.id, !on)}
                className={clsx(
                  "relative h-[17px] w-[30px] shrink-0 rounded-full transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky",
                  on ? "bg-petrol" : "bg-s3",
                )}
              >
                <span className={clsx("absolute top-0.5 h-[13px] w-[13px] rounded-full transition-all", on ? "left-[15px] bg-white" : "left-0.5 bg-muted")} />
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
