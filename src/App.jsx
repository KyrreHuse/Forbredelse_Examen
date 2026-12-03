import { useEffect, useMemo, useState } from "react";
import SakTabell from "./Components/SakTabell.jsx";
import SakSkjema from "./Components/SakSkjema.jsx";
import {
  STATUSER,
  PRIORITETER,
  hentSaker,
  hentHoyPrioritet,
  opprettSak,
  oppdaterSak,
} from "./lager/saksLager.js";
import { formaterVentetid } from "./ventetid.js";

/**
 * App – hovedkomponenten. Eier all tilstand (saker, filtre, åpen dialog)
 * og sender data og handlinger videre til underkomponentene.
 */
export default function App() {
  // Sakene hentes fra databasen via API-et. Listen er tom til svaret er kommet.
  const [saker, setSaker] = useState([]);
  // Oppgave 4: aktive saker med høy prioritet (Kritisk og Høy), hentet fra eget API-endepunkt.
  const [hasteSaker, setHasteSaker] = useState([]);
  const [sistOppdatert, setSistOppdatert] = useState(null);
  const [laster, setLaster] = useState(true);
  const [feilmelding, setFeilmelding] = useState("");

  // Filtre og sortering
  const [sok, setSok] = useState("");
  const [statusFilter, setStatusFilter] = useState("Aktive"); // Aktive = ikke avsluttet
  const [prioFilter, setPrioFilter] = useState("Alle");
  const [sortering, setSortering] = useState("endret");

  // Oppgave 4: hvilken visning som er valgt ("alle" eller "hoy") og filtre i hastevisningen.
  const [visning, setVisning] = useState("alle");
  const [hastFilter, setHastFilter] = useState("Begge"); // Begge | Kritisk | Høy
  const [bareUtildelte, setBareUtildelte] = useState(false);

  // Dialogtilstand: null = lukket. Ellers { sak, forhandsStatus }.
  // sak = undefined betyr «ny sak».
  const [dialog, setDialog] = useState(null);

  // Henter alle saker på nytt fra databasen og oppdaterer visningen.
  async function lastSaker() {
    try {
      // Begge listene hentes samtidig, så fanene alltid viser samme tidspunkt.
      const [alle, haster] = await Promise.all([hentSaker(), hentHoyPrioritet()]);
      setSaker(alle);
      setHasteSaker(haster);
      setSistOppdatert(new Date());
      setFeilmelding("");
    } catch (feil) {
      setFeilmelding(feil.message);
    } finally {
      setLaster(false);
    }
  }

  // Hent sakene når siden åpnes.
  useEffect(() => {
    lastSaker();
  }, []);

  // Oppgave 4: mens hastevisningen er åpen, hentes listen på nytt hvert minutt (polling).
  // Da oppdateres også ventetiden, og nye høyprioritetssaker dukker opp uten at noen må laste siden på nytt.
  useEffect(() => {
    if (visning !== "hoy") return;
    const timer = setInterval(lastSaker, 60_000);
    return () => clearInterval(timer); // rydd opp når fanen byttes
  }, [visning]);

  // Tall til oversikten øverst.
  const tall = useMemo(
    () => ({
      aapne: saker.filter((s) => s.status === "Åpen").length,
      underArbeid: saker.filter((s) => s.status === "Under arbeid").length,
      avsluttet: saker.filter((s) => s.status === "Avsluttet").length,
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

  // Oppgave 4: filtrerer hastelisten. Rekkefølgen fra serveren beholdes
  // (Kritisk først, deretter lengst ventetid først).
  const hastSynlige = useMemo(
    () =>
      hasteSaker.filter(
        (s) =>
          (hastFilter === "Begge" || s.prioritet === hastFilter) && (!bareUtildelte || !s.tildelt)
      ),
    [hasteSaker, hastFilter, bareUtildelte]
  );

  // Oppgave 4: nøkkeltall til sammendraget over hastelisten.
  const hastTall = useMemo(
    () => ({
      kritiske: hasteSaker.filter((s) => s.prioritet === "Kritisk").length,
      hoye: hasteSaker.filter((s) => s.prioritet === "Høy").length,
      utildelte: hasteSaker.filter((s) => !s.tildelt).length,
      // Serveren sorterer eldst først innen hver prioritet, så vi finner den eldste ved å sammenligne.
      eldste: hasteSaker.reduce(
        (eldst, s) => (!eldst || new Date(s.opprettet) < new Date(eldst) ? s.opprettet : eldst),
        null
      ),
    }),
    [hasteSaker]
  );

  // Kalles av skjemaet: oppretter eller oppdaterer avhengig av om saken finnes.
  // Dialogen holdes åpen hvis serveren svarer med feil, slik at ingenting går tapt.
  async function haandterLagre(data) {
    try {
      if (dialog.sak) {
        await oppdaterSak(dialog.sak.id, data);
      } else {
        await opprettSak({ ...data, status: "Åpen" });
      }
      await lastSaker();
      setDialog(null);
    } catch (feil) {
      setFeilmelding(feil.message);
    }
  }

  // Gjenåpne: bytter status direkte uten dialog.
  async function gjenapne(sak) {
    try {
      await oppdaterSak(sak.id, { status: "Åpen" });
      await lastSaker();
    } catch (feil) {
      setFeilmelding(feil.message);
    }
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
        <button
          className={hasteSaker.length ? "varsel" : ""}
          onClick={() => setVisning("hoy")}
        >
          <span className="tall">{hasteSaker.length}</span> høy prioritet
        </button>
      </section>

      {/* Oppgave 4: faner for å bytte mellom alle saker og oversikten over høy prioritet. */}
      <nav className="faner" aria-label="Visning">
        <button
          className={visning === "alle" ? "fane aktiv" : "fane"}
          aria-pressed={visning === "alle"}
          onClick={() => setVisning("alle")}
        >
          Alle saker
        </button>
        <button
          className={
            (visning === "hoy" ? "fane aktiv" : "fane") + (hasteSaker.length ? " haster" : "")
          }
          aria-pressed={visning === "hoy"}
          onClick={() => setVisning("hoy")}
        >
          Høy prioritet <span className="teller">{hasteSaker.length}</span>
        </button>
      </nav>

      {visning === "alle" && (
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
      )}

      {/* Oppgave 4: sammendrag og filtre for saker med høy prioritet. */}
      {visning === "hoy" && (
        <section className="hast" aria-label="Høy prioritet">
          <div className="hast-sammendrag">
            <span>
              <strong>{hastTall.kritiske}</strong> kritiske
            </span>
            <span>
              <strong>{hastTall.hoye}</strong> høy
            </span>
            <span className={hastTall.utildelte ? "advarsel" : ""}>
              <strong>{hastTall.utildelte}</strong> uten saksbehandler
            </span>
            {hastTall.eldste && (
              <span>
                eldste sak har ventet <strong>{formaterVentetid(hastTall.eldste)}</strong>
              </span>
            )}
          </div>
          <div className="hast-verktoy">
            <label>
              Vis
              <select value={hastFilter} onChange={(e) => setHastFilter(e.target.value)}>
                <option value="Begge">Kritisk og Høy</option>
                <option value="Kritisk">Bare Kritisk</option>
                <option value="Høy">Bare Høy</option>
              </select>
            </label>
            <label className="avkryssing">
              <input
                type="checkbox"
                checked={bareUtildelte}
                onChange={(e) => setBareUtildelte(e.target.checked)}
              />
              Bare saker uten saksbehandler
            </label>
            <span className="oppdatert">
              {sistOppdatert &&
                `Oppdatert ${sistOppdatert.toLocaleTimeString("nb-NO", { hour: "2-digit", minute: "2-digit" })} · oppdateres automatisk hvert minutt`}
            </span>
            <button className="sekundaer" onClick={lastSaker}>
              Oppdater nå
            </button>
          </div>
        </section>
      )}

      {feilmelding && (
        <p className="feil" role="alert">
          {feilmelding}
        </p>
      )}
      {laster && <p className="tom">Henter saker …</p>}

      {/* Tabellen vises først når første henting er ferdig (unngår «ingen saker» mens vi laster). */}
      {!laster && visning === "alle" && (
        <SakTabell
          saker={synligeSaker}
          onRediger={(sak) => setDialog({ sak })}
          onAvslutt={(sak) => setDialog({ sak, forhandsStatus: "Avsluttet" })}
          onGjenapne={gjenapne}
        />
      )}

      {!laster && visning === "hoy" && (
        <SakTabell
          saker={hastSynlige}
          visVentetid
          tomMelding={
            hasteSaker.length === 0
              ? "Ingen aktive saker med høy prioritet akkurat nå."
              : "Ingen saker matcher valgt filter."
          }
          onRediger={(sak) => setDialog({ sak })}
          onAvslutt={(sak) => setDialog({ sak, forhandsStatus: "Avsluttet" })}
          onGjenapne={gjenapne}
        />
      )}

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