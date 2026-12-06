"use client";

import { useState, type ComponentType, type DragEvent } from "react";
import { clsx } from "clsx";
import LoadingScreen from "@/app/components/LoadingScreen";
import { useDashboardData } from "@/hooks/useDashboardData";
import { useDashboardLayout } from "@/hooks/useDashboardLayout";
import { layoutFromTemplate, moveBy, moveNextTo, setSize, setVisible, shownItems } from "@/features/dashboard/layout";
import { widgetDef, type WidgetId } from "@/features/dashboard/widgets";
import { longDateLabel } from "@/features/dashboard/today";
import type { ReservationOut } from "@/store/autorentApi";
import type { ReservationAction, WidgetProps } from "@/app/components/staff/dashboard/WidgetFrame";
import IssueTodayWidget from "@/app/components/staff/dashboard/IssueTodayWidget";
import ReturnTodayWidget from "@/app/components/staff/dashboard/ReturnTodayWidget";
import ActionWidget from "@/app/components/staff/dashboard/ActionWidget";
import FleetNowWidget from "@/app/components/staff/dashboard/FleetNowWidget";
import AvailabilityWidget from "@/app/components/staff/dashboard/AvailabilityWidget";
import RevenueWidget from "@/app/components/staff/dashboard/RevenueWidget";
import ServiceWidget from "@/app/components/staff/dashboard/ServiceWidget";
import BranchesWidget from "@/app/components/staff/dashboard/BranchesWidget";
import DashboardEditor from "@/app/components/staff/dashboard/DashboardEditor";
import ReservationActionModal from "@/app/components/staff/dashboard/ReservationActionModal";

const COMPONENTS: Record<WidgetId, ComponentType<WidgetProps>> = {
  issue: IssueTodayWidget,
  return: ReturnTodayWidget,
  action: ActionWidget,
  fleet: FleetNowWidget,
  availability: AvailabilityWidget,
  revenue: RevenueWidget,
  service: ServiceWidget,
  branches: BranchesWidget,
};

const button = "rounded-md border border-line bg-s1 px-3 py-1.5 text-[12px] font-semibold text-fg transition hover:bg-s2 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky";
const primaryButton = "rounded-md border border-accent bg-accent px-3 py-1.5 text-[12px] font-semibold text-on-accent transition hover:bg-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-sky";

// „Šiandien“ – darbuotojo suvestinė iš valdiklių; išdėstymą kiekvienas darbuotojas tvarkosi pats.
export default function DashboardPage() {
  const data = useDashboardData();
  const { pareigos } = data;
  const { layout, update, reset } = useDashboardLayout(data.me?.darbuotojo_id, pareigos);
  const [editing, setEditing] = useState(false);
  const [dragId, setDragId] = useState<WidgetId | null>(null);
  const [over, setOver] = useState<{ id: WidgetId; side: "before" | "after" } | null>(null);
  const [pending, setPending] = useState<{ action: ReservationAction; reservation: ReservationOut } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (data.isLoading) return <LoadingScreen />;

  const shown = shownItems(layout, pareigos);

  const dragHandlers = (id: WidgetId) => ({
    dragging: dragId === id,
    dropSide: over?.id === id && dragId !== null && dragId !== id ? over.side : null,
    onDragStart: (event: DragEvent) => {
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", id);
      setDragId(id);
    },
    onDragEnd: () => {
      setDragId(null);
      setOver(null);
    },
    onDragOver: (event: DragEvent) => {
      if (dragId === null) return;
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      // Kairė kortelės pusė – prieš ją, dešinė – po jos (taip pasiekiama ir paskutinė vieta).
      const rect = event.currentTarget.getBoundingClientRect();
      const side = event.clientX > rect.left + rect.width / 2 ? "after" : "before";
      if (over?.id !== id || over.side !== side) setOver({ id, side });
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      const side = over?.id === id ? over.side : "before";
      if (dragId) update((current) => moveNextTo(current, dragId, id, side));
      setDragId(null);
      setOver(null);
    },
  });

  return (
    <div className={clsx("grid gap-4", editing && "xl:grid-cols-[1fr_300px]")}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-[26px] font-bold text-fg">
            {longDateLabel(data.today)}
            <span className="font-num ml-2.5 font-medium text-muted [font-stretch:100%]">{data.time}</span>
          </h1>
          <div className="flex gap-2">
            {editing ? (
              <>
                <button type="button" className={button} onClick={reset}>Atkurti numatytą</button>
                <button type="button" className={primaryButton} onClick={() => setEditing(false)}>Baigti tvarkyti</button>
              </>
            ) : (
              <button type="button" className={button} onClick={() => setEditing(true)}>Tvarkyti suvestinę</button>
            )}
          </div>
        </div>

        {notice && (
          <p role="status" className="mt-3 rounded-lg border border-ok/30 bg-ok-soft px-3 py-2 text-[13px] text-ok">
            {notice}
          </p>
        )}

        {shown.length === 0 ? (
          <p className="mt-6 text-[13px] text-muted">Suvestinėje valdiklių nėra.</p>
        ) : (
          <div className="mt-3.5 grid grid-cols-12 items-start gap-3.5 xl:items-stretch">
            {shown.map((item, index) => {
              const Widget = COMPONENTS[item.id];
              return (
                <Widget
                  key={item.id}
                  data={data}
                  def={widgetDef(item.id)}
                  size={item.size}
                  onReservationAction={(action, reservation) => {
                    setNotice(null);
                    setPending({ action, reservation });
                  }}
                  controls={{
                    editing,
                    canMoveUp: index > 0,
                    canMoveDown: index < shown.length - 1,
                    onHide: () => update((current) => setVisible(current, item.id, false)),
                    onSize: (size) => update((current) => setSize(current, item.id, size)),
                    onMove: (delta) => update((current) => moveBy(current, item.id, delta, pareigos)),
                    ...dragHandlers(item.id),
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {editing && (
        <DashboardEditor
          layout={layout}
          pareigos={pareigos}
          onTemplate={(id) => update(layoutFromTemplate(id))}
          onToggle={(id, visible) => update((current) => setVisible(current, id, visible))}
        />
      )}

      {pending && (
        <ReservationActionModal
          action={pending.action}
          reservation={pending.reservation}
          car={data.carById.get(pending.reservation.automobilio_id)}
          clientName={data.clientName(pending.reservation.kliento_id)}
          darbuotojoId={data.me?.darbuotojo_id}
          onClose={() => setPending(null)}
          onDone={(message) => {
            setPending(null);
            setNotice(message);
          }}
        />
      )}
    </div>
  );
}
