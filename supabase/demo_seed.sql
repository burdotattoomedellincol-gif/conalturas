-- Dataset inventado y separado para demostración académica. Idempotente por códigos DEMO.
insert into public.proyectos(proyecto_id,nombre,etapa,origen_dato) values
('DEMO-P01','Conaltura Demo Norte','En venta','Demostración académica ficticia'),
('DEMO-P02','Conaltura Demo Sur','En lanzamiento','Demostración académica ficticia'),
('DEMO-BOD','Bodega Académica','Permanente','Demostración académica ficticia') on conflict(proyecto_id) do update set nombre=excluded.nombre,etapa=excluded.etapa,origen_dato=excluded.origen_dato;
insert into public.ubicaciones(agrupacion_id,proyecto_id,tipo,tipologia,estado,fecha_apertura,responsable_id,nombre) values
('DEMO-N-SV','DEMO-P01','Sala de ventas','Sala','Activa','2026-09-01','DEMO-COORD','Sala de ventas Norte'),
('DEMO-N-AM1','DEMO-P01','Apartamento modelo','Tipología 1','Activa','2026-09-01','DEMO-COORD','Apartamento modelo Norte 1'),
('DEMO-S-SV','DEMO-P02','Sala de ventas','Sala','En montaje','2026-11-01','DEMO-COORD','Sala de ventas Sur'),
('DEMO-BOD','DEMO-BOD','Bodega','General','Activa','2026-01-01','DEMO-BODEGA','Bodega académica') on conflict(agrupacion_id) do update set proyecto_id=excluded.proyecto_id,tipo=excluded.tipo,tipologia=excluded.tipologia,estado=excluded.estado,fecha_apertura=excluded.fecha_apertura,responsable_id=excluded.responsable_id,nombre=excluded.nombre;
insert into public.inventario(codigo,proyecto_id,agrupacion_id,espacio,elemento,categoria,cantidad,estado_fisico,estado_gestion,valor_unitario_cop,fecha_compra,proveedor,reparaciones,observaciones,responsable_id) values
('DEMO-0001','DEMO-P01','DEMO-N-AM1','SALA','Sofá modular gris','Mobiliario',1,'Bueno','Asignado',2450000,'2026-08-15','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0002','DEMO-P01','DEMO-N-AM1','SALA','Mesa de centro roble','Mobiliario',1,'Bueno','Asignado',680000,'2026-08-16','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0003','DEMO-P01','DEMO-N-AM1','COMEDOR','Comedor 4 puestos','Mobiliario',1,'Bueno','Asignado',1890000,'2026-08-18','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0004','DEMO-P01','DEMO-N-AM1','COCINA','Lámpara colgante negra','Iluminación',2,'Bueno','Asignado',215000,'2026-08-19','Luz Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0005','DEMO-P01','DEMO-N-AM1','SALA','Televisor 55 pulgadas','Electrodomésticos',1,'Bueno','Asignado',2199000,'2026-08-20','Tecnología Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0006','DEMO-P01','DEMO-N-SV','OFICINA','Portátil de asesoría','Tecnología',2,'Bueno','Asignado',2750000,'2026-08-21','Tecnología Demo',0,'Artículo ficticio para demostración','DEMO-COORD'),
('DEMO-0007','DEMO-P01','DEMO-N-SV','OFICINA','Impresora multifuncional','Tecnología',1,'Regular','Asignado',740000,'2026-08-22','Tecnología Demo',1,'Revisión de rodillo pendiente','DEMO-COORD'),
('DEMO-0008','DEMO-P01','DEMO-N-SV','RECEPCIÓN','Silla ergonómica','Mobiliario',3,'Bueno','Asignado',420000,'2026-08-23','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-COORD'),
('DEMO-0009','DEMO-P02','DEMO-S-SV','SALA','Mesa auxiliar blanca','Mobiliario',2,'Bueno','Asignado',330000,'2026-10-10','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0010','DEMO-P02','DEMO-S-SV','SALA','Lámpara de pie','Iluminación',1,'Bueno','Pendiente de llegada',390000,'2026-10-12','Luz Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0011','DEMO-P02','DEMO-S-SV','COCINA','Horno microondas','Electrodomésticos',1,'N/A','Pendiente de llegada',510000,'2026-10-14','Electro Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0012','DEMO-P02','DEMO-S-SV','COMEDOR','Juego de vajilla 12 piezas','Menaje',2,'Bueno','Asignado',185000,'2026-10-15','Hogar Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0013','DEMO-P02','DEMO-S-SV','BAÑO','Espejo decorativo redondo','Decoración',1,'Bueno','Asignado',265000,'2026-10-16','Decor Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0014','DEMO-BOD','DEMO-BOD','BODEGA','Cajas organizadoras','Almacenamiento',12,'Bueno','En bodega',45000,'2026-10-18','Suministros Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0015','DEMO-BOD','DEMO-BOD','BODEGA','Kit de herramientas','Herramientas',4,'Bueno','En bodega',175000,'2026-10-19','Suministros Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0016','DEMO-BOD','DEMO-BOD','BODEGA','Extensión eléctrica 10 m','Eléctricos',8,'Bueno','En bodega',68000,'2026-10-20','Suministros Demo',0,'Artículo ficticio para demostración','DEMO-BODEGA'),
('DEMO-0017','DEMO-P01','DEMO-N-SV','OFICINA','Tablet para registro','Tecnología',1,'Bueno','Asignado',980000,'2026-10-22','Tecnología Demo',0,'Artículo ficticio para demostración','DEMO-COORD'),
('DEMO-0018','DEMO-P01','DEMO-N-AM1','HABITACIÓN','Cama doble con cabecero','Mobiliario',1,'Bueno','Asignado',1680000,'2026-10-23','Muebles Demo SAS',0,'Artículo ficticio para demostración','DEMO-BODEGA') on conflict(codigo) do update set proyecto_id=excluded.proyecto_id,agrupacion_id=excluded.agrupacion_id,espacio=excluded.espacio,elemento=excluded.elemento,categoria=excluded.categoria,cantidad=excluded.cantidad,estado_fisico=excluded.estado_fisico,estado_gestion=excluded.estado_gestion,valor_unitario_cop=excluded.valor_unitario_cop,fecha_compra=excluded.fecha_compra,proveedor=excluded.proveedor,reparaciones=excluded.reparaciones,observaciones=excluded.observaciones,responsable_id=excluded.responsable_id;
insert into public.movimientos(mov_id,fecha,codigo,tipo,origen,destino,registra_responsable_id,motivo,notificado_a) values
('DEMO-MOV-001','2026-11-01','DEMO-0006','Asignación','DEMO-BOD','DEMO-N-SV','DEMO-COORD','Asignación inicial a sala de ventas','Vendedor demo'),
('DEMO-MOV-002','2026-11-03','DEMO-0007','Mantenimiento','DEMO-N-SV','DEMO-N-SV','DEMO-COORD','Revisión preventiva de impresora','Bodega demo'),
('DEMO-MOV-003','2026-11-05','DEMO-0014','Ingreso a bodega','DEMO-P02','DEMO-BOD','DEMO-BODEGA','Ingreso de artículos de organización','Coordinación demo') on conflict(mov_id) do update set fecha=excluded.fecha,codigo=excluded.codigo,tipo=excluded.tipo,origen=excluded.origen,destino=excluded.destino,registra_responsable_id=excluded.registra_responsable_id,motivo=excluded.motivo,notificado_a=excluded.notificado_a;
select (select count(*) from public.inventario where codigo like 'DEMO-%') as articulos_demo,(select count(*) from public.movimientos where mov_id like 'DEMO-%') as movimientos_demo;
