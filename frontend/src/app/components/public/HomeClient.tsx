"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import {
  FiTruck,
  FiMapPin,
  FiTag,
  FiClock,
  FiDollarSign,
  FiZap,
  FiCalendar,
} from "react-icons/fi";
import PublicHeader from "@/app/components/public/PublicHeader";
import PublicFooter from "@/app/components/public/PublicFooter";
import SearchForm, { SearchValue } from "@/app/components/public/SearchForm";
import FaqItem from "@/app/components/public/FaqItem";
import BrandLogos from "@/app/components/public/BrandLogos";
import { buildAutomobiliaiHref } from "@/utils/publicSearch";
import { defaultDateRange } from "@/utils/formatLt";
import BarChartBox from "@/app/components/BarChartBox";
import PieChartBox from "@/app/components/PieChartBox";
import { fetchPublicLocations } from "@/api/booking";
import type { LocationOut } from "@/store/autorentApi";
import { palette } from "@/app/theme";

// Nuotraukų naudojimo teisės nepatvirtintos, todėl jos skirtos demonstracijai ir prieš viešinimą turi būti patikrintos arba pakeistos.
// href nustatytas TIK kai kortelė realiai atitinka filtruojamą DB lauką (kebulo_tipas arba kuro_tipas) - grynai estetinės kategorijos (sportinė/prabangos klasė, dinamiškas dizainas...) tokio lauko sistemoje neturi, tad veda į bendrą sąrašą, ne į suklastotą filtrą.
const fleetPhotos = [
  {
    src: "/images/fleet/hero-dark-car.jpg",
    title: "Verslo ir sportinė klasė",
    desc: "Dinamiškos linijos ir aukšta komplektacija kelionėms, kuriose svarbus pirmas įspūdis.",
    href: "/automobiliai",
  },
  {
    src: "/images/fleet/silver-sports-car.jpg",
    title: "Sportinė klasė",
    desc: "Aštrios linijos ir įspūdingas pagreitis, kai kelionė turi būti neužmirštama.",
    href: "/automobiliai",
  },
  {
    src: "/images/fleet/suv-studio.jpg",
    title: "Visureigiai ir šeimyniniai",
    desc: "Daugiau vietos bagažui ir keleiviams, patogu šeimos kelionėms ar važiavimui su įranga.",
    href: "/automobiliai?kebulas=Visureigis",
  },
  {
    src: "/images/fleet/red-convertible.jpg",
    title: "Kabrioletai",
    desc: "Atviras stogas kelionei, kurioje svarbus ne tik tikslas, bet ir pats vairavimo jausmas.",
    href: "/automobiliai?kebulas=Kabrioletas",
  },
  {
    src: "/images/fleet/ev-charging.jpg",
    title: "Elektromobiliai",
    desc: "Tyliau, švariau ir pigiau kasdieniam važinėjimui po miestą ar trumpiems maršrutams.",
    href: "/automobiliai?kuras=elektra",
  },
  {
    src: "/images/fleet/black-sports-car.jpg",
    title: "Prabangos klasė",
    desc: "Aukščiausios klasės komplektacija ir dėmesys kiekvienai detalei.",
    href: "/automobiliai",
  },
  {
    src: "/images/fleet/sedan-highway.jpg",
    title: "Kelionėms tarp miestų",
    desc: "Ekonomiški ir patikimi automobiliai ilgesniems maršrutams per visą Lietuvą.",
    href: "/automobiliai?kebulas=Sedanas",
  },
  {
    src: "/images/fleet/grey-sports-car.jpg",
    title: "Dinamiškas dizainas",
    desc: "Aerodinamiškos formos, sukurtos ne tik greičiui, bet ir įspūdžiui kelyje.",
    href: "/automobiliai",
  },
];

