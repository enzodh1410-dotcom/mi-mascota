/* Mi Compi Pet para iPhone — versión 1.0
   Creado por Enzo Dominguez */
'use strict';

const APP = { nombre: 'Mi Compi Pet', version: '1.1', creador: 'Enzo Dominguez' };
const CLAVE = 'mimascota-datos-v1';

/* ---------- Datos ---------- */
const vacio = () => ({ mascotas: [], rutinas: [], hechas: {}, citas: [], pesos: [], gastos: [], ajustes: { avisos: false, avisados: {} } });
let db = cargar();
function cargar() {
  try { const d = JSON.parse(localStorage.getItem(CLAVE)); if (d && d.mascotas) return Object.assign(vacio(), d); } catch (e) {}
  return vacio();
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(db)); }
  catch (e) { aviso('No queda espacio. Prueba con fotos más pequeñas.'); }
  programarAvisos();
}
const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/* ---------- Utilidades ---------- */
const $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dosD = n => String(n).padStart(2, '0');
const fechaStr = d => `${d.getFullYear()}-${dosD(d.getMonth() + 1)}-${dosD(d.getDate())}`;
const hoyStr = () => fechaStr(new Date());
const aFecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const sumarDias = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return fechaStr(d); };
const diasEntre = (a, b) => Math.round((aFecha(b) - aFecha(a)) / 86400000);
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DSEM = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
const DSEM_LARGO = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const diaSemana = s => (aFecha(s).getDay() + 6) % 7; // 0 = lunes
const fechaBonita = s => { const d = aFecha(s); return `${DSEM_LARGO[diaSemana(s)]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
const fechaCorta = s => { const d = aFecha(s); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)} ${d.getFullYear()}`; };
const euros = n => (Number(n) || 0).toLocaleString('es-ES', { style: 'currency', currency: 'EUR' });
const mascota = id => db.mascotas.find(m => m.id === id);
const nombreM = id => mascota(id)?.nombre || 'Todas';

const ESPECIES = { Perro: '🐶', Gato: '🐱', Conejo: '🐰', Pájaro: '🐦', Pez: '🐟', Hámster: '🐹', Tortuga: '🐢', Otro: '🐾' };
const icoMascota = m => ESPECIES[m?.especie] || '🐾';
const TIPOS_RUTINA = {
  comida: { n: 'Comida', i: '🍖', c: 'melocoton' }, agua: { n: 'Agua', i: '💧', c: 'cielo' },
  paseo: { n: 'Paseo', i: '🦮', c: 'menta' }, juego: { n: 'Juego', i: '🎾', c: 'limon' },
  higiene: { n: 'Higiene', i: '🛁', c: 'lila' }, medicacion: { n: 'Medicación', i: '💊', c: 'rosa' }, otra: { n: 'Otra', i: '⭐', c: 'limon' }
};
const TIPOS_CITA = {
  vacuna: { n: 'Vacuna', i: '💉', c: 'rosa' }, veterinario: { n: 'Veterinario', i: '🩺', c: 'cielo' },
  desparasitacion: { n: 'Desparasitación', i: '🐛', c: 'menta' }, peluqueria: { n: 'Peluquería', i: '✂️', c: 'lila' },
  analisis: { n: 'Análisis', i: '🧪', c: 'limon' }, otra: { n: 'Otra', i: '📌', c: 'melocoton' }
};
const CAT_GASTO = { comida: '🍖 Comida', veterinario: '🩺 Veterinario', medicinas: '💊 Medicinas', accesorios: '🧸 Accesorios', higiene: '🛁 Higiene', seguro: '📄 Seguro', otros: '📦 Otros' };

function edad(nac) {
  if (!nac) return '';
  const n = aFecha(nac), h = new Date();
  let meses = (h.getFullYear() - n.getFullYear()) * 12 + h.getMonth() - n.getMonth();
  if (h.getDate() < n.getDate()) meses--;
  if (meses < 0) return '';
  if (meses < 12) return meses === 1 ? '1 mes' : `${meses} meses`;
  const a = Math.floor(meses / 12);
  return a === 1 ? '1 año' : `${a} años`;
}
function proximoCumple(nac, desde) {
  if (!nac) return null;
  const n = aFecha(nac), d = aFecha(desde);
  let c = new Date(d.getFullYear(), n.getMonth(), n.getDate());
  if (c < d) c = new Date(d.getFullYear() + 1, n.getMonth(), n.getDate());
  return fechaStr(c);
}
function sumarIntervalo(s, n, unidad) {
  const d = aFecha(s); n = Number(n) || 0;
  if (unidad === 'dias') d.setDate(d.getDate() + n);
  else if (unidad === 'semanas') d.setDate(d.getDate() + 7 * n);
  else if (unidad === 'meses') d.setMonth(d.getMonth() + n);
  else if (unidad === 'años') d.setFullYear(d.getFullYear() + n);
  return fechaStr(d);
}

/* ---------- Puente con la app nativa (si existe) ---------- */
const nativa = () => !!(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.mimascota);
function aNativa(msg) { if (nativa()) window.webkit.messageHandlers.mimascota.postMessage(msg); }
window.respuestaNativa = function (r) {
  if (r && r.permiso !== undefined) { db.ajustes.avisos = !!r.permiso; guardar(); pintar(); aviso(r.permiso ? 'Avisos activados ✅' : 'Avisos no permitidos. Actívalos en Ajustes del iPhone.'); }
  if (r && r.mensaje) aviso(r.mensaje);
};

/* ---------- Estado de la interfaz ---------- */
const est = { p: 'hoy', filtro: 'todas', mesCal: null, diaSel: hoyStr(), salud: 'citas' };
const pasaFiltro = o => est.filtro === 'todas' || !o.mascotaId || o.mascotaId === est.filtro;

/* ---------- Avisos flotantes ---------- */
let tAviso;
function aviso(t) {
  const a = $('#aviso'); a.textContent = t; a.classList.add('ver');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2800);
}

/* ---------- Navegación ---------- */
const TITULOS = { hoy: 'Hoy', calendario: 'Calendario', rutinas: 'Rutinas', salud: 'Salud', mascotas: 'Mascotas' };
document.querySelectorAll('.pestanas button').forEach(b => b.onclick = () => { est.p = b.dataset.p; pintar(); window.scrollTo(0, 0); });
$('#btn-ajustes').onclick = abrirAjustes;
$('#fab').onclick = () => {
  if (est.p === 'mascotas') return editarMascota();
  if (!db.mascotas.length) { aviso('Primero añade una mascota'); est.p = 'mascotas'; pintar(); return editarMascota(); }
  if (est.p === 'rutinas') return editarRutina();
  if (est.p === 'salud') return est.salud === 'peso' ? editarPeso() : est.salud === 'gastos' ? editarGasto() : editarCita();
  if (est.p === 'calendario') return editarCita({ fecha: est.diaSel });
  menuAnadir();
};

