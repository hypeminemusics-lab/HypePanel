#!/usr/bin/env bash
set -e

REPO_URL="https://github.com/hypeminemusics-lab/HypePanel.git"
APP_DIR="HypePanel"

echo "=========================================="
echo "      HypePanel Auto-Installer"
echo "=========================================="

if [ ! -f "server.js" ]; then
    echo "[*] Cloning HypePanel repository..."
    if ! command -v git >/dev/null 2>&1; then
        apt-get update -y && apt-get install -y git curl
    fi
    rm -rf "$APP_DIR"
    git clone "$REPO_URL" "$APP_DIR"
    cd "$APP_DIR"
fi

if ! command -v node >/dev/null 2>&1; then
    echo "[*] Installing Node.js 20..."
    apt-get update -y && apt-get install -y curl ca-certificates gnupg
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
fi

echo "[*] Installing dependencies..."
npm install --production

echo "[*] Starting HypePanel on port 3000..."
node server.js
