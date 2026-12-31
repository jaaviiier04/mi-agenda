'use strict';

/* ===== AJUSTES ===== */
const ZONA = 'Europe/Madrid';
const ALTO_HORA = 54; // debe coincidir con --hora en estilo.css
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const CATEGORIAS = [
  { id: 'personal', nombre: 'Personal', color: '#ee9db8' },
  { id: 'estudios', nombre: 'Estudios', color: '#a9cfa4' },
  { id: 'casa', nombre: 'Casa', color: '#f0bd7c' },
  { id: 'importante', nombre: 'Importante', color: '#f58d7c' },
  { id: 'ocio', nombre: 'Ocio', color: '#c9b0ea' },
  { id: 'otros', nombre: 'Otros', color: '#b3a5a9' }
];

/* ===== FECHAS (siempre como texto "2026-12-30") ===== */
function ahora() {
  const p = {};
  new Intl.DateTimeFormat('en-GB', {
    timeZone: ZONA, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'
  }).formatToParts(new Date()).forEach((x) => { p[x.type] = x.value; });
  return { fecha: `${p.year}-${p.month}-${p.day}`, minutos: Number(p.hour) * 60 + Number(p.minute) };
}
const aFecha = (f) => new Date(f + 'T00:00:00Z');
const aTexto = (d) => d.toISOString().slice(0, 10);
function sumarDias(f, n) { const d = aFecha(f); d.setUTCDate(d.getUTCDate() + n); return aTexto(d); }
function sumarMeses(f, n) {
  const d= aFecha(f), dia = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n); 
  const ultimo = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimo));
  return aTexto(d);
}
const lunesDe = (f) => sumarDias(f, -((aFecha(f).getUTCDay() + 6) % 7));
const partes = (f) => ({ anio: +f.slice(0, 4), mes: +f.slice(5, 7) - 1, dia: +f.slice(8, 10) });
const aMinutos = (h) => +h.slice(0, 2) * 60 + +h.slice(3, 5);
const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);

/* ===== MEMORIA DEL NAVEGADOR ===== */
function leer(clave, porDefecto) {
  try { const v = localStorage.getItem('mi-agenda-' + clave); return v === null ? porDefecto : JSON.parse(v); } catch (e) { return porDefecto; }
}
function guardar(clave, valor) {
  try { localStorage.setItem('mi-agenda-' + clave, JSON.stringify(valor)); } catch (e) { /* sin memoria no pasa nada */ }
}

/* ===== TAREAS DE EJEMPLO (en la fase 4 serán las tuyas) ===== */
const lunes = lunesDe(ahora().fecha);
const ejemplo = (id, dia, inicio, fin, titulo, categoria, descripcion) =>
  ({ id, fecha: sumarDias(lunes, dia), inicio, fin, titulo, categoria, descripcion });
const tareas = [
  ejemplo('1', 0, '09:00', '10:30', 'Entregar trabajo', 'estudios', 'Revisar bibliografía y subir el PDF'),
  ejemplo('2', 0, '18:00', '19:00', 'Gimnasio', 'ocio', 'Piernas y estirar'),
  ejemplo('3', 1, '11:00', '12:00', 'Llamar al seguro', 'importante', 'Póliza a mano'),
    ejemplo('4', 1, '17:00', '19:00', 'Limpiar cocina', 'casa', '[x] Horno\n[x] Nevera\n[ ] Armarios'),
  ejemplo('5', 2, '10:00', '12:00', 'Compras', 'casa', '[x] leche\n[ ] huevos\n[ ] pan\n[ ] fruta\n[ ] café'),
  ejemplo('6', 2, '11:00', '12:30', 'Médico', 'importante', 'Llevar la tarjeta'),
  ejemplo('7', 2, '17:00', '18:30', 'Estudiar historia', 'estudios', 'Temas 4 y 5, hacer esquema'),
  ejemplo('8', 3, '', '', 'Cena en casa', 'personal', 'Comprar uvas'),
  ejemplo('9', 4, '13:00', '14:30', 'Comida familiar', 'personal', 'Llevar el postre y las fotos'),
  ejemplo('10', 5, '10:00', '11:30', 'Ruta por la sierra', 'ocio', 'Agua, bocadillo y botas'),
  ejemplo('11', 6, '18:00', '19:30', 'Plan semanal', 'otros', 'Mirar exámenes y turnos')
];

/* ===== ESTADO ===== */
const esMovil = () => window.matchMedia('(max-width: 800px)').matches; 
const estado = {
  vista: leer('vista', esMovil() ? 'dia' : 'semana'),
  fecha: ahora().fecha, 
  mini: ahora().fecha,
  ocultas: leer('ocultas', []),
  abiertas: new Set()
};
if (!['mes', 'semana', 'dia'].includes(estado.vista)) estado.vista = 'semana';

