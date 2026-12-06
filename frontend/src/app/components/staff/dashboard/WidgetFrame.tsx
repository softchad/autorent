"use client";

import type { DragEvent, KeyboardEvent, ReactNode } from "react";
import { clsx } from "clsx";
import { Menu, MenuButton, MenuItem, MenuItems, MenuSeparator } from "@headlessui/react";
import { FiCheck, FiMoreHorizontal, FiX } from "react-icons/fi";
import { sizesOf, type WidgetDef, type WidgetSize } from "@/features/dashboard/widgets";
import type { DashboardData } from "@/hooks/useDashboardData";
import type { ReservationOut } from "@/store/autorentApi";

// 12 stulpelių tinklelis plačiame lange; siauresniame – du stulpeliai, telefone – vienas.
const SPAN: Record<number, string> = {
  3: "md:col-span-6 xl:col-span-3",
  4: "md:col-span-6 xl:col-span-4",
  5: "md:col-span-6 xl:col-span-5",
  6: "md:col-span-6 xl:col-span-6",
  8: "md:col-span-12 xl:col-span-8",
  12: "md:col-span-12 xl:col-span-12",
};

export type FrameControls = {
  editing: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onHide: () => void;
  onSize: (size: WidgetSize) => void;
  onMove: (delta: -1 | 1) => void;
  dragging: boolean;
  // Kurioje kortelės pusėje bus padėtas tempiamas valdiklis.
  dropSide: "before" | "after" | null;
  onDragStart: (event: DragEvent) => void;
  onDragEnd: () => void;
  onDragOver: (event: DragEvent) => void;
  onDrop: (event: DragEvent) => void;
};

type Props = {
  def: WidgetDef;
  size: WidgetSize;
  title?: string;
  count?: string;
  controls: FrameControls;
  children: ReactNode;
};

const menuItem = "flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[13px] text-fg-soft data-[focus]:bg-s2 data-[focus]:text-fg data-[disabled]:opacity-40";

export default function WidgetFrame({ def, size, title = def.title, count, controls, children }: Props) {
  const { editing } = controls;
  const sizes = sizesOf(def);

  // Rankenėlė valdoma ir klaviatūra: rodyklės aukštyn/žemyn perkelia valdiklį.
  const onGripKey = (event: KeyboardEvent) => {
    if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      controls.onMove(-1);
    } else if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      controls.onMove(1);
    }
  };

  return (
    <section
      aria-label={title}
      draggable={editing}
      onDragStart={editing ? controls.onDragStart : undefined}
      onDragEnd={editing ? controls.onDragEnd : undefined}
      onDragOver={editing ? controls.onDragOver : undefined}
      onDrop={editing ? controls.onDrop : undefined}
      className={clsx(
        "relative col-span-12 min-w-0 rounded-xl px-4 py-3.5",
        SPAN[def.sizes[size] ?? def.sizes[def.defaultSize]!],
        editing ? "border-[1.5px] border-dashed border-line-strong bg-s1/70" : "border border-line bg-s1",
        controls.dragging && "opacity-50",
        controls.dropSide === "before" && "shadow-[inset_3px_0_0_var(--color-sky)]",
        controls.dropSide === "after" && "shadow-[inset_-3px_0_0_var(--color-sky)]",
      )}
    >
      <header className="mb-1.5 flex min-h-6 items-center gap-2">
        {editing && (
          <button
            type="button"
            onKeyDown={onGripKey}
            aria-label={`Perkelti „${title}“ (rodyklės aukštyn ir žemyn)`}
            className="cursor-grab rounded px-0.5 text-[13px] leading-none tracking-[-2px] text-dim hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
          >
            ⠿⠿
          </button>
        )}
        <h2 className="truncate text-[11px] font-bold uppercase tracking-[0.12em] text-muted [font-stretch:100%]">{title}</h2>
        {count && <span className="shrink-0 text-[12px] font-bold text-fg">{count}</span>}

        {editing ? (
          <div className="ml-auto flex shrink-0 gap-1">
            {sizes.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={option === size}
                aria-label={`Dydis ${option}`}
                onClick={() => controls.onSize(option)}
                className={clsx(
                  "rounded-[5px] border px-[7px] py-0.5 text-[10.5px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-sky",
                  option === size ? "border-sky bg-s2 text-sky" : "border-line bg-s2 text-muted hover:text-fg",
                )}
              >
                {option}
              </button>
            ))}
            <button
              type="button"
              aria-label={`Paslėpti „${title}“`}
              onClick={controls.onHide}
              className="rounded-[5px] border border-line bg-s2 px-1.5 py-0.5 text-muted transition hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
            >
              <FiX className="text-[11px]" aria-hidden />
            </button>
          </div>
        ) : (
          <Menu as="div" className="ml-auto shrink-0">
            <MenuButton
              aria-label={`„${title}“ veiksmai`}
              className="rounded px-1 text-[15px] text-dim transition hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky"
            >
              <FiMoreHorizontal aria-hidden />
            </MenuButton>
            <MenuItems anchor="bottom end" className="z-30 mt-1 w-48 rounded-lg border border-line bg-s1 p-1 shadow-2xl shadow-black/40 focus:outline-none">
              {sizes.length > 1 &&
                sizes.map((option) => (
                  <MenuItem key={option}>
                    <button type="button" className={menuItem} onClick={() => controls.onSize(option)}>
                      <span className="w-4">{option === size && <FiCheck aria-hidden />}</span>
                      Dydis {option}
                    </button>
                  </MenuItem>
                ))}
              {sizes.length > 1 && <MenuSeparator className="my-1 h-px bg-line" />}
              <MenuItem disabled={!controls.canMoveUp}>
                <button type="button" className={menuItem} onClick={() => controls.onMove(-1)}>
                  <span className="w-4" />
                  Perkelti aukštyn
                </button>
              </MenuItem>
              <MenuItem disabled={!controls.canMoveDown}>
                <button type="button" className={menuItem} onClick={() => controls.onMove(1)}>
                  <span className="w-4" />
                  Perkelti žemyn
                </button>
              </MenuItem>
              <MenuSeparator className="my-1 h-px bg-line" />
              <MenuItem>
                <button type="button" className={menuItem} onClick={controls.onHide}>
                  <span className="w-4" />
                  Paslėpti
                </button>
              </MenuItem>
            </MenuItems>
          </Menu>
        )}
      </header>
      {children}
    </section>
  );
}

export type ReservationAction = "approve" | "rent" | "cancel";

export type WidgetProps = {
  data: DashboardData;
  def: WidgetDef;
  size: WidgetSize;
  controls: FrameControls;
  onReservationAction: (action: ReservationAction, reservation: ReservationOut) => void;
};
