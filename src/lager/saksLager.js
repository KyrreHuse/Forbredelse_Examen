/**
 * saksLager.js – datalaget i applikasjonen.
 *
 * Alle lese- og skrivefunksjoner for saker ligger samlet her, slik at resten
 * av appen ikke vet HVOR dataene lagres. Dataene ligger nå i en MySQL-database
 * på serveren, og denne filen snakker med API-et (Node/Express) via fetch.
 * Adressene er relative (/api/...), så de fungerer gjennom nginx uten endringer.
 *
 * Alle funksjonene returnerer Promise.
 */

// Gyldige verdier – brukes av skjema, filtre og validering.
export const STATUSER = ["Åpen", "Under arbeid", "Avsluttet"];
export const PRIORITETER = ["Lav", "Middels", "Høy", "Kritisk"];

// Felles hjelpefunksjon: sender forespørsel og gir en lesbar feil hvis noe går galt.
async function kall(url, valg = {}) {
  let svar;
  try {
    svar = await fetch(url, {
      ...valg,
      headers: { "Content-Type": "application/json" },
    });
  } catch {
    throw new Error("Får ikke kontakt med serveren.");
  }
  if (!svar.ok) {
    const innhold = await svar.json().catch(() => ({}));
    throw new Error(innhold.feil || `Feil fra serveren (${svar.status}).`);
  }
  return svar.json();
}

/** Henter alle saker fra databasen. */
export function hentSaker() {
  return kall("/api/saker");
}

/** Oppretter en ny sak. Serveren lager saksnummer og tidspunkt. */
export function opprettSak(data) {
  return kall("/api/saker", { method: "POST", body: JSON.stringify(data) });
}

/** Endrer en sak. Send bare feltene som skal endres, f.eks. { status: "Åpen" }. */
export function oppdaterSak(id, endringer) {
  return kall(`/api/saker/${id}`, { method: "PATCH", body: JSON.stringify(endringer) });
}

/**
 * Henter alle AKTIVE saker med høy prioritet (Kritisk og Høy), ferdig sortert
 * av serveren: Kritisk først, og innen hver prioritet den som har ventet lengst. (Oppgave 4)
 */
export function hentHoyPrioritet() {
  return kall("/api/saker/hoy-prioritet");
}
