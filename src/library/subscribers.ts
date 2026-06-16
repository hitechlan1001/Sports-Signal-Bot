import fs from "fs";
import path from "path";

const STORE = path.join(process.cwd(), "data", "subscribers.json");

function load(): Set<number> {
  try {
    const raw = fs.readFileSync(STORE, "utf-8");
    const ids = JSON.parse(raw) as number[];
    return new Set(ids);
  } catch {
    return new Set();
  }
}

function save(ids: Set<number>): void {
  const dir = path.dirname(STORE);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(STORE, JSON.stringify([...ids], null, 2), "utf-8");
}

export function getSubscribers(): number[] {
  return [...load()];
}

export function addSubscriber(chatId: number): void {
  const ids = load();
  ids.add(chatId);
  save(ids);
}

export function removeSubscriber(chatId: number): void {
  const ids = load();
  ids.delete(chatId);
  save(ids);
}
