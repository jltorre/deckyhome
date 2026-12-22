import { routerHook } from "@decky/api";
import { afterPatch, Focusable, Navigation } from "@decky/ui";
import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { getSettings } from "./settings";

declare const appStore: any;
declare const collectionStore: any;

const HOME = "/library/home";

type El = ReactElement<Record<string, any>>;
type Render = (...args: unknown[]) => ReactNode;
type PatchTarget = Partial<Record<"type" | "render", Render>>;

const isEl = (n: unknown): n is El => isValidElement(n);

function findElement(node: unknown, matches: (e: El) => boolean): El | undefined {
  if (Array.isArray(node)) {
    for (const c of node) {
      const f = findElement(c, matches);
      if (f) return f;
    }
  } else if (isEl(node)) {
    return matches(node) ? node : findElement(node.props.children, matches);
  }
  return undefined;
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

/** Convierte los appids elegidos al mismo formato que usa el carrusel (objetos o ids). */
function buildEntries(sample: unknown): unknown[] {
  const ids = getSettings().appids;
  if (typeof sample === "number") return ids;
  const objs = ids.map((id) => appStore?.GetAppOverviewByAppID?.(id)).filter(Boolean);
  return objs;
}

/** Sustituye la lista del carrusel de recientes por los juegos elegidos. */
function filterCarousel(node: ReactNode): ReactNode {
  const s = getSettings();
  if (!s.enabled || s.appids.length === 0) return node;
  if (Array.isArray(node)) return node.map(filterCarousel);
  if (!isEl(node)) return node;

  const { props } = node;
  if (typeof props.onItemFocus === "function") {
    const key = Array.isArray(props.games) ? "games" : Array.isArray(props.apps) ? "apps" : null;
    if (key) {
      const entries = buildEntries(props[key][0]);
      if (entries.length === 0) return node; // nada válido: no tocar
      const carousel = cloneElement(node, { [key]: entries });
      return s.show_more ? (
        <>
          {carousel}
          <MoreButton />
        </>
      ) : (
        carousel
      );
    }
  }

  if (!("children" in props)) return node;
  const children = filterCarousel(props.children as ReactNode);
  return children === props.children ? node : cloneElement(node, { children });
}

export function installHomePatch(): () => void {
  let active = true;
  const handles: { unpatch(): void }[] = [];
  const patched = new WeakSet<object>();

  // La home usa componentes envueltos en memo/forwardRef: bajamos hasta la función real.
  function patchComponent(element: El | undefined, transform: (tree: ReactNode) => ReactNode) {
    if (!element) return;
    let target = element as unknown as PatchTarget;
    while (target.type && typeof target.type === "object") target = target.type as PatchTarget;
    const key = typeof target.render === "function" ? "render" : "type";
    if (patched.has(target) || typeof target[key] !== "function") return;
    const handle = afterPatch(target as Record<typeof key, Render>, key, (_args: unknown[], tree: ReactNode) => {
      if (!active) return tree;
      try {
        return transform(tree);
      } catch (e) {
        console.warn("[DeckyHome] error en parche", e);
        return tree;
      }
    });
    handles.push(handle);
    patched.add(target);
  }

  const route = routerHook.addPatch(HOME, (props: any) => {
    try {
      if (!active) return props;
      patchComponent(findElement(props.children, () => true), (outer) => {
        patchComponent(findElement(outer, () => true), (inner) => {
          const recent = findElement(inner, ({ props: p }) => "autoFocus" in p && "showBackground" in p);
          patchComponent(recent, filterCarousel);
          return inner;
        });
        return outer;
      });
    } catch (e) {
      console.warn("[DeckyHome] no se pudo parchear la home", e);
    }
    return props;
  });

  return () => {
    active = false;
    try {
      routerHook.removePatch(HOME, route);
    } finally {
      for (const h of handles.reverse()) {
        try {
          h.unpatch();
        } catch (e) {
          console.warn("[DeckyHome] unpatch", e);
        }
      }
    }
  };
}