const steps = [
  {
    title: "Pasirink automobilį",
    desc: "Naršyk pasiūlymus, palygink kainas pagal kuro tipą ir kėbulo klasę. Viską gali padaryti be registracijos, tiesiog atsidaręs svetainę.",
  },
  {
    title: "Rezervuok internetu",
    desc: "Nurodysi paėmimo vietą ir datas, iš karto pamatysi aiškią kainą be paslėptų mokesčių. Patvirtinimą gauni iš karto, be skambučių ir laukimo.",
  },
  {
    title: "Atsiimk ir važiuok",
    desc: "Susitinkame sutartoje vietoje sutartu laiku. Likusius formalumus sutvarkome vietoje per kelias minutes, o tu iškart išvažiuoji.",
  },
];

const whyUs = [
  {
    icon: FiDollarSign,
    title: "Skaidri kaina",
    desc: "Kainą matai iš karto, be paslėptų mokesčių ar netikėtų priedų atsiimant automobilį.",
  },
  {
    icon: FiTruck,
    title: "Platus pasirinkimas",
    desc: "Nuo ekonominės klasės iki elektromobilių: kolekcija auga kiekvieną mėnesį.",
  },
  {
    icon: FiMapPin,
    title: "Padaliniai Lietuvoje",
    desc: "Pasirink padalinį, kuriame atsiimsi ir grąžinsi automobilį.",
  },
  {
    icon: FiCalendar,
    title: "Lankstus bendravimas",
    desc: "Be lanksčios atšaukimo paslaugos nemokamai atšauk likus bent 48 val. iki paėmimo. Su paslauga gali atšaukti iki paėmimo laiko ir mokėti tik už paslaugą.",
  },
  {
    icon: FiZap,
    title: "Greita rezervacija",
    desc: "Nuo paieškos iki patvirtinimo prabėga vos kelios minutės, be popierizmo ir eilių.",
  },
];

// Rankomis suvesta AutoRent parko kainų nuotrauka, suderinta su realiomis DB kainomis 2026-09 - NE live užklausa, tad keičiantis parkui reikės atnaujinti rankomis.
const deals = [
  {
    label: "Benzininiai",
    from: 30,
    photo: "/images/fleet/sedan-highway.jpg",
    tag: "Populiariausia",
    desc: "Universalus pasirinkimas kasdieniam važinėjimui ir trumpoms kelionėms po miestą.",
  },
  {
    label: "Dyzeliniai",
    from: 50,
    photo: "/images/fleet/suv-studio.jpg",
    tag: "Ilgoms kelionėms",
    desc: "Mažesnės kuro sąnaudos ilgesniuose maršrutuose ir greitkeliuose per visą šalį.",
  },
  {
    label: "Hibridiniai",
    from: 40,
    photo: "/images/fleet/black-sports-car.jpg",
    tag: "Taupu",
    desc: "Derina degalų taupymą su tylesniu važiavimu mieste: puikus balansas kainos ir naudojimo.",
  },
  {
    label: "Elektromobiliai",
    from: 100,
    photo: "/images/fleet/ev-charging.jpg",
    tag: "Naujiena",
    desc: "Nulinė tarša ir tylus, dinamiškas pagreitis. Ateities vairavimo patirtis jau šiandien.",
  },
];

// Vidutinė kaina/parai pagal kuro tipą - rankomis suskaičiuota iš realaus parko (NE live užklausa), reikės atnaujinti, jei parkas pasikeis.
const priceByFuel = [
  { name: "Hibridas", value: 40 },
  { name: "Dyzelinas", value: 63.3 },
  { name: "Benzinas", value: 51 },
  { name: "Elektra", value: 100 },
];

// Automobilių pasiskirstymas pagal kėbulo tipą - rankomis suskaičiuota iš realaus parko (NE live užklausa), reikės atnaujinti, jei parkas pasikeis.
const carsByBody = [
  { name: "Sedanas", value: 42 },
  { name: "Hečbekas", value: 14 },
  { name: "Visureigis", value: 14 },
];

