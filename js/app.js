/* Marketplace Conecta - Interacciones (las funciones de IA son simulaciones) */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];

function store(key, val) {
  try {
    if (val === undefined) return localStorage.getItem(key);
    localStorage.setItem(key, val);
  } catch (e) { return null; }
}

/* ---------- Comunes ---------- */
let undoFn = null, toastTimer;
function toast(msg, undo) {
  const t = $('#toast');
  if (!t) return;
  $('#toastMsg').textContent = msg;
  undoFn = undo || null;
  $('#toastUndo').classList.toggle('hidden', !undo);
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 4000);
}
const undoBtn = $('#toastUndo');
if (undoBtn) undoBtn.addEventListener('click', () => {
  if (undoFn) undoFn();
  undoFn = null;
  $('#toast').classList.remove('show');
});

function updateCart(n) {
  let v = parseInt(store('cart') || '0', 10) || 0;
  if (n) { v = Math.max(0, v + n); store('cart', String(v)); }
  const c = $('#cartCount');
  if (c) c.textContent = v;
}
updateCart(0);

$$('[data-soon]').forEach(el => el.addEventListener('click', e => {
  e.preventDefault();
  toast('Esta sección estará disponible en la siguiente versión.');
}));

// Tamaño de texto (diseño inclusivo)
const fontBtn = $('#fontBtn');
function applyFont(on) {
  document.documentElement.classList.toggle('large', on);
  if (fontBtn) fontBtn.setAttribute('aria-pressed', on);
}
applyFont(store('large') === '1');
if (fontBtn) fontBtn.addEventListener('click', () => {
  const on = !document.documentElement.classList.contains('large');
  applyFont(on);
  store('large', on ? '1' : '0');
});

/* ---------- Pantalla 1: búsqueda conversacional ---------- */
const form = $('#searchForm');
if (form) {
  const rules = [
    { re: /aud[ií]fono/i, chip: 'Audífonos' },
    { re: /laptop|computadora/i, chip: 'Laptops' },
    { re: /reloj/i, chip: 'Relojes' },
    { re: /zapatilla/i, chip: 'Zapatillas' },
    { re: /correr|running|deporte|gimnasio/i, chip: 'Uso: deporte' },
    { re: /ma[ñn]ana|hoy|r[aá]pido|urgente/i, chip: 'Llega mañana' },
    { re: /inal[aá]mbric|bluetooth/i, chip: 'Inalámbrico' }
  ];
  function interpret(text) {
    const chips = rules.filter(r => r.re.test(text)).map(r => r.chip);
    const m = text.match(/(menos de|hasta|m[aá]ximo|por debajo de)\s*(s\/\.?\s*)?(\d[\d,.]*)/i);
    if (m) chips.push('Hasta S/ ' + m[3]);
    if (!chips.length && text.trim()) chips.push('"' + text.trim() + '"');
    return chips;
  }
  function renderChips(list) {
    const box = $('#chips');
    box.innerHTML = '';
    list.forEach(c => {
      const s = document.createElement('span');
      s.className = 'chip';
      s.textContent = c + ' ';
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = '×';
      b.setAttribute('aria-label', 'Quitar filtro ' + c);
      b.addEventListener('click', () => {
        const next = s.nextSibling;
        s.remove();
        toast('Filtro "' + c + '" quitado', () => box.insertBefore(s, next));
      });
      s.appendChild(b);
      box.appendChild(s);
    });
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = $('#q').value;
    if (!text.trim()) { toast('Escribe o di lo que necesitas.'); $('#q').focus(); return; }
    const chips = interpret(text);
    renderChips(chips);
    $('#aiResult').classList.remove('hidden');
    toast('La IA aplicó ' + chips.length + ' filtro(s). Puedes editarlos.');
  });
  $('#micBtn').addEventListener('click', () => {
    const q = $('#q');
    q.value = '';
    q.placeholder = 'Escuchando… (simulación)';
    setTimeout(() => {
      q.value = 'audífonos inalámbricos para correr, menos de 200 soles, que lleguen mañana';
      q.placeholder = 'Ej.: audífonos para correr, menos de 200, para mañana';
      form.requestSubmit();
    }, 1300);
  });

  $$('.why-btn').forEach(b => b.addEventListener('click', () => {
    const p = b.nextElementSibling;
    const open = p.classList.toggle('hidden') === false;
    b.setAttribute('aria-expanded', open);
  }));
  $$('.dismiss-btn').forEach(b => b.addEventListener('click', () => {
    const card = b.closest('.card');
    card.classList.add('hidden');
    toast('No volveremos a recomendarte esto.', () => card.classList.remove('hidden'));
  }));
  $$('.add-btn').forEach(b => b.addEventListener('click', () => {
    updateCart(1);
    toast(b.dataset.name + ' añadido al carrito', () => updateCart(-1));
  }));
  const personalBtn = $('#personalBtn');
  personalBtn.addEventListener('click', () => {
    const grid = $('#recGrid');
    const off = grid.classList.toggle('no-personal');
    personalBtn.textContent = off ? 'Activar personalización' : 'Desactivar personalización';
    personalBtn.setAttribute('aria-pressed', !off);
    $('#recTitle').textContent = off ? 'Productos populares' : 'Recomendado para ti';
    $('#recBadge').classList.toggle('hidden', off);
    toast(off ? 'Personalización desactivada.' : 'Personalización activada.');
  });
}

