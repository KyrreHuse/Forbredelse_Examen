/**
 * saksLager.js – datalaget i applikasjonen.
 *
 * Alle lese- og skrivefunksjoner for saker ligger samlet her, slik at resten
 * av appen ikke vet HVOR dataene lagres. I dag brukes nettleserens
 * localStorage. Skal systemet kobles til et ekte API/database, er det bare
 * denne filen som må skrives om (funksjonene bør da returnere Promise).
 */

// Nøkkelen dataene lagres under i localStorage. "v1" gjør det mulig å bytte
// datamodell senere uten å kollidere med gamle data.
const NOKKEL = "brukerstotte.saker.v1";

// Gyldige verdier – brukes av skjema, filtre og validering.
export const STATUSER = ["Åpen", "Under arbeid", "Avsluttet"];
export const PRIORITETER = ["Lav", "Middels", "Høy", "Kritisk"];

/** Eksempeldata som vises første gang systemet startes. */
function eksempelSaker() {
  const naa = new Date();
  // Hjelpefunksjon: dato X timer tilbake i tid, som ISO-tekst.
  const timerSiden = (t) => new Date(naa - t * 3600 * 1000).toISOString();
  return [
    {
      id: "SAK-0001",
      tittel: "Får ikke logget inn i e-post",
      beskrivelse: "Bruker får feilmelding om ugyldig passord etter passordbytte.",
      innmelder: "Ingrid Haugen",
      prioritet: "Høy",
      status: "Åpen",
      tildelt: "",
      losning: "",
      opprettet: timerSiden(5),
      oppdatert: timerSiden(5),
      avsluttet: null,
    },
    {
      id: "SAK-0002",
      tittel: "Skriveren i 2. etasje skriver ikke ut",
      beskrivelse: "Utskrifter blir stående i køen. Gjelder alle på avdelingen.",
      innmelder: "Per Olsen",
      prioritet: "Middels",
      status: "Under arbeid",
      tildelt: "Kyrre",
      losning: "",
      opprettet: timerSiden(30),
      oppdatert: timerSiden(2),
      avsluttet: null,
    },
    {
      id: "SAK-0003",
      tittel: "Behov for tilgang til delt mappe «Økonomi»",
      beskrivelse: "Ny medarbeider trenger lesetilgang.",
      innmelder: "Siri Nilsen",
      prioritet: "Lav",
      status: "Avsluttet",
      tildelt: "Kyrre",
      losning: "La brukeren til i sikkerhetsgruppen «Økonomi-lese».",
      opprettet: timerSiden(72),
      oppdatert: timerSiden(48),
      avsluttet: timerSiden(48),
    },
  ];
}

/** Henter alle saker. Oppretter eksempeldata hvis ingenting er lagret. */
export function hentSaker() {
  try {
    const tekst = localStorage.getItem(NOKKEL);
    if (tekst) return JSON.parse(tekst);
  } catch (feil) {
    // Ødelagt JSON eller blokkert lagring: logg og start på nytt.
    console.error("Kunne ikke lese saker fra lagring:", feil);
  }
  return eksempelSaker();
}

/** Lagrer hele sakslisten. */
export function lagreSaker(saker) {
  try {
    localStorage.setItem(NOKKEL, JSON.stringify(saker));
  } catch (feil) {
    console.error("Kunne ikke lagre saker:", feil);
  }
}

/** Lager neste saksnummer, f.eks. SAK-0004, ut fra høyeste eksisterende. */
function nesteId(saker) {
  const hoyest = saker.reduce((maks, s) => {
    const nr = parseInt(s.id.replace("SAK-", ""), 10);
    return Number.isNaN(nr) ? maks : Math.max(maks, nr);
  }, 0);
  return "SAK-" + String(hoyest + 1).padStart(4, "0");
}

/** Returnerer en NY liste med den nye saken først. (Muterer ikke input.) */
export function opprettSak(saker, data) {
  const naa = new Date().toISOString();
  const ny = {
    ...data,
    id: nesteId(saker),
    opprettet: naa,
    oppdatert: naa,
    avsluttet: data.status === "Avsluttet" ? naa : null,
  };
  return [ny, ...saker];
}

/** Returnerer en NY liste der saken med gitt id er oppdatert. */
export function oppdaterSak(saker, id, endringer) {
  const naa = new Date().toISOString();
  return saker.map((s) => {
    if (s.id !== id) return s;
    const oppdatert = { ...s, ...endringer, oppdatert: naa };
    // Sett/fjern avslutningstidspunkt når status endres til/fra "Avsluttet".
    if (oppdatert.status === "Avsluttet" && !s.avsluttet) oppdatert.avsluttet = naa;
    if (oppdatert.status !== "Avsluttet") oppdatert.avsluttet = null;
    return oppdatert;
  });
}