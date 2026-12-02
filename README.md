<p align="center">
  <img src="docs/screenshots/reception.png" alt="Dunehaven Reception Desk – reception page" width="860">
</p>

<h1 align="center">Dunehaven Reception Desk</h1>

<p align="center">
  <strong>An AI receptionist that answers callers, checks live calendar availability,<br>
  books appointments only after the caller confirms, and notifies the clinic owner.</strong>
</p>

<p align="center">
  <a href="https://dunehaven-reception-desk.vercel.app/"><b>Live demo</b></a> &nbsp;·&nbsp;
  <a href="#try-it-in-two-minutes">Try it</a> &nbsp;·&nbsp;
  <a href="#how-a-booking-flows">How a booking flows</a> &nbsp;·&nbsp;
  <a href="#architecture">Architecture</a> &nbsp;·&nbsp;
  <a href="#run-it-locally">Run locally</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white">
  <img alt="n8n" src="https://img.shields.io/badge/n8n-EA4B71?logo=n8n&logoColor=white">
  <img alt="Retell AI" src="https://img.shields.io/badge/Retell%20AI-voice%20agent-111111">
  <img alt="Google Calendar" src="https://img.shields.io/badge/Google%20Calendar-4285F4?logo=googlecalendar&logoColor=white">
  <img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white">
  <img alt="Status" src="https://img.shields.io/badge/demo-live-2EA44F">
</p>

---

## Overview

**Dunehaven Family Clinic** is a fictional clinic in Dubai, created to show what a small business actually needs from an AI receptionist — not a bot that *talks about* bookings, but one that *makes* them against a real calendar and tells the owner.

Visitors speak with **Sara**, an English-speaking voice agent, directly on the clinic's website. Sara answers everyday questions (hours, fees), checks the clinic's Google Calendar for the requested time, asks for the caller's confirmation, and only then books. The appointment lands in the calendar, the slot turns busy on the website, the owner receives an email, and the booking appears in a private dashboard.

> **Demo notice** — Fictional clinic. Demo appointments only. Sara does not give medical advice or collect medical details. Please use sample information when testing.

## Try it in two minutes

