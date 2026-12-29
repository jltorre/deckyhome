// Parche del menú contextual de los juegos. La forma de localizarlo sigue la de
// decky-steamgriddb (https://github.com/SteamGridDB/decky-steamgriddb).
import { afterPatch, findInReactTree, findInTree, findVar, MenuGroup, MenuItem, Patch } from "@decky/ui";
import { getSettings, saveSettings } from "./settings";

const KEY = "deckyhome-toggle";

function addOrRemove(appid: number) {
  const { appids } = getSettings();
  saveSettings({
    appids: appids.includes(appid) ? appids.filter((x) => x !== appid) : [...appids, appid],
  });
}

/** Pone el juego el primero (la tarjeta grande de la home), añadiéndolo si no estaba. */
function moveFirst(appid: number) {
  const { appids } = getSettings();
  saveSettings({ appids: [appid, ...appids.filter((x) => x !== appid)] });
}

// Puede haber varios elementos con nuestra clave (sin submenú se insertan sueltos).
const removeItem = (items: any[]) => {
  for (let i = items.length - 1; i >= 0; i--) {
    if (String(items[i]?.key ?? "").startsWith(KEY)) items.splice(i, 1);
  }
};

function homeOptions(appid: number) {
  const { appids } = getSettings();
  const inHome = appids.includes(appid);
  const options = [];
  if (appids[0] !== appid) {
    options.push(
      <MenuItem key={`${KEY}-first`} onSelected={() => moveFirst(appid)}>
        {inHome ? "Poner en primera posición" : "Añadir en primera posición"}
      </MenuItem>
    );
  }
  options.push(
    <MenuItem key={`${KEY}-toggle`} onSelected={() => addOrRemove(appid)}>
      {inHome ? "Quitar de la home" : "Añadir a la home"}
    </MenuItem>
  );
  return options;
}

/** Inserta el submenú «Home» justo antes de «Propiedades». */
const insertItem = (items: any[], appid: number) => {
  removeItem(items);
  const idx = items.findIndex((item) =>
    findInReactTree(item, (x) => x?.onSelected && x.onSelected.toString().includes("AppProperties"))
  );
  if (idx === -1) return; // submenú u otro menú
  const options = homeOptions(appid);
  // MenuGroup se localiza dentro del cliente de Steam; si no aparece, van las opciones sueltas.
  if (MenuGroup) {
    items.splice(
      idx,
      0,
      <MenuGroup key={KEY} label="Home">
        {options}
      </MenuGroup>
    );
  } else {
    items.splice(idx, 0, ...options);
  }
};

const isAppMenu = (items: any[]) =>
  !!items?.length &&
  !!findInReactTree(items, (x) => x?.props?.onSelected?.toString().includes("launchSource"));

/** A veces el appid recibido es el de un menú anterior: se busca el real en los elementos. */
const patchItems = (items: any[], appid: number) => {
  let id = appid;
  const other = items.find(
    (x: any) => x?._owner?.pendingProps?.overview?.appid && x._owner.pendingProps.overview.appid !== appid
  );
  if (other) id = other._owner.pendingProps.overview.appid;
  if (id === appid) {
    const found: any = findInTree(items, (x) => x?.app?.appid, { walkable: ["props", "children"] });
    if (found) id = found.app.appid;
  }
  insertItem(items, id);
};

const appidOf = (component: any): number | undefined =>
  component?._owner?.pendingProps?.overview?.appid ??
  (findInTree(component?.props?.children, (x) => x?.app?.appid, { walkable: ["props", "children"] }) as any)?.app
    ?.appid;

export function installContextMenu(): () => void {
  let outer: Patch | undefined;
  let inner: Patch | undefined;
  try {
    const LibraryContextMenu = findVar(
      (v) => v?.prototype?.AddToNewCollection && v?.prototype?.AddToFavorites && v?.prototype?.BuildManageSubmenu
    );
    let appid: number | undefined;
    outer = afterPatch(LibraryContextMenu.prototype, "render", (_: unknown[], component: any) => {
      appid = appidOf(component) ?? appid;
      if (!inner) {
        inner = afterPatch(component, "type", (_a: unknown[], ret: any) => {
          afterPatch(ret.type.prototype, "render", (_b: unknown[], ret2: any) => {
            const items = ret2.props.children[0];
            if (appid !== undefined && isAppMenu(items)) patchItems(items, appid);
            return ret2;
          });
          afterPatch(ret.type.prototype, "shouldComponentUpdate", ([next]: any, should: any) => {
            try {
              removeItem(next.children);
              if (should === true && appid !== undefined) patchItems(next.children, appid);
            } catch {
              // otro tipo de menú
            }
            return should;
          });
          return ret;
        });
      } else if (appid !== undefined) {
        insertItem(component.props.children, appid);
      }
      return component;
    });
  } catch (e) {
    console.warn("[DeckyHome] no se pudo parchear el menú contextual", e);
  }
  return () => {
    outer?.unpatch();
    inner?.unpatch();
  };
}