const faqs = [
  {
    q: "Kokio amžiaus reikia norint išsinuomoti automobilį?",
    a: "Įprastai reikalaujama, kad vairuotojas būtų sulaukęs bent 18 metų ir turėtų galiojantį vairuotojo pažymėjimą. Kai kurioms transporto priemonių kategorijoms, pavyzdžiui, sportinei ar prabangos klasei, gali būti taikomi papildomi amžiaus arba vairavimo stažo reikalavimai.",
  },
  {
    q: "Ar reikalinga išankstinė registracija?",
    a: "Naršyti automobilius, filtruoti pagal tipą ir pamatyti orientacines kainas gali visiškai be registracijos. Rezervacijos patvirtinimui internetu ir nuomų istorijai reikės nemokamos kliento paskyros.",
  },
  {
    q: "Kokie dokumentai reikalingi atsiimant automobilį?",
    a: "Paprastai reikės galiojančio asmens tapatybės dokumento ir vairuotojo pažymėjimo. Rekomenduojame turėtis ir rezervacijos patvirtinimą, kad paėmimas vyktų greičiau.",
  },
  {
    q: "Ar galiu atšaukti arba pakeisti rezervaciją?",
    a: "Su paslauga „Lankstus atšaukimas“ gali atšaukti iki paėmimo laiko ir mokėti tik už paslaugą. Be paslaugos nemokamai atšauksi likus bent 48 val., vėliau kreipkis į padalinį. Jei nori pakeisti datas, parašyk pagalbai.",
  },
  {
    q: "Kaip veikia kuro politika?",
    a: "Automobilis įprastai perduodamas ir turi būti grąžinamas su tokiu pačiu kuro kiekiu, koks buvo nurodytas perdavimo metu. Tai padeda išvengti papildomų mokesčių už kurą.",
  },
  {
    q: "Ar kainoje jau įskaičiuotas draudimas?",
    a: "Rodoma kaina apima bazinę nuomos apsaugą. Dėl papildomo draudimo apimties ar konkrečių sąlygų susisiek su mumis tiesiogiai - sutvarkysime prieš atsiėmimą.",
  },
  {
    q: "Ar galima grąžinti automobilį kitame mieste nei buvo paimtas?",
    a: "Automobilį grąžink tame pačiame padalinyje, kuriame jį atsiėmei. Dėl išimčių kreipkis į pagalbą.",
  },
];

