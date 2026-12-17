import { routerHook } from "@decky/api";
import { afterPatch, Focusable, Navigation } from "@decky/ui";
import { getSettings } from "./settings";

declare const appStore: any;
declare const collectionStore: any;

const HOME_ROUTES = ["/library/home", "/library"];
const MARK = "__deckyhome_patched";

const isOverview = (o: any) =>
  o && typeof o === "object" && typeof o.appid === "number";

/** Busca un array de apps (overviews) en las props de un elemento React. */
function findGamesProp(props: any): string | undefined {
  if (!props || typeof props !== "object") return undefined;
  for (const key of Object.keys(props)) {
    const v = props[key];
    if (Array.isArray(v) && v.length > 0 && v.every(isOverview)) return key;
  }
  return undefined;
}

function selectedOverviews(): any[] {
  const { appids } = getSettings();
  return appids
    .map((id) => appStore?.GetAppOverviewByAppID?.(id))
    .filter(Boolean);
}

function openLibrary() {
  const id = collectionStore?.localGamesCollection?.id;
  Navigation.Navigate(id ? `/library/collection/${id}` : "/library/games");
}

function MoreButton() {
  return (
    <Focusable
      style={{
        margin: "8px 16px",
        padding: "10px 20px",
        borderRadius: 8,
        background: "rgba(255,255,255,0.1)",
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        fontSize: 16,
      }}
      onActivate={openLibrary}
      onClick={openLibrary}
    >
      ＋ Ver más juegos
    </Focusable>
  );
}

/**
 * Recorre el árbol React. Cuando encuentra el nodo que recibe la lista de
 * juegos recientes, sustituye esa lista por los juegos elegidos e inserta
 * el botón «Ver más» justo detrás de ese nodo.
 */
function walk(node: any, parent: any, key: string | number, state: { done: boolean }, depth = 0): void {
  if (state.done || !node || typeof node !== "object" || depth > 60) return;

  if (Array.isArray(node)) {
    for (let i = 0; i < node.length && !state.done; i++) walk(node[i], node, i, state, depth + 1);
    return;
  }

  const props = node.props;
  if (props && !node[MARK]) {
    const gamesKey = findGamesProp(props);
    if (gamesKey) {
      const s = getSettings();
      const picked = selectedOverviews();
      node.props = { ...props, [gamesKey]: picked };
      node[MARK] = true;
      state.done = true;
      if (s.show_more && parent) {
        const more = <MoreButton key="deckyhome-more" />;
        if (Array.isArray(parent)) {
          parent.splice(Number(key) + 1, 0, more);
        } else if (parent.props) {
          const sib = parent.props.children;
          parent.props.children = Array.isArray(sib) ? [...sib, more] : [sib, more];
        }
      }
      return;
    }
  }

  if (props?.children) walk(props.children, node, "children", state, depth + 1);
  if (props) {
    for (const k of Object.keys(props)) {
      if (k !== "children" && props[k] && typeof props[k] === "object" && props[k].props) {
        walk(props[k], props, k, state, depth + 1);
      }
    }
  }
}

function patchTree(tree: any) {
  const s = getSettings();
  if (!s.enabled || s.appids.length === 0) return tree;
  const state = { done: false };
  walk(tree, null, "", state);
  return tree;
}

export function installHomePatch() {
  const patches = HOME_ROUTES.map((route) =>
    routerHook.addPatch(route, (tree: any) => {
      const inner = tree?.props?.children?.props;
      if (inner && typeof inner.renderFunc === "function") {
        afterPatch(inner, "renderFunc", (_args: any[], ret: any) => patchTree(ret));
      } else {
        patchTree(tree);
      }
      return tree;
    })
  );
  return () => HOME_ROUTES.forEach((route, i) => routerHook.removePatch(route, patches[i]));
}
