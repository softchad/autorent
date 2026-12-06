import { useEffect, useMemo, useState } from "react";
import {
  useGetAllClientsQuery,
  useGetAllInvoicesQuery,
  useGetAllOrdersQuery,
  useGetAllReservationsQuery,
  useGetCurrentUserQuery,
  useGetAllCarsQuery,
  useGetLocationsQuery,
  type CarOut,
} from "@/store/autorentApi";
import { useStaffConversationList } from "@/hooks/useStaffSupport";
import { canSeeConversations, canSeeWidget, widgetDef } from "@/features/dashboard/widgets";
import { vilniusNow } from "@/features/dashboard/today";

// Dabartinis momentas, atnaujinamas kas 30 s – laikrodžiui antraštėje ir „vėluoja N min“.
function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

// Suvestinės duomenys – tie patys sąrašai kaip kituose portalo puslapiuose (bendras RTK cache), skaičiuojama naršyklėje.
export function useDashboardData() {
  const { data: me, isLoading: loadingMe } = useGetCurrentUserQuery();
  const pareigos = me?.pareigos;
  const canRevenue = canSeeWidget(widgetDef("revenue"), pareigos);
  const canSupport = canSeeConversations(pareigos);

  const { data: cars = [], isLoading: loadingCars } = useGetAllCarsQuery();
  const { data: reservations = [], isLoading: loadingReservations } = useGetAllReservationsQuery();
  const { data: orders = [], isLoading: loadingOrders } = useGetAllOrdersQuery();
  const { data: clients = [], isLoading: loadingClients } = useGetAllClientsQuery();
  const { data: locations = [], isLoading: loadingLocations } = useGetLocationsQuery();
  const { data: invoices, isLoading: invoicesLoading, isError: invoicesError } = useGetAllInvoicesQuery(undefined, { skip: !canRevenue });
  // Ta pati eilė kaip „Pagalba“ skaičius juostoje – abu rodo tą patį skaičių ir atsinaujina kartu.
  const { conversations, loadError: conversationsError } = useStaffConversationList("needs_reply", canSupport);

  const now = useNow();
  const { date: today, time } = vilniusNow(now);

  const carById = useMemo(() => new Map<number, CarOut>(cars.map((car) => [car.automobilio_id, car])), [cars]);
  const clientName = useMemo(() => {
    const names = new Map(clients.map((c) => [c.kliento_id, `${c.vardas} ${c.pavarde}`]));
    return (id: number) => names.get(id) ?? `Klientas #${id}`;
  }, [clients]);
  const cityOf = useMemo(() => {
    const cities = new Map(locations.map((l) => [l.vietos_id, l.miestas]));
    return (id: number) => cities.get(id) ?? "";
  }, [locations]);

  return {
    me,
    pareigos,
    isLoading: loadingMe || loadingCars || loadingReservations || loadingOrders || loadingClients || loadingLocations,
    now,
    today,
    time,
    cars,
    carById,
    reservations,
    orders,
    locations,
    // undefined – dar neįkelta arba nepavyko; pajamų valdiklis tada nuliais neapsimeta.
    invoices: invoicesError ? undefined : invoices,
    invoicesLoading,
    conversations: canSupport ? conversations : [],
    conversationsError: canSupport ? conversationsError : null,
    clientName,
    cityOf,
  };
}

export type DashboardData = ReturnType<typeof useDashboardData>;
