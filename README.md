# VelociCAT Junior Team

Aplicació web oficial de **VelociCAT Junior Team**, escuderia catalana de ral·lis i programa de formació, promoció i suport a pilots (*Junior Racing Team*).

Construïda amb **Next.js 16 (App Router + Turbopack)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **Supabase** i integració amb **Brevo CRM** i **Vercel**.

---

## Funcionalitats principals

- **Portada (`/`):** presentació de l'escuderia, accés ràpid per competir sota el nom de VelociCAT i bloc informatiu de l'escuderia.
- **Junior Racing Team (`/junior-racing-team`):**
  - Programa formatiu *Junior Racing Promoció* ([`/junior-racing-team/experiencia`](src/app/junior-racing-team/experiencia/page.tsx)).
  - Fitxa tècnica i condicions de **cessió del Ford Focus de competició** sempre amb assistència inclosa ([`/junior-racing-team/ford-focus`](src/app/junior-racing-team/ford-focus/page.tsx)).
  - Assistència tècnica i mecànica per a vehicles particulars en competició.
- **Pilots (`/pilots` i `/pilots/[slug]`):** directori responsiu (2 pilots per fila en mòbil) i fitxa individual amb *Palmarès i cotxes* (suport per a múltiples vehicles en propietat i insígnies de corona de llaurer d'or, plata i bronze per als podis).
- **Calendari de competicions (`/rallys` i `/rallys/[id]`):** vista mensual interactiva amb navegació entre mesos, desplegable ràpid de mes/any, targetes unificades per a proves de diversos dies i sol·licitud de cessió de vehicle per prova.
- **Rally LIVE (`/live`):** seguiment en directe de trams, temps i actualitzacions de l'escuderia durant la competició, amb assistent d'extracció automàtica de cronos.
- **Contacte, RGPD i CRM Brevo (`/contacte`):** formulari amb motius preseleccionables via `?motiu=` (*Sol·licitud d'escuderia*, *Reserva vehicle*, *Assistència a particular*, *Junior Team promoció*, *Altres*), doble casella de consentiment RGPD (privacitat obligatòria i comunicacions comercials opcional), registre a Supabase i sincronització automàtica + correu de benvinguda via Brevo.
- **Pàgines legals (`/privacitat`, `/avis-legal`, `/cookies`):** textos centralitzats a [`src/content/legal.ts`](src/content/legal.ts).
- **Panell d'administració (`/admin`):** gestió autenticada de vehicles, proves del calendari, sol·licituds de cessió, missatges CRM (Brevo i RGPD), pilots, palmarès/resultats, Rally LIVE, xarxes socials del footer i motor de recomanacions *Human-in-the-Loop* per identificar clients ideals per a cada prova.

---

## Stack tecnològic

| Capa | Tecnologia |
| --- | --- |
| Framework | Next.js 16.3 (`App Router`, `Turbopack`) + React 19 |
| Llenguatge i estils | TypeScript 5 + Tailwind CSS v4 (`Montserrat` i `Open Sans`) |
| Base de dades, Auth i Storage | Supabase (`@supabase/supabase-js`) |
| CRM i correus automàtics | Brevo API v3 |
| Extracció intel·ligent de cronos | Google Gemini API |
| Allotjament i CI/CD | Vercel (desplegament automàtic des de `master`) |

---

## Estructura del projecte

```text
velocicat-web/
├── public/
│   └── images/               # Banner, cutout HD del Ford Focus, corona de llaurer i icones
├── supabase/                 # Migracions i scripts SQL (esquema, RLS, CRM/RGPD, cotxes per pilot)
└── src/
    ├── app/
    │   ├── api/              # Endpoints: /api/contact, /api/booking, /api/extract-rally-times, /api/upload-image
    │   ├── admin/            # Panell d'administració i CMS de continguts
    │   ├── contacte/         # Formulari de contacte amb preselecció de motiu
    │   ├── junior-racing-team/ # Pàgina principal del programa, experiència i fitxa del Ford Focus
    │   ├── live/             # Seguiment Rally LIVE
    │   ├── pilots/           # Llistat i perfil detallat de cada pilot
    │   ├── rallys/           # Calendari mensual i detall de cada competició
    │   ├── privacitat/       # Política de privacitat
    │   ├── avis-legal/       # Avís legal
    │   └── cookies/          # Política de cookies
    ├── components/           # Header, Footer, RallyCalendar, ContactForm, ConsentCheckboxes, LaurelBadge, admin/
    ├── content/              # Textos editables centralitzats (legal.ts)
    └── utils/                # Clients Supabase, Brevo, recomanacions de clients i utilitats compartides
```

---

## Variables d'entorn

Crea un fitxer `.env.local` a l'arrel de `velocicat-web/` amb les variables següents:

```env
# Supabase (obligatòries)
NEXT_PUBLIC_SUPABASE_URL=https://el-teu-projecte.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=la-teva-clau-anon

# URL pública del lloc (SEO, sitemap i robots.txt)
NEXT_PUBLIC_SITE_URL=https://velocicat.cat

# Brevo CRM i correu de benvinguda (opcionals fins a activar el compte de Brevo)
BREVO_API_KEY=
BREVO_LIST_ID=
BREVO_MARKETING_LIST_ID=
BREVO_WELCOME_TEMPLATE_ID=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=VelociCAT Junior Team

# Google Gemini (opcional, per a l'extracció de temps a Rally LIVE)
GOOGLE_API_KEY=
GEMINI_MODEL=gemini-2.5-flash
```

> Si `BREVO_API_KEY` no està configurada, els formularis continuen desant totes les dades i consentiments RGPD a Supabase sense interrompre el flux de l'usuari.

---

## Desenvolupament local

```bash
# 1. Instal·lar dependències
npm install

# 2. Arrencar el servidor de desenvolupament
npm run dev
```

L'aplicació quedarà disponible a [http://localhost:3000](http://localhost:3000).

### Ordres útils

```bash
npm run lint    # Comprovació amb ESLint
npm run build   # Compilació de producció i verificació de TypeScript
npm run start   # Servidor de producció en local
```

---

## Base de dades (Supabase)

Els scripts SQL es troben a la carpeta [`supabase/`](supabase/) i s'executen des de l'**SQL Editor** de Supabase:

- `official-team-platform.sql` i `phase-2-hardening.sql`: taules base, polítiques RLS i seguretat.
- `cms-image-storage.sql`: buckets i permisos d'imatges.
- `crm-brevo-rgpd.sql`: camps de contacte ampliats, registre de consentiments RGPD i sincronització amb Brevo.
- `driver-owned-cars.sql`: suport per associar múltiples vehicles en propietat (`owned_car_ids`) a cada pilot.
- `rally-events-live-url.sql`, `rental-modalities.sql`, `results-copilot.sql`, `private-cars-no-rental.sql`, `public-booking-status-rpc.sql`: camps de directe, modalitats de cessió, copilots i disponibilitat pública.

---

## Desplegament

El projecte es desplega automàticament a **Vercel** en fer `push` a la branca `master`. Recorda mantenir les mateixes variables d'entorn configurades a *Project Settings → Environment Variables* de Vercel.
