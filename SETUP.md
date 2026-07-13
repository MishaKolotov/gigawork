# Настройка своего инстанса (≈40 минут)

Каждый пользователь разворачивает СВОЙ инстанс: свой Telegram-бот, своя база, свой ключ Anthropic, свой профиль. Ничьи данные не пересекаются.

> ⚠️ **Важно:** твои `profile.md` и `cv-base.md` — персональные данные. Держи свою копию в **приватном** репозитории (Use this template → Private, или просто скопируй код), не пуш их в публичный форк.

## 0. Что понадобится

- Аккаунты: GitHub, [Vercel](https://vercel.com) (free), [Neon](https://neon.tech) (free), [console.anthropic.com](https://console.anthropic.com) (карта, ~$3–5/мес на Haiku), Telegram.
- Node 20+.

## 1. Код и профиль

```bash
# сделай ПРИВАТНУЮ копию репозитория, затем:
git clone <твоя-приватная-копия> && cd gigawork
npm install
cp profile.example.md profile.md      # заполни под себя
cp cv-base.example.md cv-base.md      # заполни своё реальное CV (форматы строк не ломай!)
```

Подстрой под себя логику (5 минут, файлы небольшие):
- `src/lib/jobs/filter.ts` — ключевые слова твоего стека (STACK) и исключения (EXCLUDE_TITLE);
- `src/lib/ai/analyze.ts` — описание `vibe_score` (замени аудио/музыкальный override на свой dream-домен или убери) и `eu_status` (свой регион);
- `src/lib/ai/resume.ts` — блок PRIMARY POSITIONING (как тебя позиционировать);
- `src/lib/sources/music.ts` / `ai.ts` — списки компаний, чьи ATS поллить напрямую (замени на свои компании мечты; слаги проверяй curl-ом);
- при желании убери/добавь источники в `src/lib/sources/index.ts`.

## 2. Telegram-бот

1. В Telegram: **@BotFather** → `/newbot` → получи `TELEGRAM_BOT_TOKEN`.
2. Напиши своему боту любое сообщение, затем открой `https://api.telegram.org/bot<ТОКЕН>/getUpdates` → найди `"chat":{"id":...}` → это `TELEGRAM_CHAT_ID`.

## 3. База (Neon)

Создай проект на neon.tech → скопируй connection string (`DATABASE_URL`). Примени схему:

```bash
cp .env.example .env.local   # заполни все значения
npm run db:migrate
```

Секреты `CRON_SECRET` и `TELEGRAM_WEBHOOK_SECRET` сгенерируй сам: `openssl rand -hex 24` (два разных).

## 4. Деплой (Vercel)

```bash
npx vercel login
npx vercel link
# залей env-переменные (все из .env.local):
for v in DATABASE_URL TELEGRAM_BOT_TOKEN TELEGRAM_CHAT_ID TELEGRAM_WEBHOOK_SECRET CRON_SECRET ANTHROPIC_API_KEY ANTHROPIC_MODEL; do npx vercel env add $v production; done
npx vercel deploy --prod
```

`ANTHROPIC_MODEL=claude-haiku-4-5` — самый дешёвый вариант; пусто = Opus (дороже, умнее).

## 5. Webhook + расписание

```bash
curl "https://api.telegram.org/bot$TELEGRAM_BOT_TOKEN/setWebhook" \
  --data-urlencode "url=https://<твой-проект>.vercel.app/api/telegram/webhook" \
  --data-urlencode "secret_token=$TELEGRAM_WEBHOOK_SECRET"
```

Vercel-крон на free-плане бьёт раз в сутки (см. `vercel.json`). Для частого опроса заведи бесплатную задачу на [cron-job.org](https://cron-job.org): GET `https://<проект>.vercel.app/api/cron/fetch`, заголовок `Authorization: Bearer <CRON_SECRET>`, расписание `*/15 * * * *` (или в своё рабочее окно, напр. `*/15 8-20 * * *`).

## 6. Проверка

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://<проект>.vercel.app/api/cron/fetch
```

Должен вернуться JSON `{fetched, inserted, analyzed, sent, errors: []}` и в Telegram прилетят первые карточки. Команды бота: `/stats`, `/pause`, `/resume`, `/threshold N`. Кнопки на карточке: ✍️ CV+письмо (PDF), ✅ откликнулся, 👎 скрыть компанию.

## Траблшутинг

- **401 на cron** — заголовок `Authorization: Bearer <CRON_SECRET>` не совпадает с env в Vercel.
- **Карточки не приходят** — проверь `TELEGRAM_CHAT_ID`; посмотри ответ cron-эндпоинта (поле `errors`).
- **`analyze` ошибки 400 про thinking** — используешь модель без adaptive thinking? `src/lib/ai/thinking.ts` сам решает это по имени модели; проверь `ANTHROPIC_MODEL`.
- **PDF пустой/ошибка** — `cv-base.md` не соответствует форматам из `cv-base.example.md` (парсер строгий).
