import { callable } from "@decky/api";

export interface Settings {
  enabled: boolean;
  show_more: boolean;
  appids: number[]; // orden = orden en la home
}

const getRemote = callable<[], Settings>("get_settings");
const setRemote = callable<[Settings], boolean>("set_settings");

type Listener = (s: Settings) => void;

let current: Settings = { enabled: true, show_more: true, appids: [] };
const listeners = new Set<Listener>();

export async function loadSettings(): Promise<Settings> {
  current = await getRemote();
  listeners.forEach((l) => l(current));
  return current;
}

export function getSettings(): Settings {
  return current;
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  current = { ...current, ...patch };
  listeners.forEach((l) => l(current));
  await setRemote(current);
}

export function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}
