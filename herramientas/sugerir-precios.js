// Precios sugeridos para las piezas sin precio, calculados con las ofertas del dashboard de numismática.
// Uso:  node herramientas/sugerir-precios.js [precios.csv] [--ver]
// Imprime el enlace a precios.html con las sugerencias DESPUÉS del "#": esa parte nunca sale del navegador,
// así los datos de mercado no quedan publicados. No escribe precios en ninguna pieza.
// Lo llama generar_dashboard.ps1 cada vez que se rehace el dashboard.
'use strict';
const fs = require('fs'), path = require('path');
const { sinPrecio } = require('./sinprecio.js');
const RAIZ = path.join(__dirname, '..');
const PAGINA = 'https://miguelv3g4-ctrl.github.io/inventario-monedas/precios.html';
const CSV = process.argv.slice(2).find(a => !a.startsWith('--')) || 'C:/Users/Miguel Vega/Documents/Numismatica-CR/precios_numismatica_cr.csv';

const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

function leerCsv(texto) {
  const filas = []; let f = [], c = '', q = false;
  texto = texto.replace(/^﻿/, '');
  for (let i = 0; i < texto.length; i++) {
    const x = texto[i];
    if (q) { if (x !== '"') c += x; else if (texto[i + 1] === '"') { c += '"'; i++; } else q = false; }
    else if (x === '"') q = true;
    else if (x === ';') { f.push(c); c = ''; }
    else if (x === '\n') { f.push(c.replace(/\r$/, '')); filas.push(f); f = []; c = ''; }
    else c += x;
  }
  if (c || f.length) { f.push(c); filas.push(f); }
  return filas.slice(1).filter(r => r.length >= 4);
}

