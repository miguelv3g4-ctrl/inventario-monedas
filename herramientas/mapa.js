// Mapa del inventario para agentes: una línea por pieza, para encontrar cualquier moneda con un grep
// sin leer datos.json (2 MB) ni index.html (330 KB).
// Uso:   node herramientas/mapa.js          -> escribe herramientas/MAPA.txt
// Luego: grep -i "1948" herramientas/MAPA.txt   (o el id, el KM, la sección...)
'use strict';
const fs = require('fs'), path = require('path');
const R = path.join(__dirname, '..');
const d = JSON.parse(fs.readFileSync(path.join(R, 'datos.json'), 'utf8'));
global.window = {}; require(path.join(R, 'hoja.js')); const H = window.HOJA;
const html = fs.readFileSync(path.join(R, 'index.html'), 'utf8').split('\n');

// piezas base: las de la hoja (conmemorativas) y las "otras"
const base = {};
for (const p of H.piezas) base[p.id] = { id: p.id, sec: 'conmemorativas', col: p.coleccion || '', nom: (p.tipo ? p.tipo + ' · ' : '') + p.moneda, anio: p.anio || '' };
for (const o of d.otras || []) base[o.id] = { id: o.id, sec: o.seccion || 'conmemorativas', col: o.categoria || '', nom: o.nombre || '(sin nombre)', anio: '' };
for (const id of Object.keys(d.piezas)) if (!base[id]) base[id] = { id, sec: '?', col: '', nom: '(solo en datos.piezas)', anio: '' };

const limpio = s => String(s == null ? '' : s).replace(/[\t\n|]+/g, ' ').trim();
const corto = s => limpio(s).replace(/^fotos-3d\//, '').replace(/^privado:/, 'kv:');
const filas = [], cuenta = {};
for (const b of Object.values(base)) {
  const r = d.piezas[b.id] || {}, c = r.caras3d || {};
  const anio = b.anio || r.anio || ((b.nom.match(/\b(1[5-9]\d\d|20\d\d)\b/) || [])[1] || '');
  const estado = r.vendida ? 'vendida' : r.tengo ? 'tengo' : '-';
  filas.push([b.id, b.sec, limpio(b.col), limpio(b.nom), anio, limpio(r.km), estado,
    c.escudo ? 'E=' + corto(c.escudo) : '', c.reverso ? 'V=' + corto(c.reverso) : '',
    (r.fotos || []).length ? 'F=' + r.fotos.length + ':' + corto(r.fotos[0]) : ''].join(' | '));
  cuenta[b.sec] = (cuenta[b.sec] || 0) + 1;
}
filas.sort((a, b) => a.split(' | ')[1].localeCompare(b.split(' | ')[1]) || a.localeCompare(b, 'es', { numeric: true }));

// líneas de index.html que más se tocan (se recalculan cada vez)
const buscar = [['SECCIONES', /const SECCIONES\s*=/], ['armarBase', /function armarBase\(/], ['armarMoneda (visor 3D)', /function armarMoneda\(/],
  ['tarjeta', /function tarjeta\(/], ['pintarSeccion', /function pintarSeccion\(/], ['botones 3D por sección', /boton3d\('Las que tengo'/],
  ['ponerRef (fotos privadas kv:)', /function ponerRef\(/]];
const lineas = buscar.map(([n, re]) => { const i = html.findIndex(l => re.test(l)); return '  ' + n + ': index.html:' + (i + 1); });

const cab = `MAPA DEL INVENTARIO (generado ${new Date().toISOString().slice(0, 10)} con node herramientas/mapa.js; regenerar después de cambiar datos.json)
Buscar: grep -i "<texto>" herramientas/MAPA.txt   ·  Ficha completa de una pieza:
  node -e "console.log(JSON.stringify(require('./datos.json').piezas['<id>'],null,1))"
Columnas: id | sección | colección | nombre | año | KM | tengo/vendida/- | E=cara escudo 3D | V=cara valor 3D | F=nº fotos:primera
  E/V sin prefijo = archivo en fotos-3d/ (público).  kv:xxx = clave del KV privado (namespace 6b00a3c8734c451ba75bdc34a41fb64a).
Dónde se edita cada cosa: datos.json -> piezas[id] (tengo, valor, km, notas, fotos, caras3d{escudo,reverso,fuenteEscudo,escudoAnterior...});
  nombre/sección de las "otras" -> datos.json otras[] (id, nombre, categoria, seccion); conmemorativas de la hoja -> hoja.js.
Piezas por sección: ${Object.entries(cuenta).map(([k, v]) => k + ' ' + v).join(', ')}
Código:
${lineas.join('\n')}
`;
fs.writeFileSync(path.join(__dirname, 'MAPA.txt'), cab + '\n' + filas.join('\n') + '\n');
console.log('MAPA.txt:', filas.length, 'piezas');
