"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  FiMenu,
  FiX,
  FiBriefcase,
  FiHome,
  FiTruck,
  FiMapPin,
  FiPhone,
  FiUser,
  FiInbox,
  FiLogOut,
  FiChevronDown,
} from "react-icons/fi";
import { FaRoad } from "react-icons/fa6";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import SearchForm, { SearchValue } from "./SearchForm";
import SignInModal from "./SignInModal";
import ClientAvatar from "./ClientAvatar";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { BrandLockup } from "@/app/components/BrandMark";

// Tik realūs, atskiri puslapiai - jokios scroll-to-section navigacijos.
const NAV_ITEMS = [
  { label: "Pradžia", href: "/", icon: FiHome },
  { label: "Automobiliai", href: "/automobiliai", icon: FiTruck },
  { label: "Kelionių patarimai", href: "/kelioniu-patarimai", icon: FaRoad },
  { label: "Apie mus", href: "/apie-mus", icon: FiMapPin },
  { label: "Kontaktai", href: "/kontaktai", icon: FiPhone },
];

type PublicHeaderProps = {
  searchValue: SearchValue;
  onSearchChange: (value: SearchValue) => void;
  onSearchSubmit: () => void;
};

// Viešų puslapių viršutinė juosta - logotipas, paieška (tik kompaktiška versija, didžioji gyvena pačiame HomeClient.tsx hero), kliento meniu/prisijungimas, IR pilno ekrano overlay navigacija telefonui.
export default function PublicHeader({
  searchValue,
  onSearchChange,
  onSearchSubmit,
}: PublicHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const { customer, logout } = useCustomerAuth();

  // Atsijungus nukelia į pradinį puslapį - be šito klientas liktų puslapyje, kuris jam PO atsijungimo gali būti neprieinamas (pvz. /paskyra).
  const handleLogout = () => {
    logout();
    router.push("/");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Pradiniame puslapyje didelė paieškos forma yra per vidurį (hero) - kompaktiška versija header'e pasirodo tik perscrollinus ją; visuose kituose puslapiuose didelės formos nėra, tad kompaktiška visada matoma iš karto.
  const showCompactSearch = !isHome || scrolled;

  // Uždaro overlay meniu Escape klavišu ir užrakina puslapio scroll'inimą, kol jis atviras.
  useEffect(() => {
    if (!navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [navOpen]);

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-page/85 backdrop-blur">
        {/* Fiksuotas h-16 aukštis išlaiko vienodą antraštės dydį tiek su paieška, tiek be jos; paieškos, logotipo ir meniu elementai telpa tame pačiame išdėstyme. */}
        <div className="flex h-16 items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={() => setNavOpen(true)}
              className="shrink-0 rounded-lg p-1.5 text-muted hover:bg-s2 hover:text-fg transition"
              aria-label="Atidaryti meniu"
              aria-expanded={navOpen}
            >
              <FiMenu className="text-xl" />
            </button>

            <Link href="/" className="shrink-0">
              <span className="sm:hidden"><BrandLockup light="sky" size={15} /></span>
              <span className="hidden sm:inline"><BrandLockup light="sky" /></span>
            </Link>
          </div>

          {/* min-w-0 BŪTINA - be jo šis flex-1 elementas "stumia" header'į platesnį nei langas, kai atsiranda paieškos forma (flex elementai pagal nutylėjimą turi min-width:auto, kuris leidžia jiems išsiplėsti per turinio dydį); max-w-2xl žemiau apriboja pačios formos plotį, kad ji visada tilptų į tą pačią juostą. */}
          <div
            className={`hidden min-w-0 flex-1 items-center justify-center overflow-hidden transition-all duration-300 ease-out lg:flex ${
              showCompactSearch ? "max-h-14 opacity-100" : "max-h-0 opacity-0"
            }`}
          >
            <div className="max-w-2xl">
              <SearchForm
                value={searchValue}
                onChange={onSearchChange}
                onSubmit={onSearchSubmit}
                variant="compact"
              />
            </div>
          </div>

          {customer ? (
            <Menu as="div" className="relative shrink-0">
              <MenuButton className="flex items-center gap-2 bg-s2 hover:bg-s3 border border-line text-fg text-sm font-medium pl-2 pr-3 py-1.5 rounded-full transition focus:outline-none">
                <ClientAvatar name={customer.vardas} seed={customer.kliento_id} size={28} />
                {/* Telefone matomas tik avataras; platesniame ekrane ilgas vardas trumpinamas daugtaškiu. */}
                <span className="sr-only sm:not-sr-only sm:inline-block sm:max-w-40 sm:truncate">{customer.vardas}</span>
                <FiChevronDown className="text-xs text-muted" />
              </MenuButton>
              <MenuItems
                transition
                anchor="bottom end"
                className="z-50 mt-2 w-56 rounded-xl border border-line bg-s1 p-1.5 shadow-2xl focus:outline-none origin-top-right transition duration-150 ease-out data-[closed]:scale-95 data-[closed]:opacity-0 data-[closed]:-translate-y-1"
              >
                <MenuItem>
                  {({ focus }) => (
                    <Link
                      href="/paskyra"
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${focus ? "bg-s2 text-fg" : "text-fg-soft"}`}
                    >
                      <FiUser /> Mano paskyra
                    </Link>
                  )}
                </MenuItem>
                <MenuItem>
                  {({ focus }) => (
                    <Link
                      href="/paskyra?tab=rezervacijos"
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${focus ? "bg-s2 text-fg" : "text-fg-soft"}`}
                    >
                      Mano rezervacijos
                    </Link>
                  )}
                </MenuItem>
                <MenuItem>
                  {({ focus }) => (
                    <Link
                      href="/paskyra?tab=pastas"
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${focus ? "bg-s2 text-fg" : "text-fg-soft"}`}
                    >
                      <FiInbox /> Mano pašto dėžutė
                    </Link>
                  )}
                </MenuItem>
                <div className="my-1 h-px bg-line" />
                <MenuItem>
                  {({ focus }) => (
                    <button
                      onClick={handleLogout}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${focus ? "bg-s2 text-fg" : "text-fg-soft"}`}
                    >
                      <FiLogOut /> Atsijungti
                    </button>
                  )}
                </MenuItem>
              </MenuItems>
            </Menu>
          ) : (
            <button
              onClick={() => setSignInOpen(true)}
              className="shrink-0 bg-petrol hover:bg-petrol-hover text-white text-sm font-medium px-4 py-2 rounded-lg transition"
            >
              Prisijungti
            </button>
          )}
        </div>
        {showCompactSearch && (
          <div className="border-t border-line px-3 py-2 lg:hidden">
            <SearchForm value={searchValue} onChange={onSearchChange} onSubmit={onSearchSubmit} variant="compact" />
          </div>
        )}
      </header>

      {/* Visą puslapį patamsinantis overlay meniu - ne nuolat matoma šoninė juosta; visada sumontuotas DOM'e (ne {navOpen && ...}), kad transform/opacity pereitų sklandžiai - sąlyginis mount/unmount reikštų, kad nėra ką animuoti uždarant. */}
      <div
        inert={!navOpen}
        aria-hidden={!navOpen}
        className={`fixed inset-0 z-[2000] flex transition-opacity duration-300 ease-out ${
          navOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* z-[2000] visam overlay - Leaflet žemėlapio (naudojamo /automobiliai) vidiniai sluoksniai (markeriai/popup/kontrolės) patys siekia iki z-index:1000. */}
        <div
          className="absolute inset-0 bg-black/70 backdrop-blur-sm"
          onClick={() => setNavOpen(false)}
          aria-hidden
        />
        <nav
          className={`relative flex h-full w-full max-w-xs flex-col bg-page-deep border-r border-line shadow-2xl transition-transform duration-300 ease-out ${
            navOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-5 pt-6 pb-4">
            <BrandLockup light="sky" />
            <button
              onClick={() => setNavOpen(false)}
              className="rounded-lg p-1.5 text-muted hover:bg-s2 hover:text-fg transition"
              aria-label="Uždaryti meniu"
            >
              <FiX className="text-xl" />
            </button>
          </div>
          <div className="mx-5 h-px bg-line" />

          <ul className="flex-1 space-y-1 px-3 py-4">
            {NAV_ITEMS.map(({ label, href, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setNavOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-fg-soft hover:bg-s2 hover:text-fg transition"
                >
                  <Icon className="shrink-0 text-lg text-sky" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="border-t border-line px-3 py-4">
            <Link
              href="/login"
              onClick={() => setNavOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-s2 hover:text-fg transition"
            >
              <FiBriefcase className="shrink-0 text-lg" />
              Prisijungimas darbuotojams
            </Link>
          </div>
        </nav>
      </div>

      <SignInModal isOpen={signInOpen} onClose={() => setSignInOpen(false)} />
    </>
  );
}
