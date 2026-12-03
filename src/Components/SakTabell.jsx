import { formaterVentetid, overFristen } from "../ventetid.js";

/**
 * SakTabell – viser sakene som en tabell med handlingsknapper.
 *
 * Props:
 *  - saker:       listen som skal vises (allerede filtrert og sortert)
 *  - onRediger(sak), onAvslutt(sak), onGjenapne(sak): handlinger per rad
 *  - visVentetid: (Oppgave 4) true = vis kolonnen «Ventetid», fremhev rader etter
 *                 prioritet og vis tydelig varsel på saker uten saksbehandler
 *  - tomMelding:  tekst som vises når listen er tom
 */

// Formaterer ISO-tekst til norsk dato og klokkeslett.
function formaterDato(iso) {
  return new Date(iso).toLocaleString("nb-NO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// "Under arbeid" -> "under-arbeid", brukes som CSS-klassenavn.
const tilKlasse = (tekst) => tekst.toLowerCase().replace(/\s+/g, "-");

// Standardverdier gjør at komponenten ikke krasjer hvis den vises alene
// (f.eks. i en forhåndsvisning) uten at App.jsx sender inn props.
const ingenting = () => {};

export default function SakTabell({
  saker = [],
  onRediger = ingenting,
  onAvslutt = ingenting,
  onGjenapne = ingenting,
  visVentetid = false,
  tomMelding = "Ingen saker matcher filteret. Fjern søk eller filter, eller opprett en ny sak.",
}) {
  // Tom liste: gi brukeren en forklaring i stedet for en tom tabell.
  if (saker.length === 0) {
    return <p className="tom">{tomMelding}</p>;
  }

  return (
    <div className="tabell-ramme">
      <table>
        <thead>
          <tr>
            <th>Sak</th>
            <th>Tittel</th>
            <th>Innmelder</th>
            <th>Prioritet</th>
            <th>Status</th>
            <th>Tildelt</th>
            <th>{visVentetid ? "Ventetid" : "Sist endret"}</th>
            <th>
              <span className="skjult">Handlinger</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {saker.map((s) => {
            // Radens CSS-klasser: avsluttet saker dempes, og i hastevisningen
            // får raden en farget kant etter prioritet (rad-kritisk / rad-høy).
            const klasser = [
              s.status === "Avsluttet" ? "avsluttet" : "",
              visVentetid ? `rad-${tilKlasse(s.prioritet)}` : "",
            ]
              .join(" ")
              .trim();

            return (
              <tr key={s.id} className={klasser}>
                <td className="id">{s.id}</td>
                <td>
                  <strong>{s.tittel}</strong>
                  <div className="beskrivelse">{s.beskrivelse}</div>
                  {s.losning && <div className="losning">Løsning: {s.losning}</div>}
                </td>
                <td>{s.innmelder}</td>
                <td>
                  <span className={`merke prio-${tilKlasse(s.prioritet)}`}>{s.prioritet}</span>
                </td>
                <td>
                  <span className={`merke status-${tilKlasse(s.status)}`}>{s.status}</span>
                </td>
                <td>
                  {s.tildelt ||
                    (visVentetid ? <span className="merke utildelt">Ikke tildelt</span> : "–")}
                </td>
                {visVentetid ? (
                  <td className={overFristen(s) ? "ventetid over-frist" : "ventetid"}>
                    {formaterVentetid(s.opprettet)}
                    {overFristen(s) && <div className="frist-tekst">Over fristen</div>}
                  </td>
                ) : (
                  <td className="dato">{formaterDato(s.oppdatert)}</td>
                )}
                <td>
                  <div className="handlinger">
                    <button className="liten" onClick={() => onRediger(s)}>
                      Endre
                    </button>
                    {s.status === "Avsluttet" ? (
                      <button className="liten" onClick={() => onGjenapne(s)}>
                        Gjenåpne
                      </button>
                    ) : (
                      <button className="liten" onClick={() => onAvslutt(s)}>
                        Avslutt
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
