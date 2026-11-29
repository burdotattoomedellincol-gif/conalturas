CONALTURA INVENTARIO MVP - HTML, CSS, JS + SUPABASE

Este paquete contiene la aplicación y la configuración para los permisos acordados.

ARCHIVOS PRINCIPALES
- index.html, styles.css, app.js: aplicación web.
- supabase-config.js: URL y clave PUBLICABLE de Supabase. Nunca colocar service_role/secret key aquí.
- supabase/schema.sql: esquema base, funciones, políticas iniciales y bucket.
- supabase/configurar_dependencias.sql: políticas RLS por agrupación y asignaciones demo.
- supabase/demo_seed.sql: datos de demostración.
- data.js y archivo Excel: material de apoyo original.

ASIGNACIONES DEMO
- Vendedor Norte: DEMO-N-SV.
- Vendedor Sur: DEMO-S-SV.
- Coordinador y Bodega: alcance global operativo.
- Administrador: acceso global.

PASOS PARA SUPABASE
1. Confirma que las cuentas demo estén creadas en Authentication > Users.
2. En SQL Editor ejecuta supabase/configurar_dependencias.sql COMPLETO. Crea la tabla de asignaciones, reemplaza políticas RLS amplias y actualiza los perfiles demo.
3. Verifica al final del SQL: Norte debe mostrar {DEMO-N-SV}; Sur {DEMO-S-SV}.
4. Prueba cada rol en una sesión separada.

PERMISOS
- Administrador: acceso global y administración de inventario/movimientos.
- Coordinador: acceso global operativo, edición y traslados.
- Bodega: acceso global operativo, edición y traslados.
- Vendedores: consulta de inventario, proyectos, ubicaciones e historial dentro de su agrupación.
- La interfaz oculta módulos de edición/traslado a vendedores; la seguridad real está en RLS de PostgreSQL.

IMPORTANTE
- El SQL utiliza correos demo admin.conaltura@example.com, coord.inventario@example.com, bodega.conaltura@example.com, vendedor.norte@example.com y vendedor.sur@example.com. Si cambiaste correos, edítalos en el SQL.
- Confirma que DEMO-N-SV y DEMO-S-SV existan en public.ubicaciones.
- El MVP no implementa formulario de reporte de novedades para vendedores.
- No guardar contraseñas en el repositorio. Si un TXT de credenciales estuvo publicado, elimínalo del repositorio y cambia esas contraseñas.
- La publishable key puede estar en frontend; nunca publiques service_role/secret key.

PUBLICACIÓN
1. Conecta el repositorio a Vercel/hosting.
2. En Supabase Authentication > URL Configuration registra el dominio de producción y URLs de redirección.
3. Prueba inicio/cierre de sesión y cada rol.