function pintar() {
  $('#titulo').textContent = TITULOS[est.p];
  document.querySelectorAll('.pestanas button').forEach(b => b.classList.toggle('activa', b.dataset.p === est.p));
  $('#fab').classList.toggle('oculto', false);
  pintarFiltro();
  const m = $('#pantalla');
  m.innerHTML = { hoy: vistaHoy, calendario: vistaCalendario, rutinas: vistaRutinas, salud: vistaSalud, mascotas: vistaMascotas }[est.p]();
  enlazar(m);
}
function pintarFiltro() {
  const f = $('#filtro');
  if (db.mascotas.length < 2 || est.p === 'mascotas') { f.innerHTML = ''; f.style.display = 'none'; return; }
  f.style.display = '';
  f.innerHTML = [`<button class="chip ${est.filtro === 'todas' ? 'activa' : ''}" data-f="todas">🐾 Todas</button>`]
    .concat(db.mascotas.map(m => `<button class="chip ${est.filtro === m.id ? 'activa' : ''}" data-f="${m.id}">${icoMascota(m)} ${esc(m.nombre)}</button>`)).join('');
  f.querySelectorAll('.chip').forEach(c => c.onclick = () => { est.filtro = c.dataset.f; pintar(); });
}
// Delegación: cualquier elemento con data-a="accion" y data-id
function enlazar(raiz) {
  raiz.querySelectorAll('[data-a]').forEach(el => el.onclick = ev => { ev.stopPropagation(); ACCIONES[el.dataset.a](el.dataset.id, el); });
}
const ACCIONES = {
  marcar: id => { const h = hoyStr(); const l = db.hechas[h] = db.hechas[h] || []; const i = l.indexOf(id); i >= 0 ? l.splice(i, 1) : l.push(id); limpiarHechas(); guardar(); pintar(); },
  rutina: id => editarRutina(db.rutinas.find(r => r.id === id)),
  cita: id => verCita(db.citas.find(c => c.id === id)),
  citaHecha: id => marcarCitaHecha(id),
  mascota: id => verMascota(mascota(id)),
  peso: id => editarPeso(db.pesos.find(p => p.id === id)),
  gasto: id => editarGasto(db.gastos.find(g => g.id === id)),
  salud: id => { est.salud = id; pintar(); },
  mesAnt: () => { est.mesCal.setMonth(est.mesCal.getMonth() - 1); pintar(); },
  mesSig: () => { est.mesCal.setMonth(est.mesCal.getMonth() + 1); pintar(); },
  dia: id => { est.diaSel = id; pintar(); },
  irMascotas: () => { est.p = 'mascotas'; pintar(); editarMascota(); },
  anadir: () => menuAnadir(),
  ajustes: () => abrirAjustes()
};
function limpiarHechas() { const lim = sumarDias(hoyStr(), -60); for (const k in db.hechas) if (k < lim) delete db.hechas[k]; }

/* ---------- Eventos de un día ---------- */
function rutinasDelDia(f) { return db.rutinas.filter(r => pasaFiltro(r) && (r.dias || []).includes(diaSemana(f))).sort((a, b) => (a.hora || '').localeCompare(b.hora || '')); }
function citasDelDia(f) { return db.citas.filter(c => pasaFiltro(c) && c.fecha === f).sort((a, b) => (a.hora || '99').localeCompare(b.hora || '99')); }
function cumplesDelDia(f) { return db.mascotas.filter(m => pasaFiltro({ mascotaId: m.id }) && m.nacimiento && m.nacimiento.slice(5) === f.slice(5) && m.nacimiento <= f); }

/* ---------- Vistas ---------- */
function filaRutina(r, f, marcable, extra = '') {
  const t = TIPOS_RUTINA[r.tipo] || TIPOS_RUTINA.otra;
  const hecha = (db.hechas[f] || []).includes(r.id);
  const m = mascota(r.mascotaId);
  return `<div class="tarjeta fila ${hecha && marcable ? 'hecho' : ''}" data-a="rutina" data-id="${r.id}">
    <div class="burbuja b-${t.c}">${t.i}</div>
    <div class="crece"><div class="titulo-fila">${esc(r.nombre || t.n)}${r.cantidad ? ` · ${esc(r.cantidad)}` : ''}</div>
    <div class="sub">${r.hora ? esc(r.hora) + ' · ' : ''}${m ? icoMascota(m) + ' ' + esc(m.nombre) : ''}${r.aviso ? ' · 🔔' : ''}</div>${extra ? `<div class="sub">${extra}</div>` : ''}</div>
    ${marcable ? `<button class="check ${hecha ? 'si' : ''}" data-a="marcar" data-id="${r.id}" aria-label="Hecho">${hecha ? '✓' : ''}</button>` : ''}
  </div>`;
}
function filaCita(c, conBoton = true) {
  const t = TIPOS_CITA[c.tipo] || TIPOS_CITA.otra;
  const m = mascota(c.mascotaId);
  const d = diasEntre(hoyStr(), c.fecha);
  let et = '';
  if (c.hecha) et = '<span class="etiqueta ok">Hecha</span>';
  else if (d < 0) et = '<span class="etiqueta urgente">Atrasada</span>';
  else if (d === 0) et = '<span class="etiqueta urgente">Hoy</span>';
  else if (d === 1) et = '<span class="etiqueta">Mañana</span>';
  else if (d <= 30) et = `<span class="etiqueta">En ${d} días</span>`;
  return `<div class="tarjeta fila" data-a="cita" data-id="${c.id}">
    <div class="burbuja b-${t.c}">${t.i}</div>
    <div class="crece"><div class="titulo-fila">${esc(c.titulo || t.n)}</div>
    <div class="sub">${fechaCorta(c.fecha)}${c.hora ? ' · ' + esc(c.hora) : ''}${m ? ' · ' + icoMascota(m) + ' ' + esc(m.nombre) : ''}${c.repetir ? ' · 🔁' : ''}</div>
    <div style="margin-top:5px">${et}</div></div>
    ${conBoton && !c.hecha ? `<button class="check" data-a="citaHecha" data-id="${c.id}" aria-label="Marcar hecha"></button>` : ''}
  </div>`;
}

function vistaHoy() {
  if (!db.mascotas.length) return `<div class="tarjeta vacio"><div class="grande">🐾</div><b>¡Bienvenido a Mi Compi Pet!</b>
    <p>Empieza creando la ficha de tu mascota.</p><button class="boton" data-a="irMascotas">Añadir mi mascota</button></div>
    <div class="creditos">${APP.nombre} ${APP.version} · Creado por ${APP.creador}</div>`;
  const h = hoyStr();
  const rut = rutinasDelDia(h);
  const hechas = rut.filter(r => (db.hechas[h] || []).includes(r.id)).length;
  const lim = sumarDias(h, 30);
  const citas = db.citas.filter(c => pasaFiltro(c) && !c.hecha && c.fecha <= lim).sort((a, b) => (a.fecha + (a.hora || '')).localeCompare(b.fecha + (b.hora || '')));
  const cumples = db.mascotas.filter(m => pasaFiltro({ mascotaId: m.id }) && m.nacimiento).map(m => ({ m, f: proximoCumple(m.nacimiento, h) })).filter(x => x.f <= lim);
  const hora = new Date().getHours();
  const saludo = hora < 13 ? '¡Buenos días!' : hora < 21 ? '¡Buenas tardes!' : '¡Buenas noches!';
  let html = `<div class="saludo"><b>${saludo}</b><div class="sub" style="color:var(--texto)">${fechaBonita(h)}</div>
    ${rut.length ? `<div style="margin-top:8px;font-weight:600">${hechas} de ${rut.length} tareas hechas</div><div class="progreso"><div style="width:${Math.round(hechas / rut.length * 100)}%"></div></div>` : ''}</div>`;
  cumples.forEach(({ m, f }) => {
    const d = diasEntre(h, f), anos = aFecha(f).getFullYear() - aFecha(m.nacimiento).getFullYear();
    html += `<div class="tarjeta fila"><div class="burbuja b-limon">🎂</div><div class="crece"><div class="titulo-fila">${d === 0 ? `¡Hoy es el cumple de ${esc(m.nombre)}!` : `Cumple de ${esc(m.nombre)}`}</div>
      <div class="sub">${d === 0 ? `Cumple ${anos} ${anos === 1 ? 'año' : 'años'} 🎉` : `${fechaCorta(f)} · en ${d} días · ${anos} ${anos === 1 ? 'año' : 'años'}`}</div></div></div>`;
  });
  html += `<div class="seccion">Tareas de hoy</div>`;
  html += rut.length ? rut.map(r => filaRutina(r, h, true)).join('') : `<div class="tarjeta vacio">No hay rutinas para hoy.<br>Añádelas en la pestaña Rutinas.</div>`;
  html += `<div class="seccion">Próximas citas (30 días)</div>`;
  html += citas.length ? citas.map(c => filaCita(c)).join('') : `<div class="tarjeta vacio">Sin citas próximas 👍</div>`;
  html += `<div class="creditos">${APP.nombre} ${APP.version} · Creado por ${APP.creador}</div>`;
  return html;
}

