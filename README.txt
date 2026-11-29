CONALTURA INVENTARIO MVP - HTML, CSS, JS + SUPABASE

ESTADO ACTUAL
- Supabase ya contiene 158 artículos de la hoja Acta_Proyecto_A (Proyecto A).
- El número 108 del acta estaba vacío y se omitió.
- El acta no contiene códigos de inventario; se asignaron códigos EL-A-00001 a EL-A-00159 derivados del número de acta (EL-A-00108 no existe).
- El acta no contiene valores unitarios ni estados físicos/de gestión. Se dejan como NULL (desconocidos), nunca como $0 ni como estados inventados.
- La hoja Inventario del kit incluye valores y estados de referencia, pero LEEME indica que los datos fuera de Acta_Proyecto_A son ficticios; no se deben atribuir como valores reales de Conaltura.
- El resto de las hojas del Excel contiene datos ficticios según LEEME; no se importan como inventario real.

ARCHIVOS PRINCIPALES
- index.html, styles.css, app.js: aplicación web.
- supabase-config.js: URL y clave publicable Supabase. Nunca colocar service_role/secret key aquí.
- supabase/schema.sql: esquema base.
- supabase/configurar_dependencias.sql: RLS por agrupación y asignaciones de cuentas demo.
- supabase/importar_acta_proyecto_a.sql: carga reproducible del Acta Proyecto A.
- data.js: dataset de ejemplo desactivado; el frontend lee desde Supabase.
- El seed ficticio quedó desactivado para evitar que reemplace o mezcle el inventario real.

ASIGNACIONES DE ROLES
- Administrador, Coordinación y Bodega: alcance global operativo.
- Vendedor Norte y Vendedor Sur (cuentas demo): AGR-A-AM1, única agrupación real disponible en el acta.
- Si agregas proyectos/agrupaciones reales, actualiza sus asignaciones en public.perfil_ubicaciones y las reglas RLS.

SUPABASE
La base contiene los 158 artículos del acta. Los valores unitarios desconocidos se almacenan como NULL y el frontend muestra “Sin valor”/“Sin estado” en vez de falsear $0. Para instalar desde cero:
1. Ejecuta supabase/schema.sql.
2. Ejecuta supabase/importar_acta_proyecto_a.sql.
3. Ejecuta supabase/configurar_dependencias.sql después de crear las cuentas Auth.
4. En Authentication > URL Configuration registra el dominio de producción.
5. Prueba con cada rol.

PERMISOS
- Administrador: acceso global y administración.
- Coordinador: acceso global operativo, edición y traslados.
- Bodega: acceso global operativo, edición y traslados.
- Vendedores: consulta dentro de las agrupaciones asignadas.
- RLS en PostgreSQL es la barrera de seguridad; ocultar módulos en el navegador no sustituye RLS.

IMPORTANTE
- Los correos demo usados en el SQL: admin.conaltura@example.com, coord.inventario@example.com, bodega.conaltura@example.com, vendedor.norte@example.com y vendedor.sur@example.com.
- No guardar contraseñas en el repositorio. Si algún TXT de credenciales estuvo publicado, cambia esas contraseñas.
- La publishable key puede estar en frontend; nunca publiques service_role/secret key.
- Planner 5D se carga desde un enlace editable en la página y se guarda localmente en el navegador.

PUBLICACIÓN
1. Conecta el repositorio a Vercel/hosting.
2. Configura la URL de producción en Supabase Authentication.
3. Prueba inicio/cierre de sesión y cada rol.
