// Conaltura Inventario MVP conectado a Supabase (HTML + CSS + JavaScript).
// Este frontend usa solo la clave publicable/anon y exige sesión autenticada.
const CATEGORIAS = ["Mobiliario","Menaje","Electrodomésticos","Utilería","Plantas y materas","Decoración","Iluminación","Textiles","Material comercial","Tecnología"];
let dbClient, perfilActual=null, datos = {inventory:[],projects:[],groups:[],movements:[]};
const $ = id => document.getElementById(id);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
function dinero(valor){if(valor===null||valor===undefined||valor==="")return "Sin valor";return new Intl.NumberFormat("es-CO",{style:"currency",currency:"COP",maximumFractionDigits:0}).format(Number(valor)||0);}
function status(text){ if($('storageStatus')) $('storageStatus').textContent=text; }
function mostrarMensaje(texto){$('formMessage').textContent=texto;}
function authMessage(texto){$('authMessage').textContent=texto;}
function claseEstado(){return 'tag';}
async function cargarPerfil(){
  const {data,error}=await dbClient.from('perfiles').select('nombre,rol,responsable_id').eq('user_id',(await dbClient.auth.getUser()).data.user.id).single();
  if(error) throw error;
  if(!data || data.rol==='inactivo') throw new Error('Cuenta no habilitada para Inventario Conaltura');
  perfilActual=data;
  const rol=data.rol;if($('novedadesModule')){$('novedadesModule').hidden=false;$('novedadForm').hidden=rol!=='vendedor';}if($('adminResponsables'))$('adminResponsables').hidden=rol!=='administrador';
  $('profileStatus').textContent=`${data.nombre || 'Usuario'} · ${rol}`;
  const puedeGestionar=['administrador','coordinador','bodega'].includes(rol);
  $('itemModule').hidden=!puedeGestionar;
  $('transferModule').hidden=!puedeGestionar;
  $('exportCsvBtn').hidden=false;
  $('backupBtn').hidden=rol!=='administrador';
  document.querySelectorAll('.planner-container,.planner-demo').forEach(el=>el.hidden=rol==='bodega');
  if($('moveResponsible')) { $('moveResponsible').value=data.responsable_id||''; $('moveResponsible').readOnly=!!data.responsable_id; }
}
async function cargarDatos(){
  status('Consultando Supabase…');
  const [inv,proy,loc,mov] = await Promise.all([
    dbClient.from('inventario').select('*').order('codigo'),
    dbClient.from('proyectos').select('*').order('proyecto_id'),
    dbClient.from('ubicaciones').select('*').order('agrupacion_id'),
    dbClient.from('movimientos').select('*').order('fecha',{ascending:false}).limit(500)
  ]);
  const err=[inv,proy,loc,mov].find(r=>r.error);
  if(err) throw err.error;
  datos.inventory=inv.data.map(r=>({Codigo:r.codigo,Proyecto_ID:r.proyecto_id,Agrupacion_ID:r.agrupacion_id,Espacio:r.espacio,Elemento:r.elemento,Categoria:r.categoria,Cantidad:r.cantidad,Estado_fisico:r.estado_fisico,Estado_gestion:r.estado_gestion,Valor_unitario_COP:r.valor_unitario_cop==null?null:Number(r.valor_unitario_cop),Valor_total_COP:r.valor_total_cop==null?(r.valor_unitario_cop==null?null:Number(r.valor_unitario_cop)*Number(r.cantidad||0)):Number(r.valor_total_cop),Fecha_compra:r.fecha_compra,Proveedor:r.proveedor,Reparaciones:r.reparaciones,Foto_URL:r.foto_url,Observaciones:r.observaciones,Responsable_ID:r.responsable_id}));
  datos.projects=proy.data.map(r=>({Proyecto_ID:r.proyecto_id,Nombre:r.nombre,Etapa:r.etapa}));
  datos.groups=loc.data.map(r=>({Agrupacion_ID:r.agrupacion_id,Proyecto_ID:r.proyecto_id,Tipo:r.tipo,Tipologia:r.tipologia,Estado:r.estado,Responsable_ID:r.responsable_id}));
  datos.movements=mov.data.map(r=>({Mov_ID:r.mov_id,Fecha:r.fecha,Codigo:r.codigo,Tipo:r.tipo,Origen:r.origen,Destino:r.destino,'Registra (Responsable_ID)':r.registra_responsable_id,Motivo:r.motivo,Notificado_a:r.notificado_a}));
  status('Conectado · datos en Supabase');
}
function cargarSelectores(){
  $('categoria').innerHTML=CATEGORIAS.map(c=>`<option>${escapeHTML(c)}</option>`).join('');
  $('proyecto').innerHTML=datos.projects.map(p=>`<option value="${escapeHTML(p.Proyecto_ID)}">${escapeHTML(p.Proyecto_ID)} - ${escapeHTML(p.Nombre)}</option>`).join('');
  $('filterProject').innerHTML='<option value="">Todos los proyectos</option>'+datos.projects.map(p=>`<option value="${escapeHTML(p.Proyecto_ID)}">${escapeHTML(p.Proyecto_ID)}</option>`).join('');
  const opts=datos.groups.map(g=>`<option value="${escapeHTML(g.Agrupacion_ID)}">${escapeHTML(g.Agrupacion_ID)}</option>`).join('');
  $('agrupacion').innerHTML=opts;$('moveDestination').innerHTML=opts;
}
function actualizarResumen(){let unidades=0,valor=0,bodega=0,conValor=0;datos.inventory.forEach(i=>{unidades+=Number(i.Cantidad)||0;if(i.Valor_total_COP!=null){valor+=Number(i.Valor_total_COP)||0;conValor++;}if(i.Estado_gestion==='En bodega'||i.Agrupacion_ID==='AGR-BOD')bodega++;});$('totalItems').textContent=datos.inventory.length;$('totalUnits').textContent=unidades;$('totalValue').textContent=conValor===datos.inventory.length?dinero(valor):(conValor?`Valor parcial (${conValor}/${datos.inventory.length}) · ${dinero(valor)}`:`Sin valores registrados (${datos.inventory.length} pendientes)`);$('warehouseCount').textContent=bodega;}
function mostrarInventario(){
 const texto=$('searchInput').value.toLowerCase(),proyecto=$('filterProject').value,estado=$('filterStatus').value;
 const lista=datos.inventory.filter(i=>(String(i.Codigo).toLowerCase().includes(texto)||String(i.Elemento).toLowerCase().includes(texto)||String(i.Agrupacion_ID).toLowerCase().includes(texto))&&(!proyecto||i.Proyecto_ID===proyecto)&&(!estado||i.Estado_gestion===estado));
 const tbody=$('inventoryBody');tbody.innerHTML='';
 if(!lista.length)tbody.innerHTML='<tr><td colspan="9" class="empty">No se encontraron artículos.</td></tr>';
 lista.forEach(i=>{const tr=document.createElement('tr');const acciones=perfilActual&&['administrador','coordinador','bodega'].includes(perfilActual.rol)?`<button class="action" data-edit="${escapeHTML(i.Codigo)}">Editar</button> <button class="action" data-state="${escapeHTML(i.Codigo)}">Estado</button>`:perfilActual?.rol==='vendedor'?`<button class="action" data-state="${escapeHTML(i.Codigo)}">Estado físico</button> <button class="action" data-novedad="${escapeHTML(i.Codigo)}">Reportar novedad</button>`:'Solo consulta';tr.innerHTML=`<td>${escapeHTML(i.Codigo)}</td><td>${fotoMini(i)}${escapeHTML(i.Elemento)}</td><td>${escapeHTML(i.Proyecto_ID)}</td><td>${escapeHTML(i.Agrupacion_ID)}</td><td><span class="${claseEstado()}">${escapeHTML(i.Estado_fisico||'Sin estado')}</span></td><td><span class="${claseEstado()}">${escapeHTML(i.Estado_gestion||'Sin estado')}</span></td><td>${escapeHTML(i.Cantidad)}</td><td>${dinero(i.Valor_total_COP)}</td><td>${acciones}</td>`;tbody.appendChild(tr);});
 hidratarFotos(tbody);vincularNovedades(tbody);tbody.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>editarArticulo(b.dataset.edit)));
 tbody.querySelectorAll('[data-state]').forEach(b=>b.addEventListener('click',()=>cambiarEstado(b.dataset.state)));
 $('resultsCount').textContent=`Mostrando ${lista.length} de ${datos.inventory.length} registros.`;
}
async function guardarArticulo(event){event.preventDefault();const edit=$('editCode').value,codigo=$('codigo').value.trim().toUpperCase();
 const row={codigo,proyecto_id:$('proyecto').value,agrupacion_id:$('agrupacion').value,espacio:$('espacio').value.trim(),elemento:$('elemento').value.trim(),categoria:$('categoria').value,cantidad:Number($('cantidad').value),estado_fisico:$('estadoFisico').value||null,estado_gestion:$('estadoGestion').value||null,valor_unitario_cop:$('valor').value.trim()===''?null:Number($('valor').value),fecha_compra:new Date().toISOString().slice(0,10),foto_url:$('foto').value.trim()||null,observaciones:$('observaciones').value,responsable_id:$('responsable').value.trim()||null};
 if(!row.elemento||!codigo){mostrarMensaje('Completa el código y el nombre del elemento.');return;}if(row.cantidad<0||row.valor_unitario_cop<0){mostrarMensaje('Cantidad y valor no pueden ser negativos.');return;}
 status('Guardando artículo…');let res;
 const btn=$('saveBtn');if(btn.disabled)return;btn.disabled=true;
 try{
 const file=$('fotoArchivo')?.files[0]||$('fotoCamara')?.files[0];
 if(file){const ext=validarFoto(file);const {data:{user}}=await dbClient.auth.getUser();if(!user)throw Error('Inicia sesión');const path=user.id+'/'+crypto.randomUUID()+'.'+ext;const {error}=await dbClient.storage.from('fotos-inventario').upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;row.foto_url='storage:'+path;}
 else if(!row.foto_url && edit && !$('quitarFoto')?.checked){row.foto_url=datos.inventory.find(i=>i.Codigo===edit)?.Foto_URL||null;}

 const anterior=edit?datos.inventory.find(i=>i.Codigo===edit):null;
 if(edit){delete row.codigo;res=await dbClient.from('inventario').update(row).eq('codigo',edit).select('codigo');}else{res=await dbClient.from('inventario').insert(row).select('codigo');}
 if(res.error||!res.data?.length){status('Error al guardar');mostrarMensaje(res.error?.message||'No se confirmó el registro');return;}
 alertaWhatsApp(edit?'Modificación de artículo':'Nuevo artículo',{Código:codigo,Artículo:row.elemento,Proyecto:row.proyecto_id,Ubicación:row.agrupacion_id,Espacio:row.espacio,Cantidad:row.cantidad,'Estado físico anterior':anterior?.Estado_fisico,'Estado físico':row.estado_fisico,'Gestión anterior':anterior?.Estado_gestion,Gestión:row.estado_gestion,'Valor unitario COP':row.valor_unitario_cop,Observaciones:row.observaciones,Registra:perfilActual?.responsable_id||perfilActual?.rol});
 await cargarDatos();cargarSelectores();actualizarPantalla();limpiarFormulario();mostrarMensaje(edit?'Artículo actualizado en Supabase.':'Artículo creado en Supabase.');
 }catch(e){mostrarMensaje(e.message);status('Error al guardar');}finally{btn.disabled=false;}
}
function editarArticulo(codigo){const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i)return;$('editCode').value=i.Codigo;$('codigo').value=i.Codigo;$('codigo').readOnly=true;$('elemento').value=i.Elemento||'';$('categoria').value=i.Categoria||CATEGORIAS[0];$('proyecto').value=i.Proyecto_ID||'';$('agrupacion').value=i.Agrupacion_ID||'';$('espacio').value=i.Espacio||'';$('cantidad').value=i.Cantidad??1;$('estadoFisico').value=i.Estado_fisico||'';$('estadoGestion').value=i.Estado_gestion||'';$('valor').value=i.Valor_unitario_COP??'';$('responsable').value=i.Responsable_ID||'';$('foto').value=i.Foto_URL?.startsWith('storage:')?'':i.Foto_URL||'';if($('fotoArchivo')){$('fotoArchivo').value='';$('fotoCamara').value='';$('quitarFoto').checked=false;vistaFoto(i.Foto_URL);}$('observaciones').value=i.Observaciones||'';$('saveBtn').textContent='Actualizar artículo';const modulo=$('itemModule');if(modulo&&!modulo.hidden){const toggle=modulo.querySelector('.module-toggle'),body=modulo.querySelector('.module-body');if(toggle&&body){toggle.setAttribute('aria-expanded','true');body.hidden=false;}requestAnimationFrame(()=>{modulo.scrollIntoView({behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});});}}
async function cambiarEstado(codigo){if(perfilActual?.rol==='vendedor'){const op=prompt('Estado físico: 1 Bueno, 2 Regular, 3 Dañado, 4 N/A');if(op===null)return;const estado={'1':'Bueno','2':'Regular','3':'Dañado','4':'N/A'}[op];if(!estado){alert('Opción no válida');return;}const {error}=await dbClient.rpc('actualizar_estado_responsable',{p_codigo:codigo,p_estado:estado});if(error){alert(error.message);return;}const articulo=datos.inventory.find(x=>x.Codigo===codigo);alertaWhatsApp('Cambio de estado físico',{Código:codigo,Artículo:articulo?.Elemento,Proyecto:articulo?.Proyecto_ID,Anterior:articulo?.Estado_fisico,Nuevo:estado,Registra:perfilActual?.responsable_id||perfilActual?.rol});await cargarDatos();actualizarPantalla();return;}const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i)return;const op=prompt('Nuevo estado de gestión:\n1 Asignado\n2 En bodega\n3 En tránsito\n4 En reparación\n5 En lista de saldos\n6 De baja','1');if(op===null)return;const map={'1':'Asignado','2':'En bodega','3':'En tránsito','4':'En reparación','5':'En lista de saldos','6':'De baja'};if(!map[op]){alert('Opción no válida.');return;}const patch={estado_gestion:map[op]};if(op==='2')patch.agrupacion_id='AGR-BOD';const {error,data:confirmado}=await dbClient.from('inventario').update(patch).eq('codigo',codigo).select('codigo');if(error||!confirmado?.length){alert(error?.message||'No se confirmó el cambio');return;}alertaWhatsApp('Cambio de estado de gestión',{Código:codigo,Artículo:i.Elemento,Proyecto:i.Proyecto_ID,Anterior:i.Estado_gestion,Nuevo:patch.estado_gestion,Ubicación:patch.agrupacion_id||i.Agrupacion_ID,Registra:perfilActual?.responsable_id||perfilActual?.rol});await cargarDatos();actualizarPantalla();}
function limpiarFormulario(){$('itemForm').reset();vistaFoto(null);$('editCode').value='';$('codigo').readOnly=false;$('cantidad').value=1;$('valor').value='';$('saveBtn').textContent='Guardar artículo';}
async function registrarTraslado(event){event.preventDefault();const codigo=$('moveCode').value.trim().toUpperCase(),destino=$('moveDestination').value,responsable=perfilActual?.responsable_id||$('moveResponsible').value.trim(),motivo=$('moveReason').value.trim();const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i){alert('No existe ese código.');return;}if(i.Estado_gestion==='De baja'){alert('El artículo está dado de baja.');return;}if(i.Estado_gestion==='En tránsito'){alert('El artículo ya figura en tránsito.');return;}if(i.Agrupacion_ID===destino){alert('El artículo ya está en esa ubicación.');return;}status('Registrando traslado…');const {data,error}=await dbClient.rpc('registrar_traslado',{p_codigo:codigo,p_destino:destino,p_responsable:responsable,p_motivo:motivo});if(error){status('Error de traslado');alert(error.message);return;}alertaWhatsApp('Movimiento de inventario',{Código:codigo,Artículo:i.Elemento,Proyecto:i.Proyecto_ID,Origen:i.Agrupacion_ID,Destino:destino,Motivo:motivo,Registra:responsable,Movimiento:data});await cargarDatos();actualizarPantalla();$('moveForm').reset();alert(`Traslado ${data} registrado en Supabase.`);}
function mostrarMovimientos(){const tbody=$('movementBody');tbody.innerHTML='';datos.movements.slice(0,100).forEach(m=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${escapeHTML(m.Mov_ID)}</td><td>${escapeHTML(m.Fecha)}</td><td>${escapeHTML(m.Codigo)}</td><td>${escapeHTML(m.Tipo)}</td><td>${escapeHTML(m.Origen)}</td><td>${escapeHTML(m.Destino)}</td><td>${escapeHTML(m['Registra (Responsable_ID)'])}</td><td>${escapeHTML(m.Motivo)}</td>`;tbody.appendChild(tr);});}
function exportarCSV(){const cols=['Codigo','Proyecto_ID','Agrupacion_ID','Espacio','Elemento','Categoria','Cantidad','Estado_fisico','Estado_gestion','Valor_unitario_COP','Valor_total_COP','Fecha_compra','Proveedor','Reparaciones','Foto_URL','Observaciones'];const rows=datos.inventory.map(i=>cols.map(c=>'"'+String(i[c]??'').replace(/"/g,'""')+'"').join(';'));const blob=new Blob(['\uFEFF'+cols.join(';')+'\n'+rows.join('\n')],{type:'text/csv;charset=utf-8;'});descargarBlob(blob,'inventario_conaltura.csv');}
function descargarRespaldo(){descargarBlob(new Blob([JSON.stringify(datos,null,2)],{type:'application/json'}),'respaldo_conaltura.json');}
function descargarBlob(blob,nombre){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=nombre;a.click();URL.revokeObjectURL(url);}
function actualizarPantalla(){opcionesNovedad();cargarNovedades().catch(()=>{});actualizarResumen();mostrarInventario();mostrarMovimientos();mostrarInventarioPlanner();mostrarSalaA();if(perfilActual?.rol==='administrador')cargarAdminResponsables().catch(e=>{$('adminMensaje').textContent=e.message;});}
async function entrar(email,password){const {error}=await dbClient.auth.signInWithPassword({email,password});if(error)throw error;}
async function cargarSesion(session){
 if(!session){perfilActual=null;$('authPanel').hidden=false;$('appShell').hidden=true;$('profileStatus').textContent='Sin sesión';return;}
 $('appShell').hidden=true;
 try{await cargarPerfil();await cargarDatos();cargarSelectores();actualizarPantalla();$('authPanel').hidden=true;$('appShell').hidden=false;}
 catch(err){status('Error de conexión');$('authPanel').hidden=false;$('appShell').hidden=true;authMessage('No se pudo cargar tu perfil o tus datos: '+err.message);await dbClient.auth.signOut();}
}
async function iniciar(){
 if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY||window.SUPABASE_URL.includes('TU-PROYECTO')||window.SUPABASE_ANON_KEY.includes('TU_CLAVE')){status('Configura Supabase');authMessage('Primero configura supabase-config.js con la URL y la clave pública de tu proyecto.');return;}
 dbClient=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 $('loginForm').addEventListener('submit',async e=>{e.preventDefault();authMessage('Iniciando sesión…');const btn=$('loginForm').querySelector('button[type="submit"]');btn.disabled=true;try{await entrar($('loginEmail').value.trim(),$('loginPassword').value);authMessage('');}catch(err){authMessage('No se pudo iniciar sesión: '+err.message);}finally{btn.disabled=false;}});
 $('logoutBtn').addEventListener('click',async()=>{await dbClient.auth.signOut();});
 $('itemForm').addEventListener('submit',guardarArticulo);$('clearBtn').addEventListener('click',limpiarFormulario);$('moveForm').addEventListener('submit',registrarTraslado);
 $('exportCsvBtn').addEventListener('click',exportarCSV);$('backupBtn').addEventListener('click',descargarRespaldo);$('searchInput').addEventListener('input',mostrarInventario);$('filterProject').addEventListener('change',mostrarInventario);$('filterStatus').addEventListener('change',mostrarInventario);$('resetFilters').addEventListener('click',()=>{$('searchInput').value='';$('filterProject').value='';$('filterStatus').value='';mostrarInventario();});
 $('authPanel').hidden=false;$('appShell').hidden=true;
 dbClient.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='TOKEN_REFRESHED'){setTimeout(()=>cargarSesion(session),0);}});
 const {data:{session}}=await dbClient.auth.getSession();await cargarSesion(session);
}
document.addEventListener('DOMContentLoaded',iniciar);








// CARGAR Y CAMBIAR MODELO PLANNER 5D

function cargarPlanner() {
  const enlace = document.getElementById("plannerLink").value.trim();

  try {
    const url = new URL(enlace);

    if (url.protocol !== "https:" || !(url.hostname === "planner5d.com" || url.hostname.endsWith(".planner5d.com"))) {
      alert("Pega un enlace válido de Planner 5D.");
      return;
    }

    document.getElementById("plannerFrame").src = enlace;

    localStorage.setItem("planner5d_enlace", enlace);

    alert("Modelo 3D actualizado correctamente.");
  } catch {
    alert("El enlace ingresado no es válido.");
  }
}

// Recuperar el último enlace guardado
document.addEventListener("DOMContentLoaded", function () {
  const enlaceGuardado = localStorage.getItem("planner5d_enlace");

  if (enlaceGuardado) {
    document.getElementById("plannerLink").value = enlaceGuardado;
    document.getElementById("plannerFrame").src = enlaceGuardado;
  }
});

function mostrarInventarioPlanner(){
 const selector=$('plannerInventoryProject'), resumen=$('plannerInventorySummary'), lista=$('plannerInventoryList');
 if(!selector||!resumen||!lista)return;
 const anterior=selector.value;
 const proyectos=['PRY-A','PRY-B','PRY-C','PRY-D'].filter(id=>datos.projects.some(p=>p.Proyecto_ID===id));
 selector.innerHTML=proyectos.map(id=>'<option value="'+id+'">Proyecto '+id.slice(-1)+'</option>').join('');
 if(proyectos.includes(anterior))selector.value=anterior;
 const filas=datos.inventory.filter(i=>i.Proyecto_ID===selector.value);
 const tipos=[['demo-good','Bueno'],['demo-fair','Regular'],['demo-warn','En reparación'],['demo-bad','Dañado'],['demo-na','N/A o sin definir']];
 const tipo=i=>i.Estado_gestion==='En reparación'?2:i.Estado_fisico==='Dañado'?3:i.Estado_fisico==='Regular'?1:i.Estado_fisico==='Bueno'?0:4;
 const conteos=[0,0,0,0,0];filas.forEach(i=>conteos[tipo(i)]++);
 resumen.innerHTML=tipos.map(([clase,nombre],n)=>'<div class="'+clase+'"><strong>'+conteos[n]+'</strong><span>'+nombre+'</span></div>').join('');
 lista.innerHTML=filas.map(i=>{const [clase,nombre]=tipos[tipo(i)];return '<article class="demo-item" role="listitem">'+fotoMini(i)+'<div><strong>'+escapeHTML(i.Elemento)+'</strong><small>'+escapeHTML(i.Codigo)+' · '+escapeHTML(i.Agrupacion_ID)+' · '+escapeHTML(i.Espacio||'Sin espacio')+' · '+escapeHTML(i.Cantidad)+' unidades</small><small>Gestión: '+escapeHTML(i.Estado_gestion||'Sin definir')+'</small></div><span class="demo-state '+clase+'">'+escapeHTML(tipo(i)===4?(i.Estado_fisico||'Sin definir'):nombre)+'</span>'+ (perfilActual?.rol==='vendedor'?'<button class="action" data-novedad="'+escapeHTML(i.Codigo)+'">Reportar novedad</button>':'')+'</article>';}).join('')||'<p class="hint">No hay elementos autorizados para este proyecto.</p>';hidratarFotos(lista);vincularNovedades(lista);
}
document.addEventListener('DOMContentLoaded',()=>{ $('plannerInventoryProject')?.addEventListener('change',mostrarInventarioPlanner); });

function validarFoto(f){const tipos={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};if(!tipos[f.type]||f.size>5242880||!f.size)throw Error('Selecciona JPG, PNG o WebP de máximo 5 MB.');return tipos[f.type];}
function fotoMini(i){return i.Foto_URL?'<img class="foto-mini" data-foto="'+escapeHTML(i.Foto_URL)+'" alt="Foto del artículo" loading="lazy" hidden>':'';}
async function resolverFoto(ref){if(!ref)return null;if(ref.startsWith('storage:')){const {data,error}=await dbClient.storage.from('fotos-inventario').createSignedUrl(ref.slice(8),3600);return error?null:data.signedUrl;}try{const u=new URL(ref);return u.protocol==='https:'||u.protocol==='http:'?u.href:null;}catch{return null;}}
async function hidratarFotos(root){for(const img of root.querySelectorAll('img[data-foto]')){resolverFoto(img.dataset.foto).then(url=>{if(url&&img.isConnected){img.onerror=()=>img.hidden=true;img.src=url;img.hidden=false;}}).catch(()=>{});}}
let previewBlob=null,previewVersion=0;
async function vistaFoto(ref,file){const img=$('fotoPreview');if(!img)return;const version=++previewVersion;if(previewBlob){URL.revokeObjectURL(previewBlob);previewBlob=null;}img.hidden=true;img.removeAttribute('src');let url;if(file){previewBlob=URL.createObjectURL(file);url=previewBlob;}else{url=await resolverFoto(ref);}if(version!==previewVersion)return;if(url){img.onerror=()=>img.hidden=true;img.src=url;img.hidden=false;}}
document.addEventListener('DOMContentLoaded',()=>{for(const id of ['fotoArchivo','fotoCamara']){$(id)?.addEventListener('change',()=>{const f=$(id).files[0];if(!f)return;try{validarFoto(f);$(id==='fotoArchivo'?'fotoCamara':'fotoArchivo').value='';$('quitarFoto').checked=false;vistaFoto(null,f);}catch(e){$(id).value='';alert(e.message);}});}$('foto')?.addEventListener('change',()=>{if($('fotoArchivo')){$('fotoArchivo').value='';$('fotoCamara').value='';$('quitarFoto').checked=false;vistaFoto($('foto').value);}});$('quitarFoto')?.addEventListener('change',()=>{if($('quitarFoto').checked){$('fotoArchivo').value='';$('fotoCamara').value='';$('foto').value='';vistaFoto(null);}});});

let adminEmpleados=[],adminAsignaciones=[],adminSeleccion=new Set();
async function cargarAdminResponsables(){
 if(perfilActual?.rol!=='administrador'||!$('adminEmpleado'))return;
 const [p,a,h]=await Promise.all([dbClient.from('perfiles').select('user_id,nombre,rol,responsable_id').not('responsable_id','is',null).neq('rol','administrador').order('responsable_id'),dbClient.from('perfil_ubicaciones').select('user_id,agrupacion_id'),dbClient.from('historial_responsabilidades').select('*').order('fecha',{ascending:false}).limit(30)]);
 for(const r of [p,a,h])if(r.error)throw r.error;
 adminEmpleados=p.data;adminAsignaciones=a.data;const sel=$('adminEmpleado'),prev=sel.value;
 sel.innerHTML=adminEmpleados.map(e=>'<option value="'+escapeHTML(e.user_id)+'">'+escapeHTML(e.responsable_id+' · '+e.nombre)+'</option>').join('');
 if(adminEmpleados.some(e=>e.user_id===prev))sel.value=prev;
 $('adminDistribucion').innerHTML=adminEmpleados.map(e=>'<p><strong>'+escapeHTML(e.responsable_id+' · '+e.nombre)+'</strong> — '+escapeHTML(e.rol)+' · '+escapeHTML(adminAsignaciones.filter(a=>a.user_id===e.user_id).map(a=>a.agrupacion_id).join(', ')||'Sin espacios')+'</p>').join('');
 $('adminHistorial').innerHTML=h.data.map(x=>'<p>'+escapeHTML(new Date(x.fecha).toLocaleString('es-CO'))+' · '+escapeHTML(adminEmpleados.find(e=>e.user_id===x.empleado)?.responsable_id||x.empleado)+' · '+escapeHTML(x.rol_anterior+' → '+x.rol_nuevo)+' · '+escapeHTML((x.espacios_anteriores||[]).join(', ')+' → '+(x.espacios_nuevos||[]).join(', '))+'</p>').join('')||'<p class="hint">Sin reasignaciones registradas.</p>';
 adminCargarEmpleado();
}
function adminCargarEmpleado(){const e=adminEmpleados.find(e=>e.user_id===$('adminEmpleado').value);if(!e)return;$('adminRol').value=e.rol;adminSeleccion=new Set(adminAsignaciones.filter(a=>a.user_id===e.user_id).map(a=>a.agrupacion_id));$('adminProyecto').value='';adminMostrarEspacios();}
function adminMostrarEspacios(){const vendedor=$('adminRol').value==='vendedor';$('adminProyecto').disabled=!vendedor;const box=$('adminEspacios');box.replaceChildren();if(!vendedor){box.textContent='Los permisos se asignan automáticamente según el rol.';return;}const p=$('adminProyecto').value;for(const g of datos.groups.filter(g=>['PRY-A','PRY-B','PRY-C','PRY-D'].includes(g.Proyecto_ID)&&(!p||g.Proyecto_ID===p))){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.style.width='auto';input.checked=adminSeleccion.has(g.Agrupacion_ID);input.addEventListener('change',()=>{if(input.checked)adminSeleccion.add(g.Agrupacion_ID);else adminSeleccion.delete(g.Agrupacion_ID);});label.style.display='block';label.append(input,document.createTextNode(' '+g.Agrupacion_ID+' · '+(g.Tipo||'')));box.append(label);}}
document.addEventListener('DOMContentLoaded',()=>{if(!$('responsablesForm'))return;$('adminEmpleado').addEventListener('change',adminCargarEmpleado);$('adminRol').addEventListener('change',adminMostrarEspacios);$('adminProyecto').addEventListener('change',()=>{const p=$('adminProyecto').value;if(p)adminSeleccion=new Set(datos.groups.filter(g=>g.Proyecto_ID===p).map(g=>g.Agrupacion_ID));adminMostrarEspacios();});$('responsablesForm').addEventListener('submit',async e=>{e.preventDefault();if(perfilActual?.rol!=='administrador')return;const b=$('adminGuardar'),m=$('adminMensaje');if(b.disabled)return;const rol=$('adminRol').value,espacios=[...adminSeleccion];if(rol==='vendedor'&&!espacios.length){m.textContent='Selecciona al menos un espacio.';return;}if(!confirm('¿Guardar el nuevo rol y reemplazar las asignaciones anteriores?'))return;b.disabled=true;try{const {error}=await dbClient.rpc('reasignar_empleado',{p_usuario:$('adminEmpleado').value,p_rol:rol,p_espacios:espacios});if(error)throw error;await cargarAdminResponsables();m.textContent='Asignación guardada correctamente.';}catch(err){m.textContent=err.message;}finally{b.disabled=false;}});});

function vincularNovedades(root){root.querySelectorAll('[data-novedad]').forEach(b=>b.onclick=()=>{const m=$('novedadesModule');if(!m||perfilActual?.rol!=='vendedor')return;opcionesNovedad();$('novedadCodigo').value=b.dataset.novedad;const t=m.querySelector('.module-toggle'),body=m.querySelector('.module-body');if(t&&body){t.setAttribute('aria-expanded','true');body.hidden=false;}m.scrollIntoView({behavior:'smooth',block:'start'});});}
function opcionesNovedad(){const s=$('novedadCodigo');if(!s)return;const prev=s.value;s.innerHTML=datos.inventory.map(i=>'<option value="'+escapeHTML(i.Codigo)+'">'+escapeHTML(i.Codigo+' · '+i.Elemento)+'</option>').join('');if(datos.inventory.some(i=>i.Codigo===prev))s.value=prev;}
async function cargarNovedades(){if(!perfilActual||!$('novedadesLista')||!dbClient)return;const {data,error}=await dbClient.from('solicitudes_novedades').select('*').order('fecha',{ascending:false}).limit(200);if(error)throw error;const pendientes=data.filter(n=>['Pendiente','En revisión'].includes(n.estado)).length;$('novedadesConteo').textContent=pendientes+' solicitudes abiertas';const m=$('novedadesModule'),title=m.querySelector('.module-toggle span span:last-child');if(title)title.textContent='Solicitudes y notificaciones ('+pendientes+')';const root=$('novedadesLista');root.innerHTML=data.map(n=>'<article class="demo-item" style="margin:8px 0;flex-wrap:wrap"><div><strong>'+escapeHTML(n.tipo+' · '+n.elemento)+'</strong><small>'+escapeHTML(n.codigo+' · '+n.agrupacion_id+' · '+n.responsable+' · '+new Date(n.fecha).toLocaleString('es-CO'))+'</small><p>'+escapeHTML(n.descripcion)+'</p><strong>'+escapeHTML(n.estado)+'</strong><p>'+escapeHTML(n.respuesta||'')+'</p>'+(n.foto_path?'<button type="button" class="action" data-foto-novedad="'+n.id+'">Ver evidencia fotográfica</button>':'')+'</div>'+ (n.destinatarios.includes(perfilActual.rol)&&['Pendiente','En revisión'].includes(n.estado)?'<button class="action" data-atender="'+n.id+'">Atender solicitud</button>':'')+'</article>').join('')||'<p class="hint">No hay solicitudes.</p>';root.querySelectorAll('[data-foto-novedad]').forEach(b=>b.onclick=async()=>{const n=data.find(x=>String(x.id)===b.dataset.fotoNovedad);if(!n?.foto_path)return;const w=window.open('about:blank','_blank');if(w)w.opener=null;const {data:foto,error}=await dbClient.storage.from('fotos-novedades').createSignedUrl(n.foto_path,120);if(error||!foto?.signedUrl){w?.close();alert('No se pudo abrir la evidencia.');return;}if(w)w.location.href=foto.signedUrl;else{const a=document.createElement('a');a.href=foto.signedUrl;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Abrir fotografía';b.after(a);}});root.querySelectorAll('[data-atender]').forEach(b=>b.onclick=async()=>{const op=prompt('1 En revisión, 2 Resuelta, 3 Rechazada');const estado={'1':'En revisión','2':'Resuelta','3':'Rechazada'}[op];if(!estado)return;const respuesta=prompt('Escribe la respuesta al vendedor:');if(!respuesta?.trim())return;const {error}=await dbClient.rpc('atender_novedad',{p_id:Number(b.dataset.atender),p_estado:estado,p_respuesta:respuesta});if(error)alert(error.message);else await cargarNovedades();});}
document.addEventListener('DOMContentLoaded',()=>{const f=$('novedadForm');if(!f)return;const evidencia=document.createElement('div');evidencia.className='wide';evidencia.style.cssText='border-top:1px solid #8883;padding-top:10px';evidencia.innerHTML='<details><summary style="cursor:pointer;font-size:.9rem">Adjuntar evidencia fotográfica (opcional)</summary><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:8px"><label>Galería<input id="novedadFoto" type="file" accept="image/jpeg,image/png,image/webp"></label><label>Cámara<input id="novedadCamara" type="file" accept="image/jpeg,image/png,image/webp" capture="environment"></label></div><small class="hint">JPG, PNG o WebP · Máximo 5 MB</small><img id="novedadPreview" alt="Vista previa" hidden style="display:block;max-width:140px;max-height:100px;object-fit:contain;border-radius:6px;margin-top:8px"/><button type="button" id="novedadQuitar" class="action" hidden>Quitar foto</button></details>';f.insertBefore(evidencia,f.querySelector('button[type=submit]'));let foto=null,previewURL=null;const limpiarFoto=()=>{foto=null;for(const id of ['novedadFoto','novedadCamara'])$(id).value='';if(previewURL)URL.revokeObjectURL(previewURL);previewURL=null;$('novedadPreview').removeAttribute('src');$('novedadPreview').style.display='none';$('novedadQuitar').hidden=true;};limpiarFoto();$('novedadQuitar').onclick=limpiarFoto;for(const id of ['novedadFoto','novedadCamara'])$(id).onchange=()=>{const file=$(id).files[0];if(!file)return;try{validarFoto(file);limpiarFoto();foto=file;previewURL=URL.createObjectURL(file);$('novedadPreview').src=previewURL;$('novedadPreview').hidden=false;$('novedadPreview').style.display='block';$('novedadQuitar').hidden=false;}catch(err){$(id).value='';$('novedadMensaje').textContent=err.message;}};f.addEventListener('submit',async e=>{e.preventDefault();const b=f.querySelector('button[type=submit]');if(b.disabled)return;b.disabled=true;let path=null,guardado=false;try{if(foto){const ext=validarFoto(foto);const {data:{user}}=await dbClient.auth.getUser();if(!user)throw Error('Inicia sesión');path=user.id+'/'+crypto.randomUUID()+'.'+ext;const subida=await dbClient.storage.from('fotos-novedades').upload(path,foto,{contentType:foto.type,upsert:false});if(subida.error)throw subida.error;}const {data,error}=await dbClient.rpc('reportar_novedad',{p_codigo:$('novedadCodigo').value,p_tipo:$('novedadTipo').value,p_descripcion:$('novedadDescripcion').value,p_foto:path});if(error)throw error;guardado=true;const codigo=$('novedadCodigo').value;const articulo=datos.inventory.find(i=>i.Codigo===codigo);alertaWhatsApp($('novedadTipo').value,{Solicitud:data,Código:codigo,Artículo:articulo?.Elemento,Proyecto:articulo?.Proyecto_ID,Ubicación:articulo?.Agrupacion_ID,Motivo:$('novedadDescripcion').value,Evidencia:path?'Fotografía disponible en la solicitud':null,Registra:perfilActual?.responsable_id||perfilActual?.rol});limpiarFoto();$('novedadDescripcion').value='';$('novedadMensaje').textContent='Solicitud #'+data+' enviada.';await cargarNovedades();}catch(err){if(path&&!guardado)await dbClient.storage.from('fotos-novedades').remove([path]).catch(()=>{});$('novedadMensaje').textContent=err.message;}finally{b.disabled=false;}});setInterval(()=>{if(perfilActual&&!document.hidden)cargarNovedades().catch(()=>{});},15000);});

let salaRequest=0;
async function mostrarSalaA(){
 const request=++salaRequest;
 const root=$('salaA'), viewer=$('salaModelo'), sel=$('salaArticulo'), detail=$('salaDetalle');
 if(!root)return;
 const project=$('salaProyecto'), prev=project.value;
 const ids=['PRY-A','PRY-B','PRY-C','PRY-D'].filter(id=>perfilActual?.rol==='administrador'||(perfilActual?.rol==='vendedor'&&(datos.inventory.some(i=>i.Proyecto_ID===id)||datos.groups.some(g=>g.Proyecto_ID===id&&g.Responsable_ID===perfilActual.responsable_id))));
 project.replaceChildren(...ids.map(id=>new Option('Proyecto '+id.slice(-1),id)));
 if(ids.includes(prev))project.value=prev;
 const id=project.value, letter=id.slice(-1), rows=datos.inventory.filter(i=>i.Proyecto_ID===id);
 const allowed=ids.length>0;
 project.onchange=()=>{mostrarSalaA();const s=$('plannerInventoryProject');if([...s.options].some(o=>o.value===project.value)){s.value=project.value;mostrarInventarioPlanner();}};
 $('salaNota').textContent=letter==='A'?'Proyecto A: sala del apartamento modelo; no hay inventario de sala de ventas registrado.':letter==='B'?'Proyecto B: nuevo modelo Blender; estados del inventario autorizado por referencia.':'Sala de ventas: geometría esquemática por zonas y códigos. Las cantidades se consultan en la ficha.';
 root.hidden=!allowed;
 viewer.querySelectorAll('.pin').forEach(b=>b.remove());detail.replaceChildren();sel.replaceChildren();
 if(!allowed){viewer.removeAttribute('src');return;}
 const src=letter==='B'?'./modelos/Proyecto_Bnuevo.glb':'./modelos/sala_proyecto_'+letter.toLowerCase()+'.glb';if(viewer.getAttribute('src')!==src)viewer.setAttribute('src',src);
 const {data:objectRows,error:objectError}=await dbClient.from('inventario_objetos').select('id_objeto,codigo,unidad,estado_fisico').in('codigo',rows.map(i=>i.Codigo));
 if(request!==salaRequest)return;
 if(objectError){detail.textContent='No se pudieron consultar los estados individuales: '+objectError.message;return;}
 const objects=new Map((objectRows||[]).map(o=>[o.codigo+'-'+o.unidad,o]));
 const individual=(i,unit)=>{const o=objects.get(i.Codigo+'-'+unit);return {...i,Estado_fisico:o?.estado_fisico||i.Estado_fisico,id_objeto:o?.id_objeto||i.Codigo+'-'+String(unit).padStart(3,'0'),unidad:unit,override:o?.estado_fisico};};
 const state=i=>i.Estado_gestion==='En reparación'?['En reparación','#c65d13']:i.Estado_fisico==='Dañado'?['Dañado','#dc2626']:i.Estado_fisico==='Regular'?['Regular','#b58900']:i.Estado_fisico==='Bueno'?['Bueno','#16803d']:[i.Estado_fisico||'Sin definir','#64748b'];
 function show(i){if(!i)return;sel.value=i.id_objeto||i.Codigo;const [label,color]=state(i);detail.innerHTML='<article class="demo-item"><div><strong>'+escapeHTML(i.Elemento)+'</strong><small>'+escapeHTML(i.id_objeto||i.Codigo)+' · '+escapeHTML(i.Codigo)+' · '+escapeHTML(i.Espacio||i.Agrupacion_ID)+' · '+escapeHTML(i.Cantidad)+' unidades</small><small>'+escapeHTML(dinero(i.Valor_total_COP))+'</small></div><strong style="color:'+color+'">'+escapeHTML(label)+'</strong>'+(perfilActual.rol==='vendedor'?'<button class="action" data-novedad="'+escapeHTML(i.Codigo)+'">Reportar novedad</button>':'')+'</article>';vincularNovedades(detail);if(i.id_objeto){const copy=document.createElement('button');copy.type='button';copy.className='action';copy.textContent='Copiar ID objeto';copy.onclick=()=>navigator.clipboard.writeText(i.id_objeto);detail.append(copy);const report=detail.querySelector('[data-novedad]');if(report){const original=report.onclick;report.onclick=()=>{original();$('novedadDescripcion').value='Objeto: '+i.id_objeto+' — ';};}if(['administrador','coordinador','bodega'].includes(perfilActual.rol)){const edit=document.createElement('select');edit.add(new Option('Estado original: '+(rows.find(r=>r.Codigo===i.Codigo)?.Estado_fisico||'N/A'),'heredar'));for(const v of ['Bueno','Regular','Dañado'])edit.add(new Option(v,v));edit.value=i.override||'heredar';edit.onchange=async()=>{const value=edit.value==='heredar'?null:edit.value;const existing=objects.get(i.Codigo+'-'+i.unidad);const result=existing?await dbClient.from('inventario_objetos').update({estado_fisico:value}).eq('id_objeto',i.id_objeto).select('id_objeto'):await dbClient.from('inventario_objetos').insert({codigo:i.Codigo,unidad:i.unidad,estado_fisico:value}).select('id_objeto');if(result.error||!result.data?.length){alert(result.error?.message||'Sin permiso para modificar');return;}alertaWhatsApp('Cambio de estado de objeto',{Código:i.Codigo,Objeto:i.id_objeto,Artículo:i.Elemento,Ubicación:i.Espacio||i.Agrupacion_ID,Nuevo:value||'Estado original',Registra:perfilActual?.responsable_id||perfilActual?.rol});await mostrarSalaA();};detail.append(edit);}}}
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='Selecciona un artículo';sel.append(placeholder);
 const individualRows=rows.flatMap(i=>Array.from({length:Math.max(0,Number(i.Cantidad)||0)},(_,n)=>individual(i,n+1)));individualRows.forEach(i=>{const o=new Option(i.Elemento+' · '+i.id_objeto+' · '+state(i)[0],i.id_objeto);sel.append(o);});
 sel.onchange=()=>show(individualRows.find(i=>i.id_objeto===sel.value));
 const positions=letter==='B'?{"EL-00159":[{"unit":1,"pos":[2.09,1.205,-7.39]}],"EL-00160":[{"unit":1,"pos":[1.55,0.84,-8.42]},{"unit":2,"pos":[2.65,0.84,-8.42]}],"EL-00162":[{"unit":1,"pos":[0.65,1.77,-9.538]},{"unit":2,"pos":[3.7,1.77,-9.538]}],"EL-00163":[{"unit":1,"pos":[0.65,1.17,-5.815]}],"EL-00164":[{"unit":1,"pos":[6,2.13,-6.8]}],"EL-00165":[{"unit":1,"pos":[5.2,2.82,-6.8]},{"unit":2,"pos":[6,2.82,-6.8]},{"unit":3,"pos":[6.8,2.82,-6.8]}],"EL-00166":[{"unit":1,"pos":[4.5,1.47,-9.796]},{"unit":2,"pos":[5.5,1.47,-9.796]},{"unit":3,"pos":[6.5,1.47,-9.796]},{"unit":4,"pos":[7.5,1.47,-9.796]}],"EL-00167":[{"unit":1,"pos":[10.6,0.87,-2]},{"unit":2,"pos":[10.6,0.87,-5]},{"unit":3,"pos":[10.6,0.87,-8]}],"EL-00168":[{"unit":1,"pos":[10.17,0.84,-1.13]},{"unit":2,"pos":[11.03,0.84,-1.13]},{"unit":3,"pos":[10.17,0.84,-2.87]},{"unit":4,"pos":[11.03,0.84,-2.87]},{"unit":5,"pos":[10.17,0.84,-4.13]},{"unit":6,"pos":[11.03,0.84,-4.13]},{"unit":7,"pos":[10.17,0.84,-5.87]},{"unit":8,"pos":[11.03,0.84,-5.87]},{"unit":9,"pos":[10.17,0.84,-7.13]},{"unit":10,"pos":[11.03,0.84,-7.13]},{"unit":11,"pos":[10.17,0.84,-8.87]},{"unit":12,"pos":[11.03,0.84,-8.87]}],"EL-00169":[{"unit":1,"pos":[10.6,1.05,-2.195]},{"unit":2,"pos":[10.6,1.05,-5.195]},{"unit":3,"pos":[10.6,1.05,-8.195]}],"EL-00170":[{"unit":1,"pos":[11.15,0.946,-1.85]},{"unit":2,"pos":[11.15,0.946,-4.85]}],"EL-00171":[{"unit":1,"pos":[11.5,1.77,-9.799]}],"EL-00172":[{"unit":1,"pos":[9.3,1.48,-9.796]},{"unit":2,"pos":[13,1.48,-9.796]}],"EL-00173":[{"unit":1,"pos":[2.5,0.82,-3.815]},{"unit":2,"pos":[1.085,0.82,-2.2]}],"EL-00174":[{"unit":1,"pos":[2.65,0.55,-2.25]}],"EL-00175":[{"unit":1,"pos":[2.4,0.145,-2.5]}],"EL-00176":[{"unit":1,"pos":[2.25,0.625,-1.99]},{"unit":2,"pos":[2.5,0.625,-1.99]},{"unit":3,"pos":[2.75,0.625,-1.99]},{"unit":4,"pos":[2.25,0.625,-2.26]},{"unit":5,"pos":[2.5,0.625,-2.26]},{"unit":6,"pos":[2.75,0.625,-2.26]}],"EL-00177":[{"unit":1,"pos":[2.3,0.873,-2.43]},{"unit":2,"pos":[2.98,0.873,-2.43]}],"EL-00178":[{"unit":1,"pos":[0.551,1.03,-4.697]},{"unit":2,"pos":[4.201,1.03,-3.697]}],"EL-00182":[{"unit":1,"pos":[8.5,1.055,-9.115]}],"EL-00179":[{"unit":1,"pos":[8.15,1.29,-9.19]}],"EL-00180":[{"unit":1,"pos":[9.6,1.53,-9.21]}],"EL-00181":[{"unit":1,"pos":[8.6,1.1,-9.25]},{"unit":2,"pos":[8.95,1.1,-9.25]}],"EL-00183":[{"unit":1,"pos":[6.6,0.57,-2.1]}],"EL-00185":[{"unit":1,"pos":[6.6,0.145,-2.1]}],"EL-00184":[{"unit":1,"pos":[6.6,0.588,-1.387]},{"unit":2,"pos":[6.6,0.588,-2.813]},{"unit":3,"pos":[5.887,0.588,-2.1]},{"unit":4,"pos":[7.313,0.588,-2.1]}],"EL-00186":[{"unit":1,"pos":[3,2.47,-9.8]},{"unit":2,"pos":[10,2.47,-9.8]}],"EL-00187":[{"unit":1,"pos":[4,0.592,-8.7]},{"unit":2,"pos":[9.6,0.592,-6.5]},{"unit":3,"pos":[4.1,0.592,-1.1]},{"unit":4,"pos":[8.7,0.592,-1.1]}],"EL-00188":[{"unit":1,"pos":[0.55,1.61,-3.9]},{"unit":2,"pos":[4.1,1.61,-3.2]}]}:(typeof SALA_POSICIONES==='undefined'?{}:SALA_POSICIONES[letter]||{});
 const used=new Set();rows.forEach((i,n)=>{const entry=positions[i.Codigo];if(!entry)return;const units=letter==='B'?entry.slice(0,Math.max(0,Number(i.Cantidad)||0)):[{unit:1,pos:entry}];units.forEach(({unit,pos})=>{used.add(i.Codigo);const obj=individual(i,unit);const [label,color]=state(obj),b=document.createElement('button');b.type='button';b.className='pin';b.slot='hotspot-'+n+'-'+unit;b.setAttribute('data-position',pos.map(x=>x+'m').join(' '));b.setAttribute('data-normal','0 1 0');b.style.setProperty('--pin',color);if(letter==='B'){b.style.width='17px';b.style.height='17px';b.style.padding='0';b.style.fontSize='10px';}b.title=i.Elemento+' · '+label+(letter==='B'?' · Unidad '+unit+' de '+i.Cantidad:'');b.setAttribute('aria-label',b.title);b.textContent=letter==='B'&&units.length>1?String(unit):'•';b.onclick=()=>show(obj);b.dataset.idObjeto=obj.id_objeto;b.title+=' · '+obj.id_objeto;viewer.append(b);});});
 if(!rows.length)detail.textContent='No hay artículos autorizados para mostrar.';
 else if(!used.size)detail.textContent='No hay artículos autorizados con posición en este modelo; consulta el selector.';
}
document.addEventListener('DOMContentLoaded',()=>{const v=$('salaModelo');if(!v)return;v.addEventListener('error',()=>{$('salaError').textContent='No se pudo cargar el modelo. Puedes seguir utilizando Planner 5D.';});v.addEventListener('load',()=>{$('salaError').textContent='';});$('salaToggle').onclick=()=>{$('salaContenido').hidden=!$('salaContenido').hidden;};$('salaAmpliar').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('salaA').requestFullscreen();}catch{$('salaError').textContent='Pantalla completa no disponible en este dispositivo.';}};});

// Canal complementario de alertas; no modifica los registros de inventario.
function alertaWhatsApp(tipo, campos){
 const mensaje=['CONALTURA | ALERTA DE INVENTARIO',tipo,...Object.entries(campos).filter(([,v])=>v!==null&&v!==undefined&&v!=='').map(([k,v])=>k+': '+v),'Fecha: '+new Date().toLocaleString('es-CO',{timeZone:'America/Bogota'}),'https://conalturas.vercel.app/'].join('\n');
 let panel=document.getElementById('alertaWhatsAppPendiente');if(!panel){panel=document.createElement('aside');panel.id='alertaWhatsAppPendiente';panel.setAttribute('role','status');Object.assign(panel.style,{position:'fixed',bottom:'12px',right:'12px',left:'auto',maxWidth:'min(360px, calc(100vw - 24px))',zIndex:'9999',padding:'16px',background:'#fff',color:'#18352b',border:'1px solid #16834a',borderRadius:'12px',boxShadow:'0 4px 20px #0003'});document.body.append(panel);}
 const item=document.createElement('div');item.style.marginBottom='10px';const label=document.createElement('p');label.textContent=tipo+' · '+(campos.Código||'')+' — registro guardado';const link=document.createElement('a');link.href='https://api.whatsapp.com/send?phone=573017548772&text='+encodeURIComponent(mensaje);link.target='_blank';link.rel='noopener noreferrer';link.textContent='Enviar alerta por WhatsApp';link.className='action';const close=document.createElement('button');close.type='button';close.textContent='Cerrar';close.onclick=()=>{item.remove();if(!panel.children.length)panel.remove();};item.append(label,link,close);panel.append(item);
}
