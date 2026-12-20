const app = document.getElementById('app');

// Colores de las tarjetas cuando una foto todavía no existe (uno por ciudad)
const COLORES = {
  'Valparaíso': ['#f2994a', '#eb5757'],
  'Viña del Mar': ['#2d9cdb', '#56ccf2'],
  'Santiago': ['#6c5ce7', '#2d3436'],
};

function usar(idPlantilla) {
  const nodo = document.getElementById(idPlantilla).content.cloneNode(true);
  app.replaceChildren(nodo);
  window.scrollTo(0, 0);
  return (sel) => app.querySelector(`[data-${sel}]`);
}

// Desvanece la vista actual y muestra la siguiente
function transicion(siguiente) {
  app.classList.add('saliendo');
  setTimeout(() => {
    siguiente();
    app.classList.remove('saliendo');
  }, 650);
}

function formatear(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const seg = s % 60;
  const dos = (n) => String(n).padStart(2, '0');
  return `${d}d ${dos(h)}h ${dos(m)}m ${dos(seg)}s`;
}

/* ───────────── Antes de Navidad ───────────── */
function mostrarBloqueado(datos) {
  const $ = usar('tpl-bloqueado');
  $('mensaje').textContent = datos.mensaje;
  $('intentos').textContent = datos.intentos;

  // El servidor dice cuánto falta; cambiar la hora del celular no sirve 😉
  const fin = Date.now() + datos.faltanMs;
  const tick = () => {
    const falta = fin - Date.now();
    $('contador').textContent = formatear(falta);
    if (falta <= 0) {
      clearInterval(timer);
      setTimeout(() => location.reload(), 1500);
    }
  };
  const timer = setInterval(tick, 1000);
  tick();
}

/* ───────────── 1) La carta ───────────── */
function mostrarCarta(datos) {
  const $ = usar('tpl-carta');
  const c = datos.contenido;

  if (datos.modo !== 'real') {
    const aviso = $('modo');
    aviso.hidden = false;
    aviso.textContent = datos.modo === 'preview'
      ? 'Vista previa (solo tú la ves)'
      : 'MODO PRUEBA activo: la web está abierta para todos';
  }

  $('titulo').textContent = c.titulo;

  if (c.notaIntentos && datos.intentosAntes > 0) {
    const nota = $('nota');
    nota.hidden = false;
    nota.textContent = c.notaIntentos.replaceAll('{n}', datos.intentosAntes);
  }

  $('parrafos').replaceChildren(...c.parrafos.map((texto, i) => {
    const p = document.createElement('p');
    p.textContent = texto;
    p.className = 'aparecer';
    p.style.animationDelay = `${0.3 + i * 0.5}s`;
    return p;
  }));
  const firma = $('firma');
  firma.textContent = c.firma;
  firma.className = 'firma aparecer';
  firma.style.animationDelay = `${0.3 + c.parrafos.length * 0.5}s`;

  // Botón "Seguir": bloqueado el tiempo suficiente para leer
  const palabras = c.parrafos.join(' ').split(/\s+/).length;
  const segundos = c.segundosLectura > 0 ? c.segundosLectura : Math.max(10, Math.round(palabras / 4));
  const boton = $('seguir');
  const fin = Date.now() + segundos * 1000;
  const tick = () => {
    const resta = Math.ceil((fin - Date.now()) / 1000);
    if (resta > 0) {
      boton.textContent = `${c.botonSeguir} (${resta})`;
    } else {
      clearInterval(timer);
      boton.textContent = c.botonSeguir;
      boton.disabled = false;
    }
  };
  const timer = setInterval(tick, 250);
  tick();

  boton.addEventListener('click', () => transicion(() => mostrarCarrusel(c)));
}

/* ───────────── 2) El carrusel ───────────── */
function precargar(fotos) {
  for (const f of fotos) new Image().src = f.src;
}