function vistaCalendario() {
  if (!est.mesCal) { const d = new Date(); est.mesCal = new Date(d.getFullYear(), d.getMonth(), 1); }
  const a = est.mesCal.getFullYear(), m = est.mesCal.getMonth();
  const primero = new Date(a, m, 1), desfase = (primero.getDay() + 6) % 7;
  const inicio = new Date(a, m, 1 - desfase);
  const h = hoyStr();
  let celdas = DSEM.map(d => `<div class="dsem">${d}</div>`).join('');
  for (let i = 0; i < 42; i++) {
    const d = new Date(inicio); d.setDate(inicio.getDate() + i);
    const f = fechaStr(d);
    const puntos = [];
    citasDelDia(f).slice(0, 3).forEach(c => puntos.push(`var(--${(TIPOS_CITA[c.tipo] || TIPOS_CITA.otra).c}-f)`));
    if (cumplesDelDia(f).length) puntos.push('var(--limon-f)');
    celdas += `<button class="dia ${d.getMonth() !== m ? 'otro' : ''} ${f === h ? 'hoy' : ''} ${f === est.diaSel ? 'sel' : ''}" data-a="dia" data-id="${f}">
      ${d.getDate()}<span class="puntos">${puntos.slice(0, 4).map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`;
    if (i === 34 && new Date(a, m, 1 - desfase + 35).getMonth() !== m) break;
  }
  const f = est.diaSel;
  const cu = cumplesDelDia(f), ci = citasDelDia(f), ru = rutinasDelDia(f);
  let lista = cu.map(x => `<div class="tarjeta fila"><div class="burbuja b-limon">🎂</div><div class="crece titulo-fila">Cumpleaños de ${esc(x.nombre)}</div></div>`).join('');
  lista += ci.map(c => filaCita(c)).join('');
  if (ru.length) lista += `<div class="seccion">Rutinas</div>` + ru.map(r => filaRutina(r, f, f === h)).join('');
  if (!lista) lista = `<div class="tarjeta vacio">Nada para este día.<br>Pulsa ＋ para añadir una cita.</div>`;
  return `<div class="tarjeta"><div class="cal-cab"><button class="btn-icono" data-a="mesAnt">‹</button><b>${MESES[m]} ${a}</b><button class="btn-icono" data-a="mesSig">›</button></div>
    <div class="cal">${celdas}</div></div><div class="seccion">${fechaBonita(f)}</div>${lista}`;
}

function vistaRutinas() {
  const lista = db.rutinas.filter(pasaFiltro).sort((a, b) => (a.hora || '').localeCompare(b.hora || ''));
  if (!lista.length) return `<div class="tarjeta vacio"><div class="grande">🍖</div>Aún no hay rutinas.<br>Pulsa ＋ para añadir comidas, paseos, agua, medicación…</div>`;
  const grupos = {};
  lista.forEach(r => (grupos[r.tipo] = grupos[r.tipo] || []).push(r));
  return Object.keys(TIPOS_RUTINA).filter(t => grupos[t]).map(t => `<div class="seccion">${TIPOS_RUTINA[t].i} ${TIPOS_RUTINA[t].n}</div>` +
    grupos[t].map(r => filaRutina(r, hoyStr(), false, textoDias(r.dias))).join('')).join('');
}
function textoDias(d) {
  d = [...(d || [])];
  if (d.length === 7) return 'Todos los días';
  if (d.length === 5 && [0, 1, 2, 3, 4].every(x => d.includes(x))) return 'Entre semana';
  if (d.length === 2 && d.includes(5) && d.includes(6)) return 'Fines de semana';
  return d.sort().map(x => DSEM_LARGO[x].slice(0, 3)).join(', ');
}

function vistaSalud() {
  const seg = `<div class="segmentos">${[['citas', 'Citas'], ['peso', 'Peso'], ['gastos', 'Gastos']].map(([k, n]) => `<button class="${est.salud === k ? 'activa' : ''}" data-a="salud" data-id="${k}">${n}</button>`).join('')}</div>`;
  if (est.salud === 'peso') return seg + vistaPeso();
  if (est.salud === 'gastos') return seg + vistaGastos();
  const pend = db.citas.filter(c => pasaFiltro(c) && !c.hecha).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const hist = db.citas.filter(c => pasaFiltro(c) && c.hecha).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 30);
  return seg + `<div class="seccion">Pendientes</div>` + (pend.length ? pend.map(c => filaCita(c)).join('') : `<div class="tarjeta vacio"><div class="grande">💉</div>No hay citas pendientes.<br>Pulsa ＋ para añadir vacunas, veterinario o desparasitación.</div>`) +
    (hist.length ? `<div class="seccion">Historial</div>` + hist.map(c => filaCita(c, false)).join('') : '');
}

function vistaPeso() {
  const m = est.filtro !== 'todas' ? est.filtro : (db.mascotas.length === 1 ? db.mascotas[0].id : null);
  const pesos = db.pesos.filter(p => !m || p.mascotaId === m).sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (!pesos.length) return `<div class="tarjeta vacio"><div class="grande">⚖️</div>Sin pesos registrados.<br>Pulsa ＋ para apuntar el peso.</div>`;
  let graf = '';
  if (m && pesos.length >= 2) graf = `<div class="tarjeta">${grafica(pesos)}</div>`;
  else if (!m) graf = `<div class="tarjeta nota">Elige una mascota arriba para ver su gráfica de peso.</div>`;
  const ult = pesos[pesos.length - 1];
  return (m ? `<div class="tarjeta"><div class="sub">Último peso de ${esc(nombreM(m))}</div><div class="total">${String(ult.kg).replace('.', ',')} kg</div><div class="sub">${fechaCorta(ult.fecha)}</div></div>` : '') + graf +
    `<div class="seccion">Historial</div>` + pesos.slice().reverse().map(p => `<div class="tarjeta fila" data-a="peso" data-id="${p.id}"><div class="burbuja b-menta">⚖️</div>
    <div class="crece"><div class="titulo-fila">${String(p.kg).replace('.', ',')} kg</div><div class="sub">${fechaCorta(p.fecha)} · ${esc(nombreM(p.mascotaId))}</div></div></div>`).join('');
}
function grafica(pesos) {
  const W = 320, H = 160, P = 28;
  const xs = pesos.map(p => aFecha(p.fecha).getTime()), ys = pesos.map(p => Number(p.kg));
  let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x0 === x1) x1 = x0 + 1;
  let y0 = Math.min(...ys), y1 = Math.max(...ys); const mg = Math.max((y1 - y0) * 0.15, 0.2); y0 -= mg; y1 += mg;
  const X = x => P + (x - x0) / (x1 - x0) * (W - P - 10), Y = y => H - 22 - (y - y0) / (y1 - y0) * (H - 34);
  const pts = pesos.map((p, i) => `${X(xs[i]).toFixed(1)},${Y(ys[i]).toFixed(1)}`);
  const lineas = [y0 + mg, (y0 + y1) / 2, y1 - mg].map(v => `<line x1="${P}" x2="${W - 6}" y1="${Y(v)}" y2="${Y(v)}" stroke="#efe6dc"/><text x="${P - 4}" y="${Y(v) + 4}" font-size="10" text-anchor="end" fill="#8f8798">${v.toFixed(1)}</text>`).join('');
  return `<svg class="grafica" viewBox="0 0 ${W} ${H}">${lineas}
    <polygon points="${X(xs[0])},${H - 22} ${pts.join(' ')} ${X(xs[xs.length - 1])},${H - 22}" fill="#c4ecd9" opacity=".5"/>
    <polyline points="${pts.join(' ')}" fill="none" stroke="#7cc9a6" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    ${pts.map(p => `<circle cx="${p.split(',')[0]}" cy="${p.split(',')[1]}" r="4" fill="#fff" stroke="#7cc9a6" stroke-width="2.5"/>`).join('')}
    <text x="${P}" y="${H - 5}" font-size="10" fill="#8f8798">${fechaCorta(pesos[0].fecha)}</text>
    <text x="${W - 6}" y="${H - 5}" font-size="10" fill="#8f8798" text-anchor="end">${fechaCorta(pesos[pesos.length - 1].fecha)}</text></svg>`;
}

