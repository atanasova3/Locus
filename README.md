# Locus

Locus is a mobile and web app for planning trips, with a personal tour guide. You enter where you are going and what you like, and the app builds a day-by-day plan. On location, it guides you on the map and tells you about the sights around you.

## Features

- **Trip plan.** A language model builds a day-by-day route based on the destination, dates and interests. If one model does not answer, a backup model is used.
- **Loki, the chat assistant.** Answers questions about your trip by text or by voice. It knows the plan, the weather, and the current and next stop.
- **GPS tour guide.** While you walk, the app tracks where you are. It tells you which way to go, mentions interesting places nearby and tells you about each sight when you reach it. The stories are based on facts from Wikipedia.
- **Demo walk.** Simulates a walk along the route without real movement, for presentations.
- **Sync.** Trips are saved to your account, so you see them on both your phone and your computer.
- **Voice.** Speech is generated with ElevenLabs. If it is not available, the device's built-in voice is used.

## Tech stack

| Part | Technologies |
| --- | --- |
| Frontend | Expo SDK 58, React Native, React Native Web, react-native-maps, Google Maps (web) |
| Backend | Node.js, Express 5 |
| Accounts and storage | Supabase (Auth and Storage) |
| AI | Language models through OpenRouter, ElevenLabs (speech to text and text to speech) |
| Data | Wikipedia API (sights), weather forecast |

## Structure

```
Locus/
├── locus-backend/          Express API
│   ├── src/
│   │   ├── app.js          entry point, port 5000
│   │   ├── config/         .env and Supabase clients
│   │   ├── routes/         routes (authRoutes, tripRoutes, guideRoutes, voiceRoutes)
│   │   ├── middleware/     token check (requireUser) and request limits (rateLimit)
│   │   ├── controllers/    request handling
│   │   ├── services/       logic: plans, chat, guide, voice, weather, sync, emails
│   │   ├── llm/            models, calls and spending limit
│   │   ├── prompts/        texts sent to the models
│   │   └── utils/          errors, JSON, time
│   └── test/               tests (node:test)
└── locus-frontend/         the Expo app
    ├── App.js
    └── src/
        ├── navigation/     routes between screens
        ├── screens/        screens (login, home, generating, trip, navigation, etc.)
        ├── components/     popups, map, wizard steps
        │   ├── trip/       parts of the trip screen
        │   └── profile/    parts of the profile
        ├── hooks/          chat, voice, guide, demo walk
        ├── services/       API and Supabase calls
        ├── layouts/        sizes based on the screen
        ├── styles/         styles
        ├── theme/          colors and gradients
        ├── config/         API address, contact links
        ├── utils/          navigation, recording, notifications
        └── assets/images/  images and logo
```

## Installation

You need Node.js 20+ and npm.

```bash
git clone <repo-url>
cd Locus
npm run install:all
```

### Settings

Create `locus-backend/.env`:

```env
PORT=5000

SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=    # for user sign-in
SUPABASE_SECRET_KEY=         # server key (creating accounts, sync)

RESEND_API_KEY=              # emails with the sign-up code
RESEND_FROM=Locus <onboarding@resend.dev>

LLM_URL=https://openrouter.ai/api/v1
LLM_KEY=
LLM_MODEL=                   # free models, comma separated
LLM_MODEL_CHAT=              # models for the chat (optional)
LLM_MODEL_PAID=              # paid models for plans (optional)
LLM_MODEL_PAID_CHAT=         # paid models for the chat (optional)
LLM_MODEL_PAID_GUIDE=        # paid models for the guide (optional)
LLM_PAID_DAILY_LIMIT_USD=0.50  # daily limit for paid models
LLM_PAID_RESERVE_USD=0.02      # amount reserved for each paid request while it runs

ELEVENLABS_API_KEY=

# Optional
CORS_ORIGINS=                # allowed origins, comma separated (empty = all)
TRUST_PROXY=false            # true if the API runs behind a proxy (for per-IP limits)
GUIDE_CACHE_FILE=            # default: locus-backend/.cache/guide-cache.json
VOICE_CACHE_DIR=             # default: locus-backend/.cache/voice
```

Without `RESEND_API_KEY`, in development the sign-up code is printed in the backend console. In `production`, sign-up without a key returns an error.

Create `locus-frontend/.env`:

```env
EXPO_PUBLIC_API_BASE_URL=http://<your-computer-IP>:5000
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=

# Links in "Contact us" (optional)
EXPO_PUBLIC_CONTACT_INSTAGRAM=
EXPO_PUBLIC_CONTACT_TIKTOK=
EXPO_PUBLIC_CONTACT_FACEBOOK=
EXPO_PUBLIC_CONTACT_EMAIL=
```

If `EXPO_PUBLIC_API_BASE_URL` is missing, the app tries to find the backend address on its own.

The `.env` files are not committed to git.

### Running

In two separate terminals:

```bash
npm run backend:dev      # API on port 5000, restarts on changes
npm run frontend:web     # the app in the browser
```

On a phone, run `npm run frontend:start` and scan the QR code with Expo Go. The phone and the computer must be on the same network.

## Checks

```bash
npm run backend:test     # backend tests
npm run frontend:lint    # ESLint for the app
npm run format:check     # Prettier for both parts
```

## API

Routes marked "yes" need `Authorization: Bearer <Supabase token>`. The app adds it automatically. All routes have request limits.

| Method | Path | Login | Description |
| --- | --- | --- | --- |
| POST | `/api/register` | no | sends a sign-up code to the email |
| POST | `/api/register/verify` | no | checks the code, creates the account and returns a session |
| POST | `/api/register/resend` | no | sends a new code |
| POST | `/api/login` | no | sign in |
| POST | `/api/trips/generate` | yes | creates a trip plan |
| POST | `/api/trips/chat` | yes | question to Loki |
| POST | `/api/trips/chat/stream` | yes | question to Loki, answer streamed in parts |
| GET / PUT | `/api/trips/saved` | yes | gets or syncs the account's trips |
| POST | `/api/guide/narrate` | yes | guide text for the place where you are |
| GET | `/api/voice/status` | no | whether the voice is available |
| POST | `/api/voice/speak` | yes | text to speech |
| POST | `/api/voice/transcribe` | yes | speech to text |

## Costs

Paid models are used only up to the daily limit in `LLM_PAID_DAILY_LIMIT_USD`. After that, the app switches to the free models. Guide answers and voice audio are cached for 7 days, so the same thing is never paid for twice.
