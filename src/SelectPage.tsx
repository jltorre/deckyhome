import {
  DialogButton,
  Focusable,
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

const smallButton = {
  width: 36,
  minWidth: 36,
  height: 28,
  padding: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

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
    // La página ocupa el hueco entre la barra superior y la inferior de Steam (40px cada una)
    // y hace scroll por dentro, para que el contenido no pase por debajo de las barras.
    <div
      style={{
        marginTop: 40,
        height: "calc(100% - 80px)",
        overflowY: "scroll",
        padding: "0 24px",
      }}
    >
      <PanelSection title={`Juegos en la home (${s.appids.length})`}>
        {s.appids.map((id, idx) => (
          <Focusable
            key={id}
            flow-children="horizontal"
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "2px 0" }}
          >
            <div style={{ flex: 1, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
              {idx + 1}. {appStore?.GetAppOverviewByAppID?.(id)?.display_name ?? id}
            </div>
            <DialogButton style={smallButton} onClick={() => move(id, -1)}>↑</DialogButton>
            <DialogButton style={smallButton} onClick={() => move(id, 1)}>↓</DialogButton>
            <DialogButton style={smallButton} onClick={() => toggle(id, false)}>✕</DialogButton>
          </Focusable>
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