1. Open the **[live demo](https://dunehaven-reception-desk.vercel.app/)** and click **Talk to Sara**.
2. Pick a date. The grid shows real-time availability from the clinic calendar — **Morning / Afternoon / Evening**, Dubai time — with booked slots marked **Busy**. No sign-in needed.
3. Voice calls run on paid minutes, so they are unlocked with a **guest code** rather than left open. [Request a code](mailto:daniyalrasheed5@gmail.com?subject=Dunehaven%20demo%20guest%20code), select a slot, enter the code and **Start voice call**.
4. Ask Sara for the time you selected. She checks the calendar and asks *"Would you like me to book it?"* — say yes, and the slot flips to **Busy** the moment the call ends.

## What's inside

| For visitors (public) | For the clinic owner (private) |
|---|---|
| Frosted-glass reception panel on the clinic's own site — no redirects, no third-party iframe | Sign-in protected by Supabase Auth |
| Date picker with live **Available / Busy / Past** slots and filters | Appointment book: title, Dubai date & time, status, instant search |
| In-page voice call with a live state indicator (connecting · listening · Sara is speaking) | Totals at a glance: bookings in view, today in Dubai, confirmed |
| The selected slot is passed to Sara as context — never as consent to book | An email for every confirmed booking, with the time in Dubai |
| Honest fallbacks: a calendar error never shows false "available" slots | Row Level Security — only the owner account can read bookings |

## How a booking flows

```mermaid
sequenceDiagram
    autonumber
    actor C as Caller
    participant W as Reception page
    participant E as Edge Function
    participant S as Sara (Retell AI)
    participant N as n8n
    participant G as Google Calendar
    participant D as Supabase DB
    participant M as Owner email

    C->>W: Pick a date
    W->>E: slots(date)
    E->>N: Day availability (authenticated webhook)
    N->>G: Free/busy, 10:00–18:00 Dubai
    N-->>W: Available · Busy · Past grid (via Edge Function)
    C->>W: Select slot · enter guest code · Start call
    W->>E: call(date, time, code)
    E->>S: Create web call (preferred_slot)
    S-->>C: "2:00 PM is free. Would you like me to book it?"
    C->>S: "Yes, please."
    S->>N: book_appointment
    N->>G: Re-check, then create event
    N->>D: Save confirmed booking
    N->>M: Email the owner (Dubai time)
    S-->>C: "Your appointment is confirmed."
```

Two rules shape the whole flow:

- **Confirmation before booking.** Sara repeats the exact date and time and waits for a "yes". Selecting a slot on the website is context, not consent.
- **Re-check before create.** The booking workflow checks availability again before writing to the calendar, so two callers can't take the same slot. If the slot is gone, Sara offers another time instead of saying "confirmed".

What the owner receives, seconds after the call:

```text
Subject: New Demo Booking – Dunehaven Family Clinic

A new demo appointment has been booked at Dunehaven Family Clinic.

Appointment: Demo – General Consultation
Date: 05 December 2026
Time: 2:00 PM to 2:30 PM (Dubai time)
```

## Architecture

```mermaid
flowchart LR
    subgraph Browser
        R[Reception page<br/>React + Vite on Vercel]
        O[Owner dashboard<br/>Supabase Auth + RLS]
    end
    subgraph Supabase
        F[Edge Function<br/>dunehaven-reception]
        S[(bookings table)]
        A[Auth]
    end
    subgraph Automation
        N[n8n workflows]
        G[Google Calendar]
    end
    V[Sara · Retell AI voice agent]
    M[Resend · owner email]

    R -- slots / call --> F
    F -- authenticated webhook --> N
    F -- create web call --> V
    R <-- live audio --> V
    V -- check_availability / book_appointment --> N
    N <--> G
    N --> S
    N --> M
    O --> A
    O --> S
```

| Component | Role |
|---|---|
| **React + Vite** (Vercel) | Reception page, glass popup, owner dashboard |
| **Supabase Edge Function** `dunehaven-reception` | Server-side gate: validates origin, dates and the guest code; fetches day availability from n8n; creates Retell web calls. Keeps every private key out of the browser |
| **Retell AI** | Sara — speech recognition, reasoning and voice. Uses two tools: `check_availability` and `book_appointment` |
| **n8n** | Three workflows: slot check, booking (re-check → create event → save → email) and day availability for the website |
| **Google Calendar** | Source of truth for free/busy and confirmed appointments |
| **Supabase Postgres + Auth** | `bookings` table protected by RLS; owner login |
| **Resend** | Owner notification email |

## Screenshots

| Live availability | During a call |
|---|---|
| ![Availability grid](docs/screenshots/popup-slots.png) | ![Voice call](docs/screenshots/voice-call.png) |

| Owner dashboard | Owner email |
|---|---|
| ![Owner dashboard](docs/screenshots/owner-dashboard.png) | ![Owner email](docs/screenshots/owner-email.png) |

## Project structure

```text
dunehaven-reception-desk/
├── web/
│   ├── src/
│   │   ├── App.jsx                # Reception page, owner routing, Supabase client
│   │   ├── SaraReception.jsx      # Glass popup: live slots + in-page voice call
│   │   ├── OwnerViews.jsx         # Owner sign-in and appointment book
│   │   ├── index.css              # Reception page styling
│   │   ├── sara-reception.css     # Popup styling
│   │   └── owner.css              # Owner views styling
│   ├── .env.example               # Public config template
│   └── package.json
├── docs/
│   └── screenshots/
└── README.md
```

## Run it locally

Requires Node.js 22.12+ and a Supabase project (free tier is enough).

```bash
git clone https://github.com/YOUR_GITHUB/dunehaven-reception-desk.git
cd dunehaven-reception-desk/web
npm install
```

Copy `.env.example` to `.env.local` and fill in the two values from your Supabase project (**Project URL** and **Publishable key** — both are public-safe):

```env
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_KEY
```

```bash
npm run dev
```

Open the printed `localhost` URL. The owner area lives at `?owner`.

<details>
<summary><b>Backend services this frontend talks to</b></summary>

The browser never holds a private key. Everything below is configured in the respective service; the frontend only calls the Edge Function and Supabase Auth.

| Service | What to set up |
|---|---|
| **Google Calendar** | A dedicated clinic calendar in the `Asia/Dubai` time zone |
| **n8n** | `Check Availability`, `Book Appointment` and `Website Day Availability` workflows, each behind a header-authenticated webhook |
| **Retell AI** | Sara's agent with the `check_availability` and `book_appointment` custom functions pointing at the n8n production webhooks |
| **Supabase** | `bookings` table with an owner-only `SELECT` policy; an owner user in Auth; the `dunehaven-reception` Edge Function (JWT verification off — it is a public, origin-restricted endpoint) |
| **Edge Function secrets** | `DAY_WEBHOOK_URL`, `DAY_WEBHOOK_KEY`, `RETELL_API_KEY`, `RETELL_AGENT_ID`, `VOICE_DEMO_CODE`, `APP_ORIGINS` |
| **Resend** | API key for the owner notification email |

</details>

## Deploy

The app deploys to Vercel from this repository:

1. Import the repo and set **Root Directory** to `web`.
2. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as environment variables.
3. Add the production URL to the Edge Function's `APP_ORIGINS` secret and redeploy the function.

## Security & privacy

- **No private keys in the browser.** Retell, n8n and Resend credentials live in Supabase Edge Function secrets and n8n credentials.
- **Origin allow-list.** The Edge Function only answers requests from the configured websites.
- **Guest code for voice.** Paid voice minutes are gated; availability browsing is open.
- **Row Level Security.** The owner's account is the only one that can read bookings; n8n writes server-side.
- **Fail closed.** If the calendar can't be checked, the UI says so — it never guesses that a slot is free.
- **No medical data.** Sara is instructed not to give medical advice or collect medical details. The clinic and all bookings are fictional.

## Status & roadmap

- [x] Live availability grid from Google Calendar (Morning / Afternoon / Evening, Dubai time)
- [x] In-page voice calls via the Retell web SDK
- [x] Confirm-before-book and re-check-before-create
- [x] Owner email, Supabase record and private dashboard
- [ ] Phone line — a Retell/Twilio number routed to the same agent
- [ ] Request-only mode — pending bookings held for owner approval
- [ ] Callback requests saved when Sara can't help on the spot
- [ ] Clinic hours, fees and FAQs editable from the dashboard

## Author

Built by **Daniyal** — freelance developer building AI voice agents and automation for small businesses: clinics, salons, workshops and service companies.

[GitHub](https://github.com/Daniyal-Dynihmind) · [LinkedIn](https://www.linkedin.com/in/daniyal-rasheed-2a99a7a2/) · [Email](mailto:daniyalrasheed5@gmail.com)

*Open to similar projects. If your business misses calls or takes bookings by phone, let's talk.*