import json
import os

import decky

DEFAULTS = {"enabled": True, "appids": [], "show_more": True}


class Plugin:
    def _path(self) -> str:
        return os.path.join(decky.DECKY_PLUGIN_SETTINGS_DIR, "settings.json")

    async def get_settings(self) -> dict:
        try:
            with open(self._path(), "r", encoding="utf-8") as f:
                data = json.load(f)
        except (FileNotFoundError, json.JSONDecodeError):
            data = {}
        return {**DEFAULTS, **data}

    async def set_settings(self, settings: dict) -> bool:
        clean = {
            "enabled": bool(settings.get("enabled", True)),
            "show_more": bool(settings.get("show_more", True)),
            "appids": [int(a) for a in settings.get("appids", [])],
        }
        os.makedirs(decky.DECKY_PLUGIN_SETTINGS_DIR, exist_ok=True)
        with open(self._path(), "w", encoding="utf-8") as f:
            json.dump(clean, f)
        return True

    async def _main(self):
        decky.logger.info("Deck Home cargado")

    async def _unload(self):
        decky.logger.info("Deck Home descargado")
