# Locus

Locus е мобилно и уеб приложение за планиране на пътувания с личен екскурзовод. Въвеждаш накъде отиваш и какво обичаш, а приложението съставя план по дни. На място то те води по картата и ти разказва за забележителностите около теб.

## Възможности

- **План за пътуване.** Езиков модел съставя маршрута по дни според дестинацията, датите и интересите. Ако един модел не отговори, се използва резервен.
- **Loki, асистентът в чата.** Отговаря на въпроси за твоето пътуване с текст или с глас. Знае плана, времето и коя е текущата и следващата спирка.
- **GPS екскурзовод.** Докато вървиш, приложението следи къде си. Казва ти накъде отиваш, споменава интересни места наблизо и разказва за всяка забележителност, когато стигнеш до нея. Разказите се основават на факти от Wikipedia.
- **Demo walk.** Симулира разходка по маршрута без истинско движение, за презентации.
- **Синхронизация.** Пътуванията се пазят в акаунта, така че се виждат и на телефона, и на компютъра.
- **Глас.** Речта се озвучава с ElevenLabs. Ако той не е достъпен, се използва вграденият глас на устройството.

## Технологии

| Част | Технологии |
| --- | --- |
| Фронтенд | Expo SDK 58, React Native, React Native Web, react-native-maps, Google Maps (за уеб) |
| Бекенд | Node.js, Express 5 |
| Акаунти и съхранение | Supabase (Auth и Storage) |
| ИИ | Езикови модели през OpenRouter, ElevenLabs (реч към текст и текст към реч) |
| Данни | Wikipedia API (забележителности), прогноза за времето |

## Структура

```
Locus/
├── locus-backend/          Express API
│   ├── src/
│   │   ├── app.js          входна точка, порт 5000
│   │   ├── config/         .env и Supabase клиенти
│   │   ├── routes/         маршрути (authRoutes, tripRoutes, guideRoutes, voiceRoutes)
│   │   ├── middleware/     вход с токен (requireUser) и лимит на заявките (rateLimit)
│   │   ├── controllers/    обработка на заявките
│   │   ├── services/       логика: планове, чат, екскурзовод, глас, време, синхронизация, имейли
│   │   ├── llm/            модели, извикване и лимит на разходите
│   │   ├── prompts/        текстовете към моделите
│   │   └── utils/          грешки, JSON, време
│   └── test/               тестове (node:test)
└── locus-frontend/         приложението на Expo
    ├── App.js
    └── src/
        ├── navigation/     маршрути между екраните
        ├── screens/        екрани (вход, начало, генериране, пътуване, навигация и др.)
        ├── components/     изскачащи прозорци, карта, стъпки на съветника
        │   ├── trip/       части на екрана на пътуването
        │   └── profile/    части на профила
        ├── hooks/          чат, глас, екскурзовод, демо разходка
        ├── services/       заявки към API и Supabase
        ├── layouts/        размери според екрана
        ├── styles/         стилове
        ├── theme/          цветове и градиенти
        ├── config/         адрес на API, линкове за контакт
        ├── utils/          навигация, запис, известия
        └── assets/images/  снимки и лого
```

## Инсталация

Нужни са Node.js 20+ и npm.

```bash
git clone <repo-url>
cd Locus
npm run install:all
```

### Настройки

Създай `locus-backend/.env`:

```env
PORT=5000

SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=    # за вход на потребителите
SUPABASE_SECRET_KEY=         # сървърен ключ (създаване на акаунти, синхронизация)

RESEND_API_KEY=              # имейли с код за регистрация
RESEND_FROM=Locus <onboarding@resend.dev>

LLM_URL=https://openrouter.ai/api/v1
LLM_KEY=
LLM_MODEL=                   # безплатни модели, разделени със запетая
LLM_MODEL_CHAT=              # модели за чата (по желание)
LLM_MODEL_PAID=              # платени модели за плановете (по желание)
LLM_MODEL_PAID_CHAT=         # платени модели за чата (по желание)
LLM_MODEL_PAID_GUIDE=        # платени модели за екскурзовода (по желание)
LLM_PAID_DAILY_LIMIT_USD=0.50  # дневен лимит за платените модели
LLM_PAID_RESERVE_USD=0.02      # резерв за всяка платена заявка, докато върви

ELEVENLABS_API_KEY=

# По желание
CORS_ORIGINS=                # разрешени адреси, разделени със запетая (празно = всички)
TRUST_PROXY=false            # true, ако API е зад прокси (за лимита по IP)
GUIDE_CACHE_FILE=            # по подразбиране locus-backend/.cache/guide-cache.json
VOICE_CACHE_DIR=             # по подразбиране locus-backend/.cache/voice
```

Без `RESEND_API_KEY` в режим за разработка кодът за регистрация се показва в конзолата на бекенда. В `production` регистрацията без ключ връща грешка.

Създай `locus-frontend/.env`:

```env
EXPO_PUBLIC_API_BASE_URL=http://<IP-на-компютъра>:5000
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=

# Линкове в „Contact us“ (по желание)
EXPO_PUBLIC_CONTACT_INSTAGRAM=
EXPO_PUBLIC_CONTACT_TIKTOK=
EXPO_PUBLIC_CONTACT_FACEBOOK=
EXPO_PUBLIC_CONTACT_EMAIL=
```

Ако `EXPO_PUBLIC_API_BASE_URL` липсва, приложението опитва да намери адреса на бекенда само.

Файловете `.env` не се качват в git.

### Стартиране

В два отделни терминала:

```bash
npm run backend:dev      # API на порт 5000, рестартира се при промяна
npm run frontend:web     # приложението в браузъра
```

За телефон използвай `npm run frontend:start` и сканирай QR кода с Expo Go. Телефонът и компютърът трябва да са в една и съща мрежа.

## Проверки

```bash
npm run backend:test     # тестове на бекенда
npm run frontend:lint    # ESLint на приложението
npm run format:check     # Prettier и в двете части
```

## API

Пътищата с „да“ искат `Authorization: Bearer <токен от Supabase>`. Приложението го добавя само. Всички пътища имат лимит на заявките.

| Метод | Път | Вход | Описание |
| --- | --- | --- | --- |
| POST | `/api/register` | не | изпраща код за регистрация на имейла |
| POST | `/api/register/verify` | не | проверява кода, създава акаунта и връща сесия |
| POST | `/api/register/resend` | не | нов код |
| POST | `/api/login` | не | вход |
| POST | `/api/trips/generate` | да | създава план за пътуване |
| POST | `/api/trips/chat` | да | въпрос към Loki |
| POST | `/api/trips/chat/stream` | да | въпрос към Loki с отговор на части |
| GET / PUT | `/api/trips/saved` | да | взима или синхронизира пътуванията на акаунта |
| POST | `/api/guide/narrate` | да | текст на екскурзовода за мястото, където си |
| GET | `/api/voice/status` | не | дали гласът е достъпен |
| POST | `/api/voice/speak` | да | текст към реч |
| POST | `/api/voice/transcribe` | да | реч към текст |

## Разходи

Платените модели се използват само до дневния лимит в `LLM_PAID_DAILY_LIMIT_USD`. След него приложението минава на безплатните модели. Отговорите на екскурзовода и озвучаването се кешират за 7 дни, за да не се плаща два пъти за едно и също.
