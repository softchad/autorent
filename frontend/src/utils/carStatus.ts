// DB reikšmės be lietuviškų raidžių; žmogui rodomas užrašas.
const LABELS: Record<string, string> = {
  laisvas: "Laisvas",
  isnuomotas: "Išnuomotas",
  servise: "Servise",
  remonte: "Remonte",
};

export const carStatusLabel = (status: string) => LABELS[status] ?? status;