/* ===== AYUDAS PARA DIBUJAR ===== */
const $ = (id) => document.getElementById(id);
function crear(tipo, clase, texto) {
  const e = document.createElement(tipo);
  if (clase) e.className = clase; 
  if (texto !== undefined) e.textContent = texto;
  if (tipo === 'button') e.type = 'button';
  return e; 
}
const colorDe = (t) => (CATEGORIAS.find((c) => c.id === t.categoria) || CATEGORIAS[5]).color;
function tareasDe(fecha) {
  return tareas.filter((t) => t.fecha === fecha && !estado.ocultas.includes(t.categoria))
    .sort((a, b) => a.inicio.localeCompare(b.inicio) || a.titulo.localeCompare(b.titulo));
}
let relojMensaje;
function avisar(texto) {
  $('mensaje').textContent = texto; 
  $('mensaje').classList.add('visible');
  clearTimeout(relojMensaje);
  relojMensaje = setTimeout(() => $('mensaje').classList.remove('visible'), 3000);
}
function irADia(fecha) { estado.fecha = fecha; estado.mini = fecha; cambiarVista('dia'); }

/* ===== DIBUJAR UNA TAREA ===== */
function tituloTarea(t) {
  const titulo = crear('div', 'tarea-titulo');
  titulo.append(crear('span', 'punto'), crear('span', '', t.titulo));
  return titulo; 
}
function dibujarTarea(t) {
  const caja = crear('div', 'tarea' + (estado.abiertas.has(t.id) ? ' abierta' : ''));
  caja.style.setProperty('--color', colorDe(t));
  const dentro = crear('div', 'tarea-contenido');
  dentro.append(tituloTarea(t));
  t.descripcion.split('\n').forEach((linea, n) => {
    const m = linea.match(/^\[( |x)\] ?(.*)$/);
    if (!m) { if (linea) dentro.append(crear('div', 'tarea-linea', linea)); return; }
    const casilla = crear('button', 'casilla');
    casilla.setAttribute('aria-pressed', String(m[1] === 'x'));
    casilla.append(crear('i'), crear('span', '', m[2]));
    casilla.addEventListener('click', () => {
      const lineas = t.descripcion.split('\n');
      lineas[n] = (m[1] === 'x' ? '[ ] ' : '[x] ') + m[2];
      t.descripcion = lineas.join('\n');
      dibujar();
    });
    dentro.append(casilla);
  });
  const mas = crear('button', 'ver-mas', estado.abiertas.has(t.id) ? 'ver menos' : 'ver más');
  mas.hidden = true;
  mas.addEventListener('click', () => {
    if (estado.abiertas.has(t.id)) estado.abiertas.delete(t.id); else estado.abiertas.add(t.id);
    dibujar();
  });
  caja.append(dentro, mas);
  return caja;
}
function revisarVerMas() {
  document.querySelectorAll('#calendario .tarea').forEach((caja) => {
    const dentro = caja.querySelector('.tarea-contenido');
    const mas = caja.querySelector('.ver-mas');
    if (mas) mas.hidden = !(caja.classList.contains('abierta') || dentro.scrollHeight > dentro.clientHeight + 2);
  });
}

/* Si varias tareas coinciden en hora, se ponen una al lado de otra */
function repartir(lista) {
  const cajas = lista.map((t) => {
    const ini = aMinutos(t.inicio);
    return { t, ini, fin: Math.min(1440, Math.max(aMinutos(t.fin), ini + 30)) };
  }).sort((a, b) => a.ini - b.ini || b.fin - a.fin);
  let grupo = [], finGrupo = -1; 
  const cerrar = () => { const total = Math.max(0, ...grupo.map((c) => c.col + 1)); grupo.forEach((c) => { c.total = total; }); grupo = []; };
  cajas.forEach((c) => {
    if (c.ini >= finGrupo) { cerrar(); finGrupo = -1; }
    const usadas = grupo.filter((g) => g.fin > c.ini).map((g) => g.col);
    c.col = 0;
    while (usadas.includes(c.col)) c.col++;
    grupo.push(c);
    finGrupo = Math.max(finGrupo, c.fin);
  });
  cerrar();
  return cajas;
}

