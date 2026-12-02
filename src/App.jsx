import { useEffect, useMemo, useState } from "react";
import SakTabell from "./Components/SakTabell.jsx";
import SakSkjema from "./Components/SakSkjema.jsx";
import {
  STATUSER,
  PRIORITETER,
  hentSaker,
  lagreSaker,
  opprettSak,
  oppdaterSak,
} from "./lager/saksLager.js";

/**
 * App – hovedkomponenten. Eier all tilstand (saker, filtre, åpen dialog)
 * og sender data og handlinger videre til underkomponentene.
 */
export default function App() {
  // Lazy initialisering: hentSaker() kjøres bare én gang ved oppstart.
  const [saker, setSaker] = useState(hentSaker);

  // Filtre og sortering
  const [sok, setSok] = useState("");
  const [statusFilter, setStatusFilter] = useState("Aktive"); // Aktive = ikke avsluttet
  const [prioFilter, setPrioFilter] = useState("Alle");
  const [sortering, setSortering] = useState("endret");

  // Dialogtilstand: null = lukket. Ellers { sak, forhandsStatus }.
  // sak = undefined betyr «ny sak».
  const [dialog, setDialog] = useState(null);

  // Lagre til datalaget hver gang listen endres.
  useEffect(() => {
    lagreSaker(saker);
  }, [saker]);

  // Tall til oversikten øverst.
  const tall = useMemo(
    () => ({
      aapne: saker.filter((s) => s.status === "Åpen").length,
      underArbeid: saker.filter((s) => s.status === "Under arbeid").length,
      avsluttet: saker.filter((s) => s.status === "Avsluttet").length,
      kritiske: saker.filter((s) => s.prioritet === "Kritisk" && s.status !== "Avsluttet").length,
    }),
    [saker]
  );

  // Filtrert og sortert liste. useMemo unngår å regne om ved urelaterte endringer.
  const synligeSaker = useMemo(() => {
    const soketekst = sok.trim().toLowerCase();
    const filtrert = saker.filter((s) => {
      if (statusFilter === "Aktive" && s.status === "Avsluttet") return false;
      if (statusFilter !== "Aktive" && statusFilter !== "Alle" && s.status !== statusFilter) return false;
      if (prioFilter !== "Alle" && s.prioritet !== prioFilter) return false;
      if (!soketekst) return true;
      // Søker i id, tittel, beskrivelse, innmelder og tildelt.
      return [s.id, s.tittel, s.beskrivelse, s.innmelder, s.tildelt]
        .join(" ")
        .toLowerCase()
        .includes(soketekst);
    });
    return [...filtrert].sort((a, b) =>
      sortering === "prioritet"
        ? PRIORITETER.indexOf(b.prioritet) - PRIORITETER.indexOf(a.prioritet) ||
          new Date(b.oppdatert) - new Date(a.oppdatert)
        : new Date(b.oppdatert) - new Date(a.oppdatert)
    );
  }, [saker, sok, statusFilter, prioFilter, sortering]);

  // Kalles av skjemaet: oppretter eller oppdaterer avhengig av om saken finnes.
  function haandterLagre(data) {
    if (dialog.sak) {
      setSaker((liste) => oppdaterSak(liste, dialog.sak.id, data));
    } else {
      setSaker((liste) => opprettSak(liste, { ...data, status: "Åpen" }));
    }
    setDialog(null);
  }

  // Gjenåpne: bytter status direkte uten dialog.
  function gjenapne(sak) {
    setSaker((liste) => oppdaterSak(liste, sak.id, { status: "Åpen" }));
  }

  return (
    <div className="side">
      <header className="topp">
        <div>
          <h1>Brukerstøtte</h1>
          <p className="undertittel">Saksoversikt for supportavdelingen</p>
        </div>
        <button className="primaer" onClick={() => setDialog({ sak: undefined })}>
          Ny sak
        </button>
      </header>

      {/* Oversikt: tallene er også snarveier til filtrene. */}
      <section className="oversikt" aria-label="Oversikt">
        <button onClick={() => setStatusFilter("Åpen")}>
          <span className="tall">{tall.aapne}</span> åpne
        </button>
        <button onClick={() => setStatusFilter("Under arbeid")}>
          <span className="tall">{tall.underArbeid}</span> under arbeid
        </button>
        <button onClick={() => setStatusFilter("Avsluttet")}>
          <span className="tall">{tall.avsluttet}</span> avsluttet
        </button>
        <button className={tall.kritiske ? "varsel" : ""} onClick={() => { setStatusFilter("Aktive"); setPrioFilter("Kritisk"); }}>
          <span className="tall">{tall.kritiske}</span> kritiske
        </button>
      </section>

      <section className="filtre" aria-label="Søk og filter">
        <label>
          Søk
          <input
            type="search"
            value={sok}
            onChange={(e) => setSok(e.target.value)}
            placeholder="Saksnummer, tittel, innmelder …"
          />
        </label>
        <label>
          Status
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option>Aktive</option>
            <option>Alle</option>
            {STATUSER.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Prioritet
          <select value={prioFilter} onChange={(e) => setPrioFilter(e.target.value)}>
            <option>Alle</option>
            {PRIORITETER.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label>
          Sorter etter
          <select value={sortering} onChange={(e) => setSortering(e.target.value)}>
            <option value="endret">Sist endret</option>
            <option value="prioritet">Høyest prioritet</option>
          </select>
        </label>
      </section>

      <SakTabell
        saker={synligeSaker}
        onRediger={(sak) => setDialog({ sak })}
        onAvslutt={(sak) => setDialog({ sak, forhandsStatus: "Avsluttet" })}
        onGjenapne={gjenapne}
      />

      {/* key sørger for at skjemaet nullstilles når en annen sak åpnes. */}
      {dialog && (
        <SakSkjema
          key={dialog.sak?.id ?? "ny"}
          sak={dialog.sak}
          forhandsStatus={dialog.forhandsStatus}
          onLagre={haandterLagre}
          onAvbryt={() => setDialog(null)}
        />
      )}
    </div>
  );
}