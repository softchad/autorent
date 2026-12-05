"use client";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { extendedAutorentApi } from "@/store/enhanceEndpoints";
import StaffTopBar from "./staff/StaffTopBar";
import { usePathname } from "next/navigation";

import { isPublicPath } from "@/utils/publicRoutes";

// Bendras app/layout.tsx karkasas - sprendžia, ar rodyti DARBUOTOJŲ apvalkalą (viršutinė juosta), ar "pilno ekrano" apvalkalą viešiems/login puslapiams, pagal einamą kelią.
export default function Layout({ children }: { children: React.ReactNode }) {
  const token = useAppSelector((state) => state.auth.token);
  const dispatch = useAppDispatch();
  const failedReads = useAppSelector((state) => Object.values(state.api.queries).some((query) => query?.status === "rejected"));
  const pathname = usePathname();

  // Viešos svetainės puslapiai ir prisijungimo puslapis turi savo pilną maketą - be darbuotojų juostos ir main paddingo.
  const isFullBleed = isPublicPath(pathname ?? "") || pathname === "/login";
  if (isFullBleed) {
    return <div className="min-h-screen bg-page">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-page">
      {token && <StaffTopBar />}
      <main className="min-w-0 overflow-x-auto px-4 py-5 sm:px-[26px]">
        {failedReads && <div role="alert" className="mb-4 rounded-lg border border-red-900 bg-s1 p-3 text-sm text-red-300">Dalis duomenų neįkelta. Sąrašai gali būti nepilni. <button className="underline" onClick={() => dispatch(extendedAutorentApi.util.invalidateTags(["Cars", "Records"]))}>Bandyti dar kartą</button></div>}
        {children}
      </main>
    </div>
  );
}
