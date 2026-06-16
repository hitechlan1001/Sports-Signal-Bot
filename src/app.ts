import { Telegraf } from "telegraf";
import {
  POLL_INTERVAL_MS,
  SPORTS_SIGNAL_GMAIL_QUERY,
  TELEGRAM_BOT_TOKEN,
} from "./config";
import { formatSportsSignalsTelegram } from "./library/formatSportsSignal";
import {
  fetchNewSportsSignals,
  markAllCurrentAsProcessed,
} from "./library/sportsSignalWatcher";
import {
  addSubscriber,
  getSubscribers,
  removeSubscriber,
} from "./library/subscribers";

const bot = new Telegraf(TELEGRAM_BOT_TOKEN);

function registerBotCommands(): void {
  bot.start(async (ctx) => {
    addSubscriber(ctx.chat.id);
    await ctx.reply(
      "You are subscribed to sports signals.\nSend /stop to unsubscribe."
    );
    console.log(`Subscriber added: ${ctx.chat.id}`);
  });

  bot.command("stop", async (ctx) => {
    removeSubscriber(ctx.chat.id);
    await ctx.reply("You have been unsubscribed.");
    console.log(`Subscriber removed: ${ctx.chat.id}`);
  });
}

async function postSignal(message: string): Promise<void> {
  const subscribers = getSubscribers();

  if (subscribers.length === 0) {
    console.warn("No subscribers — waiting for users to press /start");
    return;
  }

  for (const chatId of subscribers) {
    try {
      await bot.telegram.sendMessage(chatId, message, {
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
      });
    } catch (err) {
      console.warn(`Failed to send to ${chatId}, removing subscriber:`, err);
      removeSubscriber(chatId);
    }
  }
}

async function pollOnce(): Promise<void> {
  const signals = await fetchNewSportsSignals({
    gmailQuery: SPORTS_SIGNAL_GMAIL_QUERY,
  });

  for (const item of signals) {
    const text = formatSportsSignalsTelegram(item.signals);
    await postSignal(text);
    console.log(
      `Posted ${item.signals.length} signal(s) from "${item.subject}" (${item.messageId}) to ${getSubscribers().length} subscriber(s)`
    );
  }
}

async function main(): Promise<void> {
  const skipHistory = process.argv.includes("--skip-history");

  if (skipHistory) {
    console.log("Skipping existing emails (--skip-history)");
    await markAllCurrentAsProcessed(SPORTS_SIGNAL_GMAIL_QUERY);
  }

  registerBotCommands();
  bot.launch();

  console.log("Sports signal bot started");
  console.log(`Gmail query: ${SPORTS_SIGNAL_GMAIL_QUERY}`);
  console.log(`Subscribers: ${getSubscribers().length}`);
  console.log(`Poll interval: ${POLL_INTERVAL_MS}ms`);

  await pollOnce();
  setInterval(() => {
    pollOnce().catch((err) => console.error("Poll failed:", err));
  }, POLL_INTERVAL_MS);

  process.once("SIGINT", () => bot.stop("SIGINT"));
  process.once("SIGTERM", () => bot.stop("SIGTERM"));
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