// Viešas pagrindinis puslapis (/) - dauguma sekcijų žemiau statinės/demonstracinės (atsiliepimai, DUK, statistika), išskyrus paieškos formą viršuje, kuri REALIAI nukreipia į /automobiliai su pasirinktais filtrais.
export default function HomeClient() {
  const router = useRouter();
  const [search, setSearch] = useState<SearchValue>({ location: "", ...defaultDateRange() });

  const [locations, setLocations] = useState<LocationOut[] | null>(null);
  const [locationsFailed, setLocationsFailed] = useState(false);
  const [locationsAttempt, setLocationsAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchPublicLocations(controller.signal)
      .then((data) => { if (!controller.signal.aborted) setLocations(data); })
      .catch(() => { if (!controller.signal.aborted) setLocationsFailed(true); });
    return () => controller.abort();
  }, [locationsAttempt]);

  // Paieškos formos pateikimas - nukreipia į /automobiliai su "search" užkoduotu URL kaip filtrų query parametrais.
  const handleSearch = () => router.push(buildAutomobiliaiHref(search));

  return (
    // Be overflow-x-hidden ČIA - tai laužia PublicHeader "sticky" pozicionavimą (CSS elgesys: overflow-x nustatymas protėvyje sukuria naują scroll konteinerį, kuriame sticky elementas "prilimpa" tik PRIE JO, o ne prie realaus naršyklės lango); horizontalus persiliejimas jau apsaugotas lokaliai - Hero sekcija turi savo overflow-hidden.
    <div className="relative min-h-screen bg-page">

      <div className="relative z-10">
      <PublicHeader searchValue={search} onSearchChange={setSearch} onSearchSubmit={handleSearch} />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="absolute inset-0">
            <Image
              src="/images/fleet/hero-dark-car.jpg"
              alt="Automobilis tamsiame fone"
              fill
              sizes="100vw"
              priority
              className="object-cover opacity-70"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-page via-page/85 to-page/40" />
            <div className="absolute inset-0 bg-gradient-to-t from-page via-transparent to-page/60" />
          </div>

          <div className="pointer-events-none absolute inset-0">
          </div>

          <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-28 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-sky/30 bg-sky/10 px-4 py-1.5 text-xs font-medium text-sky mb-6">
              <FiMapPin className="text-xs" />
              Padaliniai Lietuvoje
            </span>

            <h1 className="text-3xl sm:text-5xl font-bold text-fg tracking-tight">
              Rask automobilį savo kelionei
            </h1>
            <p className="mt-4 text-base sm:text-lg text-muted max-w-xl mx-auto">
              Naršyk automobilius ir palygink kainas pagal kuro tipą ir kėbulo klasę - be registracijos ir be
              paslėptų mokesčių. Rezervuok internetu per kelias minutes, kai surasi tinkamą automobilį.
            </p>

            <SearchForm value={search} onChange={setSearch} onSubmit={handleSearch} variant="hero" />
          </div>
        </section>

        {/* Trumpa juosta su faktais vietoj ilgų pastraipų */}
        <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="flex flex-col divide-y divide-line sm:flex-row sm:divide-x sm:divide-y-0 rounded-2xl border border-line bg-s1/60">
            {[
              { value: "10", label: "miestų Lietuvoje" },
              { value: "70", label: "automobilių parke" },
              { value: "0 €", label: "registracijos mokestis" },
              { value: "~5 min", label: "iki tinkamo automobilio" },
            ].map((f) => (
              <div key={f.label} className="flex-1 px-6 py-5 text-center">
                <p className="text-2xl font-bold text-fg">{f.value}</p>
                <p className="text-xs text-muted mt-1">{f.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted max-w-2xl mx-auto">
            AutoRent leidžia palyginti kainas, kėbulo tipus ir kuro rūšis internetu, be registracijos ir be paslėptų
            mokesčių. Rezervacijos patvirtinimas internetu ir nuomų istorija pasiekiami
            susikūrus nemokamą paskyrą.
          </p>
        </section>

        {/* Automobilių markės */}
        <section id="markes" className="border-y border-line bg-page-deep/60 py-10 overflow-hidden">
          <p className="text-center text-xs uppercase tracking-widest text-dim mb-6">
            Automobiliai iš populiariausių gamintojų
          </p>
          <BrandLogos />
        </section>

        {/* Automobilių tipai - nuotraukos */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center mb-3">
            Automobilių tipai mūsų parke
          </h2>
          <p className="text-center text-muted max-w-2xl mx-auto mb-12">
            Nuo taupių miesto automobilių iki sportinių modelių: pasirink pagal kelionės tikslą, ne tik kainą.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 auto-rows-[150px] sm:auto-rows-[190px] gap-4">
            {fleetPhotos.map((f, i) => (
              <Link
                href={f.href}
                key={f.title}
                className={`group relative overflow-hidden rounded-xl border border-line hover:border-line-strong transition ${
                  i === 0 ? "col-span-2 row-span-2" : ""
                }`}
              >
                <Image
                  src={f.src}
                  alt={f.title}
                  fill
                  sizes="(max-width: 640px) 50vw, 25vw"
                  className="object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-page via-page/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                  <h3 className="text-fg font-semibold text-xs sm:text-sm mb-0.5 sm:mb-1">{f.title}</h3>
                  <p className={`text-[11px] sm:text-xs text-fg-soft leading-relaxed ${i === 0 ? "" : "hidden sm:block"}`}>
                    {f.desc}
                  </p>
                </div>
              </Link>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-dim">Iliustracinės nuotraukos.</p>
        </section>

        {/* Kaip veikia */}
        <section id="kaip-veikia" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center mb-3">Kaip veikia</h2>
          <p className="text-center text-muted max-w-2xl mx-auto mb-12">
            Trys žingsniai nuo paieškos iki kelio, be nereikalingo popierizmo.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {steps.map((s, i) => (
              <div key={s.title} className="bg-s1 border border-line rounded-xl p-6">
                <div className="w-9 h-9 rounded-full bg-sky/10 border border-sky/30 text-sky flex items-center justify-center text-sm font-semibold mb-4">
                  {i + 1}
                </div>
                <h3 className="text-fg font-semibold mb-2">{s.title}</h3>
                <p className="text-sm text-muted leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Kodėl rinktis AutoRent */}
        <section className="relative overflow-hidden border-y border-line bg-page-deep">
          <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-10 items-center">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-line order-2 lg:order-1">
                <Image
                  src="/images/fleet/grey-sports-car.jpg"
                  alt="AutoRent automobilis"
                  fill
                  sizes="(max-width: 1024px) 100vw, 45vw"
                  className="object-cover"
                />
              </div>

              <div className="order-1 lg:order-2">
                <h2 className="text-2xl sm:text-3xl font-bold text-fg mb-3">Kodėl rinktis AutoRent</h2>
                <p className="text-muted mb-8 max-w-lg">
                  Patogios automobilio nuomos privalumai.
                </p>
                <ul className="space-y-5">
                  {whyUs.map((w) => (
                    <li key={w.title} className="flex items-start gap-4">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sky/10 border border-sky/30 text-sky">
                        <w.icon className="text-base" />
                      </span>
                      <div>
                        <h3 className="text-fg font-semibold text-sm">{w.title}</h3>
                        <p className="text-sm text-muted leading-relaxed">{w.desc}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Akcijos / pasiūlymai */}
        <section id="akcijos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex items-center gap-2 justify-center mb-3">
            <FiTag className="text-sky" />
            <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center">Kainos pagal kuro tipą</h2>
          </div>
          <p className="text-center text-muted max-w-xl mx-auto mb-12">
            Žemiausia kaina kiekvienoje kategorijoje, pagal šiandienos AutoRent automobilių parką.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {deals.map((d) => (
              <div
                key={d.label}
                className="group relative overflow-hidden rounded-xl border border-line hover:border-line-strong hover:-translate-y-1 transition"
              >
                <div className="relative aspect-[3/4]">
                  <Image
                    src={d.photo}
                    alt={d.label}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                    className="object-cover transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-page via-page/60 to-transparent" />
                </div>
                <span className="absolute top-3 left-3 rounded-full bg-page/80 backdrop-blur px-3 py-1 text-[10px] font-semibold uppercase tracking-wide text-sky border border-sky/30">
                  {d.tag}
                </span>
                <div className="absolute inset-x-0 bottom-0 p-4">
                  <h3 className="text-fg font-semibold mb-1">{d.label}</h3>
                  <p className="text-sm text-fg-soft mb-1.5">
                    nuo <span className="text-fg font-semibold">{d.from} €</span> / parai
                  </p>
                  <p className="text-xs text-muted leading-relaxed">{d.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Statistika / AutoRent naujienos */}
        <section id="statistika" className="relative overflow-hidden border-y border-line bg-page-deep py-16">
          <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center mb-3">
              AutoRent parkas skaičiais
            </h2>
            <p className="text-center text-muted max-w-2xl mx-auto mb-12">
              Realūs šiandienos AutoRent automobilių parko duomenys, ne rinkos vidurkiai, o tikras mūsų flotilės
              vaizdas šiai dienai. Skaičiai augs kartu su parku.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
              <div className="bg-s1 border border-line rounded-xl p-6 text-center transition hover:border-line-strong hover:-translate-y-0.5">
                <FiTruck className="text-2xl text-sky mx-auto mb-2" />
                <p className="text-2xl font-bold text-fg">70</p>
                <p className="text-xs text-muted mt-1">automobilių parke</p>
              </div>
              <div className="bg-s1 border border-line rounded-xl p-6 text-center transition hover:border-line-strong hover:-translate-y-0.5">
                <FiMapPin className="text-2xl text-sky mx-auto mb-2" />
                <p className="text-2xl font-bold text-fg">10</p>
                <p className="text-xs text-muted mt-1">miestų Lietuvoje</p>
              </div>
              <div className="bg-s1 border border-line rounded-xl p-6 text-center transition hover:border-line-strong hover:-translate-y-0.5">
                <FiDollarSign className="text-2xl text-sky mx-auto mb-2" />
                <p className="text-2xl font-bold text-fg">30-100 €</p>
                <p className="text-xs text-muted mt-1">kainų intervalas / parai</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarChartBox
                title="Vidutinė kaina pagal kuro tipą (€/parai)"
                data={priceByFuel}
                valueLabel="€/parai"
                barColor={palette.petrol}
              />
              <PieChartBox
                title="Automobilių pasiskirstymas pagal kėbulo tipą"
                data={carsByBody}
                valueLabel="Automobilių skaičius"
              />
            </div>
          </div>
        </section>

        {/* DUK */}
        <section id="duk" className="mx-auto max-w-4xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center mb-3">
            Dažniausiai užduodami klausimai
          </h2>
          <p className="text-center text-muted max-w-2xl mx-auto mb-12">
            Neradai atsakymo?{" "}
            <Link href="/kontaktai" className="text-sky underline underline-offset-2 hover:text-fg">
              Susisiek su mumis
            </Link>
            .
          </p>
          <div className="space-y-3">
            {faqs.map((f) => (
              <FaqItem key={f.q} question={f.q} answer={f.a} />
            ))}
          </div>
        </section>

        {/* Vietos */}
        <section id="vietos" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex items-center gap-2 justify-center mb-3">
            <FiClock className="text-sky" />
            <h2 className="text-2xl sm:text-3xl font-bold text-fg text-center">Kur mus rasti</h2>
          </div>
          <p className="text-center text-muted max-w-2xl mx-auto mb-12">
            Automobilį atsiimk pasirinktame padalinyje ir grąžink ten pat.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {locationsFailed ? (
              <p role="alert" className="col-span-full text-center text-bad">
                Nepavyko įkelti padalinių.{" "}
                <button type="button" className="underline" onClick={() => {
                  setLocationsFailed(false);
                  setLocationsAttempt((attempt) => attempt + 1);
                }}>Bandyti dar kartą</button>
              </p>
            ) : locations === null ? (
              <div role="status" className="contents">
                <span className="sr-only">Įkeliami padaliniai…</span>
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} aria-hidden="true" className="h-16 animate-pulse rounded-lg border border-line bg-s1" />
                ))}
              </div>
            ) : locations.length === 0 ? (
              <p className="col-span-full text-center text-muted">Padalinių nėra.</p>
            ) : locations.map((loc) => (
              <a
                key={loc.vietos_id}
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(loc.adresas)}`}
                target="_blank"
                rel="noopener noreferrer"
                title={loc.adresas}
                className="group flex items-center gap-2 bg-s1 border border-line rounded-lg px-4 py-3 hover:border-line-strong hover:bg-sky/10 transition"
              >
                <FiMapPin className="text-sky shrink-0" />
                <span>
                  <span className="block text-sm text-fg">{loc.pavadinimas}</span>
                  <span className="block text-[11px] text-dim group-hover:text-muted transition">
                    {loc.adresas}
                  </span>
                </span>
              </a>
            ))}
          </div>
        </section>

      </main>

      <PublicFooter />
      </div>
    </div>
  );
}
