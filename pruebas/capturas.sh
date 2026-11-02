#!/usr/bin/env bash
# Ejecuta las peticiones de una sección y deja la transcripción con las
# respuestas reales del API. Se usa para tomar las capturas de evidencias.
#
# Uso:
#   bash pruebas/capturas.sh        # todas las secciones
#   bash pruebas/capturas.sh 2      # solo la sección 2
#
# Requiere la API corriendo en http://localhost:3000 y la base recién
# importada desde bdDump.sql.
set -u

BASE="${BASE:-http://localhost:3000}"
SALIDA="${SALIDA:-/tmp/opencode/capturas-txt}"
PEDIDA="${1:-todas}"
mkdir -p "$SALIDA"

ARCHIVO=""
ULTIMO="$SALIDA/ultimo.json"

grupo() {
  local numero=$1 titulo=$2
  ARCHIVO="$SALIDA/seccion-$numero.txt"
  : > "$ARCHIVO"
  printf '\n'
  printf '%s\n' "== $titulo =="
  printf '\n'
  printf '%s\n' "== $titulo ==" >> "$ARCHIVO"
  printf '\n' >> "$ARCHIVO"
}

emitir() {
  printf '%s\n' "$*" | tee -a "$ARCHIVO"
}

ejecutar() {
  emitir "\$ $1"
  eval "$1" 2>&1 | tee -a "$ARCHIVO"
  emitir ""
}

# consulta RUTA [FILTRO] -> GET y salida formateada con jq.
consulta() {
  local ruta=$1 filtro="${2:-.}"
  local codigo

  emitir "\$ curl -s $BASE$ruta | jq -r '$filtro'"
  codigo=$(curl -s -o "$ULTIMO" -w '%{http_code}' "$BASE$ruta")
  emitir "HTTP $codigo"
  jq -r "$filtro" "$ULTIMO" | tee -a "$ARCHIVO"
}

# peticion METODO RUTA [JSON] [largo|corto]
# Muestra el comando con el cuerpo JSON y la respuesta real del API.
peticion() {
  local metodo=$1 ruta=$2 datos="${3:-}" modo="${4:-corto}"
  local codigo

  if [ -n "$datos" ]; then
    emitir "\$ curl -s -X $metodo $BASE$ruta \\"
    emitir "    -H \"Content-Type: application/json\" \\"
    emitir "    -d '$(printf '%s' "$datos" | jq -c .)'"
    codigo=$(curl -s -o "$ULTIMO" -w '%{http_code}' -X "$metodo" \
      -H 'Content-Type: application/json' -d "$datos" "$BASE$ruta")
  else
    emitir "\$ curl -s -X $metodo $BASE$ruta"
    codigo=$(curl -s -o "$ULTIMO" -w '%{http_code}' -X "$metodo" "$BASE$ruta")
  fi

  emitir "HTTP $codigo"

  if [ "$modo" = "corto" ]; then
    jq -c . "$ULTIMO" | tee -a "$ARCHIVO"
  else
    jq . "$ULTIMO" | tee -a "$ARCHIVO"
  fi
}

seccion_1() {
  grupo 1 "API en TypeScript: estado y catálogo de juegos"
  consulta "/" '{proyecto, recursos}'
  consulta "/api/games" '.[] | [.["id-game-car"], .Title, .Price, .Categoria] | @tsv'
  consulta "/api/games/buscar/nombre?q=forza" 'map(.Title)'
  consulta "/api/games/buscar/descripcion?q=mundo" 'map(.Title)'
}

seccion_2() {
  grupo 2 "CRUD del catálogo games con los datos en el body"
  local juego actualizado id

  juego='{"Title":"Juego de prueba","Desc":"Creado para comprobar el CRUD en TypeScript","Relace_date":"2026-10-25","Price":499,"Developer":"Equipo","Publisher":"Equipo","Rating":"E","Platform":"PC","Game_mode":"Individual","Categori-id":1,"tracks":[{"Track-name":"Circuito de prueba","Location":"Jalisco","Track-type":"Circuito","Length-km":5,"difficulty-level":"Media"}],"features":[{"Feature-name":"Modo foto","Feature-value":"Si"}]}'
  peticion POST "/api/games" "$juego"
  id=$(jq -r '.["id-game-car"]' "$ULTIMO")

  actualizado='{"Title":"Juego de prueba actualizado","Desc":"CRUD verificado","Relace_date":"2026-10-25","Price":599,"Developer":"Equipo","Publisher":"Equipo","Rating":"E","Platform":"PC","Game_mode":"Individual","Categori-id":1,"tracks":[{"Track-name":"Circuito nuevo A","Location":"Jalisco","Track-type":"Circuito","Length-km":4,"difficulty-level":"Facil"},{"Track-name":"Circuito nuevo B","Location":"Nayarit","Track-type":"Rally","Length-km":6,"difficulty-level":"Media"}],"features":[{"Feature-name":"HDR","Feature-value":"10 bits"}]}'
  peticion PUT "/api/games/$id" "$actualizado"

  consulta "/api/games/$id" '{Title, Price, Categoria, tracks: (.tracks | length), features: (.features | length)}'

  peticion DELETE "/api/games/$id"
  consulta "/api/games/todos" ".[] | select(.[\"id-game-car\"] == $id) | {Title, borrado: .[\"Deleted-at\"]}"

  peticion PATCH "/api/games/$id/restaurar"
  consulta "/api/games/todos" ".[] | select(.[\"id-game-car\"] == $id) | {Title, borrado: .[\"Deleted-at\"]}"
}

