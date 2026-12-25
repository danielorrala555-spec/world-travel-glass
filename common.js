export const tables=['categorias','destinos','paquetes_turisticos','portada','configuracion','sobre_nosotros','carrusel_portada','presentacion'];
export const $=id=>document.getElementById(id);
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function url(v){try{const u=new URL(v);return ['https:','http:'].includes(u.protocol)?esc(u.href):''}catch{return ''}}
export const photo=(v,t)=>url(v)?`<img src="${url(v)}" alt="${esc(t)}">`:`<div class="placeholder">${esc(t)}</div>`;

export function isVideo(v){try{return /\.(mp4|webm)$/i.test(new URL(v).pathname)}catch{return false}}