function mostrarCarrusel(c) {
  const { fotos, segundosPorFoto } = c.carrusel;
  const dur = (segundosPorFoto || 4) * 1000;
  const $ = usar('tpl-carrusel');
  $('slides').closest('.carrusel').style.setProperty('--dur', `${dur}ms`);

  const slides = fotos.map((f) => {
    const s = document.createElement('div');
    s.className = 'slide';
    const [c1, c2] = COLORES[f.lugar] ?? ['#8b1e2d', '#2a060c'];
    s.style.setProperty('--c1', c1);
    s.style.setProperty('--c2', c2);

    const img = document.createElement('img');
    img.alt = f.texto;
    img.src = f.src;
    img.onerror = () => s.classList.add('sin-foto');
    // Fotos horizontales: se muestran completas sobre un fondo difuminado
    const fondo = document.createElement('div');
    fondo.className = 'fondo';
    fondo.style.backgroundImage = `url("${f.src}")`;
    img.onload = () => {
      if (img.naturalWidth / img.naturalHeight > 0.9) s.classList.add('horizontal');
    };

    const emoji = document.createElement('div');
    emoji.className = 'emoji-grande';
    emoji.textContent = f.emoji ?? '📍';

    const pie = document.createElement('div');
    pie.className = 'pie';
    const lugar = document.createElement('small');
    lugar.textContent = `📍 ${f.lugar}`;
    const texto = document.createElement('strong');
    texto.textContent = f.texto;
    pie.append(lugar, texto);

    s.append(fondo, img, emoji, pie);
    return s;
  });
  $('slides').replaceChildren(...slides);

  const barras = fotos.map(() => {
    const span = document.createElement('span');
    span.append(document.createElement('i'));
    return span;
  });
  $('barras').replaceChildren(...barras);

  let actual = -1;
  let timer;
  let terminado = false;

  function ir(n) {
    clearTimeout(timer);
    if (terminado) return;
    if (n >= fotos.length) {
      terminado = true;
      return transicion(() => mostrarFinal(c));
    }
    actual = Math.max(0, n);

    slides.forEach((s, k) => s.classList.toggle('activa', k === actual));
    barras.forEach((b, k) => {
      const i = b.firstChild;
      i.style.transition = 'none';
      i.style.width = k < actual ? '100%' : '0%';
    });
    const barra = barras[actual].firstChild;
    void barra.offsetWidth; // reinicia la animación
    barra.style.transition = `width ${dur}ms linear`;
    barra.style.width = '100%';

    timer = setTimeout(() => ir(actual + 1), dur);
  }

  // Tocar a la izquierda = atrás, en el resto = adelante
  $('slides').closest('.carrusel').addEventListener('click', (e) => {
    ir(e.clientX < window.innerWidth * 0.3 ? actual - 1 : actual + 1);
  });

  ir(0);
}

/* ───────────── 3) Mensaje final ───────────── */
function mostrarFinal(c) {
  const $ = usar('tpl-final');
  const lineas = c.final;
  const paso = 1.8; // segundos entre línea y línea

  $('lineas').replaceChildren(...lineas.map((texto, i) => {
    const p = document.createElement('p');
    p.textContent = texto;
    p.className = 'linea aparecer' + (i === lineas.length - 1 ? ' grande' : '');
    p.style.animationDelay = `${0.5 + i * paso}s`;
    return p;
  }));

  const repetir = $('repetir');
  setTimeout(() => { repetir.hidden = false; repetir.classList.add('aparecer'); },
    (1.5 + lineas.length * paso) * 1000);
  repetir.addEventListener('click', () => transicion(() => mostrarCarrusel(c)));

  // Lluvia de emojis
  const lluvia = $('lluvia');
  const emojis = ['❤️', '💕', '✈️', '🧳', '🇨🇱', '✨', '🐒'];
  let cantidad = 0;
  const intervalo = setInterval(() => {
    if (!document.body.contains(lluvia) || cantidad++ > 120) return clearInterval(intervalo);
    const e = document.createElement('span');
    e.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    e.style.left = `${Math.random() * 100}%`;
    e.style.fontSize = `${16 + Math.random() * 14}px`;
    e.style.animationDuration = `${6 + Math.random() * 5}s`;
    e.style.opacity = 0.2 + Math.random() * 0.25;
    lluvia.append(e);
    setTimeout(() => e.remove(), 12000);
  }, 350);
}

/* ───────────── Admin ───────────── */
function mostrarAdmin(datos) {
  const $ = usar('tpl-admin');
  $('json').textContent = JSON.stringify(datos, null, 2);
}

/* ───────────── Inicio ───────────── */
async function iniciar() {
  try {
    const url = new URL(window.CONFIG.apiUrl);
    const params = new URLSearchParams(location.search);
    for (const clave of ['preview', 'admin', 'accion']) {
      if (params.has(clave)) url.searchParams.set(clave, params.get(clave));
    }

    const resp = await fetch(url, { cache: 'no-store' });
    const datos = await resp.json();

    if (!resp.ok) throw new Error(datos.error ?? 'Error');
    if (datos.estado === 'admin') return mostrarAdmin(datos);
    if (datos.estado === 'bloqueado') return mostrarBloqueado(datos);

    precargar(datos.contenido.carrusel?.fotos ?? []);
    return mostrarCarta(datos);
  } catch (e) {
    console.error(e);
    app.innerHTML = '<section class="tarjeta"><h1>Ups</h1><p>Algo salió mal. Intenta de nuevo en un momento.</p></section>';
  }
}

iniciar();
