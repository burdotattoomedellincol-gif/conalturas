CONALTURA INVENTARIO MVP - HTML, CSS, JS + SUPABASE

Este paquete contiene la aplicación y la configuración para los permisos acordados.

ARCHIVOS PRINCIPALES
- index.html, styles.css, app.js: aplicación web.
- supabase-config.js: URL y clave PUBLICABLE de Supabase. Nunca colocar service_role/secret key aquí.
- supabase/schema.sql: esquema base, funciones, políticas iniciales y bucket.
- supabase/configurar_dependencias.sql: migración de permisos por agrupación y asignaciones acordadas.
- supabase/demo_seed.sql: 18 artículos y 3 movimientos de demostración.
- data.js y archivo Excel: material de apoyo original.

ASIGNACIONES CONFIGURADAS
- Vendedor Norte: DEMO-N-SV.
- Vendedor Sur: DEMO-S-SV.
- Coordinador: todas las agrupaciones.
- Bodega: todas las agrupaciones.
- Administrador: acceso global.

PASOS PARA APLICAR EN SUPABASE
1. Confirma que las cinco cuentas estén creadas en Authentication > Users y que cada una tenga perfil en public.perfiles.
2. En SQL Editor ejecuta supabase/configurar_dependencias.sql COMPLETO. Este script crea la tabla de asignaciones, reemplaza políticas RLS amplias por políticas limitadas por agrupación y asigna los roles/coberturas indicados.
3. Revisa la tabla de resultados al final del script: Norte debe mostrar {DEMO-N-SV}; Sur {DEMO-S-SV}; coordinación y bodega no requieren filas porque tienen alcance global por rol.
4. Publica la carpeta en tu hosting y prueba cada usuario en una ventana privada/sesión separada.

PERMISOS
- Administrador: acceso global y administración de inventario/movimientos.
- Coordinador: acceso global operativo, edición y traslados.
- Bodega: acceso global operativo, edición y traslados.
- Vendedores: solo lectura de inventario, proyectos, ubicaciones e historial asociados a su agrupación.
- La interfaz oculta los módulos de edición/traslado a vendedores, pero la seguridad real está en RLS de PostgreSQL.

IMPORTANTE
- El archivo configurar_dependencias.sql usa los correos de demostración admin.conaltura@example.com, coord.inventario@example.com, bodega.conaltura@example.com, vendedor.norte@example.com y vendedor.sur@example.com. Si cambiaste los correos en Auth, reemplázalos antes de ejecutar el SQL.
- La asignación usa los IDs DEMO-N-SV y DEMO-S-SV. Verifica que existan en public.ubicaciones antes de ejecutar.
- Este MVP no implementa un formulario de reporte de novedades para vendedores; sus cuentas quedan en modo consulta.
- No se incluyen contraseñas. Nunca las subas a GitHub ni las pegues en el código.
- La publishable key puede estar en frontend; nunca publiques una service_role/secret key.

PUBLICACIÓN
1. Sube la carpeta a GitHub y conecta el repositorio a Vercel/hosting.
2. En Supabase Authentication > URL Configuration registra el dominio de producción y las URLs de redirección.
3. Prueba inicio/cierre de sesión y acceso con cada rol.
