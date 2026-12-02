import { useState } from "react";
import { STATUSER, PRIORITETER } from "../lager/saksLager.js";

/**
 * SakSkjema – dialog for å opprette, endre eller avslutte en sak.
 *
 * Props:
 *  - sak:          eksisterende sak (undefined = ny sak)
 *  - forhandsStatus: valgfri status som skal forhåndsvelges (brukes av «Avslutt»-knappen)
 *  - onLagre(data): kalles med skjemadata når skjemaet er gyldig
 *  - onAvbryt():    kalles når brukeren lukker dialogen
 */
export default function SakSkjema({ sak, forhandsStatus, onLagre, onAvbryt }) {
  const erNy = !sak;

  // Alle feltene holdes i ett state-objekt. Startverdier hentes fra saken.
  const [skjema, setSkjema] = useState(() => ({
    tittel: sak?.tittel ?? "",
    beskrivelse: sak?.beskrivelse ?? "",
    innmelder: sak?.innmelder ?? "",
    prioritet: sak?.prioritet ?? "Middels",
    status: forhandsStatus ?? sak?.status ?? "Åpen",
    tildelt: sak?.tildelt ?? "",
    losning: sak?.losning ?? "",
  }));
  const [feil, setFeil] = useState({});

  // Felles endringshåndterer: oppdaterer feltet som har samme navn som input-en.
  function endre(e) {
    const { name, value } = e.target;
    setSkjema((s) => ({ ...s, [name]: value }));
  }

  // Enkel validering. Returnerer et objekt med feilmeldinger per felt.
  function valider() {
    const f = {};
    if (!skjema.tittel.trim()) f.tittel = "Skriv en kort tittel på saken.";
    if (!skjema.innmelder.trim()) f.innmelder = "Oppgi hvem som melder saken.";
    if (!skjema.beskrivelse.trim()) f.beskrivelse = "Beskriv problemet.";
    if (skjema.status === "Avsluttet" && !skjema.losning.trim())
      f.losning = "Beskriv løsningen før saken avsluttes.";
    return f;
  }

  function send(e) {
    e.preventDefault();
    const f = valider();
    setFeil(f);
    if (Object.keys(f).length > 0) return; // stopp hvis det finnes feil
    onLagre({
      ...skjema,
      tittel: skjema.tittel.trim(),
      beskrivelse: skjema.beskrivelse.trim(),
      innmelder: skjema.innmelder.trim(),
      tildelt: skjema.tildelt.trim(),
      losning: skjema.losning.trim(),
    });
  }

  const tittel = erNy
    ? "Ny sak"
    : forhandsStatus === "Avsluttet"
    ? `Avslutt ${sak.id}`
    : `Endre ${sak.id}`;

  return (
    <div className="bakteppe" onMouseDown={onAvbryt}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialog-tittel"
        onMouseDown={(e) => e.stopPropagation()} // klikk inni dialogen skal ikke lukke den
      >
        <h2 id="dialog-tittel">{tittel}</h2>

        <form onSubmit={send} noValidate>
          <label>
            Tittel
            <input name="tittel" value={skjema.tittel} onChange={endre} autoFocus />
            {feil.tittel && <span className="feil">{feil.tittel}</span>}
          </label>

          <label>
            Innmelder
            <input name="innmelder" value={skjema.innmelder} onChange={endre} />
            {feil.innmelder && <span className="feil">{feil.innmelder}</span>}
          </label>

          <label>
            Beskrivelse
            <textarea name="beskrivelse" rows="4" value={skjema.beskrivelse} onChange={endre} />
            {feil.beskrivelse && <span className="feil">{feil.beskrivelse}</span>}
          </label>

          <div className="rad">
            <label>
              Prioritet
              <select name="prioritet" value={skjema.prioritet} onChange={endre}>
                {PRIORITETER.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>

            {/* Status velges bare ved endring; nye saker starter alltid som «Åpen». */}
            {!erNy && (
              <label>
                Status
                <select name="status" value={skjema.status} onChange={endre}>
                  {STATUSER.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
            )}

            <label>
              Tildelt
              <input name="tildelt" value={skjema.tildelt} onChange={endre} placeholder="Ikke tildelt" />
            </label>
          </div>

          {/* Løsningsfeltet vises først når saken skal avsluttes (eller allerede er det). */}
          {skjema.status === "Avsluttet" && (
            <label>
              Løsning
              <textarea name="losning" rows="3" value={skjema.losning} onChange={endre} />
              {feil.losning && <span className="feil">{feil.losning}</span>}
            </label>
          )}

          <div className="knapperad">
            <button type="button" className="sekundaer" onClick={onAvbryt}>
              Avbryt
            </button>
            <button type="submit" className="primaer">
              {erNy ? "Opprett sak" : "Lagre endringer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}