function vistaGastos() {
  const g = db.gastos.filter(pasaFiltro).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const h = hoyStr(), mes = h.slice(0, 7), ano = h.slice(0, 4);
  const tMes = g.filter(x => x.fecha.startsWith(mes)).reduce((s, x) => s + Number(x.importe || 0), 0);
  const tAno = g.filter(x => x.fecha.startsWith(ano)).reduce((s, x) => s + Number(x.importe || 0), 0);
  const porCat = {};
  g.filter(x => x.fecha.startsWith(ano)).forEach(x => porCat[x.categoria] = (porCat[x.categoria] || 0) + Number(x.importe || 0));
  let html = `<div class="dos"><div class="tarjeta"><div class="sub">Este mes</div><div class="total">${euros(tMes)}</div></div>
    <div class="tarjeta"><div class="sub">Año ${ano}</div><div class="total">${euros(tAno)}</div></div></div>`;
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  if (cats.length) html += `<div class="tarjeta">${cats.map(([c, v]) => `<div class="fila" style="margin:6px 0"><div class="crece">${CAT_GASTO[c] || c}</div><b>${euros(v)}</b></div>
    <div class="progreso" style="margin:0 0 6px"><div style="width:${Math.round(v / tAno * 100)}%"></div></div>`).join('')}</div>`;
  html += `<div class="seccion">Movimientos</div>`;
  html += g.length ? g.slice(0, 100).map(x => `<div class="tarjeta fila" data-a="gasto" data-id="${x.id}"><div class="burbuja b-limon">${(CAT_GASTO[x.categoria] || '📦').split(' ')[0]}</div>
    <div class="crece"><div class="titulo-fila">${esc(x.concepto || (CAT_GASTO[x.categoria] || '').slice(3))}</div><div class="sub">${fechaCorta(x.fecha)} · ${esc(nombreM(x.mascotaId))}</div></div><b>${euros(x.importe)}</b></div>`).join('')
    : `<div class="tarjeta vacio"><div class="grande">💶</div>Sin gastos apuntados.</div>`;
  return html;
}

function vistaMascotas() {
  if (!db.mascotas.length) return `<div class="tarjeta vacio"><div class="grande">🐶🐱</div>Pulsa ＋ para crear la ficha de tu mascota.</div>`;
  return db.mascotas.map(m => `<div class="tarjeta fila" data-a="mascota" data-id="${m.id}">
    <div class="avatar">${m.foto ? `<img src="${m.foto}" alt="">` : icoMascota(m)}</div>
    <div class="crece"><div class="titulo-fila" style="font-size:18px">${esc(m.nombre)}</div>
    <div class="sub">${esc([m.especie, m.raza, edad(m.nacimiento)].filter(Boolean).join(' · '))}</div></div><span style="color:var(--suave)">›</span></div>`).join('');
}

/* ---------- Hoja inferior y formularios ---------- */
function abrirHoja(html, alPintar) {
  const h = $('#hoja');
  h.innerHTML = `<div class="asa"></div>` + html;
  h.scrollTop = 0;
  $('#hoja-fondo').classList.add('ver'); h.classList.add('ver');
  h.querySelectorAll('[data-cerrar]').forEach(b => b.onclick = cerrarHoja);
  if (alPintar) alPintar(h);
}
function cerrarHoja() { $('#hoja-fondo').classList.remove('ver'); $('#hoja').classList.remove('ver'); }
$('#hoja-fondo').onclick = cerrarHoja;

const opcionesMascota = (sel, conTodas) => (conTodas ? `<option value="">Todas</option>` : '') + db.mascotas.map(m => `<option value="${m.id}" ${m.id === sel ? 'selected' : ''}>${icoMascota(m)} ${esc(m.nombre)}</option>`).join('');
const mascotaPorDefecto = () => est.filtro !== 'todas' ? est.filtro : db.mascotas[0]?.id;
function campo(etq, input) { return `<div class="campo"><label>${etq}</label>${input}</div>`; }
function leer(h) {
  const o = {};
  h.querySelectorAll('[name]').forEach(el => o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim());
  return o;
}
function cabForm(titulo) { return `<div class="hoja-cab"><button data-cerrar>Cancelar</button><h2>${titulo}</h2><button id="guardar">Guardar</button></div>`; }

function menuAnadir() {
  abrirHoja(`<div class="hoja-cab"><span></span><h2>Añadir</h2><button data-cerrar>Cerrar</button></div>
    <button class="boton sec" id="m1">🍖 Comida o rutina</button><button class="boton sec" id="m2">💉 Cita, vacuna o veterinario</button>
    <button class="boton sec" id="m3">⚖️ Peso</button><button class="boton sec" id="m4">💶 Gasto</button><button class="boton sec" id="m5">🐾 Mascota</button>`, h => {
    h.querySelector('#m1').onclick = () => editarRutina(); h.querySelector('#m2').onclick = () => editarCita();
    h.querySelector('#m3').onclick = () => editarPeso(); h.querySelector('#m4').onclick = () => editarGasto(); h.querySelector('#m5').onclick = () => editarMascota();
  });
}

