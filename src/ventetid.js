/**
 * ventetid.js – hjelpefunksjoner for «ventetid» og responstid (SLA).
 *
 * Brukes av oversikten over saker med høy prioritet (Oppgave 4).
 * Ventetid = tid siden saken ble opprettet.
 */

// Avtalt responstid (SLA) i timer per prioritet. En sak som fortsatt har status
// «Åpen» (ingen har begynt på den) etter denne tiden regnes som «over fristen».
// Juster tallene etter hva avdelingen faktisk har avtalt.
export const SLA_TIMER = { Kritisk: 4, Høy: 24 };

/** Antall minutter siden tidspunktet (ISO-tekst). Aldri negativt. */
export function minutterSiden(iso) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

/** Gjør minutter om til lesbar tekst: «35 min», «5 t 12 min» eller «1 d 6 t». */
export function formaterVentetid(iso) {
  const minutter = minutterSiden(iso);
  if (minutter < 60) return `${minutter} min`;
  const timer = Math.floor(minutter / 60);
  if (timer < 24) return `${timer} t ${minutter % 60} min`;
  return `${Math.floor(timer / 24)} d ${timer % 24} t`;
}

/** True hvis saken er uåpnet og har ventet lenger enn avtalt responstid. */
export function overFristen(sak) {
  const grense = SLA_TIMER[sak.prioritet];
  return sak.status === "Åpen" && grense !== undefined && minutterSiden(sak.opprettet) > grense * 60;
}
