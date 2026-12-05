const tones = {
  warning: "bg-warn-soft text-warn",
  success: "bg-ok-soft text-ok",
  info: "bg-sky-soft text-sky",
  neutral: "bg-s3 text-muted",
  danger: "bg-bad-soft text-bad",
};

export const reservationStages = new Map([
  ["laukia_patvirtinimo", { label: "Laukia patvirtinimo", tone: tones.warning }],
  ["patvirtinta", { label: "Patvirtinta", tone: tones.success }],
  ["nuomos_laikas", { label: "Nuomos laikas", tone: tones.info }],
  ["pasibaigusi", { label: "Pasibaigusi", tone: tones.neutral }],
  ["nepatvirtinta_laiku", { label: "Nepatvirtinta", tone: tones.neutral }],
  ["isnuomota", { label: "Išnuomota", tone: tones.info }],
  ["atsaukta", { label: "Atšaukta", tone: tones.danger }],
]);

export default function ReservationStageBadge({ stage }: { stage: string }) {
  const { label, tone } = reservationStages.get(stage) ?? { label: "–", tone: tones.neutral };
  return <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${tone}`}>{label}</span>;
}