seccion_3() {
  grupo 3 "CRUD del catálogo categories con los datos en el body"
  local id

  peticion POST "/api/categories" '{"Name":"Categoria de prueba"}'
  id=$(jq -r '.["Categori-id"]' "$ULTIMO")

  peticion PUT "/api/categories/$id" '{"Name":"Categoria actualizada"}'
  consulta "/api/categories/$id" '{id: .["Categori-id"], Name}'

  peticion DELETE "/api/categories/$id"
  peticion PATCH "/api/categories/$id/restaurar"
  consulta "/api/categories/buscar/nombre?q=actualizada" 'map({id: .["Categori-id"], Name})'
}

seccion_4() {
  grupo 4 "CRUD de los catálogos tracks y features"
  local id_pista id_feature

  peticion POST "/api/tracks" '{"id-game-car":1,"Track-name":"Pista de prueba","Location":"Jalisco","Track-type":"Circuito","Length-km":4,"difficulty-level":"Facil"}'
  id_pista=$(jq -r '.["Tracks-id"]' "$ULTIMO")
  peticion PUT "/api/tracks/$id_pista" '{"id-game-car":1,"Track-name":"Pista actualizada","Location":"Nayarit","Track-type":"Rally","Length-km":5,"difficulty-level":"Media"}'
  peticion DELETE "/api/tracks/$id_pista"
  peticion PATCH "/api/tracks/$id_pista/restaurar"

  peticion POST "/api/features" '{"id-game-car":1,"Feature-name":"HDR","Feature-value":"10 bits"}'
  id_feature=$(jq -r '.["Features-id"]' "$ULTIMO")
  peticion PUT "/api/features/$id_feature" '{"id-game-car":1,"Feature-name":"HDR avanzado","Feature-value":"12 bits"}'
  peticion DELETE "/api/features/$id_feature"
  peticion PATCH "/api/features/$id_feature/restaurar"

  consulta "/api/tracks/buscar/nombre?q=actualizada" 'map(.["Track-name"])'
}

seccion_5() {
  grupo 5 "Vista estante y validaciones"
  consulta "/api/estante" '.[0] | {game_id, Title, Categoria, Desc_resumen}'
  ejecutar "curl -s -o /dev/null -w 'POST sin campos -> HTTP %{http_code}\n' -X POST $BASE/api/games -H 'Content-Type: application/json' -d '{}'"
  ejecutar "curl -s -o /dev/null -w 'GET juego inexistente -> HTTP %{http_code}\n' $BASE/api/games/9999"
  ejecutar "curl -s -o /dev/null -w 'GET ruta inexistente -> HTTP %{http_code}\n' $BASE/api/no-existe"
}

seccion_6() {
  grupo 6 "CRUD del catálogo cars y relación N:M games ↔ CAR"
  local id_auto

  peticion POST "/api/cars" '{"Car-name":"Auto de prueba","Manufacturer":"Equipo","Year":2026,"Car-class":"Concept"}'
  id_auto=$(jq -r '.["Car-id"]' "$ULTIMO")
  peticion GET "/api/cars/$id_auto"

  peticion POST "/api/games/1/cars" "{\"cars\":[{\"Car-id\":$id_auto,\"max-speed\":280,\"Rarity\":\"Rara\",\"Unlockable\":true}]}"
  consulta "/api/games/1" '{Title, tracks: (.tracks | length), features: (.features | length), cars: [.cars[] | .["Car-name"]]}'

  peticion DELETE "/api/games/1/cars/$id_auto"
  peticion DELETE "/api/cars/$id_auto"
  peticion PATCH "/api/cars/$id_auto/restaurar"
}

seccion_7() {
  grupo 7 "Módulos en TypeScript y TypeORM"
  ejecutar "npm run typecheck --silent && echo 'TypeScript compila sin errores'"
  ejecutar "find src -name '*.ts' | sort"
  ejecutar "jq '{typeorm: .dependencies.typeorm, typescript: .devDependencies.typescript}' package.json"
}

case "$PEDIDA" in
  todas) for n in 1 2 3 4 5 6 7; do "seccion_$n"; done ;;
  1|2|3|4|5|6|7) "seccion_$PEDIDA" ;;
  *) printf 'Sección no válida: %s\n' "$PEDIDA" >&2; exit 2 ;;
esac