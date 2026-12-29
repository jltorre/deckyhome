import { definePlugin, routerHook } from "@decky/api";
import { ButtonItem, Navigation, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { FaHome } from "react-icons/fa";
import { installContextMenu } from "./contextMenu";
import { installHomePatch } from "./homePatch";
import { SELECT_ROUTE, SelectPage, useSettings } from "./SelectPage";
import { loadSettings, saveSettings } from "./settings";

function Panel() {
  const s = useSettings();
  return (
    <PanelSection title="Deck Home">
      <PanelSectionRow>
        <ToggleField
          label="Filtrar la home"
          description={`${s.appids.length} juego(s) elegidos`}
          checked={s.enabled}
          onChange={(enabled) => saveSettings({ enabled })}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ToggleField
          label="Botón «Ver más»"
          checked={s.show_more}
          onChange={(show_more) => saveSettings({ show_more })}
        />
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={() => {
            Navigation.CloseSideMenus();
            Navigation.Navigate(SELECT_ROUTE);
          }}
        >
          Elegir juegos
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

export default definePlugin(() => {
  loadSettings();
  routerHook.addRoute(SELECT_ROUTE, SelectPage, { exact: true });
  const removePatch = installHomePatch();
  const removeMenu = installContextMenu();

  return {
    name: "Deck Home",
    titleView: <div>Deck Home</div>,
    content: <Panel />,
    icon: <FaHome />,
    onDismount() {
      removePatch();
      removeMenu();
      routerHook.removeRoute(SELECT_ROUTE);
    },
  };
});
