-- schema.sql: lager tabellen "saker" til brukerstøtte-systemet.
-- Kjør på serveren:  sudo mysql < schema.sql
-- ADVARSEL: DROP TABLE sletter eksisterende saker. Kjør bare ved første oppsett.
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS gronnbank CHARACTER SET utf8mb4;
USE gronnbank;

DROP TABLE IF EXISTS saker;

CREATE TABLE saker (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  tittel     VARCHAR(150) NOT NULL,
  beskrivelse TEXT        NOT NULL,
  innmelder  VARCHAR(100) NOT NULL,
  prioritet  VARCHAR(20)  NOT NULL DEFAULT 'Middels',
  status     VARCHAR(20)  NOT NULL,
  tildelt    VARCHAR(100) NOT NULL DEFAULT '',
  losning    TEXT NULL,
  opprettet  DATETIME NOT NULL,
  oppdatert  DATETIME NOT NULL,
  avsluttet  DATETIME NULL
) CHARACTER SET utf8mb4;

-- Tidspunkt lagres i UTC (API-et bruker timezone "Z").
INSERT INTO saker (tittel, beskrivelse, innmelder, prioritet, status, tildelt, losning, opprettet, oppdatert, avsluttet) VALUES
('Får ikke logget inn i e-post',
 'Bruker får feilmelding om ugyldig passord etter passordbytte.',
 'Ingrid Haugen', 'Høy', 'Åpen', '', NULL,
 UTC_TIMESTAMP() - INTERVAL 5 HOUR, UTC_TIMESTAMP() - INTERVAL 5 HOUR, NULL),
('Skriveren i 2. etasje skriver ikke ut',
 'Utskrifter blir stående i køen. Gjelder alle på avdelingen.',
 'Per Olsen', 'Middels', 'Under arbeid', 'Kyrre', NULL,
 UTC_TIMESTAMP() - INTERVAL 30 HOUR, UTC_TIMESTAMP() - INTERVAL 2 HOUR, NULL),
('Behov for tilgang til delt mappe «Økonomi»',
 'Ny medarbeider trenger lesetilgang.',
 'Siri Nilsen', 'Lav', 'Avsluttet', 'Kyrre',
 'La brukeren til i sikkerhetsgruppen «Økonomi-lese».',
 UTC_TIMESTAMP() - INTERVAL 72 HOUR, UTC_TIMESTAMP() - INTERVAL 48 HOUR, UTC_TIMESTAMP() - INTERVAL 48 HOUR);
