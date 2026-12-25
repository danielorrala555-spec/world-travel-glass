import {supabase} from './supabaseClient.js?v=1.7.1';
import {tables,$,esc,url,photo,isVideo} from './common.js?v=1.8.0';

let carouselTimer;
let data = {}, filter = '', slide = 0, all = false;

const TEMAS = ['pino', 'noche'];
const one = t => data[t]?.[0] || {};
const active = t => (data[t] || []).filter(x => x.activo !== false).sort((a, b) => (a.orden || 0) - (b.orden || 0));
const visible = t => active(t).filter(x => active('categorias').some(c => c.id === x.categoria_id) && (t !== 'paquetes_turisticos' || visible('destinos').some(d => d.id === x.destino_id)));

// Iconos de redes (trazo, heredan el color del texto)
const ICONOS = {
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4"/><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"/>',
  facebook: '<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/>',
  tiktok: '<path fill="currentColor" stroke="none" d="M16.6 0c.4 3.4 2.3 5.4 5.4 5.6v3.9a10 10 0 0 1-5.4-1.6v8.2c0 4.4-2.7 7.9-7.2 7.9A7.4 7.4 0 0 1 2 16.5c0-4.5 3.9-8 8.6-7.3v4.1c-2.2-.7-4.6.8-4.6 3.2a3.4 3.4 0 0 0 6.8 0V0z"/>',
  youtube: '<path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"/><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"/>'
};
const icono = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[k]}</svg>`;
const redes = c => ['instagram', 'facebook', 'tiktok', 'youtube'].filter(k => url(c[k]));

// URL cruda para usarla dentro de CSS (url() de common.js devuelve texto escapado para HTML)
const cssUrl = v => url(v) ? `url("${new URL(v).href}")` : '';

function wa(x) {
  let c = one('configuracion'), n = String(c.whatsapp || '').replace(/\D/g, '');
  if (n.startsWith('0')) n = '593' + n.slice(1);
  if (n.length === 9) n = '593' + n;
  return n ? 'https://wa.me/' + n + '?text=' + encodeURIComponent((c.mensaje_whatsapp || 'Hola, quisiera información sobre {paquete}').replaceAll('{paquete}', x.nombre)) : '';
}

/* ---------- Tema (colores) ----------
   Se toma de configuracion.tema (si existe esa columna) o de ?tema=noche en la URL para probar. */
function aplicarTema() {
  const t = new URLSearchParams(location.search).get('tema') || one('configuracion').tema;
  document.documentElement.dataset.tema = TEMAS.includes(t) ? t : 'pino';
}

/* ---------- Portada ---------- */
function renderPortada(p, c) {
  const el = $('portada');
  const custom = /^#[0-9a-f]{6}$/i.test(p.color_fondo || '') && !['#164734', '#00434b'].includes(p.color_fondo.toLowerCase()) ? p.color_fondo : '';
  el.style.backgroundColor = custom;
  const video = isVideo(p.imagen_url) && url(p.imagen_url);
  const img = video ? '' : cssUrl(p.imagen_url);
  el.style.setProperty('--hero-img', img || 'none');
  el.classList.toggle('has-img', !!img);
  el.classList.toggle('has-video', !!video);
  const enlace = /^#[\w-]+$/.test(p.boton_enlace || '') ? esc(p.boton_enlace) : url(p.boton_enlace) || '#destinos';
  el.innerHTML = `${video ? `<video class="hero-video" autoplay muted loop playsinline preload="metadata" aria-hidden="true" src="${video}"></video>` : ''}<div class="hero-inner">
    <small>${esc(c.eslogan || 'ECUADOR · NATURALEZA Y CULTURA')}</small>
    <h1>${esc(p.titulo || 'Descubre Ecuador')}</h1>
    ${p.subtitulo ? `<h3>${esc(p.subtitulo)}</h3>` : ''}
    <p>${esc(p.descripcion || 'Explora paisajes, culturas y experiencias inolvidables.')}</p>
    <div class="hero-actions"><a class="button" href="${enlace}">${esc(p.boton_texto || 'Explorar destinos')}</a><a class="button hero-secondary" href="#paquetes">Ver paquetes</a></div>
  </div>`;
}

/* ---------- Carrusel de tres fotos ---------- */
function renderCarrusel() {
  const s = one('presentacion'), sec = $('presentacion'), slides = active('carrusel_portada'), n = slides.length;
  sec.hidden = !data.presentacion?.length || s.activo === false;
  slide = n ? slide % n : 0;
  sec.innerHTML = `<small>ANDES TRAVEL</small><h2>${esc(s.titulo)}</h2>${s.descripcion ? `<p class="lead">${esc(s.descripcion)}</p>` : ''}
    <div class="carousel">
      ${n > 1 ? '<button class="nav prev" aria-label="Foto anterior">‹</button>' : ''}
      <div class="stage">${n ? slides.map((x, i) => `<figure class="slide" data-i="${i}">${photo(x.imagen_url, x.titulo)}<figcaption class="slide-label">${esc(x.titulo || '')}</figcaption></figure>`).join('') : `<figure class="slide" data-pos="0">${photo(null, 'Tu próxima aventura')}</figure>`}</div>
      ${n > 1 ? '<button class="nav next" aria-label="Foto siguiente">›</button>' : ''}
    </div>
    <p class="caption" aria-live="polite"></p>
    ${n > 1 ? `<div class="dots">${slides.map((_, i) => `<button class="dot" data-i="${i}" aria-label="Ir a la foto ${i + 1}"></button>`).join('')}<span class="count"></span></div>` : ''}`;
  if (!n) return;

  const figs = [...sec.querySelectorAll('.slide')], dots = [...sec.querySelectorAll('.dot')];
  const lado = pos => pos === '0' ? 0 : (pos.startsWith('-') || pos === 'far-l') ? -1 : 1;
  function update(first) {
    figs.forEach((f, i) => {
      let d = ((i - slide) % n + n) % n; if (d > n / 2) d -= n;
      const pos = Math.abs(d) <= 1 ? String(d) : (d > 0 ? 'far-r' : 'far-l');
      const antes = f.dataset.pos;
      // si la foto cambia de lado (izquierda <-> derecha) se mueve sin animar para que no cruce por encima de la central
      const salta = !first && antes !== undefined && lado(antes) * lado(pos) === -1;
      if (salta) f.style.transition = 'none';
      f.dataset.pos = pos;
      if (salta) { void f.offsetWidth; f.style.transition = ''; }
      f.setAttribute('aria-hidden', d !== 0);
      f.onclick = d !== 0 && Math.abs(d) <= 1 ? () => { slide = i; update(); } : null;
    });
    const x = slides[slide];
    sec.querySelector('.caption').textContent = [x.titulo, x.descripcion].filter(Boolean).join(' · ');
    dots.forEach((b, i) => b.setAttribute('aria-current', i === slide));
    const count = sec.querySelector('.count'); if (count) count.textContent = `${slide + 1}/${n}`;
  }
  update(true);
  if (n < 2) return;

  const go = delta => { slide = (slide + delta + n) % n; update(); };
  sec.querySelector('.prev').onclick = () => go(-1);
  sec.querySelector('.next').onclick = () => go(1);
  dots.forEach(b => b.onclick = () => { slide = +b.dataset.i; update(); });
  // deslizar con el dedo
  const stage = sec.querySelector('.stage'); let x0 = null;
  stage.addEventListener('touchstart', e => { x0 = e.touches[0].clientX }, {passive: true});
  stage.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1) }, {passive: true});
  // avance automático: se detiene con el mouse encima, con el foco dentro o si la persona prefiere menos movimiento
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const panel = sec.querySelector('.carousel');
    carouselTimer = setInterval(() => { if (document.hidden || panel.matches(':hover') || panel.contains(document.activeElement)) return; go(1) }, 4500);
  }
}

/* ---------- Tarjetas ---------- */
function tarjeta(x, t) {
  const w = t === 'paquetes_turisticos' ? wa(x) : '';
  const meta = (x.duracion || x.precio != null) ? `<p class="meta">${x.duracion ? `<span class="dur">${esc(x.duracion)}</span>` : ''}${x.precio != null ? `<span class="price">$${esc(x.precio)}</span>` : ''}</p>` : '';
  return `<article class="tile">${photo(x.fotos?.[0], x.nombre)}<div class="pad"><h3>${esc(x.nombre)}</h3>${meta}<p class="tile-description">${esc(x.descripcion_corta)}</p><button class="gold tile-details" data-id="${esc(x.id)}">Ver detalles →</button>${w ? `<a class="button gold reserve" href="${esc(w)}" target="_blank" rel="noopener noreferrer">Reservar por WhatsApp</a>` : ''}</div></article>`;
}

/* ---------- Sobre nosotros ---------- */
function renderNosotros(n) {
  const sec = $('nosotros');
  sec.hidden = !data.sobre_nosotros?.length || n.activo === false;
  const etiquetas = {historia: 'Nuestra historia', trayectoria: 'Trayectoria', mision: 'Misión', vision: 'Visión'};
  const textos = ['descripcion', 'historia', 'trayectoria', 'mision', 'vision'].filter(k => n[k]).map(k => `${etiquetas[k] ? `<h3>${etiquetas[k]}</h3>` : ''}<p>${esc(n[k])}</p>`).join('');
  const fotos = (n.fotos || []).filter(v => url(v));
  sec.innerHTML = `<div class="about${fotos.length ? '' : ' solo'}"><div class="about-text"><small>CONÓCENOS</small><h2>${esc(n.titulo)}</h2>${textos}</div>${fotos.length ? `<div class="about-photos">${fotos.map(v => photo(v, n.titulo)).join('')}</div>` : ''}</div>`;
}

/* ---------- Página completa ---------- */
function render() {
  clearInterval(carouselTimer);
  aplicarTema();
  const p = one('portada'), c = one('configuracion'), n = one('sobre_nosotros');
  document.querySelector('.brand').innerHTML = (url(c.logo_url) ? `<img style="width:45px;height:45px;vertical-align:middle" src="${url(c.logo_url)}" alt=""> ` : '') + esc(c.nombre_empresa || 'AndesTravel');
  $('header-social').innerHTML = redes(c).map(k => `<a href="${url(c[k])}" target="_blank" rel="noopener noreferrer" aria-label="${k}">${icono(k)}</a>`).join('');
  const floating=$('floating-whatsapp');const contact=wa({nombre:'los viajes y paquetes turísticos'});floating.hidden=!contact;if(contact)floating.href=contact;
  if (!$('portada').querySelector('.hero-inner')) renderPortada(p, c);
  renderCarrusel();

  $('filters').innerHTML = '';
  for (let x of [{id: '', nombre: 'Ver todos'}, ...active('categorias')]) {
    let b = document.createElement('button');
    b.innerHTML = (url(x.imagen_url) ? `<img src="${url(x.imagen_url)}" alt="">` : '') + esc(x.nombre);
    b.setAttribute('aria-pressed', filter === x.id);
    b.onclick = () => { filter = x.id; render() };
    $('filters').append(b);
  }
  for (let t of ['destinos', 'paquetes_turisticos']) {
    let rows = visible(t).filter(x => !filter || x.categoria_id === filter);
    if (t === 'paquetes_turisticos' && !all && !filter) rows = rows.filter(x => x.destacado).slice(0, 4);
    let target = $(t === 'destinos' ? 'destinos-list' : 'paquetes-list');
    target.innerHTML = rows.length ? rows.map(x => tarjeta(x, t)).join('') : '<p>No hay contenido publicado todavía.</p>';
    target.querySelectorAll('button').forEach(b => b.onclick = () => detail(rows.find(x => x.id === b.dataset.id)));
  }
  $('more').textContent = all ? 'Ver destacados' : 'Ver todos los paquetes';
  $('more').onclick = () => { all = !all; render() };

  renderNosotros(n);

  const contacto = [c.telefono, c.correo, c.direccion, c.horario].filter(Boolean).map(v => `<li>${esc(v)}</li>`).join('');
  $('footer').innerHTML = `<div class="f-brand"><strong>${esc(c.nombre_empresa || 'AndesTravel')}</strong>${c.eslogan ? `<span>${esc(c.eslogan)}</span>` : ''}</div>
    ${contacto ? `<ul class="f-contact">${contacto}</ul>` : ''}
    <div class="f-social">${redes(c).map(k => `<a href="${url(c[k])}" target="_blank" rel="noopener noreferrer" aria-label="${k}">${icono(k)}</a>`).join('')}</div>
    <p class="copy">© ${new Date().getFullYear()} ${esc(c.nombre_empresa || 'AndesTravel')}</p>`;
}

function detail(x, previous = null) {
  if (!x) return;
  const isPackage = visible('paquetes_turisticos').some(p => p.id === x.id);
  const destination = isPackage ? visible('destinos').find(d => d.id === x.destino_id) : x;
  const category = active('categorias').find(c => c.id === x.categoria_id);
  const w = wa(x), photos = (x.fotos || []).filter(v => url(v));
  const location = [destination?.ciudad, destination?.provincia].filter(Boolean).join(' · ');
  const list = (key, title) => x[key]?.length ? `<section class="detail-panel"><h3>${title}</h3><ul class="detail-list">${x[key].map(v => `<li>${esc(v)}</li>`).join('')}</ul></section>` : '';
  const itinerary = x.itinerario?.length ? `<section class="detail-panel"><h3>Itinerario de viaje</h3><ol class="detail-timeline">${x.itinerario.map((v,i) => `<li><span class="day-number">${esc(v?.dia ?? i+1)}</span><div><strong>${esc(v?.titulo || `Día ${v?.dia ?? i+1}`)}</strong><p>${esc(v?.descripcion ?? (typeof v === 'string' ? v : ''))}</p></div></li>`).join('')}</ol></section>` : '';
  const related = isPackage ? [] : visible('paquetes_turisticos').filter(p => p.destino_id === x.id);
  $('content').innerHTML = `<div class="detail-heading">${previous ? '<button class="detail-back" type="button">← Volver al destino</button>' : ''}<small>${isPackage ? 'PAQUETE TURÍSTICO' : 'DESTINO TURÍSTICO'}${category ? ' · '+esc(category.nombre) : ''}</small><h2 id="detail-title">${esc(x.nombre)}</h2>${location ? `<p class="detail-location">${esc(location)}</p>` : ''}</div>
    <div class="detail-gallery">${photo(photos[0],x.nombre)}${photos.length > 1 ? `<div class="detail-thumbs">${photos.map((v,i)=>`<button type="button" data-photo="${i}" aria-label="Ver foto ${i+1}" aria-pressed="${i===0}">${photo(v,x.nombre)}</button>`).join('')}</div>` : ''}</div>
    <div class="detail-layout"><div class="detail-main"><section class="detail-panel"><h3>${isPackage ? 'Sobre esta experiencia' : 'Descubre este destino'}</h3><p class="detail-description">${esc(x.descripcion_completa || x.descripcion_corta)}</p></section>${list('actividades','Actividades y experiencias')}${itinerary}${list('incluye','Qué incluye')}${list('no_incluye','Qué no incluye')}${list('recomendaciones','Recomendaciones')}
    ${related.length ? `<section class="detail-panel"><h3>Paquetes para este destino</h3><div class="detail-related">${related.map(p=>`<button type="button" data-related="${esc(p.id)}">${photo(p.fotos?.[0],p.nombre)}<span><strong>${esc(p.nombre)}</strong><span>${esc(p.duracion)}</span>${p.precio != null ? `<b>$${esc(p.precio)}</b>` : ''}<span class="related-link">Ver paquete →</span></span></button>`).join('')}</div></section>` : ''}</div>
    <aside class="detail-booking"><small>${isPackage ? 'PLANIFICA TU VIAJE' : 'EXPLORA EL DESTINO'}</small>${x.precio != null ? `<div class="detail-price">$${esc(x.precio)}</div>` : ''}${x.duracion ? `<p><strong>Duración</strong><br>${esc(x.duracion)}</p>` : ''}${destination?.ubicacion ? `<p><strong>Ubicación</strong><br>${esc(destination.ubicacion)}</p>` : ''}${w ? `<a class="button" href="${esc(w)}" target="_blank" rel="noopener noreferrer">${isPackage ? 'Reservar por WhatsApp' : 'Consultar por WhatsApp'}</a>` : ''}${url(destination?.google_maps_url) ? `<a class="detail-map" href="${url(destination.google_maps_url)}" target="_blank" rel="noopener noreferrer">Ver ubicación en el mapa ↗</a>` : ''}</aside></div>`;
  const content = $('content');
  content.querySelectorAll('[data-photo]').forEach(b => b.onclick = () => { content.querySelector('.detail-gallery > img').src = photos[Number(b.dataset.photo)]; content.querySelectorAll('[data-photo]').forEach(t => t.setAttribute('aria-pressed', String(t === b))); });
  content.querySelectorAll('[data-related]').forEach(b => b.onclick = () => detail(related.find(p => p.id === b.dataset.related), x));
  const back = content.querySelector('.detail-back'); if (back) back.onclick = () => detail(previous);
  if (!$('detalle').open) $('detalle').showModal();
  $('detalle').scrollTop = 0;
  $('close').focus({preventScroll:true});
}

$('close').onclick = () => $('detalle').close();
try {
  let results = await Promise.all(tables.map(t => supabase.from(t).select('*')));
  results.forEach((r, i) => data[tables[i]] = r.data || []);
  $('status').textContent = results.some(r => r.error) ? 'No se pudo cargar parte del contenido de Supabase.' : '';
  render();
} catch (e) {
  $('status').textContent = 'Error de conexión: ' + e.message;
  render();
}
