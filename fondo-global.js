// Fondo global independiente por tema. Rutas relativas a index.html.
const FONDOS = {
  pino: { tipo: 'video', video: '', imagen: 'multimedia/IMG_1864.JPG' },
  noche: { tipo: 'video', video: 'multimedia/A1EF0B9D-62E5-43E6-8839-FE74CDF01BF0.mp4', imagen: 'multimedia/IMG_1850.JPG' }
};
const capa = document.getElementById('fondo-global');
const reducir = matchMedia('(prefers-reduced-motion: reduce)');
let estado = '';
function actualizarFondoGlobal() {
  const tema = document.documentElement.dataset.tema;
  const fondo = FONDOS[tema];
  const clave = `${tema}:${reducir.matches}`;
  if (clave === estado) return;
  estado = clave;
  capa.querySelectorAll('video').forEach(v => { v.pause(); v.removeAttribute('src'); v.load(); });
  capa.replaceChildren();
  capa.hidden = !fondo;
  capa.style.backgroundImage = fondo?.imagen ? `url(${JSON.stringify(fondo.imagen)})` : 'none';
  if (!fondo || fondo.tipo !== 'video' || !fondo.video || reducir.matches) return;
  const v = document.createElement('video');
  v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true;
  v.setAttribute('muted',''); v.setAttribute('playsinline','');
  v.preload = 'metadata';
  v.addEventListener('error', () => { console.warn('Fondo no disponible:', fondo.video); v.remove(); }, {once:true});
  v.src = fondo.video; capa.append(v); v.play().catch(() => {});
}
new MutationObserver(actualizarFondoGlobal).observe(document.documentElement,{attributes:true,attributeFilter:['data-tema']});
reducir.addEventListener('change',actualizarFondoGlobal);
actualizarFondoGlobal();

// Parallax: recorrido limitado para no dejar zonas vacías ni ampliar demasiado el video.
const VELOCIDAD_PARALLAX = 0.35;
let cuadroParallax = 0;
function dibujarParallax() {
  cuadroParallax = 0;
  const alto = document.documentElement.clientHeight;
  const recorrido = Math.max(0, document.documentElement.scrollHeight - alto);
  const margen = reducir.matches ? 0 : Math.min(recorrido * VELOCIDAD_PARALLAX, alto * 0.65);
  const avance = recorrido ? Math.max(0, Math.min(1, window.scrollY / recorrido)) : 0;
  capa.style.setProperty('--parallax-extra', `${margen}px`);
  capa.style.setProperty('--parallax-y', `${-margen * avance}px`);
}
function solicitarParallax() {
  if (!cuadroParallax) cuadroParallax = requestAnimationFrame(dibujarParallax);
}
window.addEventListener('scroll', solicitarParallax, {passive:true});
window.addEventListener('resize', solicitarParallax, {passive:true});
reducir.addEventListener('change', solicitarParallax);
if ('ResizeObserver' in window) new ResizeObserver(solicitarParallax).observe(document.body);
solicitarParallax();
