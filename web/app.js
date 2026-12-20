const app = document.getElementById('app');

function usar(idPlantilla) {
  const nodo = document.getElementById(idPlantilla).content.cloneNode(true);
  app.replaceChildren(nodo);
  return (sel) => app.querySelector(`[data-${sel}]`);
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

function mostrarBloqueado(datos) {
  const $ = usar('tpl-bloqueado');
  $('mensaje').textContent = datos.mensaje;
  $('intentos').textContent = datos.intentos;

  // El servidor dice cuánto falta; así cambiar la hora del celular no sirve de nada 😉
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

function mostrarAbierto(datos) {
  const $ = usar('tpl-abierto');
  const c = datos.contenido;

  if (datos.modo !== 'real') {
    const aviso = $('modo');
    aviso.hidden = false;
    aviso.textContent = datos.modo === 'preview'
      ? 'Vista previa (solo tú la ves)'
      : 'MODO PRUEBA activo: la web está abierta para todos';
  }

  $('titulo').textContent = c.titulo;
  $('parrafos').replaceChildren(...c.parrafos.map((t) => {
    const p = document.createElement('p');
    p.textContent = t;
    return p;
  }));
  $('fotos').replaceChildren(...(c.fotos ?? []).map((src) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    return img;
  }));
  $('firma').textContent = c.firma;
}

function mostrarAdmin(datos) {
  const $ = usar('tpl-admin');
  $('json').textContent = JSON.stringify(datos, null, 2);
}

async function iniciar() {
  try {
    const outputs = await fetch('/amplify_outputs.json', { cache: 'no-store' }).then((r) => r.json());
    const url = new URL(outputs.custom.apiUrl);

    // Pasamos a la API solo los parámetros que entiende
    const params = new URLSearchParams(location.search);
    for (const clave of ['preview', 'admin', 'accion']) {
      if (params.has(clave)) url.searchParams.set(clave, params.get(clave));
    }

    const resp = await fetch(url, { cache: 'no-store' });
    const datos = await resp.json();

    if (!resp.ok) throw new Error(datos.error ?? 'Error');
    if (datos.estado === 'admin') return mostrarAdmin(datos);
    if (datos.estado === 'bloqueado') return mostrarBloqueado(datos);
    return mostrarAbierto(datos);
  } catch (e) {
    console.error(e);
    app.innerHTML = '<section class="tarjeta"><h1>Ups</h1><p>Algo salió mal. Intenta de nuevo en un momento.</p></section>';
  }
}

iniciar();
