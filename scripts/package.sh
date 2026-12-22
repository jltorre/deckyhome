#!/usr/bin/env bash
# Genera DeckyHome.zip (carpeta "DeckyHome/" en la raíz) listo para Decky Loader.
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci
npm run build
rm -rf out && mkdir -p "out/DeckyHome"
cp -r dist main.py plugin.json package.json LICENSE README.md "out/DeckyHome/"
(cd out && zip -rq ../DeckyHome.zip "DeckyHome")
rm -rf out
echo "Creado DeckyHome.zip"
