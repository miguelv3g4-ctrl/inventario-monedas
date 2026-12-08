// Cuáles piezas que tengo están sin precio. Lo usan precios.html (en el navegador) y sugerir-precios.js (Node):
// así la página y las sugerencias cuentan exactamente lo mismo.
(function (raiz) {
  'use strict';
  // monedas MS sueltas: la app ya les pone precio por denominación (mismas reglas que index.html)
  const DENOM_MS = /hito|independ|abolic|anexi|fundaci|fauna|mariposa|rana|tortuga|lagartija|cangrejo|conejo|provincia|lugares|emblem/i;

  function lista(datos, hoja) {
    const base = {};
    for (const p of hoja.piezas) base[p.id] = Object.assign({ seccion: 'conmemorativas' }, p);
    for (const o of datos.otras || []) base[o.id] = { id: o.id, otra: true, seccion: o.seccion || 'conmemorativas', moneda: o.nombre || '(sin nombre)', coleccion: o.categoria || '' };
    return Object.values(base).map(p => ({ p, r: (datos.piezas || {})[p.id] || {} }));
  }
  function laTengo(p, r) {
    if (!p.otra && p.tipo === 'Estuche') return !!(r.serie || p.serie);
    return r.tengo !== undefined ? !!r.tengo : !!(p.ck && p.ck.on);
  }
  function tienePrecio(p, r) {
    if (r.valor > 0 || r.textoPrecio || r.enColeccion) return true;
    if (r.circulada && r.valorCirculada) return true;
    if ((r.variantes || []).some(v => typeof v.valor === 'number' || v.estadoMS)) return true;
    return p.seccion === 'ms-sueltas' && DENOM_MS.test(p.coleccion + ' ' + p.moneda);
  }
  function esBillete(p, r) {
    return p.seccion === 'billetes' || !!(r.medida3d && r.medida3d.ancho) || /billete|f[oó]rmula|d[oó]lar(es)? de/i.test(p.moneda);
  }
  function sinPrecio(datos, hoja) {
    return lista(datos, hoja)
      .filter(({ p, r }) => p.seccion !== 'documentos' && laTengo(p, r) && !r.vendida && !tienePrecio(p, r))
      .map(({ p, r }) => ({
        id: p.id, seccion: p.seccion, coleccion: p.coleccion || '', billete: esBillete(p, r), cantidad: r.cantidad || 1,
        nombre: p.otra ? p.moneda : p.moneda + ' · ' + p.tipo + (p.calidad ? ' ' + p.calidad : '') + (p.anio ? ' ' + p.anio : ''),
        hoja: p.otra ? null : { moneda: p.moneda, tipo: p.tipo, calidad: p.calidad || '' }, notas: String(r.notas || '')
      }));
  }
  const api = { sinPrecio, tienePrecio };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else raiz.SinPrecio = api;
})(typeof window !== 'undefined' ? window : this);
