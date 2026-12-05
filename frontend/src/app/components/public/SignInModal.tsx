"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FiX, FiBriefcase, FiEye, FiEyeOff } from "react-icons/fi";
import { FcGoogle } from "react-icons/fc";
import { Dialog, DialogPanel } from "@headlessui/react";
import { useCustomerAuth } from "@/app/providers/CustomerAuthProvider";
import { BrandLockup } from "@/app/components/BrandMark";

const API = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

type Mode = "login" | "register";

// Prisijungimo/registracijos modalas, kviečiamas iš VISŲ viešų puslapių (žr. PublicHeader.tsx, CarDetailClient.tsx, ContactSection.tsx) - "mode" persijungia tarp login/register be atskiro puslapio, Google OAuth ir darbuotojų prisijungimo nuoroda tame pačiame lange.
export default function SignInModal({
  isOpen,
  onClose,
  onSuccess,
  returnTo,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  returnTo?: string;
}) {
  const { customer, login, register, logout } = useCustomerAuth();
  const [mode, setMode] = useState<Mode>("login");
  const [vardas, setVardas] = useState("");
  const [pavarde, setPavarde] = useState("");
  const [elPastas, setElPastas] = useState("");
  const [telefonoNr, setTelefonoNr] = useState("");
  const [gimimoData, setGimimoData] = useState("");
  const [slaptazodis, setSlaptazodis] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // PublicHeader išlaiko SignInModal sumontuotą ir uždarytą, todėl atidarymo efektas išvalo laukus bei klaidas prieš naują prisijungimo ar registracijos bandymą.
  useEffect(() => {
    if (isOpen) {
      setMode("login");
      setVardas("");
      setPavarde("");
      setElPastas("");
      setTelefonoNr("");
      setGimimoData("");
      setSlaptazodis("");
      setShowPassword(false);
      setError(null);
      setSubmitting(false);
    }
  }, [isOpen]);

  // Animuotas atsidarymas/užsidarymas - komponentas trumpai pasilieka sumontuotas po isOpen=false, kad spėtų nuskrieti žemyn prieš pradingdamas.
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      // DVI įdėtos rAF, ne viena - naršyklė dažnai sutraukia "mounted=true" ir "visible=true" į TĄ PATĮ kadrą (nebūna nupieštos pradinės, nematomos būsenos), tad CSS transition tiesiog nepasimato - atrodo kaip staigus "pop"; antra rAF garantuoja, kad pradinė būsena realiai nupiešta prieš persijungiant.
      let raf2 = 0;
      const raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(() => setVisible(true));
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    } else {
      setVisible(false);
      const t = setTimeout(() => setMounted(false), 250);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Escape klavišas uždaro modalą - klausosi TIK kai modalas atviras, kad šis listener'is nereagavinėtų į klavišą likusiame puslapyje, kai modalas uždarytas.
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // "Misclick" apsauga: uždaryti TIK jei paspaudimas PRADĖTAS ant fono, ne jei tekstą pažymėjai modalo viduje ir pelės mygtuką paleidai už jo ribų.
  const mouseDownOnBackdrop = useRef(false);

  if (!mounted) return null;

  // Vienas handler'is dviem veiksmams - "mode" nusako, ar siunčiama login, ar register užklausa; sėkmės atveju modalas užsidaro (onClose), klaidos atveju tekstas lieka laukeliuose ir rodomas "error".
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(elPastas, slaptazodis);
      } else {
        await register({
          vardas,
          pavarde,
          el_pastas: elPastas,
          telefono_nr: telefonoNr,
          gimimo_data: gimimoData,
          slaptazodis,
        });
      }
      (onSuccess ?? onClose)();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Nepavyko atlikti veiksmo");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // z-[2000] - Leaflet žemėlapio (/automobiliai) vidiniai sluoksniai siekia iki z-index:1000 (žr. tą pačią pastabą PublicHeader.tsx) - z-50 čia leisdavo žemėlapiui "pavogti" paspaudimus per modalą ir jis neatsidarydavo/neblur'indavo fono tame puslapyje.
    <Dialog open={mounted} onClose={onClose} aria-label="Prisijungimas"
      className={`fixed inset-0 z-[2000] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      onMouseDown={(e) => { mouseDownOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => {
        if (mouseDownOnBackdrop.current && e.target === e.currentTarget) onClose();
      }}
    >
      <DialogPanel
        className={`relative w-full max-w-sm bg-s1 border border-line rounded-2xl shadow-2xl px-8 py-9 max-h-[90vh] overflow-y-auto transition-all duration-300 ease-out ${visible ? "translate-y-0 opacity-100" : "translate-y-16 opacity-0"}`}
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 p-1.5 rounded-lg text-dim hover:text-fg hover:bg-s2 transition"
          aria-label="Uždaryti"
        >
          <FiX className="text-lg" />
        </button>

        <div className="flex justify-center mb-5">
          <BrandLockup light="sky" size={22} stacked />
        </div>

        {customer ? (
          <>
            <h2 className="text-fg text-lg font-semibold text-center mb-1">
              Sveiki, {customer.vardas}
            </h2>
            <p className="text-dim text-sm text-center mb-7">{customer.el_pastas}</p>
            <Link
              href="/paskyra"
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 bg-petrol hover:bg-petrol-hover text-white text-sm font-semibold py-2.5 rounded-lg transition"
            >
              Mano paskyra
            </Link>
            <button
              onClick={() => {
                logout();
                onClose();
              }}
              className="mt-3 w-full flex items-center justify-center gap-2 bg-s2 hover:bg-s3 border border-line text-muted text-sm font-medium py-2.5 rounded-lg transition"
            >
              Atsijungti
            </button>
          </>
        ) : (
          <>
            <h2 className="text-fg text-lg font-semibold text-center mb-1">
              {mode === "login" ? "Prisijunkite prie AutoRent" : "Susikurkite paskyrą"}
            </h2>
            <p className="text-dim text-sm text-center mb-6">
              {mode === "login"
                ? "Peržiūrėkite savo nuomas ir tvarkykite rezervacijas."
                : "Užtruks minutę - vėliau rezervuosite greičiau."}
            </p>

            <button
              onClick={() => { sessionStorage.setItem("customer_return_path", returnTo ?? window.location.pathname + window.location.search); window.location.href = `${API}/api/v1/customer/google/login`; }}
              className="w-full flex items-center justify-center gap-3 bg-white hover:bg-gray-100 text-gray-800 text-sm font-semibold py-2.5 rounded-lg transition shadow"
            >
              <FcGoogle size={20} />
              Tęsti su Google
            </button>

            <div className="flex items-center gap-3 my-5">
              <div className="flex-1 h-px bg-line" />
              <span className="text-dim text-xs">arba</span>
              <div className="flex-1 h-px bg-line" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={vardas}
                    onChange={(e) => setVardas(e.target.value)}
                    placeholder="Vardas"
                    className="w-full bg-s2 border border-line text-fg placeholder-dim rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-sky"
                  />
                  <input
                    required
                    value={pavarde}
                    onChange={(e) => setPavarde(e.target.value)}
                    placeholder="Pavardė"
                    className="w-full bg-s2 border border-line text-fg placeholder-dim rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-sky"
                  />
                </div>
              )}
              <input
                required
                type="email"
                value={elPastas}
                onChange={(e) => setElPastas(e.target.value)}
                placeholder="El. paštas"
                className="w-full bg-s2 border border-line text-fg placeholder-dim rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-sky"
              />
              {mode === "register" && (
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    value={telefonoNr}
                    onChange={(e) => setTelefonoNr(e.target.value)}
                    placeholder="Tel. nr."
                    className="w-full bg-s2 border border-line text-fg placeholder-dim rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-sky"
                  />
                  <input
                    required
                    type="date"
                    value={gimimoData}
                    onChange={(e) => setGimimoData(e.target.value)}
                    className="w-full bg-s2 border border-line text-fg rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-sky"
                  />
                </div>
              )}
              <div className="relative">
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={slaptazodis}
                  onChange={(e) => setSlaptazodis(e.target.value)}
                  placeholder="Slaptažodis"
                  // TIK registruojantis - backend'as (customer_auth.py CustomerRegisterRequest) reikalauja 8+ simbolių NAUJAM slaptažodžiui, bet PRISIJUNGIANT turi priimti bet kokį ESAMĄ slaptažodį, kad šis laukas tyčia neblokuotų prisijungimo naršyklės validacija.
                  minLength={mode === "register" ? 8 : undefined}
                  className="w-full bg-s2 border border-line text-fg placeholder-dim rounded-lg px-3 py-2.5 pr-10 text-sm focus:outline-none focus:border-sky"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dim hover:text-muted transition"
                  aria-label={showPassword ? "Slėpti slaptažodį" : "Rodyti slaptažodį"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              {error && <p className="text-red-400 text-xs text-center">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-petrol hover:bg-petrol-hover disabled:opacity-50 text-white text-sm font-semibold py-2.5 rounded-lg transition"
              >
                {submitting ? "Palaukite..." : mode === "login" ? "Prisijungti" : "Registruotis"}
              </button>
            </form>

            <button
              onClick={() => {
                setError(null);
                setMode(mode === "login" ? "register" : "login");
              }}
              className="mt-4 w-full text-center text-xs text-muted hover:text-sky transition"
            >
              {mode === "login" ? "Neturite paskyros? Registruokitės" : "Jau turite paskyrą? Prisijunkite"}
            </button>
          </>
        )}

        <div className="flex items-center gap-3 my-6">
          <div className="flex-1 h-px bg-line" />
          <span className="text-dim text-xs">arba</span>
          <div className="flex-1 h-px bg-line" />
        </div>

        <Link
          href="/login"
          className="flex items-center justify-center gap-2 text-sm text-muted hover:text-sky transition"
        >
          <FiBriefcase className="shrink-0" />
          Prisijungimas darbuotojams
        </Link>
      </DialogPanel>
    </Dialog>
  );
}
