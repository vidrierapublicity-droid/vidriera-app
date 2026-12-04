/* =============================================================
   FRIGORIFICO MENUDENCIAS — admin.js
   Panel de administración: productos, sucursales, contenido,
   promociones, testimonios y exportación de la base.
   ============================================================= */
(function () {
  'use strict';

  var $  = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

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

  function icono(nombre) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('aria-hidden', 'true');
    var u = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    u.setAttribute('href', '#i-' + nombre);
    s.appendChild(u);
    return s;
  }

  function campo(etiqueta, nodo, ancho) {
    return el('div', { class: 'campo' + (ancho ? ' campo--ancho' : '') }, [
      el('label', { texto: etiqueta, for: nodo.id || null }),
      nodo
    ]);
  }

  function entrada(props) { return el('input', props); }

  /* ---------- estado ---------- */

  var filtros = { texto: '', sucursal: '', categoria: '', estado: '' };
  var seccionActual = 'productos';

  function datos() { return MD.obtener(); }

  function persistir(mensaje) {
    MD.guardar(datos());
    marcarPendiente();
    if (mensaje) avisar(mensaje);
  }

  var tAviso = null;
  function avisar(texto) {
    var c = $('#aviso-flotante');
    if (!c) return;
    c.textContent = texto;
    c.hidden = false;
    c.classList.add('visible');
    clearTimeout(tAviso);
    tAviso = setTimeout(function () {
      c.classList.remove('visible');
      setTimeout(function () { c.hidden = true; }, 250);
    }, 2200);
  }

  function marcarPendiente() {
    var n = $('#aviso-pendiente');
    if (n) n.hidden = !MD.hayCambiosLocales();
  }

  /* ---------- ingreso ---------- */

  function iniciarIngreso() {
    var form = $('#form-ingreso');
    if (!form) return;
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var u = $('#ingreso-usuario').value.trim();
      var c = $('#ingreso-clave').value;
      if (MD.iniciarSesion(u, c)) {
        mostrarPanel();
      } else {
        var err = $('#ingreso-error');
        err.hidden = false;
        err.textContent = 'Usuario o contraseña incorrectos.';
      }
    });
  }

  function mostrarPanel() {
    $('#ingreso').hidden = true;
    $('#panel-admin').hidden = false;
    document.body.classList.add('admin');
    render();
  }

  /* ========================= PRODUCTOS ========================= */

  function productosFiltrados() {
    var lista = datos().productos.slice();
    if (filtros.sucursal) lista = lista.filter(function (p) { return p.sucursal === filtros.sucursal; });
    if (filtros.categoria) lista = lista.filter(function (p) { return p.categoria === filtros.categoria; });
    if (filtros.estado === 'activos') lista = lista.filter(function (p) { return p.disponible; });
    if (filtros.estado === 'inactivos') lista = lista.filter(function (p) { return !p.disponible; });
    if (filtros.estado === 'destacados') lista = lista.filter(function (p) { return p.destacado; });
    if (filtros.texto) {
      var t = MD.normalizar(filtros.texto);
      lista = lista.filter(function (p) { return MD.normalizar(p.nombre + ' ' + (p.detalle || '')).indexOf(t) !== -1; });
    }
    return lista;
  }

  function renderProductos() {
    var cont = $('#seccion-productos');
    cont.innerHTML = '';

    // estadísticas
    var total = datos().productos.length;
    var activos = datos().productos.filter(function (p) { return p.disponible; }).length;
    var destacados = datos().productos.filter(function (p) { return p.destacado; }).length;
    cont.appendChild(el('div', { class: 'estadisticas' }, [
      estadistica(MD.numero(total), 'Filas de producto'),
      estadistica(MD.numero(activos), 'Disponibles'),
      estadistica(MD.numero(destacados), 'Destacados'),
      estadistica(MD.fechaCorta(datos().actualizado), 'Última actualización')
    ]));

    var panel = el('section', { class: 'panel' });
    panel.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Productos y precios' }),
      el('div', { class: 'panel__acciones' }, [
        el('button', { class: 'btn btn--linea btn--chico', type: 'button', onclick: abrirAjustePrecios },
          [icono('etiqueta'), document.createTextNode('Ajustar precios %')]),
        el('button', { class: 'btn btn--linea btn--chico', type: 'button', onclick: abrirCopiarSucursal },
          [icono('copiar'), document.createTextNode('Copiar entre sucursales')]),
        el('button', { class: 'btn btn--rojo btn--chico', type: 'button', onclick: function () { abrirProducto(null); } },
          [icono('mas'), document.createTextNode('Nuevo producto')])
      ])
    ]));

    // herramientas
    var herr = el('div', { class: 'herramientas' });
    var buscar = entrada({ type: 'search', placeholder: 'Buscar producto…', value: filtros.texto, 'aria-label': 'Buscar producto' });
    buscar.addEventListener('input', function () { filtros.texto = buscar.value; pintarTabla(); });
    herr.appendChild(buscar);

    herr.appendChild(select(filtros.sucursal, [['', 'Todas las sucursales']].concat(
      MD.sucursales().map(function (s) { return [s.id, s.nombre]; })
    ), function (v) { filtros.sucursal = v; pintarTabla(); }, 'Filtrar por sucursal'));

    herr.appendChild(select(filtros.categoria, [['', 'Todos los rubros']].concat(
      MD.categorias().map(function (c) { return [c.id, c.nombre]; })
    ), function (v) { filtros.categoria = v; pintarTabla(); }, 'Filtrar por rubro'));

    herr.appendChild(select(filtros.estado, [
      ['', 'Todos los estados'], ['activos', 'Sólo disponibles'],
      ['inactivos', 'Sólo no disponibles'], ['destacados', 'Sólo destacados']
    ], function (v) { filtros.estado = v; pintarTabla(); }, 'Filtrar por estado'));

    panel.appendChild(herr);
    panel.appendChild(el('div', { class: 'tabla-caja', id: 'tabla-caja' }));
    cont.appendChild(panel);
    pintarTabla();
  }

  function estadistica(cifra, texto) {
    return el('div', { class: 'estadistica' }, [
      el('p', { class: 'estadistica__cifra', texto: cifra }),
      el('p', { class: 'estadistica__texto', texto: texto })
    ]);
  }

  function select(valor, opciones, alCambiar, etiqueta) {
    var s = el('select', { 'aria-label': etiqueta || null });
    opciones.forEach(function (o) {
      var op = el('option', { value: o[0], texto: o[1] });
      if (o[0] === valor) op.selected = true;
      s.appendChild(op);
    });
    s.addEventListener('change', function () { alCambiar(s.value); });
    return s;
  }

  function pintarTabla() {
    var caja = $('#tabla-caja');
    if (!caja) return;
    var lista = productosFiltrados();
    caja.innerHTML = '';

    if (!lista.length) {
      caja.appendChild(el('p', { class: 'tabla__vacia', texto: 'No hay productos que coincidan con el filtro.' }));
      return;
    }

    var tabla = el('table', { class: 'tabla' });
    tabla.appendChild(el('thead', {}, [
      el('tr', {}, ['Producto', 'Rubro', 'Sucursal', 'Precio', 'Unidad', '2º precio', 'Disp.', 'Dest.', ''].map(function (t) {
        return el('th', { texto: t });
      }))
    ]));

    var cuerpo = el('tbody');
    lista.slice(0, 400).forEach(function (p) {
      cuerpo.appendChild(filaProducto(p));
    });
    tabla.appendChild(cuerpo);
    caja.appendChild(tabla);

    if (lista.length > 400) {
      caja.appendChild(el('p', { class: 'tabla__vacia', texto: 'Se muestran los primeros 400 de ' + lista.length + '. Usá los filtros para acotar.' }));
    }
  }

  function filaProducto(p) {
    function actualizar(campoNombre, valor) {
      p[campoNombre] = valor;
      p.actualizado = MD.hoyISO();
      persistir();
    }

    var nombre = entrada({ type: 'text', value: p.nombre, 'aria-label': 'Nombre' });
    nombre.addEventListener('change', function () { actualizar('nombre', nombre.value); });

    var precio = entrada({ type: 'number', min: '0', step: '10', value: String(p.precio), 'aria-label': 'Precio' });
    precio.addEventListener('change', function () {
      actualizar('precio', Number(precio.value) || 0);
      fila.classList.toggle('inactiva', !p.disponible);
    });

    var precio2 = entrada({ type: 'number', min: '0', step: '10', value: p.precio2 ? String(p.precio2) : '', 'aria-label': 'Segundo precio', placeholder: '—' });
    precio2.addEventListener('change', function () { actualizar('precio2', precio2.value ? Number(precio2.value) : null); });

    var disp = el('button', {
      class: 'interruptor', type: 'button', role: 'switch',
      'aria-checked': p.disponible ? 'true' : 'false',
      'aria-label': 'Disponible'
    });
    disp.addEventListener('click', function () {
      p.disponible = !p.disponible;
      disp.setAttribute('aria-checked', p.disponible ? 'true' : 'false');
      fila.classList.toggle('inactiva', !p.disponible);
      actualizar('disponible', p.disponible);
    });

    var dest = el('button', {
      class: 'interruptor', type: 'button', role: 'switch',
      'aria-checked': p.destacado ? 'true' : 'false',
      'aria-label': 'Destacado'
    });
    dest.addEventListener('click', function () {
      p.destacado = !p.destacado;
      dest.setAttribute('aria-checked', p.destacado ? 'true' : 'false');
      actualizar('destacado', p.destacado);
    });

    var fila = el('tr', { class: p.disponible ? '' : 'inactiva' }, [
      el('td', {}, [nombre]),
      el('td', {}, [select(p.categoria, MD.categorias().map(function (c) { return [c.id, c.corta]; }),
        function (v) { actualizar('categoria', v); pintarTabla(); }, 'Rubro')]),
      el('td', {}, [select(p.sucursal, MD.sucursales().map(function (s) { return [s.id, s.corto]; }),
        function (v) { actualizar('sucursal', v); pintarTabla(); }, 'Sucursal')]),
      el('td', {}, [precio]),
      el('td', {}, [select(p.unidad, ['kg', 'unidad', 'caja', 'cajón', 'maple', 'bolsa', 'docena'].map(function (u) { return [u, u]; }),
        function (v) { actualizar('unidad', v); }, 'Unidad')]),
      el('td', {}, [precio2]),
      el('td', {}, [disp]),
      el('td', {}, [dest]),
      el('td', {}, [
        el('div', { class: 'tabla__acciones' }, [
          el('button', {
            class: 'mini-btn', type: 'button', title: 'Editar en detalle', 'aria-label': 'Editar ' + p.nombre,
            onclick: function () { abrirProducto(p); }
          }, [icono('lapiz')]),
          el('button', {
            class: 'mini-btn', type: 'button', title: 'Duplicar', 'aria-label': 'Duplicar ' + p.nombre,
            onclick: function () { duplicarProducto(p); }
          }, [icono('copiar')]),
          el('button', {
            class: 'mini-btn mini-btn--peligro', type: 'button', title: 'Eliminar', 'aria-label': 'Eliminar ' + p.nombre,
            onclick: function () { confirmarBorrado(p); }
          }, [icono('basura')])
        ])
      ])
    ]);
    return fila;
  }

  function duplicarProducto(p) {
    var copia = MD.clonar(p);
    copia.id = p.sucursal + '-' + MD.idDesde(p.nombre) + '-' + Date.now().toString(36);
    copia.nombre = p.nombre + ' (copia)';
    copia.actualizado = MD.hoyISO();
    var i = datos().productos.indexOf(p);
    datos().productos.splice(i + 1, 0, copia);
    persistir('Producto duplicado');
    pintarTabla();
  }

  function confirmarBorrado(p) {
    dialogo({
      titulo: 'Eliminar producto',
      nota: 'Se elimina «' + p.nombre + '» de la sucursal ' + (MD.sucursal(p.sucursal) || {}).corto + '. Podés deshacerlo restaurando la lista original.',
      cuerpo: [],
      aceptar: 'Eliminar',
      peligro: true,
      alAceptar: function () {
        var i = datos().productos.indexOf(p);
        if (i > -1) datos().productos.splice(i, 1);
        persistir('Producto eliminado');
        renderProductos();
      }
    });
  }

  /* ---------- alta / edición de producto ---------- */

  function abrirProducto(p) {
    var esNuevo = !p;
    var base = p || {
      id: '', nombre: '', categoria: MD.categorias()[0].id, precio: 0, unidad: 'kg',
      detalle: 'Por kg', precio2: null, etiqueta2: '',
      sucursal: filtros.sucursal || MD.sucursales()[0].id,
      disponible: true, destacado: false, imagen: '', actualizado: MD.hoyISO(), orden: 999
    };

    var fNombre = entrada({ type: 'text', id: 'p-nombre', value: base.nombre, required: 'required' });
    var fCat = select(base.categoria, MD.categorias().map(function (c) { return [c.id, c.nombre]; }), function () {}, 'Rubro');
    fCat.id = 'p-cat';
    var fSuc = select(base.sucursal, MD.sucursales().map(function (s) { return [s.id, s.nombre]; }), function () {}, 'Sucursal');
    fSuc.id = 'p-suc';
    var fPrecio = entrada({ type: 'number', id: 'p-precio', min: '0', step: '10', value: String(base.precio) });
    var fUnidad = select(base.unidad, ['kg', 'unidad', 'caja', 'cajón', 'maple', 'bolsa', 'docena'].map(function (u) { return [u, u]; }), function () {}, 'Unidad');
    fUnidad.id = 'p-unidad';
    var fDetalle = entrada({ type: 'text', id: 'p-detalle', value: base.detalle || '', placeholder: 'Por kg, Caja 10 kg, Llevando pieza…' });
    var fPrecio2 = entrada({ type: 'number', id: 'p-precio2', min: '0', step: '10', value: base.precio2 ? String(base.precio2) : '', placeholder: 'Opcional' });
    var fEtiqueta2 = entrada({ type: 'text', id: 'p-etiqueta2', value: base.etiqueta2 || '', placeholder: 'En gancho, Por caja, Llevando 5 kg…' });
    var fImagen = entrada({ type: 'url', id: 'p-imagen', value: base.imagen || '', placeholder: 'https://… (opcional)' });

    var fDisp = entrada({ type: 'checkbox', id: 'p-disp' });
    fDisp.checked = base.disponible;
    var fDest = entrada({ type: 'checkbox', id: 'p-dest' });
    fDest.checked = base.destacado;

    dialogo({
      titulo: esNuevo ? 'Nuevo producto' : 'Editar producto',
      nota: esNuevo ? 'Se agrega a la lista de la sucursal elegida.' : 'Última actualización: ' + MD.fechaCorta(base.actualizado),
      cuerpo: [
        el('div', { class: 'rejilla-campos' }, [
          campo('Nombre', fNombre, true),
          campo('Rubro', fCat),
          campo('Sucursal', fSuc),
          campo('Precio', fPrecio),
          campo('Unidad', fUnidad),
          campo('Detalle / presentación', fDetalle, true),
          campo('Segundo precio (opcional)', fPrecio2),
          campo('Etiqueta del segundo precio', fEtiqueta2),
          campo('Imagen por URL (opcional)', fImagen, true),
          el('div', { class: 'campo campo--ancho' }, [
            el('label', { style: 'display:flex;gap:9px;align-items:center;text-transform:none;letter-spacing:0;font-size:.95rem' },
              [fDisp, document.createTextNode('Disponible para pedir')]),
            el('label', { style: 'display:flex;gap:9px;align-items:center;text-transform:none;letter-spacing:0;font-size:.95rem;margin-top:8px' },
              [fDest, document.createTextNode('Mostrar como destacado en la portada')])
          ])
        ])
      ],
      aceptar: esNuevo ? 'Agregar producto' : 'Guardar cambios',
      alAceptar: function () {
        if (!fNombre.value.trim()) { fNombre.focus(); return false; }
        base.nombre = fNombre.value.trim();
        base.categoria = fCat.value;
        base.sucursal = fSuc.value;
        base.precio = Number(fPrecio.value) || 0;
        base.unidad = fUnidad.value;
        base.detalle = fDetalle.value.trim();
        base.precio2 = fPrecio2.value ? Number(fPrecio2.value) : null;
        base.etiqueta2 = fEtiqueta2.value.trim();
        base.imagen = fImagen.value.trim();
        base.disponible = fDisp.checked;
        base.destacado = fDest.checked;
        base.actualizado = MD.hoyISO();
        if (esNuevo) {
          base.id = base.sucursal + '-' + MD.idDesde(base.nombre) + '-' + Date.now().toString(36);
          datos().productos.push(base);
        }
        persistir(esNuevo ? 'Producto agregado' : 'Producto actualizado');
        renderProductos();
      }
    });
  }

  /* ---------- herramientas masivas ---------- */

  function abrirAjustePrecios() {
    var fSuc = select('', [['', 'Todas las sucursales']].concat(
      MD.sucursales().map(function (s) { return [s.id, s.nombre]; })), function () {}, 'Sucursal');
    var fCat = select('', [['', 'Todos los rubros']].concat(
      MD.categorias().map(function (c) { return [c.id, c.nombre]; })), function () {}, 'Rubro');
    var fPct = entrada({ type: 'number', step: '0.5', value: '5', id: 'aj-pct' });
    var fRedondeo = select('10', [['1', 'Al peso'], ['10', 'A la decena'], ['100', 'A la centena']], function () {}, 'Redondeo');

    dialogo({
      titulo: 'Ajustar precios por porcentaje',
      nota: 'Sube o baja todos los precios seleccionados. Usá un número negativo para bajar.',
      cuerpo: [el('div', { class: 'rejilla-campos' }, [
        campo('Sucursal', fSuc), campo('Rubro', fCat),
        campo('Porcentaje (%)', fPct), campo('Redondear', fRedondeo)
      ])],
      aceptar: 'Aplicar ajuste',
      alAceptar: function () {
        var pct = Number(fPct.value) || 0;
        var red = Number(fRedondeo.value) || 1;
        var n = 0;
        datos().productos.forEach(function (p) {
          if (fSuc.value && p.sucursal !== fSuc.value) return;
          if (fCat.value && p.categoria !== fCat.value) return;
          if (!p.precio) return;
          p.precio = Math.round(p.precio * (1 + pct / 100) / red) * red;
          if (p.precio2) p.precio2 = Math.round(p.precio2 * (1 + pct / 100) / red) * red;
          p.actualizado = MD.hoyISO();
          n++;
        });
        datos().actualizado = MD.hoyISO();
        persistir(n + ' precios ajustados ' + (pct >= 0 ? '+' : '') + pct + '%');
        renderProductos();
      }
    });
  }

  function abrirCopiarSucursal() {
    var fOrigen = select(MD.sucursales()[0].id, MD.sucursales().map(function (s) { return [s.id, s.nombre]; }), function () {}, 'Origen');
    var fDestino = select(MD.sucursales()[1] ? MD.sucursales()[1].id : MD.sucursales()[0].id,
      MD.sucursales().map(function (s) { return [s.id, s.nombre]; }), function () {}, 'Destino');

    dialogo({
      titulo: 'Copiar lista entre sucursales',
      nota: 'Reemplaza toda la lista de la sucursal destino con una copia de la de origen. Sirve cuando las tres manejan los mismos precios.',
      cuerpo: [el('div', { class: 'rejilla-campos' }, [
        campo('Copiar desde', fOrigen), campo('Pegar en', fDestino)
      ])],
      aceptar: 'Copiar lista',
      alAceptar: function () {
        if (fOrigen.value === fDestino.value) { avisar('Elegí dos sucursales distintas'); return false; }
        var origen = datos().productos.filter(function (p) { return p.sucursal === fOrigen.value; });
        var resto = datos().productos.filter(function (p) { return p.sucursal !== fDestino.value; });
        var copias = origen.map(function (p) {
          var c = MD.clonar(p);
          c.sucursal = fDestino.value;
          c.id = fDestino.value + '-' + MD.idDesde(c.nombre);
          c.actualizado = MD.hoyISO();
          return c;
        });
        datos().productos = resto.concat(copias);
        persistir(copias.length + ' productos copiados');
        renderProductos();
      }
    });
  }

  /* ========================= SUCURSALES ========================= */

  function renderSucursales() {
    var cont = $('#seccion-sucursales');
    cont.innerHTML = '';

    var panel = el('section', { class: 'panel' });
    panel.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Sucursales' })
    ]));
    panel.appendChild(el('p', { class: 'panel__nota', texto: 'Los cambios acá se reflejan en el sitio, en los botones de WhatsApp y en los datos estructurados para Google.' }));

    datos().sucursales.forEach(function (s) {
      var bloque = el('div', { class: 'bloque-suc' });
      bloque.appendChild(el('h3', { class: 'bloque-suc__titulo', texto: s.nombre }));

      function liga(clave, etiqueta, tipo, ayuda) {
        var n = entrada({ type: tipo || 'text', value: s[clave] || '', placeholder: ayuda || '' });
        n.addEventListener('change', function () { s[clave] = n.value.trim(); persistir('Sucursal actualizada'); });
        return campo(etiqueta, n);
      }

      var horarios = entrada({
        type: 'text',
        value: s.horarios.map(function (h) { return h.dias + ' | ' + h.horas; }).join(' ; '),
        placeholder: 'Lunes a viernes | 6:00 a 16:00 hs ; Sábados | 6:00 a 14:00 hs'
      });
      horarios.addEventListener('change', function () {
        s.horarios = horarios.value.split(';').map(function (t) {
          var p = t.split('|');
          return { dias: (p[0] || '').trim(), horas: (p[1] || '').trim() };
        }).filter(function (h) { return h.dias; });
        s.horarioCorto = s.horarios[0] ? s.horarios[0].horas : '';
        persistir('Horarios actualizados');
      });

      bloque.appendChild(el('div', { class: 'rejilla-campos' }, [
        liga('nombre', 'Nombre completo'),
        liga('corto', 'Nombre corto'),
        liga('direccion', 'Dirección'),
        liga('localidad', 'Localidad'),
        liga('whatsapp', 'WhatsApp (sólo números, con 549)', 'text', '5491166543633'),
        liga('whatsappVisible', 'WhatsApp como se muestra', 'text', '11 6654-3633'),
        liga('telefono', 'Teléfono fijo (opcional)', 'tel'),
        liga('mapsQuery', 'Dirección para Google Maps'),
        campo('Horarios (día | horario ; día | horario)', horarios, true),
        liga('destacadoTexto', 'Frase destacada'),
        liga('imagen', 'Foto de la sucursal (URL)', 'url')
      ]));
      panel.appendChild(bloque);
    });

    cont.appendChild(panel);
  }

  /* ========================= CONTENIDO ========================= */

  function renderContenido() {
    var cont = $('#seccion-contenido');
    cont.innerHTML = '';
    var d = datos();

    /* --- empresa --- */
    var panelEmpresa = el('section', { class: 'panel' });
    panelEmpresa.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Datos de la empresa' })
    ]));

    function ligaEmpresa(clave, etiqueta, tipo, ayuda) {
      var n = entrada({ type: tipo || 'text', value: d.empresa[clave] || '', placeholder: ayuda || '' });
      n.addEventListener('change', function () {
        d.empresa[clave] = tipo === 'number' ? Number(n.value) : n.value.trim();
        persistir('Datos actualizados');
      });
      return campo(etiqueta, n);
    }
    function ligaRed(clave, etiqueta) {
      var n = entrada({ type: 'text', value: d.empresa.redes[clave] || '' });
      n.addEventListener('change', function () { d.empresa.redes[clave] = n.value.trim(); persistir('Redes actualizadas'); });
      return campo(etiqueta, n);
    }

    panelEmpresa.appendChild(el('div', { class: 'rejilla-campos' }, [
      ligaEmpresa('nombre', 'Nombre'),
      ligaEmpresa('nombreCorto', 'Nombre corto'),
      ligaEmpresa('slogan', 'Slogan'),
      ligaEmpresa('anios', 'Años de trayectoria', 'number'),
      ligaEmpresa('logo', 'Logo (URL de la imagen)', 'url', 'https://…'),
      ligaEmpresa('fotoHero', 'Foto de portada (URL)', 'url', 'https://…'),
      ligaEmpresa('fotoHistoria', 'Foto de "Nuestra historia" (URL)', 'url', 'https://…'),
      ligaEmpresa('email', 'Email de contacto (opcional)', 'email'),
      ligaRed('instagram', 'Instagram (link)'),
      ligaRed('instagramUsuario', 'Instagram (usuario)'),
      ligaRed('facebook', 'Facebook (link)'),
      ligaRed('facebookUsuario', 'Facebook (nombre)'),
      ligaRed('tiktok', 'TikTok (link)'),
      ligaRed('tiktokUsuario', 'TikTok (usuario)')
    ]));
    cont.appendChild(panelEmpresa);

    /* --- avisos y promociones --- */
    var panelAvisos = el('section', { class: 'panel' });
    panelAvisos.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Avisos y promociones' })
    ]));

    function ligaAviso(clave, etiqueta, multi) {
      var n = multi ? el('textarea', { rows: '3' }) : entrada({ type: 'text' });
      n.value = d.avisos[clave] || '';
      n.addEventListener('change', function () { d.avisos[clave] = n.value.trim(); persistir('Avisos actualizados'); });
      return campo(etiqueta, n, multi);
    }
    var activa = entrada({ type: 'checkbox' });
    activa.checked = !!d.avisos.promoActiva;
    activa.addEventListener('change', function () { d.avisos.promoActiva = activa.checked; persistir('Promoción actualizada'); });

    panelAvisos.appendChild(el('div', { class: 'rejilla-campos' }, [
      ligaAviso('barra', 'Texto de la barra superior', true),
      ligaAviso('vigencia', 'Aviso de vigencia de precios', true),
      el('div', { class: 'campo campo--ancho' }, [
        el('label', { style: 'display:flex;gap:9px;align-items:center;text-transform:none;letter-spacing:0;font-size:.95rem' },
          [activa, document.createTextNode('Mostrar el bloque de promoción para mayoristas')])
      ]),
      ligaAviso('promoTitulo', 'Título de la promoción'),
      ligaAviso('promoTexto', 'Texto de la promoción', true),
      ligaAviso('promoTexto2', 'Segundo párrafo (opcional)', true)
    ]));
    cont.appendChild(panelAvisos);

    /* --- historia --- */
    var panelHistoria = el('section', { class: 'panel' });
    panelHistoria.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Nuestra historia' }),
      el('div', { class: 'panel__acciones' }, [
        el('button', { class: 'btn btn--linea btn--chico', type: 'button', onclick: function () {
          d.historia.push({ etiqueta: 'Nuevo', titulo: 'Título', texto: 'Contá acá esta etapa.' });
          persistir('Etapa agregada'); renderContenido();
        } }, [icono('mas'), document.createTextNode('Agregar etapa')])
      ])
    ]));
    var listaH = el('div', { class: 'lista-editable' });
    d.historia.forEach(function (h, i) {
      var etq = entrada({ type: 'text', value: h.etiqueta });
      etq.addEventListener('change', function () { h.etiqueta = etq.value; persistir(); });
      var tit = entrada({ type: 'text', value: h.titulo });
      tit.addEventListener('change', function () { h.titulo = tit.value; persistir(); });
      var txt = el('textarea', { rows: '3' });
      txt.value = h.texto;
      txt.addEventListener('change', function () { h.texto = txt.value; persistir(); });

      listaH.appendChild(el('div', { class: 'fila-editable' }, [
        el('div', { class: 'rejilla-campos' }, [
          campo('Etiqueta (año o etapa)', etq),
          campo('Título', tit),
          campo('Texto', txt, true)
        ]),
        el('button', {
          class: 'mini-btn mini-btn--peligro', type: 'button', 'aria-label': 'Eliminar etapa',
          onclick: function () { d.historia.splice(i, 1); persistir('Etapa eliminada'); renderContenido(); }
        }, [icono('basura')])
      ]));
    });
    panelHistoria.appendChild(listaH);
    cont.appendChild(panelHistoria);

    /* --- testimonios --- */
    var panelTest = el('section', { class: 'panel' });
    panelTest.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Testimonios' }),
      el('div', { class: 'panel__acciones' }, [
        el('button', { class: 'btn btn--linea btn--chico', type: 'button', onclick: function () {
          d.testimonios.push({ id: 't' + Date.now().toString(36), estrellas: 5, texto: '', autor: '', rol: '' });
          persistir('Testimonio agregado'); renderContenido();
        } }, [icono('mas'), document.createTextNode('Agregar testimonio')])
      ])
    ]));
    var listaT = el('div', { class: 'lista-editable' });
    d.testimonios.forEach(function (t, i) {
      var txt = el('textarea', { rows: '2' });
      txt.value = t.texto;
      txt.addEventListener('change', function () { t.texto = txt.value; persistir(); });
      var aut = entrada({ type: 'text', value: t.autor });
      aut.addEventListener('change', function () { t.autor = aut.value; persistir(); });
      var rol = entrada({ type: 'text', value: t.rol });
      rol.addEventListener('change', function () { t.rol = rol.value; persistir(); });
      var est = select(String(t.estrellas), [['5', '5 estrellas'], ['4', '4 estrellas'], ['3', '3 estrellas']],
        function (v) { t.estrellas = Number(v); persistir(); }, 'Estrellas');

      listaT.appendChild(el('div', { class: 'fila-editable' }, [
        el('div', { class: 'rejilla-campos' }, [
          campo('Testimonio', txt, true),
          campo('Autor', aut),
          campo('Rol / lugar', rol),
          campo('Estrellas', est)
        ]),
        el('button', {
          class: 'mini-btn mini-btn--peligro', type: 'button', 'aria-label': 'Eliminar testimonio',
          onclick: function () { d.testimonios.splice(i, 1); persistir('Testimonio eliminado'); renderContenido(); }
        }, [icono('basura')])
      ]));
    });
    panelTest.appendChild(listaT);
    cont.appendChild(panelTest);
  }

  /* ========================= PUBLICAR ========================= */

  function renderPublicar() {
    var cont = $('#seccion-publicar');
    cont.innerHTML = '';

    var panel = el('section', { class: 'panel' });
    panel.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Publicar los cambios' })
    ]));

    panel.appendChild(el('div', { class: 'pasos' }, [
      el('div', { class: 'paso' }, [el('p', { html: 'Copiá el código de abajo con el botón <b>Copiar todo</b>.' })]),
      el('div', { class: 'paso' }, [el('p', { html: 'Abrí el archivo <b>data/contenido.js</b> de tu hosting y reemplazá todo su contenido por lo copiado.' })]),
      el('div', { class: 'paso' }, [el('p', { html: 'Guardá. Los cambios quedan online para todos los visitantes.' })])
    ]));

    var area = el('textarea', { class: 'caja-codigo', id: 'area-export', readonly: 'readonly', spellcheck: 'false' });
    area.value = MD.exportarArchivo();

    panel.appendChild(el('p', { class: 'panel__nota', html: 'Hasta que hagas este paso, los cambios se ven <b>sólo en este navegador</b>. Es la forma de que nadie pueda modificar los precios del sitio sin pasar por acá.' }));
    panel.appendChild(area);
    panel.appendChild(el('div', { class: 'panel__acciones', style: 'margin-top:14px;margin-left:0' }, [
      el('button', { class: 'btn btn--rojo', type: 'button', onclick: function () {
        area.select();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(area.value)
            .then(function () { avisar('Código copiado'); })
            .catch(function () { try { document.execCommand('copy'); avisar('Código copiado'); } catch (e) { avisar('Seleccioná y copiá a mano'); } });
        } else {
          try { document.execCommand('copy'); avisar('Código copiado'); } catch (e) {}
        }
      } }, [icono('copiar'), document.createTextNode('Copiar todo')]),
      el('button', { class: 'btn btn--linea', type: 'button', onclick: function () {
        area.value = MD.exportarArchivo(); avisar('Código regenerado');
      } }, [document.createTextNode('Regenerar')])
    ]));
    cont.appendChild(panel);

    /* --- importar --- */
    var panelImp = el('section', { class: 'panel' });
    panelImp.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Importar una copia' })
    ]));
    panelImp.appendChild(el('p', { class: 'panel__nota', texto: 'Pegá acá el contenido de un contenido.js para cargarlo en el panel. Sirve para editar desde otra computadora o para volver a una versión anterior.' }));
    var areaImp = el('textarea', { class: 'caja-codigo', id: 'area-import', placeholder: 'Pegá acá el contenido del archivo…', spellcheck: 'false', style: 'min-height:140px' });
    panelImp.appendChild(areaImp);
    panelImp.appendChild(el('div', { class: 'panel__acciones', style: 'margin-top:14px;margin-left:0' }, [
      el('button', { class: 'btn btn--linea', type: 'button', onclick: function () {
        try {
          MD.importarArchivo(areaImp.value);
          avisar('Datos importados');
          render();
        } catch (e) {
          avisar('No se pudo importar: ' + e.message);
        }
      } }, [document.createTextNode('Importar')])
    ]));
    cont.appendChild(panelImp);

    /* --- contraseña --- */
    var panelClave = el('section', { class: 'panel' });
    panelClave.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Cambiar la contraseña' })
    ]));
    panelClave.appendChild(el('p', { class: 'panel__nota', html:
      'La contraseña se guarda <b>cifrada</b>, así que no queda a la vista de nadie que mire el código del sitio. ' +
      'Aun así el panel es una comodidad, no una cerradura: lo que realmente protege los precios publicados es que ' +
      'para que un cambio salga al aire hay que subir el archivo al hosting, y a eso sólo accedés vos.' }));

    var claveNueva = entrada({ type: 'password', id: 'clave-nueva', placeholder: 'Escribí la contraseña nueva', autocomplete: 'new-password' });
    var claveRepetir = entrada({ type: 'password', id: 'clave-repetir', placeholder: 'Repetila', autocomplete: 'new-password' });
    var resultadoClave = el('p', { class: 'panel__nota', style: 'margin:12px 0 0' });

    panelClave.appendChild(el('div', { class: 'rejilla-campos' }, [
      campo('Contraseña nueva', claveNueva),
      campo('Repetir', claveRepetir)
    ]));
    panelClave.appendChild(el('div', { class: 'panel__acciones', style: 'margin-top:14px;margin-left:0' }, [
      el('button', { class: 'btn btn--rojo btn--chico', type: 'button', onclick: function () {
        var a = claveNueva.value, b = claveRepetir.value;
        if (a.length < 8) { resultadoClave.textContent = 'Poné al menos 8 caracteres.'; return; }
        if (a !== b) { resultadoClave.textContent = 'Las dos no coinciden.'; return; }
        datos().admin.claveCifrada = MD.cifrarClave(a);
        delete datos().admin.clave;
        persistir('Contraseña cambiada');
        claveNueva.value = ''; claveRepetir.value = '';
        resultadoClave.innerHTML = 'Listo. Ya podés entrar con la contraseña nueva. ' +
          '<b>Para que valga también en el sitio publicado, andá a “Publicar” y subí el archivo otra vez.</b>';
        renderPublicar();
        mostrarSeccion('publicar');
      } }, [document.createTextNode('Cambiar contraseña')])
    ]));
    panelClave.appendChild(resultadoClave);
    cont.appendChild(panelClave);

    /* --- restaurar --- */
    var panelRes = el('section', { class: 'panel' });
    panelRes.appendChild(el('header', { class: 'panel__cabeza' }, [
      el('h2', { class: 'panel__titulo', texto: 'Descartar cambios' })
    ]));
    panelRes.appendChild(el('p', { class: 'panel__nota', texto: 'Vuelve todo a como está publicado en data/contenido.js. Se pierden los cambios hechos en este navegador que no hayas publicado.' }));
    panelRes.appendChild(el('button', {
      class: 'btn btn--linea', type: 'button',
      onclick: function () {
        dialogo({
          titulo: 'Descartar todos los cambios',
          nota: 'Vas a perder lo editado en este navegador desde la última publicación.',
          cuerpo: [],
          aceptar: 'Descartar',
          peligro: true,
          alAceptar: function () { MD.restaurar(); avisar('Cambios descartados'); render(); }
        });
      }
    }, [document.createTextNode('Descartar cambios locales')]));
    cont.appendChild(panelRes);
  }

  /* ========================= DIÁLOGO ========================= */

  function dialogo(cfg) {
    var velo = el('div', { class: 'dialogo-velo' });
    var caja = el('div', { class: 'dialogo', role: 'dialog', 'aria-modal': 'true' });

    caja.appendChild(el('h3', { class: 'dialogo__titulo', texto: cfg.titulo }));
    if (cfg.nota) caja.appendChild(el('p', { class: 'dialogo__nota', texto: cfg.nota }));
    (cfg.cuerpo || []).forEach(function (n) { caja.appendChild(n); });

    function cerrar() { velo.remove(); document.removeEventListener('keydown', alTeclear); }
    function alTeclear(e) { if (e.key === 'Escape') cerrar(); }

    caja.appendChild(el('div', { class: 'dialogo__pie' }, [
      el('button', { class: 'btn btn--linea btn--chico', type: 'button', onclick: cerrar, texto: 'Cancelar' }),
      el('button', {
        class: 'btn btn--chico ' + (cfg.peligro ? 'btn--rojo' : 'btn--rojo'),
        type: 'button', texto: cfg.aceptar || 'Guardar',
        onclick: function () { if (cfg.alAceptar() !== false) cerrar(); }
      })
    ]));

    velo.appendChild(caja);
    velo.addEventListener('click', function (e) { if (e.target === velo) cerrar(); });
    document.addEventListener('keydown', alTeclear);
    document.body.appendChild(velo);

    var primero = caja.querySelector('input, select, textarea');
    if (primero) primero.focus();
  }

  /* ========================= NAVEGACIÓN ========================= */

  function render() {
    marcarPendiente();
    renderProductos();
    renderSucursales();
    renderContenido();
    renderPublicar();
    mostrarSeccion(seccionActual);
  }

  function mostrarSeccion(id) {
    seccionActual = id;
    $$('[data-seccion]').forEach(function (s) { s.hidden = s.getAttribute('data-seccion') !== id; });
    $$('.admin-nav__btn').forEach(function (b) {
      b.setAttribute('aria-selected', b.getAttribute('data-ir') === id ? 'true' : 'false');
    });
  }

  function iniciar() {
    MD.cargar();
    iniciarIngreso();

    $$('.admin-nav__btn').forEach(function (b) {
      b.addEventListener('click', function () { mostrarSeccion(b.getAttribute('data-ir')); });
    });

    var salir = $('#btn-salir');
    if (salir) salir.addEventListener('click', function () {
      MD.cerrarSesion();
      location.reload();
    });

    var tema = $('#btn-tema-admin');
    if (tema) tema.addEventListener('click', function () {
      var actual = document.documentElement.getAttribute('data-theme');
      var oscuroSistema = window.matchMedia('(prefers-color-scheme: dark)').matches;
      var siguiente = actual === 'dark' ? 'light' : actual === 'light' ? 'dark' : (oscuroSistema ? 'light' : 'dark');
      document.documentElement.setAttribute('data-theme', siguiente);
      try { localStorage.setItem('menudencias:tema:v1', siguiente); } catch (e) {}
    });

    try {
      var t = localStorage.getItem('menudencias:tema:v1');
      if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
    } catch (e) {}

    if (MD.haySesion()) mostrarPanel();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
