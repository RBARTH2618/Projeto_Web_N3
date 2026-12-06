#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/frontend"

echo "============================================================"
echo " UniRV - Tabela de Vida Ecologica | Inicializando Frontend"
echo " Porta alvo: http://localhost:4200"
echo "============================================================"

if [ ! -d "node_modules" ]; then
  echo "[1/2] Instalando dependencias do frontend Angular..."
  npm install
fi

echo "[2/2] Iniciando servidor Angular SPA na porta 4200..."
npx ng serve --port 4200