/* ---------- Pantalla 2: comparador + resumen IA ---------- */
const table = $('#compareTable');
if (table) {
  $('#diffToggle').addEventListener('change', e => table.classList.toggle('show-diff', e.target.checked));

  const models = {
    A: {
      reviews: 248,
      pros: ['Batería dura toda la jornada', 'Teclado cómodo', 'Pantalla nítida'],
      cons: ['Se calienta con uso intenso'],
      orig: ['"La uso 8 horas en la oficina y aún le queda batería." – Compra verificada',
             '"Se calienta un poco al editar video." – Compra verificada',
             '"Llegó en la fecha indicada y bien empacada." – Compra verificada'],
      prices: [2690, 2650, 2700, 2600, 2550, 2450],
      tag: ['real', 'Oferta real: 7 % por debajo del promedio de 90 días']
    },
    B: {
      reviews: 95,
      pros: ['Muy rápida para programas pesados', '1 TB de almacenamiento'],
      cons: ['Batería corta', 'Solo 15 días para devolver'],
      orig: ['"Excelente rendimiento, pero la batería no pasa de 7 horas." – Compra verificada',
             '"Ideal para diseño gráfico." – Compra verificada'],
      prices: [2690, 2690, 2690, 2690, 2690, 2690],
      tag: ['neutral', 'Precio habitual: no tiene descuento']
    },
    C: {
      reviews: 130,
      pros: ['La batería más duradera', 'Precio más bajo'],
      cons: ['Solo 8 GB de RAM', 'Vendedor nuevo, con pocas ventas'],
      orig: ['"Buena para estudiar, algo lenta con muchas pestañas." – Compra verificada',
             '"El "descuento" no era real, antes costaba lo mismo." – Compra verificada'],
      prices: [2150, 2200, 2250, 2690, 2690, 2300],
      tag: ['warn', 'Atención: subió de precio antes del "descuento"']
    }
  };

  function drawChart(p) {
    const w = 300, h = 70, min = Math.min(...p) - 60, max = Math.max(...p) + 60;
    const pts = p.map((v, i) => `${(i / (p.length - 1)) * w},${5 + h - ((v - min) / (max - min)) * h}`).join(' ');
    $('#priceLine').setAttribute('points', pts);
  }
  function select(m) {
    const d = models[m];
    $$('.tab').forEach(t => t.setAttribute('aria-selected', t.dataset.m === m));
    $('#aiCount').textContent = '✨ Generado por IA · ' + d.reviews + ' reseñas';
    $('#pros').innerHTML = d.pros.map(x => `<li>${x}</li>`).join('');
    $('#cons').innerHTML = d.cons.map(x => `<li>${x}</li>`).join('');
    $('#reviews').innerHTML = d.orig.map(x => `<p>${x}</p>`).join('');
    const tag = $('#priceTag');
    tag.className = 'price-tag ' + d.tag[0];
    tag.textContent = 'Modelo ' + m + ': ' + d.tag[1];
    drawChart(d.prices);
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => select(t.dataset.m)));
  select('A');

  const reviewsBtn = $('#reviewsBtn');
  reviewsBtn.addEventListener('click', () => {
    const open = $('#reviews').classList.toggle('hidden') === false;
    reviewsBtn.setAttribute('aria-expanded', open);
    reviewsBtn.textContent = open ? 'Ocultar reseñas originales' : 'Ver reseñas originales';
  });
  $('#reportBtn').addEventListener('click', () => toast('Gracias. Revisaremos este resumen.'));
  $$('.choose').forEach(a => a.addEventListener('click', () => updateCart(1)));
}