// ---------- lectura de una descripción o de un nombre de pieza ----------
const MESES = { ene: 1, feb: 2, mar: 3, abr: 4, may: 5, jun: 6, jul: 7, ago: 8, set: 9, sep: 9, oct: 10, nov: 11, dic: 12 };
function fechaDe(t) {
  t = t.replace(/\d[\d ]* (?=colon|centimo|centavo|peso)/g, ''); // «2000 colones» no es el año 2000
  let m = /\b(\d{1,2})\/(\d{1,2})\/((?:18|19|20)\d\d)\b/.exec(t);
  if (m) return { f: m[3] + '-' + +m[2] + '-' + +m[1], a: +m[3] };
  m = /\b(\d{1,2}) (?:de )?(ene|feb|mar|abr|may|jun|jul|ago|set|sep|oct|nov|dic)[a-z]* (?:de |del )?((?:18|19|20)\d\d)\b/.exec(t);
  if (m) return { f: m[3] + '-' + MESES[m[2]] + '-' + +m[1], a: +m[3] };
  m = /\b((?:18|19|20)\d\d)\b/.exec(t);
  return { f: null, a: m ? +m[1] : null };
}
function valorFacial(t) {
  t = t.replace(/\bdos colones\b/, '2 colones').replace(/\bun colon\b/, '1 colon').replace(/(\d) (000)\b/g, '$1$2');
  const m = /(?:^|[ (])(1\/2|1\/4|1\/8|½|¼|\d+) (centimos?|centavos?|colon(?:es)?|pesos?|reales?)\b/.exec(t);
  return m ? m[1].replace('½', '1/2').replace('¼', '1/4') + ' ' + m[2].slice(0, 4) : null;
}
function bancoDe(t) {
  if (/anglo/.test(t)) return 'anglo';
  if (/banco nacional|\bbncr\b/.test(t)) return 'nacional';
  if (/banco internacional|caja de conversion/.test(t)) return 'internacional';
  if (/banco central|\bbccr\b/.test(t)) return 'central';
  if (/banco de costa rica/.test(t)) return 'bcr';
  if (/republica de costa rica/.test(t)) return 'republica';
  return 'central';
}
const serieDe = t => { const m = /\bserie ([a-z])\b/.exec(t); return m ? m[1] : null; };
// rasgos que cambian el precio: la oferta y la pieza deben coincidir en todos
const RASGOS = {
  resello: t => /resell/.test(t.replace(/sin resello/g, '')),
  sello: t => /sellito|con sello|sello (de )?(los )?(150|25|50)/.test(t),
  serieBaja: t => /serie baja/.test(t),
  error: t => /\berror|corte corrido|perfora/.test(t),
  gringa: t => /gringa/.test(t),
  firmaOAS: t => /\boas\b|oscar arias/.test(t) && /billete|colones serie/.test(t),
  primeraFecha: t => /primera fecha/.test(t),
  variante: t => /variante|microletra|cospel|radar|llamativo|mayuscula|puntos masones|serie roja|eje vertical|tipo medalla/.test(t),
  formula: t => /\bformula/.test(t),
  cerosDelgados: t => /ceros delgados/.test(t)
};
const rasgos = t => Object.keys(RASGOS).filter(k => RASGOS[k](t)).join(',');
const certificada = t => /certificad|\bngc\b|\bpmg\b|\bpcgs\b|\bgrado \d/.test(t.replace(/sin certificar|certificacion no indicada|certificado de autenticidad/g, ''));
const NO_SIRVE = /rifa|\bbusca|intercambio|replica|vacio|sin la moneda|consecutiv|\bduo\b|\btrio\b|\bcombo\b|\blotes?\b|\bpar\b|pareja|precio por (los|las|el par|cartucho)|cartucho|subasta base|consulta|specimen|muestra|restaurad|maltratad|gastad|mancha|precio no (visible|indicado)/;

function prepararOfertas(filas) {
  const vistas = new Map();
  for (const [fecha, , desc, precio] of filas) {
    if (!/^\d+(\.\d+)?$/.test(precio.trim())) continue; // solo colones
    const t = norm(desc), tipo = /^billete/.test(t) ? 'billete' : /^moneda/.test(t) ? 'moneda' : null;
    if (!tipo || NO_SIRVE.test(t) || certificada(t)) continue;
    const limpio = desc.replace(/(?<!\d)(?!(?:19|20)\d\d[- ](?:19|20)\d\d)[2-8]\d{3}[- ]?\d{4}(?!\d)/g, '…'); // sin teléfonos
    const clave = t + '|' + +precio, dia = fecha.slice(0, 10);
    const o = vistas.get(clave);
    if (o) { o.veces++; if (dia < o.desde) o.desde = dia; if (dia > o.hasta) o.hasta = dia; continue; }
    vistas.set(clave, Object.assign({ tipo, t, desc: limpio, precio: +precio, veces: 1, desde: dia, hasta: dia, unc: /\bunc\b|nuevos?\b|flor de cuno|impecable/.test(t),
      valor: valorFacial(t), banco: /sin resello/.test(t) && bancoDe(t) === 'central' ? 'previo' : bancoDe(t), // «sin resello»: billete anterior al Banco Central
      serie: serieDe(t), rasgos: rasgos(t) }, fechaDe(t.split('| estado')[0])));
  }
  return [...vistas.values()];
}

// ---------- emparejar ----------
function emparejar(pz, ofertas) {
  const n = norm(pz.nombre), nada = motivo => ({ p: null, motivo });
  if (pz.seccion === 'coleccion-extranjera') return nada('Pieza extranjera: los grupos son de numismática de Costa Rica.');
  if (pz.seccion === 'replicas' || /medalla|boleto|barrita|lingote|certificado|formulario/.test(n + ' ' + norm(pz.coleccion))) return nada('Es medalla, boleto, réplica o documento: cada una es distinta y no hay forma segura de emparejarla.');
  if (pz.hoja) return emparejarConmemorativa(pz, ofertas);

  const inicio = norm(pz.notas.slice(0, 90));
  const yo = Object.assign({ valor: valorFacial(n), serie: serieDe(n), banco: /^banco central/.test(inicio) ? 'central' : bancoDe(n + ' ' + inicio), rasgos: rasgos((pz.billete ? 'billete ' : '') + n) }, fechaDe(n));
  if (!yo.valor) return nada('No se reconoce el valor facial en el nombre.');
  const rango = /\((\d{4})-(\d{4})\)/.exec(n);
  if (rango) { yo.f = null; yo.a = null; }
  let c = ofertas.filter(o => o.tipo === (pz.billete ? 'billete' : 'moneda') && o.valor === yo.valor && o.rasgos === yo.rasgos);

  if (!pz.billete) {
    c = c.filter(o => o.a === yo.a && yo.a);
    return resumir(c, 'mismo valor y año', true, 'No hay ofertas de ese valor y año (sin certificar y de la misma variedad).');
  }
  const cerca = c.filter(o => (o.banco === yo.banco || (o.banco === 'previo' && yo.banco === 'nacional')) && o.serie === yo.serie);
  const exactas = cerca.filter(o => yo.f && o.f === yo.f);
  if (exactas.length) return contraste(resumir(exactas, 'misma fecha y serie', true), cerca);
  const mismoAno = cerca.filter(o => yo.a && !o.f && o.a === yo.a);
  if (mismoAno.length) return contraste(resumir(mismoAno, 'mismo año y serie', true), cerca);
  if (!yo.serie) return nada('La pieza no tiene letra de serie y no hay una oferta con la misma fecha.');
  // de 1000 colones para arriba la letra de serie se repite entre familias (papel, polímero): sin año no sirve
  if (parseInt(yo.valor, 10) >= 1000) {
    const enRango = cerca.filter(o => rango && o.a >= +rango[1] && o.a <= +rango[2]);
    return resumir(enRango, 'serie dentro de sus años', false, 'En billetes de 1000 o más la letra de serie se repite entre familias y no hay ofertas con su año.');
  }
  const deSerie = cerca.filter(o => !o.a || (rango && o.a >= +rango[1] && o.a <= +rango[2]));
  return resumir(deSerie, rango ? 'misma serie (tu tarjeta no tiene fecha exacta)' : 'misma serie, la oferta no dice la fecha', false, 'No hay ofertas sueltas sin certificar de esa serie y variedad.');
}

// una coincidencia exacta de una o dos ofertas puede estar muy lejos de lo que piden por el resto de la serie: se avisa
function contraste(res, serie) {
  const v = serie.map(o => o.precio).sort((a, b) => a - b), med = v[Math.floor(v.length / 2)];
  if (res.p && res.n < 3 && (res.p > med * 1.8 || res.p < med / 1.8)) { res.conf = 'baja'; res.aviso += ' Ojo: por otras fechas de la misma serie piden desde ₡' + v[0] + ' hasta ₡' + v[v.length - 1] + '.'; }
  return res;
}

const TEMAS = ['independencia', 'fundacion', 'abolicion', 'anexion', 'mariposa', 'rana', 'tortuga', 'lagartija', 'cangrejo', 'conejo', 'swing', 'boyero', 'calipso', 'cimarrona', 'tope', 'ceramica', 'teatro', 'basilica', 'arenal', 'fortin', 'casona', 'faro', 'manzanillo'];
function emparejarConmemorativa(pz, ofertas) {
  const m = norm(pz.hoja.moneda), tema = TEMAS.find(x => m.includes(x)), tipo = norm(pz.hoja.tipo), bu = pz.hoja.calidad === 'BU', ms = pz.hoja.calidad === 'MS';
  const falta = 'No hay ofertas del mismo motivo en la misma presentación (' + pz.hoja.tipo + ' ' + pz.hoja.calidad + ').';
  if (!tema) return { p: null, motivo: falta };
  const c = ofertas.filter(o => {
    const t = o.t, color = /coloread|colorizad|proof/.test(t), acr = /acrilico/.test(t), est = /estuche|caja/.test(t);
    if (o.tipo !== 'moneda' || !t.includes(tema) || ms) return false;
    if (tipo === 'estuche') return est && !acr;
    return acr && !est && (bu ? !color && /\bbu\b/.test(t) : color);
  });
  return resumir(c, 'mismo motivo y presentación', true, falta);
}

function resumir(c, base, exacta, falta) {
  if (!c.length) return { p: null, motivo: falta || 'No hay ofertas que coincidan.' };
  const avisos = [];
  const sinUnc = c.filter(o => !o.unc);
  if (sinUnc.length && sinUnc.length < c.length) { c = sinUnc; avisos.push('No se contaron las ofertas «sin circular», que piden más.'); }
  else if (!sinUnc.length) avisos.push('Todas se ofrecen como sin circular: si la tuya está usada vale menos.');
  const v = c.map(o => o.precio).sort((a, b) => a - b), min = v[0], max = v[v.length - 1];
  const med = v.length % 2 ? v[(v.length - 1) / 2] : (v[v.length / 2 - 1] + v[v.length / 2]) / 2;
  const dato = {
    n: c.length, min, max, base, desde: c.map(o => o.desde).sort()[0], hasta: c.map(o => o.hasta).sort().pop(),
    ev: c.sort((a, b) => b.hasta.localeCompare(a.hasta)).slice(0, 6).map(o => [o.hasta, o.desc, o.precio, o.veces])
  };
  if (max > min * 3) return Object.assign(dato, { p: null, motivo: 'Las ofertas parecidas varían demasiado para sugerir un precio. Míralas y, si quieres, escribe uno.' });
  const conf = max > min * 2 || !exacta || c.length === 1 ? 'baja' : c.length >= 3 && max <= min * 1.5 ? 'buena' : 'media';
  if (c.length === 1) avisos.push('Sale de una sola oferta.');
  return Object.assign(dato, { p: med < 5000 ? Math.round(med / 100) * 100 : Math.round(med / 500) * 500, conf, aviso: avisos.join(' ') });
}

// ---------- principal ----------
async function datosAlDia() {
  try {
    const r = await fetch('https://raw.githubusercontent.com/miguelv3g4-ctrl/inventario-monedas/main/datos.json?t=' + Date.now(), { signal: AbortSignal.timeout(15000) });
    if (r.ok) return await r.json();
  } catch (e) {}
  return JSON.parse(fs.readFileSync(path.join(RAIZ, 'datos.json'), 'utf8'));
}
(async () => {
  global.window = {}; require(path.join(RAIZ, 'hoja.js'));
  const piezas = sinPrecio(await datosAlDia(), window.HOJA), ofertas = prepararOfertas(leerCsv(fs.readFileSync(CSV, 'utf8')));
  const s = {};
  for (const pz of piezas) s[pz.id] = emparejar(pz, ofertas);
  const ahora = new Date(), dos = x => String(x).padStart(2, '0');
  const paquete = { gen: ahora.getFullYear() + '-' + dos(ahora.getMonth() + 1) + '-' + dos(ahora.getDate()) + ' ' + dos(ahora.getHours()) + ':' + dos(ahora.getMinutes()), s };
  if (process.argv.includes('--ver')) {
    const con = piezas.filter(p => s[p.id].p);
    console.log('Piezas sin precio: ' + piezas.length + ' (billetes ' + piezas.filter(p => p.billete).length + ', monedas y otras ' + piezas.filter(p => !p.billete).length + '). Con sugerencia: ' + con.length + ' (billetes ' + con.filter(p => p.billete).length + '). Ofertas útiles: ' + ofertas.length);
    for (const p of piezas) { const x = s[p.id]; if (!x.n) continue; console.log('\n' + p.nombre + ' => ' + (x.p || 'SIN SUGERENCIA') + ' [' + (x.conf || '') + '] ' + x.base + ' (' + x.n + ': ' + x.min + '-' + x.max + ')'); for (const e of x.ev) console.log('    ' + e[2] + '  ' + e[1].slice(0, 130)); }
    return;
  }
  console.log(PAGINA + '#d=' + Buffer.from(JSON.stringify(paquete), 'utf8').toString('base64url'));
})().catch(e => { console.error(e.message); process.exit(1); });
