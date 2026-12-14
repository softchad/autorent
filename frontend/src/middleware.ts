// Apsaugo darbuotojų portalo puslapius: nukreipia į /login, jei nėra tokeno
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isStaffPath } from "@/utils/publicRoutes";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (!isStaffPath(pathname)) return NextResponse.next();

  // Tik TIKRINA, ar slapukas EGZISTUOJA, NE ar jis dar galiojantis/teisingas - čia tai nepatikrinama sąmoningai (Edge Runtime neturi backend'o JWT bibliotekos), tad pasenusį/sugadintą tokeną praleidžia IKI puslapio; tikrą apsaugą duoda backend'o get_current_user kiekvienai realiai API užklausai, šis middleware TIK UX lygio nukreipimas.
  const token = req.cookies.get("token")?.value;
  if (!token) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
