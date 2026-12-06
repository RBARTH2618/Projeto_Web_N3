#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR/backend"

echo "============================================================"
echo " UniRV - Tabela de Vida Ecologica | Inicializando Backend"
echo " Porta alvo: http://localhost:3000/api"
echo "============================================================"

if [ ! -d "node_modules" ]; then
  echo "[1/2] Instalando dependencias do backend..."
  npm install
fi

# Se psql estiver disponivel e o banco existir localmente, DatabaseConnection aplica script.sql automaticamente no boot.
echo "[2/2] Compilando e iniciando servidor NestJS na porta 3000..."
npm run start
