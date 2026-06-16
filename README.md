# Sports Signal Telegram Bot

Polls Gmail for sports betting signal emails and broadcasts them to all Telegram users who press **Start**.

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file:

```env
TELEGRAM_BOT_TOKEN=your-bot-token

SPORTS_SIGNAL_FROM_EMAIL=info@stilch.com
POLL_INTERVAL_MS=6000

GMAIL_CLIENT_ID=your-client-id
GMAIL_CLIENT_SECRET=your-client-secret
GMAIL_REFRESH_TOKEN=your-refresh-token
```

3. Users open your bot in Telegram and press **Start** (or send `/start`) to receive signals. Send `/stop` to unsubscribe.

4. Generate a Gmail refresh token (if needed):

```bash
npm run gmail:auth
```

5. Test the signal parser:

```bash
npm test
```

## Start Commands

### `npm run start:fresh`

Starts the bot but **ignores all emails that are already in your inbox** — it won't post them to Telegram.

**What it does:**

1. Connects to Gmail and finds all emails matching your query (e.g. last 24 hours)
2. Saves their message IDs to `data/processed-message-ids.json`
3. Does **not** post anything to Telegram
4. Then starts polling — only **new emails that arrive after this** get sent

### `npm start`

Starts the bot using the existing processed-message list. Any email not yet in `data/processed-message-ids.json` may be posted.

### Comparison

| Command | Old emails in inbox | New emails after start |
|---------|---------------------|------------------------|
| `npm start` | May post them if not in processed file | Posts them |
| `npm run start:fresh` | Skips all of them | Posts them |

### When to use each

- Use **`npm run start:fresh`** the **first time** you set up the bot, so you don't get a flood of old sports signals reposted to Telegram.
- After that, use **`npm start`** for everyday restarts.

### Example

Your inbox has 5 old signal emails from yesterday. Your client sends a new one at 2pm.

- `npm run start:fresh` at 1pm → marks those 5 as done, posts nothing
- New email at 2pm → bot posts only that one

If you had used plain `npm start` at 1pm and those 5 weren't in the processed file yet, all 5 could have been posted to Telegram at once.

## How the bot tracks sent emails

The bot does **not** check Telegram history. It remembers handled emails in:

```
data/processed-message-ids.json
```

Each Gmail message ID is saved after it is processed. On restart, emails already in that file are skipped.

- **Normal restart** → `npm start`
- **First setup / skip old emails** → `npm run start:fresh`
- **Accidentally reposted old emails?** → stop the bot, run `npm run start:fresh`, then `npm start`

## How signal emails are detected

An email is a sports signal **only if** its body contains all three keywords:

| Keyword | Example in email |
|---------|------------------|
| `DIAMOND` | `TRIPLE DIAMOND [3 Units]` |
| `System Trends` | `49-0 System Trends` |
| `Unit` | `[3 Units]` |

No other filtering is used. If all three keywords are present, the email is posted to Telegram.

If one email contains **multiple signals**, they are combined into **one Telegram message** (signals separated by a blank line).

Quoted/forwarded content in reply emails is stripped so old signals are not reposted.

## Subscribers

Anyone who presses **Start** on your bot is saved to `data/subscribers.json` and receives all new signals. Send `/stop` to unsubscribe.

## Scripts

| Command | Description |
|---------|-------------|
| `npm start` | Start the bot |
| `npm run start:fresh` | Start and skip existing inbox emails |
| `npm run gmail:auth` | Generate a new Gmail refresh token |
| `npm test` | Test the signal parser |
