import {
  ButtonItem,
  Field,
  PanelSection,
  PanelSectionRow,
  TextField,
  ToggleField,
} from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { getSettings, saveSettings, subscribe, Settings } from "./settings";

declare const appStore: any;
declare const collectionStore: any;

export const SELECT_ROUTE = "/deckyhome/select";

interface Game {
  appid: number;
  name: string;
}

const NON_STEAM = 1073741824; // app_type de los accesos directos («no son de Steam»)

function listGames(): Game[] {
  const installed: any[] = collectionStore?.localGamesCollection?.allApps ?? [];
  const shortcuts: any[] = (appStore?.allApps ?? []).filter((a: any) => a.app_type === NON_STEAM);
  const byId = new Map<number, Game>();
  for (const a of [...installed, ...shortcuts]) {
    const name = (a.display_name as string) ?? String(a.appid);
    byId.set(a.appid, {
      appid: a.appid,
      name: a.app_type === NON_STEAM ? `${name} (no Steam)` : name,
    });
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function useSettings(): Settings {
  const [s, setS] = useState(getSettings());
  useEffect(() => subscribe(setS), []);
  return s;
}

export function SelectPage() {
  const s = useSettings();
  const [filter, setFilter] = useState("");
  const games = useMemo(listGames, []);
  const shown = games.filter((g) => g.name.toLowerCase().includes(filter.toLowerCase()));

  const toggle = (id: number, on: boolean) => {
    const appids = on ? [...s.appids.filter((x) => x !== id), id] : s.appids.filter((x) => x !== id);
    saveSettings({ appids });
  };

  const move = (id: number, dir: -1 | 1) => {
    const i = s.appids.indexOf(id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= s.appids.length) return;
    const appids = [...s.appids];
    [appids[i], appids[j]] = [appids[j], appids[i]];
    saveSettings({ appids });
  };

  return (
    <div style={{ padding: "40px 40px 40px", marginTop: 40 }}>
      <PanelSection title={`Juegos en la home (${s.appids.length})`}>
        {s.appids.map((id, idx) => (
          <PanelSectionRow key={id}>
            <Field
              label={`${idx + 1}. ${appStore?.GetAppOverviewByAppID?.(id)?.display_name ?? id}`}
              childrenLayout="inline"
            >
              <div style={{ display: "flex", gap: 8 }}>
                <ButtonItem layout="inline" onClick={() => move(id, -1)}>↑</ButtonItem>
                <ButtonItem layout="inline" onClick={() => move(id, 1)}>↓</ButtonItem>
              </div>
            </Field>
          </PanelSectionRow>
        ))}
      </PanelSection>
      <PanelSection title="Biblioteca">
        <PanelSectionRow>
          <TextField label="Buscar" value={filter} onChange={(e) => setFilter(e.target.value)} />
        </PanelSectionRow>
        {shown.map((g) => (
          <PanelSectionRow key={g.appid}>
            <ToggleField
              label={g.name}
              checked={s.appids.includes(g.appid)}
              onChange={(on) => toggle(g.appid, on)}
            />
          </PanelSectionRow>
        ))}
      </PanelSection>
    </div>
  );
}
