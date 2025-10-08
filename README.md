# Datefinder – Gruppen-Terminplanung

Datefinder ist eine Next.js-15-Anwendung zur datenschutzfreundlichen Terminabstimmung in Gruppen. Die App unterstützt Magic-Link-Login, E-Mail-OTP, Gäste-Teilnahmen sowie Ranking und Finalisierung von Slots inklusive E-Mail-Benachrichtigungen und iCal-Export.

## Stack

- Next.js 15 (App Router, Node Runtime)
- TypeScript & React 19
- Tailwind CSS 4 + shadcn/ui Komponentenbibliothek
- Prisma mit MySQL/MariaDB
- Auth.js (NextAuth) mit Magic Link, OTP und Credentials für Admins
- React Email & Nodemailer für E-Mail-Templates
- Next-Intl für i18n (Standard: Deutsch)
- Vitest (Unit) & Playwright (E2E)

## Lokale Entwicklung

```bash
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

Die Anwendung läuft anschließend unter <http://localhost:3000>. Für Tests und Linting stehen folgende Befehle bereit:

```bash
npm run lint
npm run test
npm run test:e2e
```

## Umgebungsvariablen

Eine Vorlage befindet sich in `.env.example`. Mindestens erforderlich sind

- `DATABASE_URL` – MySQL/MariaDB Verbindungs-URL
- `NEXTAUTH_SECRET` & `NEXTAUTH_URL`
- SMTP-Zugangsdaten (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM`)
- `ADMIN_EMAIL` & `ADMIN_PASSWORD` für den initialen Admin

## Deployment auf Netcup/Plesk

1. Projekt bauen: `npm run build`
2. Startscript: `server.js`
3. Node Version ≥ 18 konfigurieren (z. B. 20.x)
4. `PORT` wird von Plesk gesetzt – kein Hardcoding erforderlich
5. Statische Dateien liegen unter `public/`

Das mitgelieferte Startskript `server.js` startet eine Next.js-Produktionsinstanz und entspricht funktional `next start`. Der `npm start`-Befehl ruft automatisch `node server.js` auf. Alternativ steht `npm run start:next` bereit, falls eine Standard-Next.js-Instanz ohne eigenes HTTP-Server-Wrapper benötigt wird.

## Wartung

- `npm run prisma:deploy` führt Migrations auf der Produktionsdatenbank aus.
- `npm run prisma:seed` setzt Demo-Daten erneut auf (nur in Entwicklungsumgebung empfohlen).
- Ein Cronjob kann `GET /api/internal/cron/voting` mit gesetztem `CRON_SECRET` aufrufen, um Event-Status automatisch zu aktualisieren.

## Tests & Qualität

- ESLint + Prettier sorgen für einheitlichen Code-Stil (`npm run lint`).
- Vitest deckt Kernlogik ab (`npm run test`).
- Playwright validiert den Happy Path (`npm run test:e2e`).

## Support

Fragen oder Feedback? Erstelle ein Issue oder kontaktiere das Entwicklerteam.