/* ===== VISTAS DE SEMANA Y DÍA ===== */
function dibujarDias(fechas) {
  const hoy = ahora();
  const rejilla = crear('div', 'rejilla' + (fechas.length === 1 ? ' un-dia' : ''));
  rejilla.style.setProperty('--columnas', fechas.length);
  const cabecera = crear('div', 'dias');
  const horas = crear('div', 'horas');
  cabecera.append(crear('div'));
  horas.append(crear('div'));

  fechas.forEach((f) => {
    const claseHoy = f === hoy.fecha ? ' es-hoy' : '';
    const arriba = crear('div', 'dia-cabecera' + claseHoy);
    const numero = crear('button', 'dia-numero');
    numero.append(crear('b', '', partes(f).dia), crear('span', '', DIAS[(aFecha(f).getUTCDay() + 6) % 7]));
    numero.addEventListener('click', () => irADia(f));
    arriba.append(numero);
    const columna = crear('div', 'columna' + claseHoy);
    const lista = tareasDe(f);
    lista.filter((t) => !t.inicio).forEach((t) => arriba.append(dibujarTarea(t)));
    repartir(lista.filter((t) => t.inicio)).forEach((c) => {
      const caja = dibujarTarea(c.t);
      caja.style.top = c.ini / 60 * ALTO_HORA + 1 + 'px';
      caja.style.height = (c.fin - c.ini) / 60 * ALTO_HORA - 2 + 'px';
      const abierta = estado.abiertas.has(c.t.id);
      caja.style.left = abierta ? '3px' : `calc(${c.col / c.total * 100}% + 3px)`;
      caja.style.width = abierta ? 'calc(100% - 6px)' : `calc(${100 / c.total}% - 6px)`;
      columna.append(caja);
    });
    if (claseHoy) {
      const linea = crear('div', 'ahora');
      linea.id = 'linea-ahora';
      linea.style.top = hoy.minutos / 60 * ALTO_HORA + 'px';
      columna.append(linea);
    }
    cabecera.append(arriba);
    horas.append(columna);
  });
  for (let h = 1; h < 24; h++) {
    const linea = crear('div', 'hora');
    linea.style.top = h * ALTO_HORA + 'px';
    linea.append(crear('span', '', String(h).padStart(2, '0') + ':00'));
    horas.prepend(linea);
  }
  rejilla.append(cabecera, horas);
  return rejilla;
}

/* ===== VISTA DE MES ===== */
function diasDelMes(fecha) {
  const primero = fecha.slice(0, 8) + '01';
  const fin = sumarDias(sumarMeses(primero, 1), -1);
  const lista = [];
  for (let f = lunesDe(primero); f <= fin || lista.length % 7; f = sumarDias(f, 1)) lista.push(f);
  return lista; 
}
function dibujarMes() {
  const hoy = ahora().fecha;
  const mes = crear('div', 'mes');
  DIAS.forEach((d) => mes.append(crear('div', 'mes-nombre', d)));
  diasDelMes(estado.fecha).forEach((f) => {
    const fuera = f.slice(0, 7) !== estado.fecha.slice(0, 7);
    const dia = crear('div', 'mes-dia' + (f === hoy ? ' es-hoy' : '') + (fuera ? ' fuera' : ''));
    const numero = crear('button', 'mes-numero', partes(f).dia);
    numero.addEventListener('click', () => irADia(f));
    dia.append(numero);
    const lista = tareasDe(f);
    const cuantas = lista.length > 2 ? 1 : 2;
    lista.slice(0, cuantas).forEach((t) => {
      const caja = crear('button', 'tarea');
      caja.style.setProperty('--color', colorDe(t));
      caja.append(tituloTarea(t));
      const resumen = t.descripcion.replace(/^\[( |x)\] ?/gm, '').split('\n').filter(Boolean).join(', ');
      if (resumen) caja.append(crear('div', 'mes-resumen', resumen));
      caja.addEventListener('click', () => irADia(f));
      dia.append(caja);
    });
    if (lista.length > cuantas) {
      const mas = crear('button', 'mes-mas', `ver ${lista.length - cuantas} más`);
      mas.addEventListener('click', () => irADia(f));
      dia.append(mas);
    }
    mes.append(dia);
  });
  return mes;
}

