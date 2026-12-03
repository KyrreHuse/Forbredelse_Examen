-- migrering-hoy-prioritet.sql (Oppgave 4)
-- Legger til en indeks på eksisterende database. Sletter IKKE data.
-- Kjør på serveren:  sudo mysql < migrering-hoy-prioritet.sql
-- Kjøres den to ganger, gir MySQL feilen «Duplicate key name». Det er ufarlig.
USE gronnbank;
CREATE INDEX idx_saker_prioritet_status ON saker (prioritet, status);
