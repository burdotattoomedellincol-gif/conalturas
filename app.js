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
  const {data,error}=await dbClient.from('perfiles').select('nombre,rol').eq('user_id',(await dbClient.auth.getUser()).data.user.id).single();
  if(error) throw error;
  perfilActual=data;
  const rol=data.rol;
  $('profileStatus').textContent=`${data.nombre || 'Usuario'} · ${rol}`;
  const puedeGestionar=['administrador','coordinador','bodega'].includes(rol);
  $('itemModule').hidden=!puedeGestionar;
  $('transferModule').hidden=!puedeGestionar;
  $('exportCsvBtn').hidden=false;
  $('backupBtn').hidden=false;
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
 lista.forEach(i=>{const tr=document.createElement('tr');const acciones=perfilActual&&['administrador','coordinador','bodega'].includes(perfilActual.rol)?`<button class="action" data-edit="${escapeHTML(i.Codigo)}">Editar</button> <button class="action" data-state="${escapeHTML(i.Codigo)}">Estado</button>`:'Solo consulta';tr.innerHTML=`<td>${escapeHTML(i.Codigo)}</td><td>${escapeHTML(i.Elemento)}</td><td>${escapeHTML(i.Proyecto_ID)}</td><td>${escapeHTML(i.Agrupacion_ID)}</td><td><span class="${claseEstado()}">${escapeHTML(i.Estado_fisico||'Sin estado')}</span></td><td><span class="${claseEstado()}">${escapeHTML(i.Estado_gestion||'Sin estado')}</span></td><td>${escapeHTML(i.Cantidad)}</td><td>${dinero(i.Valor_total_COP)}</td><td>${acciones}</td>`;tbody.appendChild(tr);});
 tbody.querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>editarArticulo(b.dataset.edit)));
 tbody.querySelectorAll('[data-state]').forEach(b=>b.addEventListener('click',()=>cambiarEstado(b.dataset.state)));
 $('resultsCount').textContent=`Mostrando ${lista.length} de ${datos.inventory.length} registros.`;
}
async function guardarArticulo(event){event.preventDefault();const edit=$('editCode').value,codigo=$('codigo').value.trim().toUpperCase();
 const row={codigo,proyecto_id:$('proyecto').value,agrupacion_id:$('agrupacion').value,espacio:$('espacio').value.trim(),elemento:$('elemento').value.trim(),categoria:$('categoria').value,cantidad:Number($('cantidad').value),estado_fisico:$('estadoFisico').value||null,estado_gestion:$('estadoGestion').value||null,valor_unitario_cop:$('valor').value.trim()===''?null:Number($('valor').value),fecha_compra:new Date().toISOString().slice(0,10),foto_url:$('foto').value.trim()||null,observaciones:$('observaciones').value,responsable_id:$('responsable').value.trim()||null};
 if(!row.elemento||!codigo){mostrarMensaje('Completa el código y el nombre del elemento.');return;}if(row.cantidad<0||row.valor_unitario_cop<0){mostrarMensaje('Cantidad y valor no pueden ser negativos.');return;}
 status('Guardando artículo…');let res;
 if(edit){delete row.codigo;res=await dbClient.from('inventario').update(row).eq('codigo',edit);}else{res=await dbClient.from('inventario').insert(row);}
 if(res.error){status('Error al guardar');mostrarMensaje(res.error.message);return;}
 await cargarDatos();cargarSelectores();actualizarPantalla();limpiarFormulario();mostrarMensaje(edit?'Artículo actualizado en Supabase.':'Artículo creado en Supabase.');
}
function editarArticulo(codigo){const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i)return;$('editCode').value=i.Codigo;$('codigo').value=i.Codigo;$('codigo').readOnly=true;$('elemento').value=i.Elemento||'';$('categoria').value=i.Categoria||CATEGORIAS[0];$('proyecto').value=i.Proyecto_ID||'';$('agrupacion').value=i.Agrupacion_ID||'';$('espacio').value=i.Espacio||'';$('cantidad').value=i.Cantidad??1;$('estadoFisico').value=i.Estado_fisico||'';$('estadoGestion').value=i.Estado_gestion||'';$('valor').value=i.Valor_unitario_COP??'';$('responsable').value=i.Responsable_ID||'';$('foto').value=i.Foto_URL||'';$('observaciones').value=i.Observaciones||'';$('saveBtn').textContent='Actualizar artículo';window.scrollTo({top:0,behavior:'smooth'});}
async function cambiarEstado(codigo){
 const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i)return;
 const d=document.createElement('dialog');d.style.cssText='border:0;border-radius:18px;padding:24px;width:min(480px,90vw);box-shadow:0 20px 80px #0005';
 d.innerHTML='<form><h2>Registrar cambio de estado</h2><p></p><label>Estado físico<select name="fisico"></select></label><label>Estado de gestión<select name="gestion"></select></label><label>Observaciones<textarea name="obs" required></textarea></label><label>Evidencia fotográfica<input name="foto" type="file" accept="image/*"></label><p role="status"></p><button class="btn" type="submit">Guardar cambio</button> <button class="btn secondary" type="button">Cancelar</button></form>';
 const f=d.querySelector('form');f.querySelector('p').textContent=i.Codigo+' · '+i.Elemento;
 for(const [name,source,value] of [['fisico','estadoFisico',i.Estado_fisico],['gestion','estadoGestion',i.Estado_gestion]]){f.elements[name].innerHTML=$(source).innerHTML;f.elements[name].value=value||'';}
 f.querySelector('[type=button]').onclick=()=>d.close();d.addEventListener('close',()=>d.remove());
 f.onsubmit=async e=>{e.preventDefault();const b=f.querySelector('[type=submit]'),msg=f.querySelector('[role=status]');b.disabled=true;try{const file=f.elements.foto.files[0];let path=null;if(file){if(file.size>5242880||!file.type.startsWith('image/'))throw Error('Selecciona una imagen de máximo 5 MB');const user=(await dbClient.auth.getUser()).data.user;path=user.id+'/'+crypto.randomUUID();const up=await dbClient.storage.from('evidencias').upload(path,file);if(up.error)throw up.error;}const res=await dbClient.rpc('registrar_cambio_estado',{p_codigo:codigo,p_fisico:f.elements.fisico.value||null,p_gestion:f.elements.gestion.value||null,p_observaciones:f.elements.obs.value,p_foto:path});if(res.error)throw res.error;d.close();await cargarDatos();actualizarPantalla();}catch(err){msg.textContent=err.message;b.disabled=false;}};
 document.body.appendChild(d);d.showModal();
}
function limpiarFormulario(){$('itemForm').reset();$('editCode').value='';$('codigo').readOnly=false;$('cantidad').value=1;$('valor').value='';$('saveBtn').textContent='Guardar artículo';}
async function registrarTraslado(event){event.preventDefault();const codigo=$('moveCode').value.trim().toUpperCase(),destino=$('moveDestination').value,responsable=$('moveResponsible').value.trim(),motivo=$('moveReason').value.trim();const i=datos.inventory.find(x=>x.Codigo===codigo);if(!i){alert('No existe ese código.');return;}if(i.Estado_gestion==='De baja'){alert('El artículo está dado de baja.');return;}if(i.Estado_gestion==='En tránsito'){alert('El artículo ya figura en tránsito.');return;}if(i.Agrupacion_ID===destino){alert('El artículo ya está en esa ubicación.');return;}status('Registrando traslado…');const {data,error}=await dbClient.rpc('registrar_traslado',{p_codigo:codigo,p_destino:destino,p_responsable:responsable,p_motivo:motivo});if(error){status('Error de traslado');alert(error.message);return;}await cargarDatos();actualizarPantalla();$('moveForm').reset();alert(`Traslado ${data} registrado en Supabase.`);}
function mostrarMovimientos(){const tbody=$('movementBody');tbody.innerHTML='';datos.movements.slice(0,100).forEach(m=>{const tr=document.createElement('tr');tr.innerHTML=`<td>${escapeHTML(m.Mov_ID)}</td><td>${escapeHTML(m.Fecha)}</td><td>${escapeHTML(m.Codigo)}</td><td>${escapeHTML(m.Tipo)}</td><td>${escapeHTML(m.Origen)}</td><td>${escapeHTML(m.Destino)}</td><td>${escapeHTML(m['Registra (Responsable_ID)'])}</td><td>${escapeHTML(m.Motivo)}</td>`;tbody.appendChild(tr);});}
function exportarCSV(){const cols=['Codigo','Proyecto_ID','Agrupacion_ID','Espacio','Elemento','Categoria','Cantidad','Estado_fisico','Estado_gestion','Valor_unitario_COP','Valor_total_COP','Fecha_compra','Proveedor','Reparaciones','Foto_URL','Observaciones'];const rows=datos.inventory.map(i=>cols.map(c=>'"'+String(i[c]??'').replace(/"/g,'""')+'"').join(';'));const blob=new Blob(['\uFEFF'+cols.join(';')+'\n'+rows.join('\n')],{type:'text/csv;charset=utf-8;'});descargarBlob(blob,'inventario_conaltura.csv');}
function descargarRespaldo(){descargarBlob(new Blob([JSON.stringify(datos,null,2)],{type:'application/json'}),'respaldo_conaltura.json');}
function descargarBlob(blob,nombre){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=nombre;a.click();URL.revokeObjectURL(url);}
function actualizarPantalla(){actualizarResumen();mostrarInventario();mostrarMovimientos();}
async function entrar(email,password){const {error}=await dbClient.auth.signInWithPassword({email,password});if(error)throw error;}
async function cargarSesion(session){
 if(!session){perfilActual=null;$('authPanel').hidden=false;$('appShell').hidden=true;$('profileStatus').textContent='Sin sesión';return;}
 $('authPanel').hidden=true;$('appShell').hidden=false;
 try{await cargarPerfil();await cargarDatos();cargarSelectores();actualizarPantalla();}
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
 dbClient.auth.onAuthStateChange((event,session)=>{if(event==='SIGNED_IN'||event==='SIGNED_OUT'||event==='TOKEN_REFRESHED'){queueMicrotask(()=>cargarSesion(session));}});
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
