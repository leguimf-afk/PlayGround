#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd -P)"
cd "$PROJECT_DIR"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"
: "${OPENCODE_WEB_DIR:?OPENCODE_WEB_DIR must point to the worker metadata directory}"
mkdir -p "$OPENCODE_WEB_DIR"

if [[ -f package.json ]]; then
  /usr/bin/time -p npm install
  /usr/bin/time -p npm run build --if-present
fi

/usr/bin/time -p rm -rf "$BUILD_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR"
if [[ -d public && -f public/index.html ]]; then
  /usr/bin/time -p cp -a public/. "$BUILD_DIR/"
elif [[ -f index.html ]]; then
  /usr/bin/time -p cp -a index.html "$BUILD_DIR/"
else
  echo "No static index.html found under $PROJECT_DIR/public or at project root." >&2
  exit 1
fi

/usr/bin/time -p node --check "$BUILD_DIR/game.js"
/usr/bin/time -p touch "$BUILD_DIR/favicon.ico"
/usr/bin/time -p test -f "$BUILD_DIR/index.html"
/usr/bin/time -p node --input-type=module -e '
import { writeFileSync } from "node:fs";
const project = process.argv[1];
const directory = process.argv[2];
writeFileSync(`${process.env.OPENCODE_WEB_DIR}/deployment-output.json`, JSON.stringify({ project, directory }, null, 2) + "\n");
' "$PROJECT_DIR" "$BUILD_DIR"

echo "Serving $BUILD_DIR on port $PORT"
exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
