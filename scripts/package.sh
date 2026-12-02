#!/usr/bin/env bash
# Builds dist/skinchess-<version>.zip for the Chrome Web Store / Firefox Add-ons.
set -euo pipefail
cd "$(dirname "$0")/.."
VERSION=$(node -p "require('./manifest.json').version")
mkdir -p dist
rm -f "dist/skinchess-$VERSION.zip"
zip -qr "dist/skinchess-$VERSION.zip" manifest.json icons popup src -x '*.DS_Store'
echo "dist/skinchess-$VERSION.zip"
