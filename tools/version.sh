#!/bin/sh
# Pone una versión nueva a los archivos js/css para que los móviles carguen siempre lo último.
cd "$(dirname "$0")/.." && V=$(date +%Y%m%d%H%M) && for f in *.html; do sed -i -E "s#(src|href)=\"(js|css)/([^\"?]+)(\?v=[0-9]+)?\"#\1=\"\2/\3?v=$V\"#g" "$f"; done && echo "versión $V"