/* ---------- Pantalla 3: pago guiado + asistente de voz ---------- */
const payGroup = $('#payGroup');
if (payGroup) {
  const products = { A: ['Laptop Modelo A', 'S/ 2,450'], B: ['Laptop Modelo B', 'S/ 2,690'], C: ['Laptop Modelo C', 'S/ 2,300'] };
  const m = new URLSearchParams(location.search).get('m');
  const [pn, pp] = products[m] || products.A;
  $('#orderItem').textContent = pn;
  $('#orderPrice').textContent = pp;

  const names = { tarjeta: 'Tarjeta', billetera: 'Billetera digital', contra: 'Pago contra entrega' };
  let method = null, addrOk = false, heard = null;
  const opts = $$('.option', payGroup);

  function check() {
    const ok = method && addrOk;
    $('#continueBtn').disabled = !ok;
    $('#hint').textContent = ok ? 'Todo listo. Revise y presione Continuar.'
      : (!method && !addrOk) ? 'Para continuar: elija cómo pagar y confirme la dirección.'
      : !method ? 'Falta elegir cómo desea pagar.'
      : 'Falta confirmar la dirección de entrega.';
  }
  function choose(v) {
    method = v;
    opts.forEach(o => o.setAttribute('aria-checked', o.dataset.v === v));
    check();
  }
  opts.forEach(o => o.addEventListener('click', () => choose(o.dataset.v)));

  function confirmAddr() {
    addrOk = true;
    $('#addrStatus').textContent = '✓ Dirección confirmada';
    check();
  }
  $('#addrYes').addEventListener('click', confirmAddr);
  $('#addrEdit').addEventListener('click', () => {
    addrOk = false;
    $('#addrStatus').textContent = '';
    $('#addrForm').classList.remove('hidden');
    $('#addrInput').focus();
    check();
  });
  $('#addrSave').addEventListener('click', () => {
    const v = $('#addrInput').value.trim();
    if (v.length < 8) {
      $('#addrError').textContent = 'Escriba la dirección completa. Ejemplo: Jr. Las Flores 456, Miraflores';
      return;
    }
    $('#addrText').textContent = v;
    $('#addrError').textContent = '';
    $('#addrForm').classList.add('hidden');
    confirmAddr();
  });

  // Asistente de voz (simulado): siempre pide confirmación antes de actuar
  $('#micPay').addEventListener('click', () => {
    const mic = $('#micPay');
    mic.classList.add('listening');
    $('#transcript').textContent = 'Escuchando…';
    $('#voiceConfirm').classList.add('hidden');
    setTimeout(() => {
      mic.classList.remove('listening');
      heard = 'contra';
      $('#transcript').innerHTML = 'Usted dijo: <strong>"contra entrega"</strong>';
      $('#voiceQ').textContent = '¿Desea elegir "' + names[heard] + '"?';
      $('#voiceConfirm').classList.remove('hidden');
    }, 1500);
  });
  $('#voiceYes').addEventListener('click', () => {
    choose(heard);
    $('#voiceConfirm').classList.add('hidden');
    $('#transcript').textContent = 'Listo: eligió ' + names[heard] + '.';
    toast('Seleccionó: ' + names[heard]);
  });
  $('#voiceNo').addEventListener('click', () => {
    $('#voiceConfirm').classList.add('hidden');
    $('#transcript').textContent = 'Puede intentarlo de nuevo o tocar una opción.';
  });
  $('#humanBtn').addEventListener('click', () => toast('Un asesor lo llamará en menos de 5 minutos.'));

  // Botón de pago: se bloquea al primer clic y muestra confirmación explícita
  $('#continueBtn').addEventListener('click', () => {
    const b = $('#continueBtn');
    b.disabled = true;
    b.textContent = 'Procesando…';
    setTimeout(() => {
      $('#payFlow').classList.add('hidden');
      $('#successDetail').textContent = pn + ' · ' + names[method] + ' · Llega mañana';
      const s = $('#success');
      s.classList.remove('hidden');
      s.focus();
      store('cart', '0');
      updateCart(0);
    }, 1200);
  });
  check();
}
