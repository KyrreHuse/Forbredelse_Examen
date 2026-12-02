/**
 * SakTabell – viser sakene som en tabell med handlingsknapper.
 *
 * Props:
 *  - saker:      listen som skal vises (allerede filtrert og sortert)
 *  - onRediger(sak), onAvslutt(sak), onGjenapne(sak): handlinger per rad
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
}) {
  // Tom liste: gi brukeren en forklaring i stedet for en tom tabell.
  if (saker.length === 0) {
    return <p className="tom">Ingen saker matcher filteret. Fjern søk eller filter, eller opprett en ny sak.</p>;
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
            <th>Sist endret</th>
            <th>
              <span className="skjult">Handlinger</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {saker.map((s) => (
            <tr key={s.id} className={s.status === "Avsluttet" ? "avsluttet" : ""}>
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
              <td>{s.tildelt || "–"}</td>
              <td className="dato">{formaterDato(s.oppdatert)}</td>
              <td className="handlinger">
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
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
