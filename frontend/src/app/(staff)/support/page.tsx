"use client";

import { useEffect, useState } from "react";
import { FiSend, FiLock, FiCheckCircle, FiInbox, FiRepeat } from "react-icons/fi";
import {
  useStaffConversationList,
  useStaffConversation,
  QueueFilter,
} from "@/hooks/useStaffSupport";
import { useGetCurrentUserQuery, useGetAllEmployeesQuery } from "@/store/autorentApi";
import { SUPPORT_ROLES } from "@/app/components/staff/staffNav";
import LoadingScreen from "@/app/components/LoadingScreen";

// Tas pats MANAGER_ROLES rinkinys kaip backend staff_support.py -
// tik UI lygmeniu (realus apribojimas visada tikrinamas serveryje per require_support_manager).
const MANAGER_ROLES = new Set(["Administratorius", "Vadybininkas"]);

const FILTERS: { value: QueueFilter; label: string }[] = [
  { value: "needs_reply", label: "Reikia atsakyti" },
  { value: "unassigned", label: "Nepriskirtos" },
  { value: "mine", label: "Mano" },
  { value: "waiting", label: "Laukiame kliento" },
  { value: "resolved", label: "Išspręstos" },
  { value: "all", label: "Visos" },
];

const KATEGORIJA_LABEL: Record<string, string> = {
  rezervacija: "Rezervacija",
  atsiemimas_grazinimas: "Atsiėmimas/grąžinimas",
  automobilis: "Automobilis",
  saskaita: "Sąskaita",
  paskyra: "Paskyra",
  kita: "Kita",
};

const BUSENA_LABEL: Record<string, { label: string; className: string }> = {
  atvira: { label: "Reikia atsakyti", className: "bg-blue-900/40 text-blue-300 border-blue-700/40" },
  sprendziama: { label: "Vykdomas darbas", className: "bg-blue-900/40 text-blue-300 border-blue-700/40" },
  laukiama_kliento: { label: "Laukiame kliento", className: "bg-amber-900/40 text-amber-300 border-amber-700/40" },
  isspresta: { label: "Išspręsta", className: "bg-emerald-900/40 text-emerald-300 border-emerald-700/40" },
};

// Trumpas datos+laiko formatas žinutėms/pastaboms - "lt-LT" lokalė duoda lietuvišką tvarką (diena.mėnuo.metai), ne JAV formatą.
function fmt(iso: string): string {
  return new Date(iso).toLocaleString("lt-LT", { dateStyle: "short", timeStyle: "short" });
}

// Spalvota žymė pokalbio būsenai - "?? {...}" atsarginis variantas rodo PAČIĄ reikšmę kaip etiketę, jei ji nepažįstama (DB turėtų grąžinti tik 4 žinomas būsenas, žr. BUSENA_LABEL aukščiau, bet tai apsauga nuo netikėtos reikšmės, ne tyliai dingstantis UI elementas).
function StatusPill({ busena }: { busena: string }) {
  const info = BUSENA_LABEL[busena] ?? { label: busena, className: "bg-slate-700/40 text-slate-300 border-slate-600/40" };
  return (
    <span className={`inline-block shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${info.className}`}>
      {info.label}
    </span>
  );
}

