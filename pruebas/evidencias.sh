#!/usr/bin/env bash
# Toma las capturas de evidencia en una ventana real de Konsole.
# Cada sección se ejecuta contra la API y se captura la ventana completa con
# Spectacle (incluye barra de título, pestaña y contenido).
#
# Uso:
#   bash pruebas/evidencias.sh          # todas las secciones
#   bash pruebas/evidencias.sh 2        # solo la sección 2
#
# Requiere una sesión gráfica de KDE con konsole y spectacle instalados, la
# API corriendo y la base recién importada desde bdDump.sql.
set -u

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
DESTINO="${DESTINO:-$RAIZ/evidencias}"
TMP="${TMP:-/tmp/opencode/capturas-ventana}"
PEDIDA="${1:-todas}"
mkdir -p "$DESTINO" "$TMP"

NOMBRES=(
  ""
  "evidencia-1-api-games"
  "evidencia-2-crud-games"
  "evidencia-3-crud-categories"
  "evidencia-4-crud-tracks-features"
  "evidencia-5-vista-estante-validaciones"
  "evidencia-6-cars-nm"
  "evidencia-7-typescript-typeorm"
)

for programa in konsole spectacle jq curl; do
  if ! command -v "$programa" >/dev/null 2>&1; then
    printf 'Falta el programa: %s\n' "$programa" >&2
    exit 1
  fi
done

# Perfil de Konsole con letra grande para que el texto se lea en la captura.
PERFIL="$HOME/.local/share/konsole/Evidencias.profile"
if [ ! -f "$PERFIL" ]; then
  mkdir -p "$(dirname "$PERFIL")"
  cat > "$PERFIL" <<'PERFIL_FIN'
[Appearance]
ColorScheme=Breeze
Font=Noto Sans Mono,12,-1,5,50,0,0,0,0,0

[General]
Name=Evidencias
Parent=FALLBACK/
PERFIL_FIN
fi

# Activa la ventana de Konsole por su PID antes de capturarla. Sin esto,
# Spectacle puede capturar la ventana que el usuario tenga al frente.
enfocar() {
  local pid=$1
  local js="$TMP/foco-$pid.js"

  command -v qdbus6 >/dev/null 2>&1 || return 0

  {
    printf 'const objetivo = %s;\n' "$pid"
    printf 'const ventanas = workspace.stackingOrder;\n'
    printf 'for (const w of ventanas) {\n'
    printf '    if (w.pid === objetivo) {\n'
    printf '        w.setMaximize(true, true);\n'
    printf '        w.keepAbove = true;\n'
    printf '        workspace.activeWindow = w;\n'
    printf '    }\n'
    printf '}\n'
  } > "$js"

  qdbus6 org.kde.KWin /Scripting org.kde.kwin.Scripting.loadScript "$js" \
    >/dev/null 2>&1
  qdbus6 org.kde.KWin /Scripting org.kde.kwin.Scripting.start >/dev/null 2>&1
  rm -f "$js"
}

capturar() {
  local numero=$1
  local rc="$TMP/konsole-$numero.rc"
  local listo="$TMP/listo-$numero"
  local archivo="$DESTINO/${NOMBRES[$numero]}.png"
  local pid

  rm -f "$listo"

  {
    printf "PS1='\\[\\e[32m\\]\\$\\[\\e[0m\\] '\n"
    printf "printf '\\033]0;games-cars - Evidencia %s\\007'\n" "$numero"
    printf 'clear\n'
    printf 'bash "%s/pruebas/capturas.sh" %s\n' "$RAIZ" "$numero"
    printf 'touch "%s"\n' "$listo"
  } > "$rc"

  konsole --separate --profile Evidencias --hide-menubar --hide-toolbars \
    --workdir "$RAIZ" -e bash --rcfile "$rc" &
  pid=$!

  for _ in $(seq 1 80); do
    [ -f "$listo" ] && break
    sleep 0.5
  done

  if [ ! -f "$listo" ]; then
    printf 'La sección %s no terminó a tiempo\n' "$numero" >&2
    kill "$pid" 2>/dev/null
    return 1
  fi

  enfocar "$pid"
  sleep 1
  spectacle -b -a -n -o "$archivo" >/dev/null 2>&1
  sleep 1
  kill "$pid" 2>/dev/null
  wait "$pid" 2>/dev/null

  rm -f "$rc" "$listo"
  printf '%s\n' "$archivo"
}

case "$PEDIDA" in
  todas) for n in 1 2 3 4 5 6 7; do capturar "$n"; done ;;
  1|2|3|4|5|6|7) capturar "$PEDIDA" ;;
  *) printf 'Sección no válida: %s\n' "$PEDIDA" >&2; exit 2 ;;
esac