/* Mascota */
function editarMascota(m) {
  const n = !m; m = m || { especie: 'Perro', sexo: '' };
  let foto = m.foto || '';
  const sel = (nm, ops, v) => `<select name="${nm}">${ops.map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  abrirHoja(cabForm(n ? 'Nueva mascota' : 'Editar ficha') + `
    <div class="foto-sel"><div class="avatar grande" id="f-ver">${foto ? `<img src="${foto}">` : icoMascota(m)}</div>
    <button id="f-btn">📷 ${foto ? 'Cambiar foto' : 'Añadir foto'}</button>${foto ? '<button id="f-quitar" style="color:var(--suave)">Quitar foto</button>' : ''}
    <input type="file" accept="image/*" id="f-in" hidden></div>
    ${campo('Nombre *', `<input name="nombre" value="${esc(m.nombre)}" placeholder="Ej: Luna">`)}
    <div class="dos">${campo('Especie', sel('especie', Object.keys(ESPECIES), m.especie))}${campo('Sexo', sel('sexo', ['', 'Macho', 'Hembra'], m.sexo))}</div>
    <div class="dos">${campo('Raza', `<input name="raza" value="${esc(m.raza)}">`)}${campo('Color', `<input name="color" value="${esc(m.color)}">`)}</div>
    ${campo('Fecha de nacimiento', `<input type="date" name="nacimiento" value="${esc(m.nacimiento)}">`)}
    ${campo('Microchip', `<input name="microchip" inputmode="numeric" value="${esc(m.microchip)}">`)}
    <div class="campo"><div class="interruptor">Esterilizado/a <input type="checkbox" name="esterilizado" ${m.esterilizado ? 'checked' : ''}></div></div>
    ${campo('Alergias', `<input name="alergias" value="${esc(m.alergias)}">`)}
    ${campo('Notas', `<textarea name="notas">${esc(m.notas)}</textarea>`)}
    <div class="seccion">Veterinario</div>
    ${campo('Clínica / veterinario', `<input name="vetNombre" value="${esc(m.vetNombre)}">`)}
    ${campo('Teléfono', `<input type="tel" name="vetTel" value="${esc(m.vetTel)}">`)}
    ${campo('Dirección', `<input name="vetDir" value="${esc(m.vetDir)}">`)}
    ${n ? '' : '<button class="boton peligro" id="borrar">Borrar mascota</button>'}`, h => {
    const inp = h.querySelector('#f-in');
    h.querySelector('#f-btn').onclick = () => inp.click();
    const q = h.querySelector('#f-quitar'); if (q) q.onclick = () => { foto = ''; h.querySelector('#f-ver').innerHTML = icoMascota(m); q.remove(); };
    inp.onchange = () => { const f = inp.files[0]; if (f) reducirFoto(f, d => { foto = d; h.querySelector('#f-ver').innerHTML = `<img src="${d}">`; }); };
    h.querySelector('#guardar').onclick = () => {
      const v = leer(h);
      if (!v.nombre) return aviso('Escribe el nombre');
      Object.assign(m, v, { foto });
      if (n) { m.id = nuevoId(); db.mascotas.push(m); }
      guardar(); cerrarHoja(); pintar(); aviso(n ? `¡${m.nombre} añadido/a! 🐾` : 'Ficha guardada');
    };
    const b = h.querySelector('#borrar');
    if (b) b.onclick = () => {
      if (!confirm(`¿Borrar a ${m.nombre} y todos sus datos (rutinas, citas, pesos y gastos)?`)) return;
      db.mascotas = db.mascotas.filter(x => x.id !== m.id);
      ['rutinas', 'citas', 'pesos', 'gastos'].forEach(k => db[k] = db[k].filter(x => x.mascotaId !== m.id));
      if (est.filtro === m.id) est.filtro = 'todas';
      guardar(); cerrarHoja(); pintar();
    };
  });
}
function reducirFoto(archivo, listo) {
  const r = new FileReader();
  r.onload = () => {
    const img = new Image();
    img.onload = () => {
      const L = 400, e = Math.min(1, L / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * e); c.height = Math.round(img.height * e);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      listo(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => aviso('No se pudo leer la foto');
    img.src = r.result;
  };
  r.readAsDataURL(archivo);
}

function verMascota(m) {
  if (!m) return;
  const datos = [['Especie', m.especie], ['Raza', m.raza], ['Sexo', m.sexo], ['Color', m.color],
    ['Nacimiento', m.nacimiento ? `${fechaCorta(m.nacimiento)} (${edad(m.nacimiento)})` : ''], ['Microchip', m.microchip],
    ['Esterilizado', m.esterilizado ? 'Sí' : ''], ['Alergias', m.alergias], ['Notas', m.notas]].filter(x => x[1]);
  const ultPeso = db.pesos.filter(p => p.mascotaId === m.id).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  if (ultPeso) datos.push(['Peso', `${String(ultPeso.kg).replace('.', ',')} kg`]);
  const dir = encodeURIComponent(m.vetDir || m.vetNombre || '');
  abrirHoja(`<div class="hoja-cab"><button data-cerrar>Cerrar</button><h2>${esc(m.nombre)}</h2><button id="editar">Editar</button></div>
    <div class="foto-sel"><div class="avatar grande">${m.foto ? `<img src="${m.foto}">` : icoMascota(m)}</div></div>
    <div class="tarjeta"><dl class="datos-ficha">${datos.map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') || '<dd>Sin datos todavía</dd>'}</dl></div>
    <div class="seccion">Veterinario</div>
    <div class="tarjeta">${m.vetNombre || m.vetTel || m.vetDir ? `<div class="titulo-fila">${esc(m.vetNombre || 'Veterinario')}</div><div class="sub">${esc(m.vetTel)} ${m.vetDir ? '· ' + esc(m.vetDir) : ''}</div>` : '<div class="sub">Añade su veterinario en Editar.</div>'}
    <div class="botones">${m.vetTel ? `<a class="boton" href="tel:${esc(m.vetTel.replace(/[^\d+]/g, ''))}">📞 Llamar</a>` : ''}
    ${dir ? `<a class="boton sec" href="https://maps.apple.com/?q=${dir}" target="_blank">🗺️ Ver en mapa</a>` : ''}
    <a class="boton sec" href="https://maps.apple.com/?q=${encodeURIComponent('veterinario urgencias 24 horas')}" target="_blank" style="grid-column:1/-1">🚑 Buscar urgencias veterinarias</a></div></div>
    <button class="boton sec" id="compartir">📤 Compartir ficha</button>`, h => {
    h.querySelector('#editar').onclick = () => editarMascota(m);
    h.querySelector('#compartir').onclick = () => compartirTexto(`Ficha de ${m.nombre}`, textoFicha(m));
  });
}
function textoFicha(m) {
  const l = [`🐾 Ficha de ${m.nombre}`];
  [['Especie', m.especie], ['Raza', m.raza], ['Sexo', m.sexo], ['Color', m.color], ['Nacimiento', m.nacimiento && `${fechaCorta(m.nacimiento)} (${edad(m.nacimiento)})`],
   ['Microchip', m.microchip], ['Esterilizado', m.esterilizado && 'Sí'], ['Alergias', m.alergias], ['Notas', m.notas],
   ['Veterinario', [m.vetNombre, m.vetTel, m.vetDir].filter(Boolean).join(' · ')]].forEach(([k, v]) => v && l.push(`${k}: ${v}`));
  const vac = db.citas.filter(c => c.mascotaId === m.id && c.tipo === 'vacuna' && c.hecha).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 8);
  if (vac.length) { l.push('', 'Últimas vacunas:'); vac.forEach(c => l.push(`- ${fechaCorta(c.fecha)}: ${c.titulo || 'Vacuna'}`)); }
  const prox = db.citas.filter(c => c.mascotaId === m.id && !c.hecha).sort((a, b) => a.fecha.localeCompare(b.fecha)).slice(0, 5);
  if (prox.length) { l.push('', 'Próximas citas:'); prox.forEach(c => l.push(`- ${fechaCorta(c.fecha)}: ${c.titulo || (TIPOS_CITA[c.tipo] || {}).n}`)); }
  l.push('', `Enviado con ${APP.nombre} · Creado por ${APP.creador}`);
  return l.join('\n');
}
async function compartirTexto(titulo, texto) {
  if (nativa()) return aNativa({ accion: 'compartirTexto', texto });
  if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); } catch (e) {} return; }
  try { await navigator.clipboard.writeText(texto); aviso('Copiado. Pégalo donde quieras.'); } catch (e) { aviso('No se pudo compartir'); }
}

/* Rutina */
function editarRutina(r) {
  const n = !r; r = r || { tipo: 'comida', hora: '08:00', dias: [0, 1, 2, 3, 4, 5, 6], aviso: true, mascotaId: mascotaPorDefecto() };
  let dias = [...(r.dias || [])];
  abrirHoja(cabForm(n ? 'Nueva rutina' : 'Editar rutina') + `
    ${campo('Mascota', `<select name="mascotaId">${opcionesMascota(r.mascotaId)}</select>`)}
    ${campo('Tipo', `<select name="tipo">${Object.entries(TIPOS_RUTINA).map(([k, t]) => `<option value="${k}" ${k === r.tipo ? 'selected' : ''}>${t.i} ${t.n}</option>`).join('')}</select>`)}
    ${campo('Nombre (opcional)', `<input name="nombre" value="${esc(r.nombre)}" placeholder="Ej: Desayuno, pienso, paseo largo…">`)}
    <div class="dos">${campo('Hora', `<input type="time" name="hora" value="${esc(r.hora)}">`)}${campo('Cantidad', `<input name="cantidad" value="${esc(r.cantidad)}" placeholder="Ej: 150 g">`)}</div>
    <div class="campo"><label>Días</label><div class="dias">${DSEM.map((d, i) => `<button type="button" data-d="${i}" class="${dias.includes(i) ? 'si' : ''}">${d}</button>`).join('')}</div></div>
    <div class="campo"><div class="interruptor">🔔 Avisarme a esa hora <input type="checkbox" name="aviso" ${r.aviso ? 'checked' : ''}></div></div>
    ${n ? '' : '<button class="boton peligro" id="borrar">Borrar rutina</button>'}`, h => {
    h.querySelectorAll('.dias button').forEach(b => b.onclick = () => { const d = +b.dataset.d; const i = dias.indexOf(d); i >= 0 ? dias.splice(i, 1) : dias.push(d); b.classList.toggle('si'); });
    h.querySelector('#guardar').onclick = () => {
      const v = leer(h);
      if (!dias.length) return aviso('Elige al menos un día');
      if (!v.hora) return aviso('Pon una hora');
      Object.assign(r, v, { dias: dias.sort() });
      if (n) { r.id = nuevoId(); db.rutinas.push(r); }
      guardar(); cerrarHoja(); pintar(); aviso('Rutina guardada');
    };
    const b = h.querySelector('#borrar');
    if (b) b.onclick = () => { if (confirm('¿Borrar esta rutina?')) { db.rutinas = db.rutinas.filter(x => x.id !== r.id); guardar(); cerrarHoja(); pintar(); } };
  });
}

/* Cita */
function editarCita(c) {
  const n = !c || !c.id; c = Object.assign({ tipo: 'vacuna', fecha: hoyStr(), hora: '', repetir: 0, unidad: 'años', antelacion: 1, mascotaId: mascotaPorDefecto() }, c || {});
  abrirHoja(cabForm(n ? 'Nueva cita' : 'Editar cita') + `
    ${campo('Mascota', `<select name="mascotaId">${opcionesMascota(c.mascotaId)}</select>`)}
    ${campo('Tipo', `<select name="tipo">${Object.entries(TIPOS_CITA).map(([k, t]) => `<option value="${k}" ${k === c.tipo ? 'selected' : ''}>${t.i} ${t.n}</option>`).join('')}</select>`)}
    ${campo('Título', `<input name="titulo" value="${esc(c.titulo)}" placeholder="Ej: Rabia, revisión anual…">`)}
    <div class="dos">${campo('Fecha', `<input type="date" name="fecha" value="${esc(c.fecha)}">`)}${campo('Hora (opcional)', `<input type="time" name="hora" value="${esc(c.hora)}">`)}</div>
    ${campo('Lugar', `<input name="lugar" value="${esc(c.lugar)}" placeholder="Clínica…">`)}
    <div class="dos">${campo('Repetir cada', `<input type="number" name="repetir" min="0" inputmode="numeric" value="${esc(c.repetir || '')}" placeholder="No repetir">`)}
    ${campo('Unidad', `<select name="unidad">${['dias', 'semanas', 'meses', 'años'].map(u => `<option value="${u}" ${u === c.unidad ? 'selected' : ''}>${u === 'dias' ? 'días' : u}</option>`).join('')}</select>`)}</div>
    ${campo('Avisarme antes', `<select name="antelacion">${[[0, 'Solo el mismo día'], [1, '1 día antes'], [2, '2 días antes'], [3, '3 días antes'], [7, '1 semana antes'], [14, '2 semanas antes']].map(([v, t]) => `<option value="${v}" ${+c.antelacion === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${campo('Coste (€, opcional)', `<input type="number" step="0.01" inputmode="decimal" name="coste" value="${esc(c.coste)}">`)}
    ${campo('Notas', `<textarea name="notas">${esc(c.notas)}</textarea>`)}
    ${n ? '' : '<button class="boton peligro" id="borrar">Borrar cita</button>'}`, h => {
    h.querySelector('#guardar').onclick = () => {
      const v = leer(h);
      if (!v.fecha) return aviso('Pon una fecha');
      v.repetir = Number(v.repetir) || 0; v.antelacion = Number(v.antelacion) || 0;
      Object.assign(c, v);
      if (n) { c.id = nuevoId(); c.hecha = false; db.citas.push(c); }
      guardar(); cerrarHoja(); pintar(); aviso('Cita guardada');
    };
    const b = h.querySelector('#borrar');
    if (b) b.onclick = () => { if (confirm('¿Borrar esta cita?')) { db.citas = db.citas.filter(x => x.id !== c.id); guardar(); cerrarHoja(); pintar(); } };
  });
}
function verCita(c) {
  if (!c) return;
  const t = TIPOS_CITA[c.tipo] || TIPOS_CITA.otra;
  abrirHoja(`<div class="hoja-cab"><button data-cerrar>Cerrar</button><h2>${t.i} ${t.n}</h2><button id="editar">Editar</button></div>
    <div class="tarjeta"><div class="titulo-fila" style="font-size:19px">${esc(c.titulo || t.n)}</div>
    <dl class="datos-ficha" style="margin-top:10px"><dt>Mascota</dt><dd>${esc(nombreM(c.mascotaId))}</dd><dt>Fecha</dt><dd>${fechaBonita(c.fecha)}${c.hora ? ', ' + esc(c.hora) : ''}</dd>
    ${c.lugar ? `<dt>Lugar</dt><dd>${esc(c.lugar)}</dd>` : ''}${c.repetir ? `<dt>Se repite</dt><dd>Cada ${c.repetir} ${c.unidad === 'dias' ? 'días' : c.unidad}</dd>` : ''}
    ${c.coste ? `<dt>Coste</dt><dd>${euros(c.coste)}</dd>` : ''}${c.notas ? `<dt>Notas</dt><dd>${esc(c.notas)}</dd>` : ''}<dt>Estado</dt><dd>${c.hecha ? '✅ Hecha' : '⏳ Pendiente'}</dd></dl></div>
    ${c.hecha ? '<button class="boton sec" id="deshacer">Marcar como pendiente</button>' : `<button class="boton" id="hecha">✅ Marcar como hecha${c.repetir ? ' y programar la siguiente' : ''}</button>`}`, h => {
    h.querySelector('#editar').onclick = () => editarCita(c);
    const b1 = h.querySelector('#hecha'); if (b1) b1.onclick = () => { cerrarHoja(); marcarCitaHecha(c.id); };
    const b2 = h.querySelector('#deshacer'); if (b2) b2.onclick = () => { c.hecha = false; guardar(); cerrarHoja(); pintar(); };
  });
}
function marcarCitaHecha(id) {
  const c = db.citas.find(x => x.id === id); if (!c) return;
  c.hecha = true;
  let msg = 'Cita marcada como hecha ✅';
  if (c.repetir) {
    const sig = Object.assign({}, c, { id: nuevoId(), hecha: false, fecha: sumarIntervalo(c.fecha, c.repetir, c.unidad) });
    db.citas.push(sig); msg = `Hecha ✅ Siguiente: ${fechaCorta(sig.fecha)}`;
  }
  if (c.coste && !db.gastos.some(g => g.citaId === c.id)) db.gastos.push({ id: nuevoId(), citaId: c.id, mascotaId: c.mascotaId, fecha: c.fecha, categoria: 'veterinario', concepto: c.titulo || (TIPOS_CITA[c.tipo] || {}).n, importe: Number(c.coste) });
  guardar(); pintar(); aviso(msg);
}

/* Peso */
function editarPeso(p) {
  const n = !p; p = p || { fecha: hoyStr(), mascotaId: mascotaPorDefecto() };
  abrirHoja(cabForm(n ? 'Nuevo peso' : 'Editar peso') + `
    ${campo('Mascota', `<select name="mascotaId">${opcionesMascota(p.mascotaId)}</select>`)}
    <div class="dos">${campo('Fecha', `<input type="date" name="fecha" value="${esc(p.fecha)}">`)}${campo('Peso (kg)', `<input type="number" step="0.01" inputmode="decimal" name="kg" value="${esc(p.kg)}">`)}</div>
    ${n ? '' : '<button class="boton peligro" id="borrar">Borrar</button>'}`, h => {
    h.querySelector('#guardar').onclick = () => {
      const v = leer(h); v.kg = Number(String(v.kg).replace(',', '.'));
      if (!v.kg || v.kg <= 0) return aviso('Escribe el peso');
      Object.assign(p, v); if (n) { p.id = nuevoId(); db.pesos.push(p); }
      guardar(); cerrarHoja(); est.p = 'salud'; est.salud = 'peso'; pintar();
    };
    const b = h.querySelector('#borrar'); if (b) b.onclick = () => { if (confirm('¿Borrar este peso?')) { db.pesos = db.pesos.filter(x => x.id !== p.id); guardar(); cerrarHoja(); pintar(); } };
  });
}

/* Gasto */
function editarGasto(g) {
  const n = !g; g = g || { fecha: hoyStr(), categoria: 'comida', mascotaId: mascotaPorDefecto() };
  abrirHoja(cabForm(n ? 'Nuevo gasto' : 'Editar gasto') + `
    ${campo('Mascota', `<select name="mascotaId">${opcionesMascota(g.mascotaId, true)}</select>`)}
    <div class="dos">${campo('Importe (€)', `<input type="number" step="0.01" inputmode="decimal" name="importe" value="${esc(g.importe)}">`)}${campo('Fecha', `<input type="date" name="fecha" value="${esc(g.fecha)}">`)}</div>
    ${campo('Categoría', `<select name="categoria">${Object.entries(CAT_GASTO).map(([k, t]) => `<option value="${k}" ${k === g.categoria ? 'selected' : ''}>${t}</option>`).join('')}</select>`)}
    ${campo('Concepto', `<input name="concepto" value="${esc(g.concepto)}" placeholder="Ej: Saco de pienso 12 kg">`)}
    ${n ? '' : '<button class="boton peligro" id="borrar">Borrar</button>'}`, h => {
    h.querySelector('#guardar').onclick = () => {
      const v = leer(h); v.importe = Number(String(v.importe).replace(',', '.'));
      if (!v.importe) return aviso('Escribe el importe');
      Object.assign(g, v); if (n) { g.id = nuevoId(); db.gastos.push(g); }
      guardar(); cerrarHoja(); est.p = 'salud'; est.salud = 'gastos'; pintar();
    };
    const b = h.querySelector('#borrar'); if (b) b.onclick = () => { if (confirm('¿Borrar este gasto?')) { db.gastos = db.gastos.filter(x => x.id !== g.id); guardar(); cerrarHoja(); pintar(); } };
  });
}

/* ---------- Avisos ---------- */
function listaAvisos(dias = 14, desde = Date.now()) {
  const l = [], h = hoyStr();
  const en = (f, hora) => { const [a, b] = (hora || '09:00').split(':').map(Number); const d = aFecha(f); d.setHours(a, b, 0, 0); return d.getTime(); };
  for (let i = 0; i <= dias; i++) {
    const f = sumarDias(h, i);
    db.rutinas.filter(r => r.aviso && (r.dias || []).includes(diaSemana(f))).forEach(r => {
      const t = TIPOS_RUTINA[r.tipo] || TIPOS_RUTINA.otra;
      l.push({ id: `r-${r.id}-${f}`, cuando: en(f, r.hora), titulo: `${t.i} ${nombreM(r.mascotaId)}: ${r.nombre || t.n}`, cuerpo: r.cantidad ? `Cantidad: ${r.cantidad}` : `Es la hora (${r.hora})` });
    });
    db.mascotas.filter(m => m.nacimiento && m.nacimiento.slice(5) === f.slice(5) && m.nacimiento < f).forEach(m =>
      l.push({ id: `b-${m.id}-${f}`, cuando: en(f, '09:00'), titulo: `🎂 ¡Hoy es el cumple de ${m.nombre}!`, cuerpo: 'Felicidades 🎉' }));
  }
  db.citas.filter(c => !c.hecha && c.fecha >= h).forEach(c => {
    const t = TIPOS_CITA[c.tipo] || TIPOS_CITA.otra, tit = `${t.i} ${nombreM(c.mascotaId)}: ${c.titulo || t.n}`;
    if (c.antelacion > 0) l.push({ id: `c-${c.id}-a`, cuando: en(sumarDias(c.fecha, -c.antelacion), '09:00'), titulo: tit, cuerpo: `${c.antelacion === 1 ? 'Mañana' : `En ${c.antelacion} días`}: ${fechaBonita(c.fecha)}${c.hora ? ' a las ' + c.hora : ''}` });
    l.push({ id: `c-${c.id}-d`, cuando: en(c.fecha, '09:00'), titulo: tit, cuerpo: `Hoy${c.hora ? ' a las ' + c.hora : ''}${c.lugar ? ' · ' + c.lugar : ''}` });
    if (c.hora) l.push({ id: `c-${c.id}-h`, cuando: en(c.fecha, c.hora) - 2 * 3600000, titulo: tit, cuerpo: `Dentro de 2 horas (${c.hora})${c.lugar ? ' · ' + c.lugar : ''}` });
  });
  return l.filter(a => a.cuando > desde).sort((a, b) => a.cuando - b.cuando);
}
let tProg, tReloj;
function programarAvisos() {
  clearTimeout(tProg);
  tProg = setTimeout(() => {
    if (nativa()) { aNativa({ accion: 'programar', avisos: db.ajustes.avisos ? listaAvisos(30).slice(0, 60) : [] }); return; }
  }, 300);
}
// Versión web: mientras la app está abierta, comprueba cada 30 s
function relojAvisosWeb() {
  if (nativa()) return;
  clearInterval(tReloj);
  tReloj = setInterval(() => {
    if (!db.ajustes.avisos || !('Notification' in window) || Notification.permission !== 'granted') return;
    const ahora = Date.now();
    const llegados = listaAvisos(1, ahora - 120000).filter(a => a.cuando <= ahora);
    let cambio = false;
    llegados.forEach(a => { if (!db.ajustes.avisados[a.id]) { db.ajustes.avisados[a.id] = 1; cambio = true; notificar(a.titulo, a.cuerpo); } });
    if (cambio) { if (Object.keys(db.ajustes.avisados).length > 400) db.ajustes.avisados = {}; localStorage.setItem(CLAVE, JSON.stringify(db)); }
  }, 30000);
}
async function notificar(titulo, cuerpo) {
  try {
    const reg = navigator.serviceWorker && await navigator.serviceWorker.getRegistration();
    if (reg) reg.showNotification(titulo, { body: cuerpo, icon: 'iconos/icono-192.png', badge: 'iconos/icono-192.png' });
    else new Notification(titulo, { body: cuerpo });
  } catch (e) { aviso(titulo); }
}
async function pedirPermisoAvisos() {
  if (nativa()) return aNativa({ accion: 'permiso' });
  if (!('Notification' in window)) return aviso('Para avisos: añade la app a la pantalla de inicio (iOS 16.4+) o usa “Añadir al Calendario”.');
  const p = await Notification.requestPermission();
  db.ajustes.avisos = p === 'granted'; guardar(); abrirAjustes();
  aviso(p === 'granted' ? 'Avisos activados ✅' : 'Avisos no permitidos');
}

/* ---------- Calendario del iPhone (.ics) ---------- */
function crearICS() {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', `PRODID:-//${APP.creador}//${APP.nombre}//ES`, 'CALSCALE:GREGORIAN', `X-WR-CALNAME:${APP.nombre}`];
  const tx = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const f8 = s => s.replace(/-/g, '');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const alarma = (trig, desc) => ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${tx(desc)}`, `TRIGGER:${trig}`, 'END:VALARM'];
  const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
  db.citas.filter(c => !c.hecha && c.fecha >= sumarDias(hoyStr(), -1)).forEach(c => {
    const t = TIPOS_CITA[c.tipo] || TIPOS_CITA.otra, tit = `${t.i} ${nombreM(c.mascotaId)}: ${c.titulo || t.n}`;
    L.push('BEGIN:VEVENT', `UID:cita-${c.id}@mimascota`, `DTSTAMP:${stamp}`, `SUMMARY:${tx(tit)}`);
    if (c.hora) { const ini = f8(c.fecha) + 'T' + c.hora.replace(':', '') + '00'; const [a, b] = c.hora.split(':').map(Number); const fin = f8(c.fecha) + 'T' + dosD(Math.min(a + 1, 23)) + dosD(b) + '00'; L.push(`DTSTART:${ini}`, `DTEND:${fin}`); }
    else L.push(`DTSTART;VALUE=DATE:${f8(c.fecha)}`, `DTEND;VALUE=DATE:${f8(sumarDias(c.fecha, 1))}`);
    if (c.lugar) L.push(`LOCATION:${tx(c.lugar)}`);
    if (c.notas) L.push(`DESCRIPTION:${tx(c.notas)}`);
    if (c.hora) L.push(...alarma('-PT2H', tit)); else L.push(...alarma('PT9H', tit));
    if (c.antelacion > 0) L.push(...alarma(`-P${c.antelacion}D`, tit));
    L.push('END:VEVENT');
  });
  db.rutinas.filter(r => r.hora && (r.dias || []).length).forEach(r => {
    const t = TIPOS_RUTINA[r.tipo] || TIPOS_RUTINA.otra, tit = `${t.i} ${nombreM(r.mascotaId)}: ${r.nombre || t.n}${r.cantidad ? ' (' + r.cantidad + ')' : ''}`;
    let f = hoyStr(); while (!r.dias.includes(diaSemana(f))) f = sumarDias(f, 1);
    const [a, b] = r.hora.split(':').map(Number), finMin = a * 60 + b + 15;
    L.push('BEGIN:VEVENT', `UID:rutina-${r.id}@mimascota`, `DTSTAMP:${stamp}`, `SUMMARY:${tx(tit)}`,
      `DTSTART:${f8(f)}T${dosD(a)}${dosD(b)}00`, `DTEND:${f8(f)}T${dosD(Math.min(23, Math.floor(finMin / 60)))}${dosD(finMin >= 1440 ? 59 : finMin % 60)}00`,
      `RRULE:FREQ=WEEKLY;BYDAY=${r.dias.map(d => BYDAY[d]).join(',')}`);
    if (r.aviso) L.push(...alarma('PT0M', tit));
    L.push('END:VEVENT');
  });
  db.mascotas.filter(m => m.nacimiento).forEach(m => {
    L.push('BEGIN:VEVENT', `UID:cumple-${m.id}@mimascota`, `DTSTAMP:${stamp}`, `SUMMARY:${tx('🎂 Cumpleaños de ' + m.nombre)}`,
      `DTSTART;VALUE=DATE:${f8(m.nacimiento)}`, `DTEND;VALUE=DATE:${f8(sumarDias(m.nacimiento, 1))}`, 'RRULE:FREQ=YEARLY', ...alarma('PT9H', 'Cumpleaños de ' + m.nombre), 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n');
}
async function compartirArchivo(nombre, contenido, tipo) {
  if (nativa()) return aNativa({ accion: 'compartirArchivo', nombre, contenido });
  const archivo = new File([contenido], nombre, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [archivo] })) { try { await navigator.share({ files: [archivo], title: nombre }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const url = URL.createObjectURL(archivo), a = document.createElement('a');
  a.href = url; a.download = nombre; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* ---------- Ajustes ---------- */
function abrirAjustes() {
  const modo = nativa() ? 'App para iPhone' : (window.navigator.standalone || matchMedia('(display-mode: standalone)').matches) ? 'App en pantalla de inicio' : 'Navegador';
  abrirHoja(`<div class="hoja-cab"><span></span><h2>Ajustes</h2><button data-cerrar>Cerrar</button></div>
    <div class="seccion">Avisos</div>
    <div class="tarjeta"><div class="fila"><div class="crece"><div class="titulo-fila">Estado</div><div class="sub">${db.ajustes.avisos ? '🔔 Activados' : '🔕 Desactivados'}</div></div></div>
    <div class="botones"><button class="boton" id="permiso">Permitir avisos</button><button class="boton sec" id="probar">Probar aviso</button></div>
    ${nativa() ? '' : `<p class="nota">En la versión web, iPhone solo avisa con la app abierta. Para recibir los avisos siempre, pulsa “Añadir al Calendario”: tus citas, rutinas y cumpleaños pasan al Calendario del iPhone con sus alarmas. Repítelo cuando cambies algo.</p>`}
    <button class="boton sec" id="ics">📅 Añadir al Calendario del iPhone</button></div>
    <div class="seccion">Copia de seguridad</div>
    <div class="tarjeta"><p class="nota" style="margin-top:0">Tus datos se guardan solo en este iPhone. Guarda una copia de vez en cuando (en Archivos, iCloud Drive o envíatela por correo).</p>
    <div class="botones"><button class="boton" id="exportar">💾 Guardar copia</button><button class="boton sec" id="importar">📂 Restaurar copia</button></div></div>
    <div class="seccion">Acerca de</div>
    <div class="tarjeta acerca"><div class="logo">🐾</div><b>${APP.nombre}</b><div class="sub">Versión ${APP.version} para iPhone · ${modo}</div>
    <p style="margin:12px 0 4px;font-weight:700">Creado por ${APP.creador}</p><div class="sub">© ${new Date().getFullYear()} ${APP.creador}. Todos los derechos reservados.</div></div>
    <button class="boton peligro" id="borrartodo">Borrar todos los datos</button>`, h => {
    h.querySelector('#permiso').onclick = pedirPermisoAvisos;
    h.querySelector('#probar').onclick = () => {
      if (nativa()) return aNativa({ accion: 'probar' });
      if (!('Notification' in window) || Notification.permission !== 'granted') return aviso('Primero pulsa “Permitir avisos”');
      notificar('🐾 Mi Compi Pet', 'Así se verán tus avisos');
    };
    h.querySelector('#ics').onclick = () => {
      if (!db.citas.length && !db.rutinas.length && !db.mascotas.some(m => m.nacimiento)) return aviso('Aún no hay nada que añadir');
      compartirArchivo('MiCompiPet-calendario.ics', crearICS(), 'text/calendar');
    };
    h.querySelector('#exportar').onclick = () => compartirArchivo(`MiCompiPet-copia-${hoyStr()}.json`, JSON.stringify(Object.assign({ app: APP.nombre, creador: APP.creador, fechaCopia: new Date().toISOString() }, db)), 'application/json');
    h.querySelector('#importar').onclick = () => $('#archivo-copia').click();
    h.querySelector('#borrartodo').onclick = () => {
      if (!confirm('¿Seguro? Se borrarán TODAS las mascotas y sus datos.')) return;
      if (!confirm('Última confirmación: esto no se puede deshacer.')) return;
      db = vacio(); est.filtro = 'todas'; guardar(); cerrarHoja(); pintar();
    };
  });
}
$('#archivo-copia').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const d = JSON.parse(r.result);
      if (!d || !Array.isArray(d.mascotas)) throw 0;
      if (!confirm(`Copia con ${d.mascotas.length} mascota(s). ¿Sustituir los datos actuales?`)) return;
      db = Object.assign(vacio(), d); ['app', 'creador', 'fechaCopia'].forEach(k => delete db[k]);
      db.ajustes = Object.assign(vacio().ajustes, d.ajustes || {});
      est.filtro = 'todas'; guardar(); cerrarHoja(); pintar(); aviso('Copia restaurada ✅');
    } catch (err) { aviso('Ese archivo no es una copia válida'); }
    e.target.value = '';
  };
  r.readAsText(f);
};

/* ---------- Arranque ---------- */
document.addEventListener('visibilitychange', () => { if (!document.hidden) { pintar(); programarAvisos(); } });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
pintar();
programarAvisos();
relojAvisosWeb();
setTimeout(() => $('#bienvenida').classList.add('fuera'), 1100);
