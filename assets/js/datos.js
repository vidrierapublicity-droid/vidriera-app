/* =============================================================
   FRIGORIFICO MENUDENCIAS — datos.js
   Capa de datos compartida entre el sitio público y el panel.

   Lee data/contenido.js (window.MENUDENCIAS_DATOS) y le aplica
   encima los cambios guardados desde el panel de administración.
   Todo lo que el sitio muestra pasa por acá.
   ============================================================= */
(function (global) {
  'use strict';

  var CLAVE_ALMACEN = 'menudencias:datos:v1';
  var CLAVE_SESION  = 'menudencias:sesion:v1';

  /* ---------- utilidades ---------- */

  function clonar(valor) {
    return JSON.parse(JSON.stringify(valor));
  }

  function leerAlmacen(clave) {
    try {
      var crudo = global.localStorage.getItem(clave);
      return crudo ? JSON.parse(crudo) : null;
    } catch (e) {
      return null;
    }
  }

  function escribirAlmacen(clave, valor) {
    try {
      global.localStorage.setItem(clave, JSON.stringify(valor));
      return true;
    } catch (e) {
      return false;
    }
  }

  function borrarAlmacen(clave) {
    try { global.localStorage.removeItem(clave); return true; }
    catch (e) { return false; }
  }

  /** Quita tildes y pasa a minúsculas, para buscar sin acentos. */
  function normalizar(texto) {
    return String(texto || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '');
  }

  function idDesde(texto) {
    return normalizar(texto).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  }

  /* ---------- formato ---------- */

  var formatoPeso = new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  function precio(valor) {
    var n = Number(valor) || 0;
    return formatoPeso.format(n).replace(/\s/g, ' ');
  }

  function numero(valor) {
    return new Intl.NumberFormat('es-AR').format(Number(valor) || 0);
  }

  /** Cantidades con coma decimal: 2,5 kg. */
  function cantidad(valor) {
    return new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 }).format(Number(valor) || 0);
  }

  function fechaLarga(iso) {
    if (!iso) return '';
    var partes = String(iso).split('-');
    if (partes.length !== 3) return iso;
    var meses = ['enero','febrero','marzo','abril','mayo','junio','julio',
                 'agosto','septiembre','octubre','noviembre','diciembre'];
    return Number(partes[2]) + ' de ' + meses[Number(partes[1]) - 1] + ' de ' + partes[0];
  }

  function fechaCorta(iso) {
    if (!iso) return '';
    var p = String(iso).split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : iso;
  }

  function hoyISO() {
    var d = new Date();
    var mm = String(d.getMonth() + 1).padStart(2, '0');
    var dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  /* ---------- estado ---------- */

  var base = global.MENUDENCIAS_DATOS || null;
  var datos = null;
  var oyentes = [];

  function cargar() {
    if (!base) {
      console.error('[Menudencias] Falta data/contenido.js');
      base = { empresa: {}, sucursales: [], categorias: [], productos: [],
               testimonios: [], historia: [], rubros: [], avisos: {},
               mensajes: {}, admin: {} };
    }
    var guardado = leerAlmacen(CLAVE_ALMACEN);
    datos = guardado && guardado.version === base.version
      ? guardado
      : clonar(base);
    return datos;
  }

  function obtener() {
    if (!datos) cargar();
    return datos;
  }

  function guardar(nuevos) {
    datos = nuevos || datos;
    datos.actualizado = datos.actualizado || hoyISO();
    var ok = escribirAlmacen(CLAVE_ALMACEN, datos);
    oyentes.forEach(function (fn) { try { fn(datos); } catch (e) {} });
    return ok;
  }

  function restaurar() {
    borrarAlmacen(CLAVE_ALMACEN);
    datos = clonar(base);
    oyentes.forEach(function (fn) { try { fn(datos); } catch (e) {} });
    return datos;
  }

  function alCambiar(fn) { oyentes.push(fn); }

  function hayCambiosLocales() {
    return leerAlmacen(CLAVE_ALMACEN) !== null;
  }

  /* ---------- consultas ---------- */

  function sucursales() { return obtener().sucursales || []; }

  function sucursal(id) {
    return sucursales().filter(function (s) { return s.id === id; })[0] || null;
  }

  function categorias() { return obtener().categorias || []; }

  function categoria(id) {
    return categorias().filter(function (c) { return c.id === id; })[0] || null;
  }

  function productos(filtro) {
    filtro = filtro || {};
    var lista = (obtener().productos || []).slice();

    if (filtro.sucursal) {
      lista = lista.filter(function (p) { return p.sucursal === filtro.sucursal; });
    }
    if (filtro.categoria && filtro.categoria !== 'todos') {
      lista = lista.filter(function (p) { return p.categoria === filtro.categoria; });
    }
    if (filtro.soloDisponibles) {
      lista = lista.filter(function (p) { return p.disponible; });
    }
    if (filtro.soloDestacados) {
      lista = lista.filter(function (p) { return p.destacado; });
    }
    if (filtro.texto) {
      var t = normalizar(filtro.texto).trim();
      if (t) {
        var palabras = t.split(/\s+/);
        lista = lista.filter(function (p) {
          var heno = normalizar(p.nombre + ' ' + (p.detalle || '') + ' ' +
                                (categoria(p.categoria) || {}).nombre);
          return palabras.every(function (w) { return heno.indexOf(w) !== -1; });
        });
      }
    }
    lista.sort(function (a, b) {
      if (a.categoria !== b.categoria) {
        var ca = categorias().findIndex(function (c) { return c.id === a.categoria; });
        var cb = categorias().findIndex(function (c) { return c.id === b.categoria; });
        return ca - cb;
      }
      return (a.orden || 0) - (b.orden || 0);
    });
    return lista;
  }

  /** Agrupa una lista de productos por categoría, respetando el orden. */
  function agrupar(lista) {
    var mapa = {};
    lista.forEach(function (p) {
      (mapa[p.categoria] = mapa[p.categoria] || []).push(p);
    });
    return categorias()
      .filter(function (c) { return mapa[c.id] && mapa[c.id].length; })
      .map(function (c) { return { categoria: c, items: mapa[c.id] }; });
  }

  function conteoPorCategoria(idSucursal) {
    var lista = productos({ sucursal: idSucursal, soloDisponibles: true });
    var mapa = { todos: lista.length };
    lista.forEach(function (p) { mapa[p.categoria] = (mapa[p.categoria] || 0) + 1; });
    return mapa;
  }

  function precioDesde(idSucursal, idCategoria) {
    var lista = productos({ sucursal: idSucursal, categoria: idCategoria, soloDisponibles: true })
      .filter(function (p) { return p.precio > 0 && p.unidad === 'kg'; });
    if (!lista.length) return null;
    return Math.min.apply(null, lista.map(function (p) { return p.precio; }));
  }

  /* ---------- WhatsApp ---------- */

  function enlaceWhatsApp(numero, mensaje) {
    return 'https://wa.me/' + String(numero || '').replace(/\D/g, '') +
           '?text=' + encodeURIComponent(mensaje || '');
  }

  function textoPedido(items, idSucursal) {
    var d = obtener();
    var suc = sucursal(idSucursal);
    var lineas = [d.mensajes.pedidoIntro || 'Hola, quiero realizar el siguiente pedido:', ''];
    var total = 0;

    items.forEach(function (it) {
      var sub = it.precio * it.cantidad;
      total += sub;
      var unidad = it.unidad === 'kg' ? 'kg' : (it.cantidad === 1 ? it.unidad : it.unidad + 's');
      lineas.push('- ' + cantidad(it.cantidad) + ' ' + unidad + ' ' + it.nombre + '  —  ' + precio(sub));
    });

    lineas.push('');
    lineas.push('Total estimado: ' + precio(total));
    lineas.push('');
    if (suc) {
      lineas.push('Sucursal seleccionada:');
      lineas.push(suc.nombre + ' — ' + suc.direccion + ', ' + suc.localidad);
      lineas.push('');
    }
    lineas.push(d.mensajes.pedidoCierre || 'Quedo a la espera de confirmación.');
    return lineas.join('\n');
  }

  function textoLista(idSucursal, lista) {
    var suc = sucursal(idSucursal);
    var d = obtener();
    var out = ['*' + (d.empresa.nombre || 'Frigorífico Menudencias') + '*'];
    if (suc) out.push(suc.nombre + ' — ' + suc.direccion + ', ' + suc.localidad);
    out.push('Lista de precios al ' + fechaCorta(d.actualizado));
    out.push('');
    agrupar(lista).forEach(function (grupo) {
      out.push('*' + grupo.categoria.nombre.toUpperCase() + '*');
      grupo.items.forEach(function (p) {
        if (!p.disponible) return;
        out.push('• ' + p.nombre + ': ' + precio(p.precio) + ' x ' + p.unidad);
      });
      out.push('');
    });
    if (suc) out.push('Pedidos por WhatsApp: ' + suc.whatsappVisible);
    return out.join('\n');
  }


  /* ---------- SHA-256 ----------
     Implementacion propia y compacta. No usamos crypto.subtle porque no esta
     disponible cuando el sitio se abre como archivo local. */

  var K256 = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];

  function sha256(texto) {
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

    // el texto se pasa a bytes UTF-8
    var bytes = [];
    for (var i = 0; i < texto.length; i++) {
      var c = texto.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c < 0xd800 || c >= 0xe000) bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      else {
        i++;
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (texto.charCodeAt(i) & 0x3ff));
        bytes.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      }
    }

    var largoBits = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var k = 7; k >= 0; k--) bytes.push((largoBits / Math.pow(2, k * 8)) & 0xff);

    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var w = new Array(64);

    for (var b = 0; b < bytes.length; b += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = (bytes[b + t * 4] << 24) | (bytes[b + t * 4 + 1] << 16) |
               (bytes[b + t * 4 + 2] << 8) | bytes[b + t * 4 + 3];
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K256[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & bb) ^ (a & c) ^ (bb & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0;
        d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }

    return H.map(function (x) { return ('00000000' + (x >>> 0).toString(16)).slice(-8); }).join('');
  }

  /** La clave se guarda cifrada. "menudencias" es la sal del sitio. */
  function cifrarClave(clave) {
    return sha256('menudencias:' + clave);
  }

  /* ---------- sesión del panel ---------- */

  function iniciarSesion(usuario, clave) {
    var a = obtener().admin || {};
    // acepta el formato nuevo (cifrado) y el viejo (texto plano), por si quedo
    // algun contenido.js anterior dando vueltas
    var vale = a.claveCifrada ? cifrarClave(clave) === a.claveCifrada
                              : clave === a.clave;
    if (usuario === a.usuario && vale) {
      escribirAlmacen(CLAVE_SESION, { usuario: usuario, desde: Date.now() });
      return true;
    }
    return false;
  }

  function haySesion() {
    var s = leerAlmacen(CLAVE_SESION);
    if (!s) return false;
    // la sesión dura 12 horas
    if (Date.now() - s.desde > 12 * 60 * 60 * 1000) { borrarAlmacen(CLAVE_SESION); return false; }
    return true;
  }

  function cerrarSesion() { borrarAlmacen(CLAVE_SESION); }

  /* ---------- exportar / importar ---------- */

  function exportarArchivo() {
    var d = clonar(obtener());
    return '/* ============================================================\n' +
           '   FRIGORIFICO MENUDENCIAS - BASE DE DATOS DEL SITIO\n' +
           '   Generado desde el panel el ' + fechaCorta(hoyISO()) + '\n' +
           '   Reemplaza el contenido de data/contenido.js\n' +
           '   ============================================================ */\n' +
           'window.MENUDENCIAS_DATOS = ' + JSON.stringify(d, null, 2) + ';\n';
  }

  function importarArchivo(texto) {
    var t = String(texto).trim();
    var i = t.indexOf('{');
    var j = t.lastIndexOf('}');
    if (i === -1 || j === -1) throw new Error('No se encontró un objeto de datos válido.');
    var obj = JSON.parse(t.slice(i, j + 1));
    if (!obj.productos || !obj.sucursales) throw new Error('El archivo no tiene productos ni sucursales.');
    guardar(obj);
    return obj;
  }

  /* ---------- API pública ---------- */

  global.MD = {
    // estado
    cargar: cargar,
    obtener: obtener,
    guardar: guardar,
    restaurar: restaurar,
    alCambiar: alCambiar,
    hayCambiosLocales: hayCambiosLocales,
    original: function () { return clonar(base); },
    // consultas
    sucursales: sucursales,
    sucursal: sucursal,
    categorias: categorias,
    categoria: categoria,
    productos: productos,
    agrupar: agrupar,
    conteoPorCategoria: conteoPorCategoria,
    precioDesde: precioDesde,
    // formato
    precio: precio,
    numero: numero,
    cantidad: cantidad,
    fechaLarga: fechaLarga,
    fechaCorta: fechaCorta,
    hoyISO: hoyISO,
    normalizar: normalizar,
    idDesde: idDesde,
    clonar: clonar,
    // whatsapp
    enlaceWhatsApp: enlaceWhatsApp,
    textoPedido: textoPedido,
    textoLista: textoLista,
    // sesión
    iniciarSesion: iniciarSesion,
    cifrarClave: cifrarClave,
    sha256: sha256,
    haySesion: haySesion,
    cerrarSesion: cerrarSesion,
    // archivos
    exportarArchivo: exportarArchivo,
    importarArchivo: importarArchivo
  };

  cargar();
})(window);