/* ===== BARRA LATERAL ===== */
function dibujarMini() {
  const hoy = ahora().fecha, p = partes(estado.mini);
  $('mini-titulo').textContent = `${mayuscula(MESES[p.mes])} ${p.anio}`;
  $('mini').replaceChildren(...['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => crear('span', '', d)));
  diasDelMes(estado.mini).forEach((f) => {
    const b = crear('button', '', partes(f).dia);
    if (f.slice(0, 7) !== estado.mini.slice(0, 7)) b.classList.add('fuera');
    if (f === estado.fecha) b.classList.add('elegido');
    if (f === hoy) b.classList.add('es-hoy');
    b.setAttribute('aria-label', `${partes(f).dia} de ${MESES[partes(f).mes]}`);
    b.addEventListener('click', () => { estado.fecha = f; estado.mini = f; cerrarMenuMovil(); dibujar(); });
    $('mini').append(b);
  });
}
function dibujarCategorias() {
  $('categorias').replaceChildren(...CATEGORIAS.map((c) => {
    const fila = crear('label');
    const marca = crear('input');
    marca.type = 'checkbox';
    marca.checked = !estado.ocultas.includes(c.id);
    marca.style.setProperty('--color', c.color);
    marca.addEventListener('change', () => {
      estado.ocultas = marca.checked ? estado.ocultas.filter((x) => x !== c.id) : [...estado.ocultas, c.id];
      guardar('ocultas', estado.ocultas);
      dibujar();
    });
    fila.append(marca, crear('span', '', c.nombre));
    return fila;
  }));
}

/* ===== DIBUJAR TODO ===== */
function titulo () {
  const p = partes(estado.fecha);
  if (estado.vista === 'dia') return `${p.dia} de ${MESES[p.mes]} ${p.anio}`;
  if (estado.vista === 'semana') {
    const a = partes(lunesDe(estado.fecha)), b = partes(sumarDias(lunesDe(estado.fecha), 6));
    if (a.mes !== b.mes) {
      return `${mayuscula(MESES[a.mes].slice(0, 3))}${a.anio !== b.anio ? ' ' + a.anio : ''} - ${MESES[b.mes].slice(0, 3)} ${b.anio}`;
    }
  }
  return `${mayuscula(MESES[p.mes])} ${p.anio}`;
}
function dibujar(irALaHora) {
  const zona = $('calendario');
  const arriba = zona.scrollTop, izquierda = zona.scrollLeft;
  const semana = Array.from({ length: 7 }, (_, i) => sumarDias(lunesDe(estado.fecha), i));
  zona.replaceChildren(estado.vista === 'mes' ? dibujarMes() : dibujarDias(estado.vista === 'semana' ? semana : [estado.fecha]));
  $('titulo').textContent = titulo();
  document.querySelectorAll('[data-vista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.vista === estado.vista)));
  dibujarMini();
  revisarVerMas();
  if (irALaHora) {
    const horas = estado.vista === 'mes' ? 0 : Math.max(0, ahora().minutos / 60 - 6);
    zona.scrollTop = horas * ALTO_HORA;
    const columna = zona.querySelector('.columna.es-hoy');
    zona.scrollLeft = columna ? columna.offsetLeft - 60 : 0;
  } else {
    zona.scrollTop = arriba; 
    zona.scrollLeft = izquierda;
  }
}
function cambiarVista(vista) {
  estado.vista = vista; 
  guardar('vista', vista);
  dibujar(true);
}
function mover(n) {
  if (estado.vista === 'mes') estado.fecha = sumarMeses(estado.fecha, n);
  else estado.fecha = sumarDias(estado.fecha, estado.vista === 'semana' ? 7 * n : n);
  estado.mini = estado.fecha;
  dibujar();
}
function cerrarMenuMovil() { document.body.classList.remove('con-lateral'); }
function ponerTema(tema) {
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]').content = tema === 'claro' ? '#faf3f4' : '#1c1417';
}

/* ===== BOTONES ===== */
$('anterior').addEventListener('click', () => mover(-1));
$('siguiente').addEventListener('click', () => mover(1));
$('hoy').addEventListener('click', () => { estado.fecha = estado.mini = ahora().fecha; dibujar(true); });
document.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => cambiarVista(b.dataset.vista)));
$('mini-anterior').addEventListener('click', () => { estado.mini = sumarMeses(estado.mini, -1); dibujarMini(); });
$('mini-siguiente').addEventListener('click', () => { estado.mini = sumarMeses(estado.mini, 1); dibujarMini(); });
$('boton-menu').addEventListener('click', () => { document.body.classList.toggle(esMovil() ? 'con-lateral' : 'sin-lateral'); revisarVerMas(); });
$('fondo').addEventListener('click', cerrarMenuMovil);
$('boton-tema').addEventListener('click', () => {
  const tema = document.documentElement.dataset.tema === 'claro' ? 'oscuro' : 'claro';
  ponerTema(tema);
  guardar('tema', tema);
});
$('crear').addEventListener('click', () => { cerrarMenuMovil(); avisar('Crear tareas llega en la fase 4'); });
window.addEventListener('resize', revisarVerMas);

/* ===== ARRANCAR ===== */
ponerTema(leer('tema', 'oscuro'));
dibujarCategorias();
dibujar(true);
if(document.fonts) document.fonts.ready.then(revisarVerMas);

let ultimoDia = ahora().fecha;
setInterval(() => {
  const a = ahora();
  if (a.fecha !== ultimoDia) { ultimoDia = a.fecha; dibujar(); return; }
  const linea = $('linea-ahora');
  if (linea) linea.style.top = a.minutos / 60 * ALTO_HORA + 'px';
}, 20000);
  
  
                                        
