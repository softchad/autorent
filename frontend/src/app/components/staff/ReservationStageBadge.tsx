const tones = {
  warning: "bg-[#3A2D0E] text-[#FBBF24]",
  success: "bg-[#11362A] text-[#4ADE80]",
  info: "bg-[#123A52] text-[#5CC8F0]",
  neutral: "bg-[#17364A] text-[#8FA2BF]",
  danger: "bg-[#3F1B24] text-[#FF8080]",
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
