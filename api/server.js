// server.js – API for brukerstøtte-systemet (Express + MySQL).
// Starter på 127.0.0.1:3000. nginx sender /api/ hit.
// Passordet til databasen leses fra miljøvariabelen DB_PASSWORD.

const express = require("express");
const mysql = require("mysql2/promise");

const STATUSER = ["Åpen", "Under arbeid", "Avsluttet"];
const PRIORITETER = ["Lav", "Middels", "Høy", "Kritisk"];

const pool = mysql.createPool({
  socketPath: "/var/run/mysqld/mysqld.sock",
  user: process.env.DB_USER || "appuser",
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "gronnbank",
  timezone: "Z", // tidspunkt lagres og leses som UTC
  charset: "utf8mb4",
});

const app = express();
app.use(express.json());

// Databasen bruker tall (1), nettsiden bruker «SAK-0001».
const tilId = (nr) => "SAK-" + String(nr).padStart(4, "0");
const fraId = (tekst) => parseInt(String(tekst).replace("SAK-", ""), 10);
const iso = (d) => (d ? new Date(d).toISOString() : null);

// Gjør en databaserad om til samme form som nettsiden bruker.
function tilSak(r) {
  return {
    id: tilId(r.id),
    tittel: r.tittel,
    beskrivelse: r.beskrivelse,
    innmelder: r.innmelder,
    prioritet: r.prioritet,
    status: r.status,
    tildelt: r.tildelt,
    losning: r.losning || "",
    opprettet: iso(r.opprettet),
    oppdatert: iso(r.oppdatert),
    avsluttet: iso(r.avsluttet),
  };
}

// Fanger feil, slik at API-et ikke krasjer ved databasefeil.
const trygg = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (feil) {
    console.error(feil);
    res.status(500).json({ feil: "Databasefeil" });
  }
};

// Validerer innkommende data. Returnerer feiltekst, eller null hvis alt er ok.
// ny = true: alle obligatoriske felt må være med. ny = false: bare felt som er sendt inn sjekkes.
function valider(d, ny, eksisterende = {}) {
  const feil = [];
  const maks = { tittel: 150, innmelder: 100 };
  for (const felt of ["tittel", "beskrivelse", "innmelder"]) {
    const v = d[felt];
    if (ny || v !== undefined) {
      if (typeof v !== "string" || !v.trim()) feil.push(felt + " mangler");
      else if (maks[felt] && v.trim().length > maks[felt]) feil.push(felt + " er for lang");
    }
  }
  if (d.tildelt !== undefined && (typeof d.tildelt !== "string" || d.tildelt.trim().length > 100))
    feil.push("tildelt er ugyldig");
  if (d.prioritet !== undefined && !PRIORITETER.includes(d.prioritet)) feil.push("ugyldig prioritet");
  if (d.status !== undefined && !STATUSER.includes(d.status)) feil.push("ugyldig status");

  const status = d.status ?? eksisterende.status;
  const losning = d.losning !== undefined ? d.losning : eksisterende.losning;
  if (status === "Avsluttet" && (typeof losning !== "string" || !losning.trim()))
    feil.push("losning mangler");

  return feil.length ? feil.join(", ") : null;
}

// Hent alle saker
app.get("/api/saker", trygg(async (req, res) => {
  const [rader] = await pool.query("SELECT * FROM saker ORDER BY oppdatert DESC");
  res.json(rader.map(tilSak));
}));

// Oppgave 4: hent alle AKTIVE saker med høy prioritet (Kritisk og Høy).
// Sortert med Kritisk først, og innen hver prioritet den som har ventet lengst (eldst først).
// VIKTIG: denne ruten må ligge FØR «/api/saker/:id». Ellers tolkes «hoy-prioritet» som et saksnummer.
const HOY_PRIORITET = ["Kritisk", "Høy"];
app.get("/api/saker/hoy-prioritet", trygg(async (req, res) => {
  const [rader] = await pool.query(
    `SELECT * FROM saker
      WHERE prioritet IN (?) AND status <> 'Avsluttet'
      ORDER BY FIELD(prioritet, 'Kritisk', 'Høy'), opprettet ASC`,
    [HOY_PRIORITET]
  );
  res.json(rader.map(tilSak));
}));

// Hent én sak
app.get("/api/saker/:id", trygg(async (req, res) => {
  const id = fraId(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ feil: "Ugyldig saksnummer" });
  const [rader] = await pool.query("SELECT * FROM saker WHERE id = ?", [id]);
  if (rader.length === 0) return res.status(404).json({ feil: "Fant ikke saken" });
  res.json(tilSak(rader[0]));
}));

// Opprett sak
app.post("/api/saker", trygg(async (req, res) => {
  const d = req.body || {};
  const feil = valider(d, true);
  if (feil) return res.status(400).json({ feil });

  const naa = new Date();
  const status = d.status || "Åpen";
  const [r] = await pool.query(
    `INSERT INTO saker
       (tittel, beskrivelse, innmelder, prioritet, status, tildelt, losning, opprettet, oppdatert, avsluttet)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      d.tittel.trim(),
      d.beskrivelse.trim(),
      d.innmelder.trim(),
      d.prioritet || "Middels",
      status,
      (d.tildelt || "").trim(),
      (d.losning || "").trim(),
      naa,
      naa,
      status === "Avsluttet" ? naa : null,
    ]
  );
  const [rader] = await pool.query("SELECT * FROM saker WHERE id = ?", [r.insertId]);
  res.status(201).json(tilSak(rader[0]));
}));

// Endre sak. Du kan sende bare feltene som skal endres (f.eks. { status: "Åpen" }).
app.patch("/api/saker/:id", trygg(async (req, res) => {
  const id = fraId(req.params.id);
  if (Number.isNaN(id)) return res.status(400).json({ feil: "Ugyldig saksnummer" });

  const [rader] = await pool.query("SELECT * FROM saker WHERE id = ?", [id]);
  if (rader.length === 0) return res.status(404).json({ feil: "Fant ikke saken" });
  const eksisterende = rader[0];

  const d = req.body || {};
  const feil = valider(d, false, eksisterende);
  if (feil) return res.status(400).json({ feil });

  // Bare disse feltene kan endres (hviteliste).
  const endringer = {};
  for (const k of ["tittel", "beskrivelse", "innmelder", "prioritet", "status", "tildelt", "losning"]) {
    if (d[k] !== undefined) endringer[k] = typeof d[k] === "string" ? d[k].trim() : d[k];
  }

  const naa = new Date();
  const nyStatus = endringer.status ?? eksisterende.status;
  endringer.oppdatert = naa;
  endringer.avsluttet = nyStatus === "Avsluttet" ? eksisterende.avsluttet || naa : null;

  await pool.query("UPDATE saker SET ? WHERE id = ?", [endringer, id]);
  const [oppdatert] = await pool.query("SELECT * FROM saker WHERE id = ?", [id]);
  res.json(tilSak(oppdatert[0]));
}));

app.listen(3000, "127.0.0.1", () => console.log("API kjører på port 3000"));
