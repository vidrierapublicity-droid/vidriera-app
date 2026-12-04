/* =============================================================
   FRIGORIFICO MENUDENCIAS — sitio.js
   Lógica del sitio público: render, buscador, filtros, pedido
   y envío por WhatsApp.
   ============================================================= */
(function () {
  'use strict';

  var $  = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  function el(tag, props, hijos) {
    var n = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'class') n.className = props[k];
      else if (k === 'html') n.innerHTML = props[k];
      else if (k === 'texto') n.textContent = props[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), props[k]);
      else if (props[k] !== null && props[k] !== undefined && props[k] !== false) n.setAttribute(k, props[k]);
    });
    (hijos || []).forEach(function (h) {
      if (h === null || h === undefined || h === false) return;
      n.appendChild(typeof h === 'string' ? document.createTextNode(h) : h);
    });
    return n;
  }

  function icono(nombre, clase) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('class', 'ico' + (clase ? ' ' + clase : ''));
    var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#i-' + nombre);
    s.appendChild(u);
    return s;
  }

  function escapar(t) {
    return String(t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ========================= ESTADO ========================= */

  var estado = {
    sucursalActiva: null,
    categoriaActiva: 'todos',
    busqueda: '',
    pedido: [],           // {id, nombre, precio, unidad, cantidad, sucursal}
    drawerLista: false,
    drawerPedido: false
  };

  var CLAVE_PEDIDO = 'menudencias:pedido:v1';
  var CLAVE_TEMA   = 'menudencias:tema:v1';

  function guardarPedido() {
    try { localStorage.setItem(CLAVE_PEDIDO, JSON.stringify(estado.pedido)); } catch (e) {}
  }
  function cargarPedido() {
    try {
      var c = localStorage.getItem(CLAVE_PEDIDO);
      if (c) estado.pedido = JSON.parse(c) || [];
    } catch (e) { estado.pedido = []; }
  }

  /* ========================= TEMA ========================= */

  function iniciarTema() {
    var guardado = null;
    try { guardado = localStorage.getItem(CLAVE_TEMA); } catch (e) {}
    if (guardado === 'dark' || guardado === 'light') {
      document.documentElement.setAttribute('data-theme', guardado);
    }
    var btn = $('#btn-tema');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var actual = document.documentElement.getAttribute('data-theme');
      var oscuroSistema = window.matchMedia('(prefers-color-scheme: dark)').matches;
      var siguiente;
      if (actual === 'dark') siguiente = 'light';
      else if (actual === 'light') siguiente = 'dark';
      else siguiente = oscuroSistema ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', siguiente);
      try { localStorage.setItem(CLAVE_TEMA, siguiente); } catch (e) {}
    });
  }

  /* ========================= RENDER: CABECERA ========================= */

  function renderMarca() {
    var d = MD.obtener();
    $$('[data-marca-nombre]').forEach(function (n) { n.textContent = d.empresa.nombreCorto || 'Menudencias'; });
    $$('[data-marca-anios]').forEach(function (n) { n.textContent = d.empresa.anios + ' años'; });
    $$('[data-marca-completo]').forEach(function (n) { n.textContent = d.empresa.nombre; });
    $$('[data-marca-slogan]').forEach(function (n) { n.textContent = d.empresa.slogan; });

    // logo propio si está cargado en el panel
    if (d.empresa.logo) {
      $$('[data-logo-slot]').forEach(function (slot) {
        slot.innerHTML = '';
        slot.appendChild(el('img', {
          src: d.empresa.logo, alt: d.empresa.nombre, class: 'logo__img',
          width: '900', height: '326'
        }));
        var contenedor = slot.closest('.logo');
        if (contenedor) contenedor.classList.add('logo--imagen');
      });
    }
  }

  function renderBarraAviso() {
    var d = MD.obtener();
    var cont = $('#barra-aviso-texto');
    if (!cont) return;
    cont.innerHTML = '';
    cont.appendChild(el('span', { html: '<b>Precios actualizados</b> al ' + escapar(MD.fechaCorta(d.actualizado)) + ' · Envíos programados a comercios' }));
  }

  function renderMenuWhatsApp() {
    var panel = $('#wa-panel');
    if (!panel) return;
    panel.innerHTML = '';
    panel.appendChild(el('p', { class: 'wa-menu__titulo', texto: 'Elegí la sucursal' }));
    MD.sucursales().forEach(function (s, i) {
      panel.appendChild(el('a', {
        class: 'wa-menu__item',
        href: MD.enlaceWhatsApp(s.whatsapp, MD.obtener().mensajes.consulta),
        target: '_blank',
        rel: 'noopener'
      }, [
        el('span', { class: 'wa-menu__ico', texto: String(i + 1) }),
        el('span', {}, [
          el('span', { class: 'wa-menu__nombre', texto: s.corto }),
          el('br'),
          el('span', { class: 'wa-menu__dato', texto: s.whatsappVisible + ' · ' + s.localidad })
        ])
      ]));
    });
  }

  function renderMenuMovil() {
    var cont = $('#menu-movil-links');
    if (!cont) return;
    var links = [
      ['#inicio', 'Inicio', ''],
      ['#listas', 'Listas de precios', String(MD.productos({ sucursal: MD.sucursales()[0].id }).length) + ' productos'],
      ['#productos', 'Productos', String(MD.categorias().length) + ' rubros'],
      ['#historia', 'Nosotros', MD.obtener().empresa.anios + ' años'],
      ['#sucursales', 'Sucursales', String(MD.sucursales().length)],
      ['#contacto', 'Contacto', '']
    ];
    cont.innerHTML = '';
    links.forEach(function (l) {
      cont.appendChild(el('a', { class: 'menu-movil__link', href: l[0], 'data-cerrar-menu': '' }, [
        document.createTextNode(l[1]),
        l[2] ? el('span', { texto: l[2] }) : null
      ]));
    });
  }

  /* ========================= RENDER: HERO ========================= */

  function renderHero() {
    var d = MD.obtener();
    var cont = $('#hero-sucursales');
    if (!cont) return;
    cont.innerHTML = '';
    MD.sucursales().forEach(function (s, i) {
      cont.appendChild(el('button', {
        class: 'hero__suc',
        type: 'button',
        onclick: function () { abrirLista(s.id); }
      }, [
        el('span', { class: 'hero__suc-num', texto: String(i + 1) }),
        el('span', {}, [
          el('span', { class: 'hero__suc-nombre', texto: s.corto }),
          el('br'),
          el('span', { class: 'hero__suc-dato', texto: s.localidad + ' · ' + s.horarioCorto })
        ]),
        icono('flecha-der', 'hero__suc-flecha')
      ]));
    });

    var t = $('#hero-trayectoria');
    if (t) t.innerHTML = '<strong>Más de ' + d.empresa.anios + ' años</strong> abasteciendo a nuestros clientes.';

    if (d.empresa.fotoHero) {
      var h = $('#hero-foto-slot');
      if (h) { h.innerHTML = ''; h.appendChild(el('img', { src: d.empresa.fotoHero, alt: '', class: 'hero__foto', loading: 'eager' })); }
    }
  }

  function renderConfianza() {
    var d = MD.obtener();
    var cont = $('#confianza');
    if (!cont) return;
    var idPrimera = MD.sucursales()[0] ? MD.sucursales()[0].id : null;
    var items = [
      [d.empresa.anios + ' años', 'De trayectoria en el rubro'],
      [String(MD.sucursales().length), 'Sucursales con atención directa'],
      [MD.numero(MD.productos({ sucursal: idPrimera }).length) + '+', 'Productos en lista'],
      ['Hasta 10%', 'De descuento por volumen']
    ];
    cont.innerHTML = '';
    items.forEach(function (it) {
      cont.appendChild(el('div', { class: 'confianza__item' }, [
        el('span', { class: 'confianza__cifra', texto: it[0] }),
        el('span', { class: 'confianza__texto', texto: it[1] })
      ]));
    });
  }

  /* ========================= RENDER: LISTAS / SUCURSALES ========================= */

  function tarjetaSucursal(s, i, conFoto) {
    var d = MD.obtener();
    var cant = MD.productos({ sucursal: s.id, soloDisponibles: true }).length;

    var foto = el('div', { class: 'tarjeta-suc__foto' }, [
      s.imagen
        ? el('img', { src: s.imagen, alt: 'Sucursal ' + s.corto, loading: 'lazy' })
        : arteSucursal(i),
      el('span', { class: 'tarjeta-suc__num' }, [document.createTextNode('Sucursal ' + (i + 1))])
    ]);

    var horarios = s.horarios.map(function (h) { return h.dias + ' ' + h.horas; }).join(' · ');

    return el('article', { class: 'tarjeta-suc revelar' }, [
      conFoto ? foto : null,
      el('div', { class: 'tarjeta-suc__cuerpo' }, [
        el('h3', { class: 'tarjeta-suc__nombre', texto: s.nombre }),
        el('div', { class: 'datos-lista' }, [
          el('p', { class: 'datos-lista__fila' }, [
            icono('pin'), el('span', { html: '<b>' + escapar(s.direccion) + '</b><br>' + escapar(s.localidad) })
          ]),
          el('p', { class: 'datos-lista__fila' }, [
            icono('reloj'), el('span', { texto: horarios })
          ]),
          el('p', { class: 'datos-lista__fila' }, [
            icono('whatsapp'), el('span', { html: '<b>' + escapar(s.whatsappVisible) + '</b>' })
          ]),
          el('p', { class: 'datos-lista__fila' }, [
            icono('etiqueta'), el('span', { html: '<b>' + cant + '</b> productos en lista' })
          ])
        ]),
        el('div', { class: 'tarjeta-suc__acciones' }, [
          el('button', {
            class: 'btn btn--rojo btn--bloque', type: 'button',
            onclick: function () { abrirLista(s.id); }
          }, [icono('lista'), document.createTextNode('Ver lista de precios')]),
          el('div', { class: 'tarjeta-suc__acciones-fila' }, [
            el('a', {
              class: 'btn btn--wa btn--chico',
              href: MD.enlaceWhatsApp(s.whatsapp, d.mensajes.consulta),
              target: '_blank', rel: 'noopener'
            }, [icono('whatsapp'), document.createTextNode('Pedir')]),
            el('a', {
              class: 'btn btn--linea btn--chico',
              href: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.mapsQuery),
              target: '_blank', rel: 'noopener'
            }, [icono('mapa'), document.createTextNode('Cómo llegar')])
          ])
        ])
      ])
    ]);
  }

  /** Arte generado para la foto de sucursal mientras no haya imagen cargada. */
  function arteSucursal(i) {
    var tonos = [
      ['#B81422', '#5E0A11'],
      ['#A8761F', '#4A3009'],
      ['#7A2430', '#331014']
    ];
    var t = tonos[i % 3];
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 320 180');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('style', 'width:100%;height:100%;display:block');
    svg.innerHTML =
      '<defs>' +
        '<linearGradient id="gs' + i + '" x1="0" y1="0" x2="1" y2="1">' +
          '<stop offset="0" stop-color="' + t[0] + '"/><stop offset="1" stop-color="' + t[1] + '"/>' +
        '</linearGradient>' +
        '<pattern id="gp' + i + '" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">' +
          '<rect width="14" height="14" fill="none"/>' +
          '<line x1="0" y1="0" x2="0" y2="14" stroke="#F6F1E9" stroke-opacity=".10" stroke-width="5"/>' +
        '</pattern>' +
      '</defs>' +
      '<rect width="320" height="180" fill="#100D0B"/>' +
      '<rect width="320" height="180" fill="url(#gs' + i + ')" opacity=".9"/>' +
      '<rect width="320" height="180" fill="url(#gp' + i + ')"/>' +
      // ganchos de cámara frigorífica
      '<g stroke="#F6F1E9" stroke-opacity=".34" stroke-width="2" fill="none">' +
        '<line x1="0" y1="34" x2="320" y2="34"/>' +
        '<path d="M60 34v30a12 12 0 0 0 24 0"/>' +
        '<path d="M130 34v42a12 12 0 0 0 24 0"/>' +
        '<path d="M200 34v26a12 12 0 0 0 24 0"/>' +
        '<path d="M262 34v38a12 12 0 0 0 24 0"/>' +
      '</g>' +
      '<g fill="#F6F1E9" fill-opacity=".14">' +
        '<ellipse cx="72" cy="104" rx="19" ry="28"/>' +
        '<ellipse cx="142" cy="116" rx="17" ry="24"/>' +
        '<ellipse cx="212" cy="100" rx="20" ry="26"/>' +
        '<ellipse cx="274" cy="112" rx="16" ry="22"/>' +
      '</g>';
    return svg;
  }

  function renderListas() {
    var cont = $('#grilla-listas');
    if (!cont) return;
    cont.innerHTML = '';
    MD.sucursales().forEach(function (s, i) { cont.appendChild(tarjetaSucursal(s, i, true)); });
  }

  function renderSucursales() {
    var cont = $('#grilla-sucursales');
    if (!cont) return;
    cont.innerHTML = '';
    MD.sucursales().forEach(function (s, i) {
      var tarjeta = tarjetaSucursal(s, i, false);
      var cuerpo = $('.tarjeta-suc__cuerpo', tarjeta);
      var mapa = el('div', { class: 'mapa-marco' }, [
        arteMapa(i),
        el('div', { class: 'mapa-marco__pie', texto: s.direccion + ' — ' + s.localidad })
      ]);
      cuerpo.insertBefore(mapa, cuerpo.firstChild.nextSibling);
      if (s.destacadoTexto) {
        cuerpo.insertBefore(el('p', { class: 'chip chip--oro chip--bloque', texto: s.destacadoTexto }), cuerpo.firstChild);
      }
      cont.appendChild(tarjeta);
    });
  }

  /** Mapa estilizado (los mapas embebidos no cargan dentro del visor). */
  function arteMapa(i) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 320 200');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid slice');
    svg.setAttribute('aria-hidden', 'true');
    var giro = [0, 18, -12][i % 3];
    svg.innerHTML =
      '<rect width="320" height="200" fill="var(--bg-2)"/>' +
      '<g transform="rotate(' + giro + ' 160 100)" stroke="var(--linea)" stroke-width="1.5" fill="none">' +
        '<path d="M-40 40H360M-40 96H360M-40 152H360" />' +
        '<path d="M46 -40V240M118 -40V240M196 -40V240M268 -40V240" />' +
      '</g>' +
      '<g transform="rotate(' + giro + ' 160 100)">' +
        '<rect x="-40" y="88" width="400" height="16" fill="var(--linea-fuerte)" opacity=".55"/>' +
        '<rect x="188" y="-40" width="14" height="280" fill="var(--linea-fuerte)" opacity=".4"/>' +
      '</g>' +
      '<circle cx="160" cy="98" r="34" fill="var(--rojo)" opacity=".13"/>' +
      '<circle cx="160" cy="98" r="19" fill="var(--rojo)" opacity=".22"/>' +
      '<path d="M160 74a13 13 0 0 0-13 13c0 9.6 13 23 13 23s13-13.4 13-23a13 13 0 0 0-13-13zm0 18a5 5 0 1 1 0-10 5 5 0 0 1 0 10z" fill="var(--rojo)"/>';
    return svg;
  }

  /* ========================= RENDER: PRODUCTOS ========================= */

  function renderCategorias() {
    var cont = $('#grilla-categorias');
    if (!cont) return;
    var suc = MD.sucursales()[0];
    cont.innerHTML = '';
    MD.categorias().forEach(function (c) {
      var cant = MD.productos({ sucursal: suc.id, categoria: c.id, soloDisponibles: true }).length;
      var desde = MD.precioDesde(suc.id, c.id);
      cont.appendChild(el('button', {
        class: 'cat-card revelar', type: 'button',
        onclick: function () { abrirLista(estado.sucursalActiva || suc.id, c.id); }
      }, [
        el('span', { class: 'cat-card__arte' }, [arteCategoria(c.icono)]),
        desde ? el('span', { class: 'cat-card__desde', texto: 'desde ' + MD.precio(desde) }) : null,
        el('span', { class: 'cat-card__texto' }, [
          el('span', { class: 'cat-card__nombre', texto: c.nombre }),
          el('span', { class: 'cat-card__cant', texto: cant + ' productos en lista' })
        ])
      ]));
    });
  }

  /** Iconografía propia por rubro, dibujada a mano como SVG. */
  function arteCategoria(nombre) {
    var trazos = {
      // gancho de cámara con la pieza colgando
      achuras: '<path d="M6 9h36"/><path d="M17 9v11a7 7 0 0 0 14 0"/>' +
               '<path d="M31 9v9"/><ellipse cx="31" cy="30" rx="8" ry="11"/>',
      // pata de pollo
      pollo: '<path d="M34 9a9 9 0 0 0-14 11L10 30a4 4 0 1 0 6 6l10-10A9 9 0 0 0 34 9z"/>' +
             '<path d="M13 33l-4 7 7-4"/>',
      // hocico de cerdo
      cerdo: '<circle cx="24" cy="27" r="13"/><ellipse cx="24" cy="28" rx="6" ry="5"/>' +
             '<path d="M13 17l-4-7M35 17l4-7"/>',
      // ristra de chorizos
      embutidos: '<circle cx="24" cy="26" r="12"/>' +
                 '<path d="M24 14v5M36 26h-5M24 38v-5M12 26h5M15.5 17.5l3.5 3.5M32.5 17.5L29 21"/>',
      // copo de nieve
      congelados: '<path d="M24 5v38M8 14l32 20M40 14L8 34"/>' +
                  '<path d="M24 13l-5-5M24 13l5-5M24 35l-5 5M24 35l5 5"/>',
      // fuego de campo
      campo: '<path d="M24 5s10 8 10 18a10 10 0 0 1-20 0c0-5 3-8 3-8s1 4 4 4c4 0 3-9 3-14z"/>' +
             '<path d="M9 41h30"/>',
      // huevos
      huevos: '<ellipse cx="18" cy="26" rx="9" ry="13"/><ellipse cx="33" cy="31" rx="7" ry="10"/>',
      // salero
      condimentos: '<path d="M16 17h16l3 24H13z"/><path d="M19 9h10v8H19z"/>' +
                   '<path d="M21 26h.01M27 30h.01M22 34h.01" stroke-width="3.6"/>'
    };
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 48 48');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = '<g fill="none" stroke="currentColor" stroke-width="2.4" ' +
                    'stroke-linecap="round" stroke-linejoin="round">' +
                    (trazos[nombre] || trazos.achuras) + '</g>';
    return svg;
  }

  function renderDestacados() {
    var cont = $('#destacados');
    if (!cont) return;
    var suc = MD.sucursales()[0];
    var lista = MD.productos({ sucursal: suc.id, soloDestacados: true, soloDisponibles: true }).slice(0, 8);
    cont.innerHTML = '';
    lista.forEach(function (p) {
      cont.appendChild(el('button', {
        class: 'chip chip--rojo', type: 'button',
        onclick: function () { abrirLista(suc.id, 'todos', p.nombre); }
      }, [document.createTextNode(p.nombre), el('span', { class: 'num', texto: MD.precio(p.precio) })]));
    });
  }

  /* ========================= RENDER: HISTORIA / RUBROS / TESTIMONIOS ========================= */

  function renderHistoria() {
    var cont = $('#linea-tiempo');
    if (!cont) return;
    cont.innerHTML = '';
    MD.obtener().historia.forEach(function (h) {
      cont.appendChild(el('article', { class: 'hito revelar' }, [
        el('span', { class: 'hito__etiqueta', texto: h.etiqueta }),
        el('h3', { class: 'hito__titulo', texto: h.titulo }),
        el('p', { class: 'hito__texto', texto: h.texto })
      ]));
    });
    var d = MD.obtener();
    if (d.empresa.fotoHistoria) {
      var slot = $('#historia-visual-slot');
      if (slot) { slot.innerHTML = ''; slot.appendChild(el('img', { src: d.empresa.fotoHistoria, alt: 'Frigorífico Menudencias', class: 'historia__foto', loading: 'lazy' })); }
    }
  }

  function renderRubros() {
    var cont = $('#rubros');
    if (!cont) return;
    cont.innerHTML = '';
    MD.obtener().rubros.forEach(function (r) {
      cont.appendChild(el('div', { class: 'rubro' }, [
        icono('comercio'),
        el('span', { texto: r.nombre })
      ]));
    });
  }

  function renderTestimonios() {
    var cont = $('#testimonios');
    if (!cont) return;
    cont.innerHTML = '';
    MD.obtener().testimonios.forEach(function (t) {
      var estrellas = el('div', { class: 'estrellas', 'aria-label': t.estrellas + ' de 5 estrellas' });
      for (var i = 0; i < t.estrellas; i++) estrellas.appendChild(icono('estrella'));
      cont.appendChild(el('article', { class: 'testimonio revelar' }, [
        estrellas,
        el('p', { class: 'testimonio__texto', texto: '“' + t.texto + '”' }),
        el('div', { class: 'testimonio__autor' }, [
          el('span', { class: 'testimonio__nombre', texto: t.autor }),
          el('span', { class: 'testimonio__rol', texto: t.rol })
        ])
      ]));
    });
  }

  function renderPromo() {
    var d = MD.obtener();
    var cont = $('#promo');
    if (!cont || !d.avisos.promoActiva) { if (cont) cont.hidden = true; return; }
    cont.innerHTML = '';
    cont.appendChild(el('div', { class: 'caja-beneficio' }, [
      el('h4', { texto: d.avisos.promoTitulo }),
      el('p', { texto: d.avisos.promoTexto }),
      d.avisos.promoTexto2 ? el('p', { texto: d.avisos.promoTexto2 }) : null
    ]));
  }

  /* ========================= RENDER: CONTACTO / PIE ========================= */

  function renderContacto() {
    var d = MD.obtener();

    var panel = $('#contacto-panel');
    if (panel) {
      panel.innerHTML = '';
      MD.sucursales().forEach(function (s) {
        panel.appendChild(el('div', { class: 'contacto__suc' }, [
          el('h4', { texto: s.nombre }),
          el('p', { class: 'datos-lista__fila' }, [icono('pin'), el('span', { texto: s.direccion + ', ' + s.localidad })]),
          el('p', { class: 'datos-lista__fila' }, [icono('reloj'), el('span', { texto: s.horarios.map(function (h) { return h.dias + ' ' + h.horas; }).join(' · ') })]),
          el('a', {
            class: 'enlace-dato',
            href: MD.enlaceWhatsApp(s.whatsapp, d.mensajes.consulta),
            target: '_blank', rel: 'noopener'
          }, [icono('whatsapp'), document.createTextNode(s.whatsappVisible)])
        ]));
      });
    }

    var sel = $('#form-sucursal');
    if (sel) {
      sel.innerHTML = '';
      sel.appendChild(el('option', { value: '', texto: 'Elegí una sucursal' }));
      MD.sucursales().forEach(function (s) {
        sel.appendChild(el('option', { value: s.id, texto: s.nombre }));
      });
    }

    $$('[data-redes]').forEach(function (cont) {
      var r = d.empresa.redes || {};
      cont.innerHTML = '';
      if (r.instagram) cont.appendChild(el('a', { class: 'red', href: r.instagram, target: '_blank', rel: 'noopener' },
        [icono('instagram'), document.createTextNode('@' + r.instagramUsuario)]));
      if (r.facebook) cont.appendChild(el('a', { class: 'red', href: r.facebook, target: '_blank', rel: 'noopener' },
        [icono('facebook'), document.createTextNode(r.facebookUsuario)]));
      if (r.tiktok) cont.appendChild(el('a', { class: 'red', href: r.tiktok, target: '_blank', rel: 'noopener' },
        [icono('tiktok'), document.createTextNode('@' + r.tiktokUsuario)]));
    });

    var pieSuc = $('#pie-sucursales');
    if (pieSuc) {
      pieSuc.innerHTML = '';
      MD.sucursales().forEach(function (s) {
        pieSuc.appendChild(el('li', {}, [
          el('a', { href: MD.enlaceWhatsApp(s.whatsapp, d.mensajes.consulta), target: '_blank', rel: 'noopener',
                    texto: s.corto + ' · ' + s.whatsappVisible })
        ]));
      });
    }

    var anio = $('#anio');
    if (anio) anio.textContent = new Date().getFullYear();

    var vig = $('#aviso-vigencia-contacto');
    if (vig) vig.textContent = d.avisos.vigencia;
  }

  function iniciarFormulario() {
    var form = $('#form-contacto');
    if (!form) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var datos = new FormData(form);
      var idSuc = datos.get('sucursal') || MD.sucursales()[0].id;
      var suc = MD.sucursal(idSuc);
      var msg = [
        'Hola, les escribo desde la web.',
        '',
        'Nombre: ' + (datos.get('nombre') || ''),
        'Teléfono: ' + (datos.get('telefono') || ''),
        datos.get('email') ? 'Email: ' + datos.get('email') : null,
        'Sucursal: ' + (suc ? suc.nombre : ''),
        '',
        'Consulta:',
        datos.get('mensaje') || ''
      ].filter(Boolean).join('\n');

      var enlace = MD.enlaceWhatsApp(suc.whatsapp, msg);
      var ok = $('#form-ok');
      if (ok) {
        ok.hidden = false;
        ok.innerHTML = '';
        ok.appendChild(el('p', { texto: 'Tu consulta quedó lista para ' + suc.nombre + '. Tocá el botón y se abre WhatsApp con el mensaje escrito.' }));
        ok.appendChild(el('a', {
          class: 'btn btn--wa', href: enlace, target: '_blank', rel: 'noopener',
          style: 'margin-top:12px'
        }, [icono('whatsapp'), document.createTextNode('Abrir WhatsApp · ' + suc.whatsappVisible)]));
      }
      try { window.open(enlace, '_blank', 'noopener'); } catch (e) {}
    });
  }

  /* ========================= DRAWER: LISTA DE PRECIOS ========================= */

  function abrirLista(idSucursal, idCategoria, texto) {
    estado.sucursalActiva = idSucursal;
    estado.categoriaActiva = idCategoria || 'todos';
    estado.busqueda = texto || '';
    estado.drawerLista = true;
    document.body.style.overflow = 'hidden';
    pintarDrawerLista();
    var d = $('#drawer-lista');
    if (d) {
      d.hidden = false;
      var velo = $('#velo');
      if (velo) velo.hidden = false;
      var input = $('#buscador-input');
      if (input) { input.value = estado.busqueda; setTimeout(function () { if (window.innerWidth > 720) input.focus(); }, 120); }
    }
  }

  function cerrarLista() {
    estado.drawerLista = false;
    var d = $('#drawer-lista');
    if (d) d.hidden = true;
    if (!estado.drawerPedido) {
      var velo = $('#velo');
      if (velo) velo.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function pintarDrawerLista() {
    var suc = MD.sucursal(estado.sucursalActiva);
    if (!suc) return;
    var d = MD.obtener();

    $('#drawer-titulo').textContent = suc.nombre;
    $('#drawer-sub').textContent = suc.direccion + ', ' + suc.localidad + ' · ' + suc.horarioCorto;
    $('#drawer-miga-actual').textContent = suc.corto;
    $('#drawer-actualizado').textContent = 'Actualizada el ' + MD.fechaCorta(d.actualizado);

    pintarFiltros();
    pintarProductos();

    var wa = $('#drawer-wa');
    if (wa) wa.href = MD.enlaceWhatsApp(suc.whatsapp, d.mensajes.consulta);
  }

  function pintarFiltros() {
    var cont = $('#filtros');
    if (!cont) return;
    var conteo = MD.conteoPorCategoria(estado.sucursalActiva);
    cont.innerHTML = '';

    function boton(id, nombre, cant) {
      return el('button', {
        class: 'filtro', type: 'button',
        'aria-pressed': estado.categoriaActiva === id ? 'true' : 'false',
        onclick: function () {
          estado.categoriaActiva = id;
          pintarFiltros();
          pintarProductos();
        }
      }, [document.createTextNode(nombre), el('b', { texto: String(cant || 0) })]);
    }

    cont.appendChild(boton('todos', 'Todos', conteo.todos));
    MD.categorias().forEach(function (c) {
      if (!conteo[c.id]) return;
      cont.appendChild(boton(c.id, c.corta, conteo[c.id]));
    });
  }

  function pintarProductos() {
    var cont = $('#lista-productos');
    if (!cont) return;

    var lista = MD.productos({
      sucursal: estado.sucursalActiva,
      categoria: estado.categoriaActiva,
      texto: estado.busqueda
    });

    cont.innerHTML = '';

    if (!lista.length) {
      cont.appendChild(el('div', { class: 'sin-resultados' }, [
        icono('lupa'),
        el('p', { class: 't-m display', texto: 'Sin resultados' }),
        el('p', { texto: 'No encontramos productos para “' + estado.busqueda + '”. Probá con otra palabra o escribinos por WhatsApp.' })
      ]));
      actualizarResumen(0);
      actualizarCompartir([]);
      return;
    }

    MD.agrupar(lista).forEach(function (grupo) {
      var caja = el('section', { class: 'grupo-cat' }, [
        el('h3', { class: 'grupo-cat__titulo' }, [
          document.createTextNode(grupo.categoria.nombre),
          el('span', { class: 'grupo-cat__cant', texto: grupo.items.length + ' productos' })
        ])
      ]);
      grupo.items.forEach(function (p) { caja.appendChild(filaProducto(p)); });
      cont.appendChild(caja);
    });

    cont.appendChild(el('p', { class: 'aviso-vigencia', texto: MD.obtener().avisos.vigencia }));
    actualizarResumen(lista.length);
    actualizarCompartir(lista);
  }

  function actualizarCompartir(lista) {
    var a = $('#btn-compartir-lista');
    if (!a) return;
    a.href = 'https://wa.me/?text=' + encodeURIComponent(MD.textoLista(estado.sucursalActiva, lista));
  }

  function actualizarResumen(n) {
    var r = $('#drawer-resumen');
    if (r) r.textContent = n + (n === 1 ? ' producto' : ' productos');
  }

  function filaProducto(p) {
    var enPedido = estado.pedido.some(function (i) { return i.id === p.id; });

    var meta = [];
    if (p.detalle) meta.push(el('span', { texto: p.detalle }));
    if (p.precio2 && p.etiqueta2) {
      meta.push(el('span', { html: escapar(p.etiqueta2) + ': <b>' + escapar(MD.precio(p.precio2)) + '</b>' }));
    }
    if (p.destacado) meta.push(el('span', { class: 'fila-prod__destacado', texto: '★ Destacado' }));

    var botonAgregar = p.disponible && p.precio > 0
      ? el('button', {
          class: 'fila-prod__agregar' + (enPedido ? ' listo' : ''),
          type: 'button',
          'aria-label': 'Agregar ' + p.nombre + ' al pedido',
          title: 'Agregar al pedido',
          onclick: function (ev) { agregarAlPedido(p, ev.currentTarget); }
        }, [icono(enPedido ? 'tilde' : 'mas')])
      : el('span', { class: 'chip chip--agotado', texto: 'Consultar' });

    return el('article', { class: 'fila-prod' + (p.disponible && p.precio > 0 ? '' : ' fila-prod--agotado') }, [
      el('div', { class: 'fila-prod__info' }, [
        el('p', { class: 'fila-prod__nombre', texto: p.nombre }),
        meta.length ? el('div', { class: 'fila-prod__meta' }, meta) : null
      ]),
      el('div', { class: 'fila-prod__precio' }, [
        el('p', { class: 'fila-prod__monto', texto: p.precio > 0 ? MD.precio(p.precio) : '—' }),
        el('p', { class: 'fila-prod__unidad', texto: p.precio > 0 ? 'por ' + p.unidad : 'consultar' })
      ]),
      botonAgregar
    ]);
  }

  function iniciarBuscador() {
    var input = $('#buscador-input');
    if (!input) return;
    var limpiar = $('#buscador-limpiar');

    function aplicar() {
      estado.busqueda = input.value;
      if (limpiar) limpiar.hidden = !input.value;
      pintarProductos();
    }
    input.addEventListener('input', aplicar);
    input.addEventListener('search', aplicar);
    if (limpiar) limpiar.addEventListener('click', function () {
      input.value = ''; input.focus(); aplicar();
    });
  }

  /* ========================= PEDIDO ========================= */

  function agregarAlPedido(p, boton) {
    var existente = estado.pedido.filter(function (i) { return i.id === p.id; })[0];
    if (existente) {
      existente.cantidad += 1;
    } else {
      estado.pedido.push({
        id: p.id, nombre: p.nombre, precio: p.precio,
        unidad: p.unidad, cantidad: 1, sucursal: p.sucursal
      });
    }
    guardarPedido();
    actualizarContador();
    pintarPedido();

    if (boton) {
      boton.classList.add('listo');
      boton.innerHTML = '';
      boton.appendChild(icono('tilde'));
    }
    avisar(p.nombre + ' agregado al pedido');
  }

  function quitarDelPedido(id) {
    estado.pedido = estado.pedido.filter(function (i) { return i.id !== id; });
    guardarPedido();
    actualizarContador();
    pintarPedido();
    if (estado.drawerLista) pintarProductos();
  }

  function cambiarCantidad(id, delta, valorExacto) {
    var it = estado.pedido.filter(function (i) { return i.id === id; })[0];
    if (!it) return;
    it.cantidad = valorExacto !== undefined ? Math.max(0.5, Number(valorExacto) || 1)
                                            : Math.max(0.5, it.cantidad + delta);
    it.cantidad = Math.round(it.cantidad * 2) / 2;
    guardarPedido();
    actualizarContador();
    pintarPedido();
  }

  function vaciarPedido() {
    estado.pedido = [];
    guardarPedido();
    actualizarContador();
    pintarPedido();
    if (estado.drawerLista) pintarProductos();
  }

  function totalPedido() {
    return estado.pedido.reduce(function (t, i) { return t + i.precio * i.cantidad; }, 0);
  }

  function actualizarContador() {
    var n = estado.pedido.length;
    $$('[data-contador-pedido]').forEach(function (c) {
      c.textContent = String(n);
      c.closest('[data-fab-pedido]') && (c.closest('[data-fab-pedido]').hidden = n === 0);
    });
    var fab = $('#fab-pedido');
    if (fab) fab.hidden = n === 0;
  }

  function abrirPedido() {
    estado.drawerPedido = true;
    document.body.style.overflow = 'hidden';
    pintarPedido();
    var d = $('#drawer-pedido');
    if (d) d.hidden = false;
    var velo = $('#velo');
    if (velo) velo.hidden = false;
  }

  function cerrarPedido() {
    estado.drawerPedido = false;
    var d = $('#drawer-pedido');
    if (d) d.hidden = true;
    if (!estado.drawerLista) {
      var velo = $('#velo');
      if (velo) velo.hidden = true;
      document.body.style.overflow = '';
    }
  }

  function pintarPedido() {
    var cont = $('#pedido-cuerpo');
    var pie = $('#pedido-pie');
    if (!cont) return;

    cont.innerHTML = '';

    if (!estado.pedido.length) {
      cont.appendChild(el('div', { class: 'pedido-vacio' }, [
        icono('bolsa'),
        el('p', { class: 't-m display', texto: 'Tu pedido está vacío' }),
        el('p', { texto: 'Abrí la lista de precios de una sucursal y tocá el + en los productos que quieras.' }),
        el('p', { style: 'margin-top:18px' }, [
          el('button', {
            class: 'btn btn--rojo', type: 'button',
            onclick: function () { cerrarPedido(); abrirLista(estado.sucursalActiva || MD.sucursales()[0].id); }
          }, [document.createTextNode('Ver listas de precios')])
        ])
      ]));
      if (pie) pie.hidden = true;
      return;
    }
    if (pie) pie.hidden = false;

    // sucursal del pedido
    var sucPedido = estado.pedido[0].sucursal;
    var selector = el('div', { class: 'selector-suc' }, [
      el('span', { class: 'selector-suc__rotulo', texto: 'Enviar el pedido a' }),
      (function () {
        var s = el('select', { id: 'pedido-sucursal', onchange: function (e) { estado.sucursalPedido = e.target.value; pintarPedido(); } });
        MD.sucursales().forEach(function (su) {
          var o = el('option', { value: su.id, texto: su.nombre + ' — ' + su.whatsappVisible });
          if (su.id === (estado.sucursalPedido || sucPedido)) o.selected = true;
          s.appendChild(o);
        });
        return s;
      })()
    ]);
    cont.appendChild(selector);

    estado.pedido.forEach(function (it) {
      cont.appendChild(el('article', { class: 'item-pedido' }, [
        el('div', {}, [
          el('p', { class: 'item-pedido__nombre', texto: it.nombre }),
          el('p', { class: 'item-pedido__meta', texto: MD.precio(it.precio) + ' por ' + it.unidad })
        ]),
        el('button', {
          class: 'item-pedido__quitar', type: 'button',
          'aria-label': 'Quitar ' + it.nombre,
          onclick: function () { quitarDelPedido(it.id); }
        }, [icono('basura')]),
        el('div', { class: 'item-pedido__abajo' }, [
          el('div', { class: 'cantidad' }, [
            el('button', { type: 'button', 'aria-label': 'Restar', onclick: function () { cambiarCantidad(it.id, -0.5); } }, [icono('menos')]),
            el('input', {
              type: 'number', min: '0.5', step: '0.5', value: String(it.cantidad),
              'aria-label': 'Cantidad de ' + it.nombre,
              onchange: function (e) { cambiarCantidad(it.id, 0, e.target.value); }
            }),
            el('button', { type: 'button', 'aria-label': 'Sumar', onclick: function () { cambiarCantidad(it.id, 0.5); } }, [icono('mas')])
          ]),
          el('span', { class: 'item-pedido__sub num', texto: MD.precio(it.precio * it.cantidad) })
        ])
      ]));
    });

    cont.appendChild(el('div', { class: 'total-pedido' }, [
      el('span', { class: 'total-pedido__rotulo', texto: 'Total estimado' }),
      el('span', { class: 'total-pedido__monto', texto: MD.precio(totalPedido()) })
    ]));
    cont.appendChild(el('p', { class: 'nota-total', texto: 'El total es orientativo. La sucursal confirma peso final, stock y descuentos por volumen al responder.' }));

    var resumen = $('#pedido-resumen');
    if (resumen) resumen.textContent = estado.pedido.length + (estado.pedido.length === 1 ? ' producto' : ' productos');

    actualizarEnlacePedido();
  }

  /** El botón de enviar es un enlace real: funciona en cualquier navegador. */
  function actualizarEnlacePedido() {
    var a = $('#btn-enviar-pedido');
    if (!a) return;
    if (!estado.pedido.length) { a.href = 'https://wa.me/'; return; }
    var idSuc = estado.sucursalPedido || estado.pedido[0].sucursal;
    var suc = MD.sucursal(idSuc);
    a.href = MD.enlaceWhatsApp(suc.whatsapp, MD.textoPedido(estado.pedido, idSuc));
  }

  /* ========================= COMPARTIR / COPIAR ========================= */

  function copiar(texto, boton) {
    function respaldo() {
      var ta = el('textarea', { style: 'position:fixed;top:-2000px;left:0;opacity:0' });
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      avisar('Copiado');
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(function () {
        avisar('Lista copiada al portapapeles');
      }).catch(respaldo);
    } else {
      respaldo();
    }
  }

  function copiarLista(boton) {
    var lista = MD.productos({ sucursal: estado.sucursalActiva, categoria: estado.categoriaActiva, texto: estado.busqueda });
    copiar(MD.textoLista(estado.sucursalActiva, lista), boton);
  }

  /* ========================= AVISOS ========================= */

  var temporizadorAviso = null;
  function avisar(texto) {
    var caja = $('#aviso-flotante');
    if (!caja) return;
    caja.textContent = texto;
    caja.hidden = false;
    caja.classList.add('visible');
    clearTimeout(temporizadorAviso);
    temporizadorAviso = setTimeout(function () {
      caja.classList.remove('visible');
      setTimeout(function () { caja.hidden = true; }, 250);
    }, 2200);
  }

  /* ========================= NAVEGACIÓN / SCROLL ========================= */

  function iniciarNavegacion() {
    var cabecera = $('#cabecera');
    var fabArriba = $('#fab-arriba');

    function alScroll() {
      var y = window.scrollY;
      if (cabecera) cabecera.classList.toggle('fijada', y > 8);
      if (fabArriba) fabArriba.hidden = y < 600;
    }
    window.addEventListener('scroll', alScroll, { passive: true });
    alScroll();

    if (fabArriba) fabArriba.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // menú móvil
    var menu = $('#menu-movil');
    var abrirBtn = $('#btn-menu');
    var cerrarBtn = $('#btn-menu-cerrar');
    function cerrarMenu() { if (menu) menu.hidden = true; document.body.style.overflow = ''; }
    if (abrirBtn) abrirBtn.addEventListener('click', function () {
      if (menu) { menu.hidden = false; document.body.style.overflow = 'hidden'; }
    });
    if (cerrarBtn) cerrarBtn.addEventListener('click', cerrarMenu);
    document.addEventListener('click', function (e) {
      if (e.target.closest('[data-cerrar-menu]')) cerrarMenu();
    });

    // menú WhatsApp
    var wa = $('#wa-menu');
    var waBtn = $('#wa-disparador');
    if (waBtn && wa) {
      waBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        var abierto = wa.getAttribute('data-abierto') === 'si';
        wa.setAttribute('data-abierto', abierto ? 'no' : 'si');
        $('#wa-panel').hidden = abierto;
        waBtn.setAttribute('aria-expanded', abierto ? 'false' : 'true');
      });
      document.addEventListener('click', function (e) {
        if (!wa.contains(e.target)) {
          wa.setAttribute('data-abierto', 'no');
          $('#wa-panel').hidden = true;
          waBtn.setAttribute('aria-expanded', 'false');
        }
      });
    }

    // sección activa en el menú
    var secciones = $$('section[id]');
    var enlaces = $$('.nav__link');
    if ('IntersectionObserver' in window && secciones.length) {
      var obs = new IntersectionObserver(function (entradas) {
        entradas.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = en.target.id;
          enlaces.forEach(function (a) {
            a.classList.toggle('activo', a.getAttribute('href') === '#' + id);
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      secciones.forEach(function (s) { obs.observe(s); });
    }

    // cerrar drawers con Escape
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (estado.drawerPedido) cerrarPedido();
      else if (estado.drawerLista) cerrarLista();
      else if (menu && !menu.hidden) cerrarMenu();
    });

    var velo = $('#velo');
    if (velo) velo.addEventListener('click', function () {
      if (estado.drawerPedido) cerrarPedido();
      else if (estado.drawerLista) cerrarLista();
    });
  }

  function iniciarRevelado() {
    if (!('IntersectionObserver' in window)) return;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add('visible');
        obs.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .05 });
    $$('.revelar').forEach(function (i, n) {
      i.style.animationDelay = Math.min(n % 4, 3) * 70 + 'ms';
      obs.observe(i);
    });
  }

  /* ========================= SEO: datos estructurados ========================= */

  function inyectarSchema() {
    var d = MD.obtener();
    var grafo = MD.sucursales().map(function (s) {
      return {
        '@type': 'LocalBusiness',
        '@id': 'https://menudencias.com.ar/#' + s.id,
        'name': d.empresa.nombre + ' — ' + s.corto,
        'image': s.imagen || undefined,
        'description': d.empresa.descripcion,
        'address': {
          '@type': 'PostalAddress',
          'streetAddress': s.direccion,
          'addressLocality': s.localidad,
          'addressRegion': s.provincia,
          'addressCountry': 'AR'
        },
        'telephone': '+' + s.whatsapp,
        'priceRange': '$$',
        'currenciesAccepted': 'ARS',
        'openingHours': s.horarios.map(function (h) { return h.dias + ' ' + h.horas; }),
        'sameAs': [d.empresa.redes.instagram, d.empresa.redes.facebook, d.empresa.redes.tiktok].filter(Boolean)
      };
    });
    var json = {
      '@context': 'https://schema.org',
      '@graph': [{
        '@type': 'Organization',
        'name': d.empresa.nombre,
        'description': d.empresa.descripcion,
        'foundingDate': String(d.empresa.fundacion),
        'sameAs': [d.empresa.redes.instagram, d.empresa.redes.facebook, d.empresa.redes.tiktok].filter(Boolean)
      }].concat(grafo)
    };
    var s = document.createElement('script');
    s.type = 'application/ld+json';
    s.textContent = JSON.stringify(json);
    document.head.appendChild(s);
  }

  /* ========================= ARRANQUE ========================= */

  function conectarBotones() {
    var mapa = {
      '#btn-cerrar-lista': cerrarLista,
      '#btn-cerrar-pedido': cerrarPedido,
      '#fab-pedido': abrirPedido,
      '#btn-ver-pedido': abrirPedido,
      '#btn-vaciar-pedido': vaciarPedido
    };
    Object.keys(mapa).forEach(function (sel) {
      var n = $(sel);
      if (n) n.addEventListener('click', mapa[sel]);
    });

    var copiarBtn = $('#btn-copiar-lista');
    if (copiarBtn) copiarBtn.addEventListener('click', function () { copiarLista(copiarBtn); });

    var imprimir = $('#btn-imprimir-lista');
    if (imprimir) {
      // la impresión sólo funciona fuera del visor de artefactos
      if (window.self === window.top) {
        imprimir.hidden = false;
        imprimir.addEventListener('click', function () { window.print(); });
      } else {
        imprimir.hidden = true;
      }
    }

    $$('[data-abrir-lista]').forEach(function (b) {
      b.addEventListener('click', function () {
        abrirLista(b.getAttribute('data-abrir-lista') || MD.sucursales()[0].id);
      });
    });

    var fabWa = $('#fab-wa');
    if (fabWa) {
      var s0 = MD.sucursales()[0];
      fabWa.href = MD.enlaceWhatsApp(s0.whatsapp, MD.obtener().mensajes.consulta);
    }

    var mayorista = $('#btn-mayorista');
    if (mayorista) {
      var s = MD.sucursales()[2] || MD.sucursales()[0];
      mayorista.href = MD.enlaceWhatsApp(s.whatsapp, MD.obtener().mensajes.mayorista);
    }
  }

  function iniciar() {
    MD.cargar();
    cargarPedido();

    renderMarca();
    renderBarraAviso();
    renderMenuWhatsApp();
    renderMenuMovil();
    renderHero();
    renderConfianza();
    renderListas();
    renderCategorias();
    renderDestacados();
    renderHistoria();
    renderRubros();
    renderPromo();
    renderSucursales();
    renderTestimonios();
    renderContacto();

    iniciarTema();
    iniciarNavegacion();
    iniciarBuscador();
    iniciarFormulario();
    conectarBotones();
    actualizarContador();
    pintarPedido();
    iniciarRevelado();
    inyectarSchema();

    // enlace profundo: #precios abre la lista de la primera sucursal
    if (location.hash === '#precios') abrirLista(MD.sucursales()[0].id);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }

  window.MenudenciasSitio = { abrirLista: abrirLista, abrirPedido: abrirPedido };
})();