// Darbuotojų aptarnavimo skydelis - eilė kairėje (filtruojama), pasirinktas pokalbis dešinėje (žinutės+pastabos, atsakymas, prisiėmimas, perdavimas, išsprendimas).
function SupportDesk() {
  const [filter, setFilter] = useState<QueueFilter>("needs_reply");
  const { conversations, isLoading, loadError: listError, refresh: refreshList } = useStaffConversationList(filter);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { conversation, refresh: refreshDetail, loadError: detailError, actionError, claim, reassign, reply, addNote, resolve, markSeen } = useStaffConversation(selectedId);

  const { data: currentUser } = useGetCurrentUserQuery();
  const { data: employees = [] } = useGetAllEmployeesQuery();
  const canReassign = !!currentUser && MANAGER_ROLES.has(currentUser.pareigos);
  const reassignOptions = employees.filter(
    (e) => SUPPORT_ROLES.has(e.pareigos) && e.darbuotojo_id !== conversation?.darbuotojo_id
  );

  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [text, setText] = useState("");
  const [showResolve, setShowResolve] = useState(false);
  const [santrauka, setSantrauka] = useState("");
  const [showReassign, setShowReassign] = useState(false);
  const [reassignTarget, setReassignTarget] = useState<string>("");
  const [busy, setBusy] = useState(false);


  // Priklauso IR nuo pokalbio_id, ne tik žinučių skaičiaus - be pokalbio_id, persijungus iš vieno pokalbio į KITĄ su TOKIU PAT žinučių skaičiumi, šis effect'as nepersileistų (skaičius liktų "tas pats"), tad naujo pokalbio paskutinė žinutė niekada nebūtų pažymėta kaip matyta.
  useEffect(() => {
    if (!conversation) return;
    const last = conversation.zinutes[conversation.zinutes.length - 1];
    if (last) markSeen(last.zinutes_id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.pokalbio_id, conversation?.zinutes.length]);

  // Pasirinkus KITĄ bylą sąraše, visi veiksmų formos laukai atstatomi į pradinę būseną - kitaip, pvz., į naują bylą pereitų senas, dar neišsiųstas atsakymo tekstas.
  const handleSelect = (id: number) => {
    if (busy) return;
    setSelectedId(id);
    setMode("reply");
    setText("");
    setShowResolve(false);
    setShowReassign(false);
    setReassignTarget("");
  };

  // Po sėkmingo veiksmo sąrašą kairėje (ir „Pagalba“ skaičių juostoje) atnaujina useStaffSupport.ts įvykis – atskiro refreshList() čia nereikia.
  const handleClaim = async () => {
    setBusy(true);
    try {
      await claim();
    } catch {
      // klaida rodoma per actionError
    } finally {
      setBusy(false);
    }
  };

  const handleReassign = async () => {
    if (!reassignTarget) return;
    setBusy(true);
    try {
      await reassign(Number(reassignTarget));
      setShowReassign(false);
      setReassignTarget("");
    } catch {
      // klaida rodoma per actionError
    } finally {
      setBusy(false);
    }
  };

  // Vienas mygtukas, dvi reikšmės - "mode" (reply/note) nusako, ar tekstas keliauja kaip VIEŠAS atsakymas klientui (busena -> "sprendziama"), ar VIDINĖ pastaba (klientas jos NIEKADA nemato).
  const handleSend = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      if (mode === "note") {
        await addNote(text.trim());
      } else {
        await reply(text.trim(), "sprendziama");
      }
      setText("");
    } catch {
      // klaida jau rodoma per actionError, tekstas nedingsta
    } finally {
      setBusy(false);
    }
  };

  // Tas pats atsakymo tekstas kaip handleSend aukščiau, bet busena keliauja į "laukiama_kliento" - naudojama, kai darbuotojas atsakė IR dabar laukia KLIENTO sekančio žingsnio, ne savo.
  const handleWaitForClient = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await reply(text.trim(), "laukiama_kliento");
      setText("");
    } catch {
      // tekstas išsaugotas laukelyje
    } finally {
      setBusy(false);
    }
  };

  // Pažymi bylą kaip "isspresta" su privalomu paaiškinimu, KODĖL ji išspręsta - santrauka rodoma IR šiai bylai ateityje grąžus (žr. support_service.py - kliento žinutė grąžina bylą į "atvira", bet santrauka NEIŠTRINAMA).
  const handleResolve = async () => {
    if (!santrauka.trim()) return;
    setBusy(true);
    try {
      await resolve(santrauka.trim());
      setSantrauka("");
      setShowResolve(false);
    } catch {
      // klaida rodoma per actionError
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-52px-2.5rem)] gap-4 text-fg-soft">
      {/* Eilė */}
      <aside className="flex w-80 shrink-0 flex-col rounded-2xl border border-line bg-s1">
        <div className="border-b border-line p-3">
          <h1 className="mb-2 text-lg font-bold text-fg">Aptarnavimas</h1>
          {(listError || detailError) && <p role="alert" className="mb-3 text-sm text-red-300">{listError || detailError} <button className="underline" onClick={() => { refreshList(); refreshDetail(); }}>Bandyti dar kartą</button></p>}
          <div className="flex flex-wrap gap-1">
            {FILTERS.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  filter === f.value ? "bg-petrol text-white" : "bg-s2 text-muted hover:text-fg"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {isLoading && <p className="p-4 text-sm text-muted">Kraunama...</p>}
          {!isLoading && conversations.length === 0 && (
            <div className="flex flex-col items-center gap-2 p-8 text-center">
              <FiInbox className="text-2xl text-dim" />
              <p className="text-sm text-muted">Šioje eilėje bylų nėra.</p>
            </div>
          )}
          {conversations.map((c) => (
            <button
              key={c.pokalbio_id}
              onClick={() => handleSelect(c.pokalbio_id)}
              className={`block w-full border-b border-line p-3 text-left transition hover:bg-s2 ${
                selectedId === c.pokalbio_id ? "bg-s2" : ""
              }`}
            >
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 truncate text-sm font-semibold text-fg">
                  {c.neperskaityta && <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-sky" />}
                  {c.kliento_vardas}
                </span>
                <StatusPill busena={c.busena} />
              </div>
              <p className="truncate text-xs text-muted">{c.tema}</p>
              <div className="mt-1 flex items-center justify-between text-[10px] text-dim">
                <span>{KATEGORIJA_LABEL[c.kategorija] ?? c.kategorija}</span>
                <span>{c.darbuotojo_vardas ? `Priskirta: ${c.darbuotojo_vardas}` : "Nepriskirta"}</span>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Pokalbis */}
      <section className="flex flex-1 flex-col rounded-2xl border border-line bg-s1">
        {!conversation && (
          <div className="flex flex-1 items-center justify-center text-sm text-muted">
            Pasirink bylą kairėje.
          </div>
        )}

        {conversation && (
          <>
            <div className="border-b border-line p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-fg">{conversation.tema}</h2>
                  <p className="text-xs text-muted">
                    {conversation.kliento_vardas} &bull; {KATEGORIJA_LABEL[conversation.kategorija] ?? conversation.kategorija}
                    {conversation.rezervacija && (
                      <>
                        {" "}
                        &bull; {conversation.rezervacija.marke} {conversation.rezervacija.modelis} (
                        {conversation.rezervacija.rezervacijos_pradzia} - {conversation.rezervacija.rezervacijos_pabaiga})
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusPill busena={conversation.busena} />
                  {!conversation.darbuotojo_id && (
                    <button
                      onClick={handleClaim}
                      disabled={busy}
                      className="rounded-lg bg-petrol hover:bg-petrol-hover disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 transition"
                    >
                      Prisiimti
                    </button>
                  )}
                  {conversation.busena !== "isspresta" && (
                    <button
                      onClick={() => setShowResolve((v) => !v)}
                      className="flex items-center gap-1.5 rounded-lg border border-line bg-s2 hover:bg-s3 text-fg text-xs font-semibold px-3 py-1.5 transition"
                    >
                      <FiCheckCircle /> Išspręsta
                    </button>
                  )}
                  {canReassign && (
                    <button
                      onClick={() => setShowReassign((v) => !v)}
                      title="Perduoti kitam darbuotojui"
                      className="flex items-center gap-1.5 rounded-lg border border-line bg-s2 hover:bg-s3 text-fg text-xs font-semibold px-3 py-1.5 transition"
                    >
                      <FiRepeat /> Perduoti
                    </button>
                  )}
                </div>
              </div>
              {conversation.sprendimo_santrauka && (
                <p className="mt-2 rounded-lg border border-emerald-700/30 bg-emerald-900/20 p-2 text-xs text-emerald-300">
                  Sprendimas: {conversation.sprendimo_santrauka}
                </p>
              )}
              {showReassign && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-line bg-page p-2">
                  <select
                    value={reassignTarget}
                    onChange={(e) => setReassignTarget(e.target.value)}
                    className="flex-1 rounded-lg border border-line bg-s2 px-2 py-1.5 text-xs text-fg focus:outline-none focus:border-sky"
                  >
                    <option value="">Pasirink darbuotoją...</option>
                    {reassignOptions.map((e) => (
                      <option key={e.darbuotojo_id} value={e.darbuotojo_id}>
                        {e.vardas} {e.pavarde} ({e.pareigos})
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={handleReassign}
                    disabled={busy || !reassignTarget}
                    className="rounded-lg bg-petrol hover:bg-petrol-hover disabled:opacity-50 text-white text-xs font-semibold px-3 py-1.5 transition"
                  >
                    Perduoti
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {/* Žinutės ir pastabos sujungtos į vieną juostą, surikiuotą pagal sukurimo_data,
                  kad pastaba liktų savo tikroje laiko vietoje. */}
              {[
                ...conversation.zinutes.map((m) => ({ ...m, kind: "message" as const, ts: m.sukurimo_data })),
                ...conversation.pastabos.map((n) => ({ ...n, kind: "note" as const, ts: n.sukurimo_data })),
              ]
                .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime())
                .map((item) =>
                  item.kind === "message" ? (
                    <div
                      key={`m-${item.zinutes_id}`}
                      className={
                        item.autoriaus_tipas === "darbuotojas"
                          ? "ml-auto max-w-[75%] rounded-xl rounded-tr-sm bg-sky/10 border border-sky/30 p-3"
                          : "mr-auto max-w-[75%] rounded-xl rounded-tl-sm border border-line bg-page p-3"
                      }
                    >
                      <p className="mb-1 text-xs font-semibold text-sky">{item.autorius_vardas}</p>
                      <p className="whitespace-pre-wrap text-sm text-fg">{item.tekstas}</p>
                      <p className="mt-1 text-[10px] text-dim">{fmt(item.sukurimo_data)}</p>
                    </div>
                  ) : (
                    <div
                      key={`n-${item.pastabos_id}`}
                      className="mx-auto max-w-[85%] rounded-xl border border-amber-700/30 bg-amber-900/10 p-3"
                    >
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-amber-400">
                        <FiLock /> Klientas nemato - {item.darbuotojo_vardas}
                      </p>
                      <p className="whitespace-pre-wrap text-sm text-fg">{item.tekstas}</p>
                      <p className="mt-1 text-[10px] text-dim">{fmt(item.sukurimo_data)}</p>
                    </div>
                  )
                )}
            </div>

            {showResolve && (
              <div className="border-t border-line bg-page p-3">
                <p className="mb-1.5 text-xs font-semibold text-fg">Sprendimo santrauka</p>
                <div className="flex gap-2">
                  <input
                    value={santrauka}
                    onChange={(e) => setSantrauka(e.target.value)}
                    placeholder="Kas buvo sutarta / išspręsta?"
                    className="flex-1 rounded-lg border border-line bg-s2 px-3 py-2 text-sm text-fg placeholder-dim focus:outline-none focus:border-sky"
                  />
                  <button
                    onClick={handleResolve}
                    disabled={busy || !santrauka.trim()}
                    className="rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-semibold px-4 transition"
                  >
                    Patvirtinti
                  </button>
                </div>
              </div>
            )}

            <div className="border-t border-line p-3">
              <div className="mb-2 flex gap-1">
                <button
                  onClick={() => setMode("reply")}
                  className={`rounded-lg px-3 py-1 text-xs font-medium transition ${
                    mode === "reply" ? "bg-petrol text-white" : "bg-s2 text-muted hover:text-fg"
                  }`}
                >
                  Atsakymas klientui
                </button>
                <button
                  onClick={() => setMode("note")}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition ${
                    mode === "note" ? "bg-amber-700 text-white" : "bg-s2 text-muted hover:text-fg"
                  }`}
                >
                  <FiLock /> Vidinė pastaba
                </button>
              </div>
              <div className="flex items-end gap-2">
                <textarea disabled={busy}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={mode === "note" ? "Pastaba - klientas nemato..." : "Atsakymas klientui..."}
                  rows={2}
                  className={`flex-1 resize-none rounded-lg border px-3 py-2 text-sm text-fg placeholder-dim focus:outline-none ${
                    mode === "note" ? "border-amber-700/40 bg-amber-900/10 focus:border-amber-600" : "border-line bg-s2 focus:border-sky"
                  }`}
                />
                <div className="flex flex-col gap-1.5">
                  <button
                    onClick={handleSend}
                    disabled={busy || !text.trim()}
                    className="flex items-center gap-1.5 rounded-lg bg-petrol hover:bg-petrol-hover disabled:opacity-50 text-white text-sm font-semibold px-4 py-2 transition"
                  >
                    <FiSend /> Siųsti
                  </button>
                  {mode === "reply" && (
                    <button
                      onClick={handleWaitForClient}
                      disabled={busy || !text.trim()}
                      className="rounded-lg border border-line bg-s2 hover:bg-s3 disabled:opacity-50 text-muted text-xs font-medium px-4 py-1.5 transition"
                    >
                      Siųsti ir laukti kliento
                    </button>
                  )}
                </div>
              </div>
              {actionError && <p className="mt-1.5 text-xs text-red-400">{actionError}</p>}
            </div>
          </>
        )}
      </section>
    </div>
  );
}

// Kitų pareigų darbuotojams serveris pokalbių neduoda (403), todėl užklausos nesiunčiamos ir iškart parodoma priežastis.
export default function SupportPage() {
  const { data: currentUser, isLoading } = useGetCurrentUserQuery();
  if (isLoading) return <LoadingScreen />;
  if (currentUser && !SUPPORT_ROLES.has(currentUser.pareigos)) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <h1 className="text-xl font-bold text-fg">Neturite teisės</h1>
        <p className="mt-2 text-sm text-muted">Klientų pokalbius tvarko administratoriai, vadybininkai ir klientų aptarnavimo darbuotojai.</p>
      </div>
    );
  }
  return <SupportDesk />;
}
