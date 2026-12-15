import type { OrderSnapshot } from "@/store/autorentApi";

export function orderSnapshot(order: OrderSnapshot): OrderSnapshot {
  const { grazinimo_data, uzsakymo_busena, bendra_kaina, turi_papildomas_paslaugas } = order;
  return { grazinimo_data, uzsakymo_busena, bendra_kaina, turi_papildomas_paslaugas };
}
