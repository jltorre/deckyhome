#!/usr/bin/env bash
# Genera deckyhome.zip (carpeta "Deck Home/" en la raíz) listo para Decky Loader.
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npm run build
rm -rf out && mkdir -p "out/Deck Home"
cp -r dist main.py plugin.json package.json LICENSE README.md "out/Deck Home/"
(cd out && zip -rq ../deckyhome.zip "Deck Home")
rm -rf out
echo "Creado deckyhome.zip"
