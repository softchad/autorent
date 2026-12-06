import Link from "next/link";
import WidgetFrame, { type WidgetProps } from "./WidgetFrame";
import { EmptyLine, MoreLink, Tag, smallGhostButton, smallPrimaryButton } from "./parts";
import { DEFAULT_PICKUP_HOUR, dateRangeLabel, durationLabel, euro, serverTimeToUtcMs, waitingTone } from "@/features/dashboard/today";
import { vilniusLocalToUtcMs } from "@/features/booking/vilniusTime";
import type { ReservationOut } from "@/store/autorentApi";
import type { StaffConversation } from "@/hooks/useStaffSupport";

const LIMIT = 5;
const DAY_MS = 24 * 3_600_000;

type Item =
  | { kind: "reservation"; deadline: number; reservation: ReservationOut }
  | { kind: "conversation"; deadline: number; conversation: StaffConversation };

// Laukiančios patvirtinimo rezervacijos ir neatsakyti pokalbiai viename sąraše: pirmiau tai, kas skubiau –
// rezervacija iki paėmimo, pokalbis – per parą nuo paskutinės kliento žinutės.
export default function ActionWidget({ data, def, size, controls, onReservationAction }: WidgetProps) {
  const pending = data.reservations.filter((r) => r.etapas === "laukia_patvirtinimo");
  const items: Item[] = [
    ...pending.map((reservation): Item => ({
      kind: "reservation",
      deadline: vilniusLocalToUtcMs(reservation.rezervacijos_pradzia, reservation.paemimo_valanda ?? DEFAULT_PICKUP_HOUR),
      reservation,
    })),
    ...data.conversations.map((conversation): Item => ({
      kind: "conversation",
      deadline: serverTimeToUtcMs(conversation.atnaujinimo_data) + DAY_MS,
      conversation,
    })),
  ].sort((a, b) => a.deadline - b.deadline);

  const shown = items.slice(0, LIMIT);
  const hiddenReservations = pending.length - shown.filter((item) => item.kind === "reservation").length;
  const hiddenConversations = data.conversations.length - shown.filter((item) => item.kind === "conversation").length;

  return (
    <WidgetFrame def={def} size={size} controls={controls} count={items.length ? String(items.length) : undefined}>
      {items.length === 0 && !data.conversationsError ? (
        <EmptyLine>Laukiančių veiksmų nėra</EmptyLine>
      ) : (
        <ul>
          {shown.map((item) =>
            item.kind === "reservation" ? (
              <ReservationItem key={`r${item.reservation.rezervacijos_id}`} reservation={item.reservation} data={data} onAction={onReservationAction} />
            ) : (
              <ConversationItem key={`p${item.conversation.pokalbio_id}`} conversation={item.conversation} now={data.now} />
            ),
          )}
        </ul>
      )}
      {data.conversationsError && <p className="py-2 text-[12px] text-muted">Pokalbių įkelti nepavyko.</p>}
      {hiddenReservations > 0 && <MoreLink href="/reservations">Visos laukiančios rezervacijos ({pending.length})</MoreLink>}
      {hiddenConversations > 0 && <MoreLink href="/support">Visi neatsakyti pokalbiai ({data.conversations.length})</MoreLink>}
    </WidgetFrame>
  );
}

const itemClass = "border-t border-line py-[9px] first:border-t-0";

function ReservationItem({ reservation: r, data, onAction }: { reservation: ReservationOut; data: WidgetProps["data"]; onAction: WidgetProps["onReservationAction"] }) {
  const car = data.carById.get(r.automobilio_id);
  return (
    <li className={itemClass}>
      <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-fg">
        <span className="truncate">Patvirtinti rezervaciją · {car ? `${car.marke} ${car.modelis}` : `#${r.automobilio_id}`}</span>
        <span className="font-num shrink-0 text-[14px]">{euro(r.viso_kaina)}</span>
      </div>
      <p className="mt-0.5 truncate text-[11.5px] text-muted">
        {data.clientName(r.kliento_id)} · {dateRangeLabel(r.rezervacijos_pradzia, r.rezervacijos_pabaiga)}
      </p>
      <div className="mt-[7px] flex gap-1.5">
        <button type="button" className={smallPrimaryButton} onClick={() => onAction("approve", r)}>Patvirtinti</button>
        <button type="button" className={smallGhostButton} onClick={() => onAction("cancel", r)}>Atšaukti…</button>
      </div>
    </li>
  );
}

function ConversationItem({ conversation: c, now }: { conversation: StaffConversation; now: number }) {
  const { minutes, tone } = waitingTone(c.atnaujinimo_data, now);
  return (
    <li className={itemClass}>
      <Link href="/support" className="group block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-sky">
        <div className="flex items-center justify-between gap-2 text-[13px] font-semibold text-fg">
          <span className="truncate group-hover:underline">Atsakyti · {c.kliento_vardas}</span>
          <Tag tone={tone}>laukia {durationLabel(minutes)}</Tag>
        </div>
        <p className="mt-0.5 truncate text-[11.5px] text-muted">{c.tema}</p>
      </Link>
    </li>
  );
}
