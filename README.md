# Mi golf

App para apuntar golpe a golpe, ver la hoja y las estadísticas (golpes ganados).

- `index.html`: la página.
- `css/estilos.css`: colores y diseño.
- `js/`: el código, por partes (`base`, `datos`, `sync`, `vistas-jugar`, `vistas-hoja`, `golpes-ganados`, `acciones`, `arranque`) y `store.js`, la conexión con Supabase.

Los datos se guardan en Supabase (tabla `migolf_docs`, privada para cada cuenta). Las fotos de las guías de campo están en el almacenamiento privado `guias`.

Para cambiar algo: edita el archivo en GitHub (lápiz ✏️) o sube la versión nueva, y en un par de minutos se publica solo.


## Ciclograma

`ciclograma/` es el registro de ciclos (reglas, tiras de LH, temperatura de muñeca). Usa la misma cuenta que Mi golf y guarda sus datos en `migolf_docs` (colección `ciclograma`, documentos `log` y `temps`), privados para cada cuenta. Dirección: https://norenalueje-dotcom.github.io/mi-golf/ciclograma/
