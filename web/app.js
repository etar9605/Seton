import { clamp, parseJSON, toggleLine, insertAt, resizeRect, fitImage } from './logic.js';

// ---------- desktop bridge (Tauri) ----------
const T = window.__TAURI__;
const rpc = (cmd, args) => T.core.invoke(cmd, args);
const IS_DESKTOP = Boolean(T);
document.body.classList.add(IS_DESKTOP ? 'desk' : 'web');

// ---------- constants ----------
const KEYS = { note: 'seton.note', images: 'seton.images', archive: 'seton.archive', ui: 'seton.ui' };
const DEFAULT_STYLE = { fontFamily: 'sans-serif', fontSize: 14, textColor: '#b0b8d4', bgColor: '#292c45', bgMode: 'solid' };
const MIN = 260;
const WELCOME = `Chào mừng đến với Seton ✨
☐ Nhấn vào ô vuông bất kỳ để đánh dấu hoàn thành
☐ Chuột phải vào ghi chú để mở menu tùy chọn
☐ Nhấn Ctrl + M để thêm ô đánh dấu
☐ Nhấn Ctrl + S để lưu & khóa ghi chú`;
const SHORTCUTS = [
  ['Ctrl + S', 'Lưu ghi chú'], ['Ctrl + W', 'Lưu và ẩn cửa sổ'], ['Ctrl + N', 'Xóa ghi chú cũ, viết ghi chú mới'],
  ['Ctrl + C', 'Sao chép'], ['Ctrl + X', 'Cắt'], ['Ctrl + V', 'Dán'], ['Ctrl + T', 'Nền mờ xuyên thấu nhẹ'],
  ['Ctrl + R', 'Nền trong suốt hoàn toàn'], ['Ctrl + Y', 'Khôi phục giao diện mặc định'], ['Ctrl + M', 'Thêm ô đánh dấu'],
];
const EDGES = {
  top: 'top:0;left:16px;right:40px;height:12px;cursor:ns-resize',
  bottom: 'bottom:0;left:16px;right:16px;height:12px;cursor:ns-resize',
  left: 'top:16px;bottom:16px;left:0;width:12px;cursor:ew-resize',
  right: 'top:40px;bottom:16px;right:0;width:12px;cursor:ew-resize',
  top_left: 'top:0;left:0;width:16px;height:16px;cursor:nwse-resize',
  top_right: 'top:0;right:0;width:16px;height:16px;cursor:nesw-resize',
  bottom_left: 'bottom:0;left:0;width:16px;height:16px;cursor:nesw-resize',
  bottom_right: 'bottom:0;right:0;width:16px;height:16px;cursor:nwse-resize',
};
const ICONS = {
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
  save: '<path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="M21 15l-5-5L5 21"/>',
  type: '<path d="M4 7V4h16v3M9 20h6M12 4v16"/>',
  palette: '<circle cx="12" cy="12" r="9"/><circle cx="8" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="10" r="1"/><path d="M12 21a2 2 0 010-4h1a2 2 0 002-2"/>',
  pin: '<path d="M12 17v5M9 3h6l-1 7 3 3v2H7v-2l3-3z"/>',
  rotate: '<path d="M3 12a9 9 0 109-9 9 9 0 00-6.7 3L3 8"/><path d="M3 3v5h5"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
  archive: '<rect x="2" y="3" width="20" height="5" rx="1"/><path d="M4 8v11a2 2 0 002 2h12a2 2 0 002-2V8M10 12h4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
  download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>',
  file: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><path d="M14 2v6h6"/>',
  sparkle: '<path d="M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2z"/>',
};

// ---------- tiny DOM helpers ----------
const $ = (s) => document.querySelector(s);
const h = (tag, props = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k in e) e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kids.flat().filter((c) => c != null && c !== false));
  return e;
};
const icon = (name) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('class', 'ic');
  s.innerHTML = ICONS[name];
  return s;
};
const svg = (inner) => `<svg viewBox="0 0 400 400" style="filter:url(#bloom)">${inner}</svg>`;

// ---------- state ----------
const store = {
  get: (k, fb) => parseJSON(localStorage.getItem(KEYS[k]), fb),
  set(k, v) {
    try {
      localStorage.setItem(KEYS[k], typeof v === 'string' ? v : JSON.stringify(v));
      return true;
    } catch {
      return false; // quota full / storage blocked
    }
  },
};
const ui0 = store.get('ui', {});
const rawNote = localStorage.getItem(KEYS.note);
const S = {
  note: rawNote !== null ? rawNote : WELCOME,
  images: store.get('images', []),
  archive: store.get('archive', []),
  style: { ...DEFAULT_STYLE, ...(ui0.style || {}) },
  pinned: ui0.pinned ?? true,
  pos: ui0.pos || { x: innerWidth > 420 ? Math.max(20, innerWidth - 360) : 20, y: 28 },
  size: ui0.size || { w: 340, h: 380 },
  writing: false,
  visible: true,
  startup: false,
};
let caret = null;

// ---------- toast & saving ----------
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2000);
}

function save(text = S.note, imgs = S.images) {
  // `&` keeps both writes running even if the first one fails
  if (store.set('note', text) & store.set('images', imgs)) return true;
  toast('Bộ nhớ đầy — không lưu được, hãy xóa bớt ảnh');
  return false;
}
let saveTimer;
const queueSave = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => save(), 600);
};
let uiTimer;
const queueUi = () => {
  clearTimeout(uiTimer);
  uiTimer = setTimeout(() => store.set('ui', { style: S.style, pinned: S.pinned, pos: S.pos, size: S.size }), 300);
};
const flush = () => {
  store.set('note', S.note);
  store.set('images', S.images);
};
addEventListener('pagehide', flush);
addEventListener('beforeunload', flush);

// ---------- rendering ----------
const noteW = () => (IS_DESKTOP ? innerWidth - 20 : S.size.w);
const noteH = () => (IS_DESKTOP ? innerHeight - 20 : S.size.h);

function applyLayout() {
  const f = $('#frame');
  if (IS_DESKTOP) return;
  f.style.cssText = `left:${S.pos.x}px;top:${S.pos.y}px;width:${S.size.w}px;height:${S.size.h}px;z-index:${S.pinned ? 30 : 20}`;
  f.hidden = !S.visible;
  $('#restore').hidden = S.visible;
}

function applyStyle() {
  const n = $('#note'), s = S.style;
  n.className = s.bgMode === 'solid' ? '' : s.bgMode;
  n.style.background = s.bgMode === 'transparent' ? 'transparent' : s.bgMode === 'translucent' ? 'rgba(41,44,69,.42)' : s.bgColor;
  n.style.color = s.textColor;
  n.style.fontFamily = s.fontFamily;
  n.style.fontSize = s.fontSize + 'px';
}

function renderHead() {
  $('#mode').replaceChildren(
    S.pinned ? icon('pin') : '',
    icon(S.writing ? 'edit' : 'lock'),
    h('span', {}, S.writing ? 'Đang sửa ghi chú' : 'Chỉ đọc')
  );
}

function renderContent() {
  const c = $('#content');
  c.replaceChildren();
  if (S.writing) {
    const ta = h('textarea', {
      value: S.note,
      placeholder: 'Nhập ghi chú...',
      oninput: (e) => {
        S.note = e.target.value;
        queueSave();
      },
    });
    c.append(ta);
    ta.focus();
    const at = caret ?? ta.value.length;
    ta.setSelectionRange(at, at);
    caret = null;
  } else {
    c.append(
      h('div', { class: 'lines', ondblclick: () => setWriting(true) },
        S.note.split('\n').map((line, i) => {
          const box = /[☐☑]/.test(line);
          return h('div', {
            class: 'line' + (box ? ' cb' : '') + (line.includes('☑') ? ' done' : ''),
            onclick: box ? () => {
              S.note = toggleLine(S.note, i);
              save();
              renderContent();
            } : null,
          }, line || ' ');
        }))
    );
  }
  if (S.images.length) {
    c.append(h('div', { class: 'pics' }, S.images.map((im) =>
      h('div', { class: 'pic' },
        h('img', { src: im.src, alt: 'Ảnh đính kèm', style: `width:${Math.min(im.width, noteW() - 60)}px` }),
        S.writing && h('button', {
          title: 'Xóa ảnh',
          onclick: () => {
            S.images = S.images.filter((i) => i.id !== im.id);
            save();
            renderContent();
          },
        }, icon('x'))
      ))));
  }
}

function renderAll() {
  applyLayout();
  applyStyle();
  renderHead();
  renderContent();
}

function setWriting(on) {
  S.writing = on;
  renderHead();
  renderContent();
}

function setStyle(patch) {
  S.style = { ...S.style, ...patch };
  applyStyle();
  queueUi();
}

// ---------- actions ----------
function saveAndExitWriting() {
  if (save()) toast('Đã lưu ghi chú');
  S.writing = false;
  renderHead();
  renderContent();
}

function saveAndHide(msg) {
  save();
  S.writing = false;
  if (IS_DESKTOP) rpc('hide_window').catch(() => {});
  else {
    S.visible = false;
    applyLayout();
    toast(msg);
  }
  renderHead();
  renderContent();
}

function insertCheckbox() {
  const ta = S.writing ? $('#content textarea') : null;
  if (ta) {
    const r = insertAt(S.note, ta.selectionStart, ta.selectionEnd, '☐ ');
    S.note = r.text;
    caret = r.caret;
  } else {
    S.note = S.note ? S.note + '\n☐ ' : '☐ ';
    caret = S.note.length;
    S.writing = true;
    renderHead();
  }
  renderContent();
  queueSave();
}

function newNote() {
  S.note = '';
  S.images = [];
  setWriting(true);
  save();
  toast('Ghi chú mới');
}

function archiveNote() {
  const text = S.note.trim();
  if (!text) return toast('Ghi chú đang trống!');
  const next = [...S.archive, text];
  if (!store.set('archive', next)) return toast('Bộ nhớ đầy — không lưu trữ được');
  S.archive = next;
  S.note = '';
  S.images = [];
  save();
  renderContent();
  toast('Đã đưa ghi chú vào lưu trữ');
}

function copy(text, ok) {
  navigator.clipboard.writeText(text).then(() => toast(ok), () => toast('Không sao chép được'));
}

function exportTxt(text, i) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  h('a', { href: url, download: `seton_${i + 1}.txt` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000); // revoking at once can cancel the download
  toast('Đã tải xuống file .txt');
}

function toggleStartup() {
  if (!IS_DESKTOP) return toast('Chỉ dùng được trong bản desktop (.exe)');
  const want = !S.startup;
  rpc('set_startup', { enabled: want }).then((actual) => {
    S.startup = actual;
    toast(actual !== want ? 'Không thay đổi được cài đặt khởi động' : actual ? 'Đã bật khởi động cùng hệ thống' : 'Đã tắt khởi động cùng hệ thống');
  }, () => toast('Không thay đổi được cài đặt khởi động'));
}

function setPinned(on) {
  S.pinned = on;
  if (IS_DESKTOP) rpc('set_always_on_top', { flag: on }).catch(() => {});
  applyLayout();
  renderHead();
  queueUi();
}

// ---------- images ----------
function compress(img, original) {
  const scale = Math.min(1, 1400 / Math.max(img.width, img.height));
  if (scale === 1 && original.length < 400_000) return original;
  const c = h('canvas', { width: Math.max(1, Math.round(img.width * scale)), height: Math.max(1, Math.round(img.height * scale)) });
  const ctx = c.getContext('2d');
  if (!ctx) return original;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const webp = c.toDataURL('image/webp', 0.85);
  const out = webp.startsWith('data:image/webp') ? webp : c.toDataURL('image/jpeg', 0.85);
  return out.length < original.length ? out : original;
}

$('#file').addEventListener('change', (e) => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const img = new Image();
    img.onload = () => {
      const dims = fitImage(img.width, img.height, noteW() - 60, noteH() - 80);
      const next = [...S.images, { id: String(Date.now()), src: compress(img, rd.result), ...dims }];
      if (save(S.note, next)) {
        S.images = next;
        renderContent();
        toast('Đã chèn hình ảnh');
      }
    };
    img.src = rd.result;
  };
  rd.readAsDataURL(file);
});

// ---------- drag & resize ----------
let drag = null;
let inflight = false, queued = null;
function pushBounds(r) {
  if (inflight) return void (queued = r);
  inflight = true;
  rpc('set_bounds', r).catch(() => {}).finally(() => {
    inflight = false;
    if (queued) {
      const q = queued;
      queued = null;
      pushBounds(q);
    }
  });
}

function startDrag(e, edge = null) {
  if (e.button !== 0) return;
  e.stopPropagation();
  e.preventDefault();
  drag = { edge, sx: e.screenX, sy: e.screenY, r: null };
  if (IS_DESKTOP) {
    const d = drag;
    rpc('get_bounds').then(([x, y, w, h]) => (d.r = { x, y, w, h }));
  } else drag.r = { x: S.pos.x, y: S.pos.y, w: S.size.w, h: S.size.h };
}

addEventListener('mousemove', (e) => {
  if (!drag?.r) return;
  const dx = e.screenX - drag.sx, dy = e.screenY - drag.sy;
  const r = drag.edge ? resizeRect(drag.edge, drag.r, dx, dy, MIN) : { ...drag.r, x: drag.r.x + dx, y: drag.r.y + dy };
  if (IS_DESKTOP) return pushBounds(r);
  if (!drag.edge) {
    r.x = clamp(r.x, 0, innerWidth - 100);
    r.y = clamp(r.y, 0, innerHeight - 80);
  }
  S.pos = { x: r.x, y: r.y };
  S.size = { w: r.w, h: r.h };
  applyLayout();
  queueUi();
});
addEventListener('mouseup', () => (drag = null));

$('#head').addEventListener('mousedown', (e) => startDrag(e));
$('#logo').addEventListener('mousedown', (e) => startDrag(e));
$('#frame').addEventListener('mousedown', (e) => e.target === e.currentTarget && startDrag(e));
for (const [edge, css] of Object.entries(EDGES))
  $('#frame').append(h('div', { class: 'rz', style: css, onmousedown: (e) => startDrag(e, edge) }));

// ---------- menus & dialogs ----------
const layer = $('#layer');
const closeMenus = () => layer.querySelectorAll('.menu').forEach((m) => m.remove());
const closeOverlay = () => layer.querySelectorAll('.overlay').forEach((o) => o.remove());
addEventListener('click', closeMenus);
addEventListener('keydown', (e) => e.key === 'Escape' && (closeMenus(), closeOverlay()));

function item(ic, label, fn, kbd, cls = '') {
  return h('button', { class: 'mi ' + cls, onclick: () => (closeMenus(), fn()) }, icon(ic), h('span', { class: 'grow' }, label), kbd && h('span', { class: 'kbd' }, kbd));
}

function formatSub(x, y) {
  const flyout = innerWidth >= 640 && innerHeight >= 520;
  const left = x + 430 > innerWidth, up = y + 390 > innerHeight;
  const box = h('div', { class: 'box' },
    item('type', 'Phông chữ & Cỡ chữ', openFont),
    item('palette', 'Màu chữ', () => openColor('text')),
    item('palette', 'Màu nền', () => openColor('bg')),
    h('div', { class: 'sep thin' }),
    item('sparkle', 'Nền mờ', () => setStyle({ bgMode: S.style.bgMode === 'translucent' ? 'solid' : 'translucent' }), 'Ctrl+T'),
    item('eye', 'Nền trong suốt', () => setStyle({ bgMode: S.style.bgMode === 'transparent' ? 'solid' : 'transparent' }), 'Ctrl+R')
  );
  const sub = h('div', { class: flyout ? `flyout hidden${left ? ' left' : ''}${up ? ' up' : ''}` : 'inline hidden' }, box);
  const arrow = h('span', {}, flyout ? (left ? '◂' : '▸') : '▸');
  const trigger = h('button', {
    class: 'mi',
    onclick: flyout ? null : () => {
      sub.classList.toggle('hidden');
      arrow.textContent = sub.classList.contains('hidden') ? '▸' : '▾';
    },
  }, icon('type'), h('span', { class: 'grow' }, 'Định dạng văn bản'), arrow);
  const wrap = h('div', { class: 'subwrap' }, trigger, sub);
  if (flyout) {
    wrap.addEventListener('mouseenter', () => sub.classList.remove('hidden'));
    wrap.addEventListener('mouseleave', () => sub.classList.add('hidden'));
  }
  return { wrap, flyout };
}

function showMenu(e) {
  e.preventDefault();
  e.stopPropagation();
  closeMenus();
  const x = Math.max(4, Math.min(e.clientX, innerWidth - 216));
  const y = Math.max(4, Math.min(e.clientY, innerHeight - 500));
  const { wrap, flyout } = formatSub(x, y);
  const m = h('div', { class: 'menu', style: `left:${x}px;top:${y}px${flyout ? ';overflow:visible' : ''}`, onclick: (ev) => ev.stopPropagation() },
    item('edit', S.writing ? 'Khóa ghi chú' : 'Viết ghi chú', () => setWriting(!S.writing)),
    item('save', 'Lưu ghi chú', saveAndExitWriting, 'Ctrl+S'),
    item('image', 'Chèn hình ảnh', () => $('#file').click()),
    wrap,
    item('pin', S.pinned ? 'Bỏ ghim cửa sổ' : 'Ghim cửa sổ', () => setPinned(!S.pinned)),
    item('rotate', S.startup ? 'Tắt khởi động cùng máy' : 'Khởi động cùng máy', toggleStartup),
    item('help', 'Phím tắt', openHelp),
    item('wand', 'Hello, Etar nè', magic, '', 'wand'),
    h('div', { class: 'sep' }),
    item('archive', 'Lưu trữ ghi chú này', archiveNote),
    item('eye', 'Xem kho lưu trữ', openArchive),
    h('div', { class: 'sep' }),
    item('x', 'Thoát', () => saveAndHide('Đã ẩn cửa sổ ghi chú'), 'Ctrl+W', 'danger')
  );
  layer.append(m);
}
$('#frame').addEventListener('contextmenu', showMenu);

function overlay(box, dim = 0.5) {
  closeOverlay();
  box.addEventListener('click', (e) => e.stopPropagation());
  layer.append(h('div', { class: 'overlay', style: `background:rgba(0,0,0,${dim})`, onclick: closeOverlay }, box));
}
const head = (title) => h('div', { class: 'dh' }, h('h2', {}, title), h('button', { class: 'xb', onclick: closeOverlay }, icon('x')));

function openHelp() {
  overlay(h('div', { class: 'dlg art', style: 'max-width:448px' }, head('Phím tắt'),
    h('table', { class: 'tbl' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Phím tắt'), h('th', {}, 'Chức năng'))),
      h('tbody', {}, SHORTCUTS.map(([k, d]) => h('tr', {}, h('td', {}, k), h('td', {}, d)))))));
}

function openFont() {
  const label = h('span', {}, `Cỡ chữ: ${S.style.fontSize}px`);
  const opts = [['sans-serif', 'Không chân - Sans Serif'], ['serif', 'Có chân - Serif'], ['monospace', 'Đơn cách - Monospace'],
    ["'Segoe UI', sans-serif", 'Segoe UI'], ['cursive', 'Chữ viết tay - Cursive']];
  overlay(h('div', { class: 'dlg art col', style: 'max-width:384px' },
    h('div', { class: 'dh', style: 'margin:0' }, h('h2', { style: 'font-size:16px' }, 'Định dạng văn bản'), h('button', { class: 'xb', onclick: closeOverlay }, icon('x'))),
    h('label', {}, h('span', {}, 'Phông chữ'),
      h('select', { onchange: (e) => setStyle({ fontFamily: e.target.value }) },
        opts.map(([v, t]) => h('option', { value: v, selected: v === S.style.fontFamily }, t)))),
    h('label', {}, label,
      h('input', { type: 'range', min: 11, max: 28, value: S.style.fontSize, oninput: (e) => {
        setStyle({ fontSize: Number(e.target.value) });
        label.textContent = `Cỡ chữ: ${e.target.value}px`;
      } })),
    h('div', { class: 'row' },
      h('button', { class: 'btn', onclick: () => (setStyle(DEFAULT_STYLE), closeOverlay()) }, 'Khôi phục mặc định'),
      h('button', { class: 'btn pri', onclick: closeOverlay }, 'Xong'))));
}

function openColor(which) {
  overlay(h('div', { class: 'dlg art col', style: 'max-width:320px' },
    h('div', { class: 'dh', style: 'margin:0' }, h('h2', { style: 'font-size:16px' }, which === 'text' ? 'Chọn màu chữ' : 'Chọn màu nền'), h('button', { class: 'xb', onclick: closeOverlay }, icon('x'))),
    h('input', { type: 'color', value: which === 'text' ? S.style.textColor : S.style.bgColor,
      oninput: (e) => setStyle(which === 'text' ? { textColor: e.target.value } : { bgColor: e.target.value, bgMode: 'solid' }) }),
    h('div', { class: 'row' }, h('button', { class: 'btn pri', onclick: closeOverlay }, 'Xong'))));
}

function openArchive() {
  const list = h('div', { class: 'alist' });
  const box = h('div', { class: 'dlg arch-box', style: 'max-width:512px', onclick: () => layer.querySelector('.menu.arch')?.remove() }, head('Ghi chú đã lưu trữ'), list);
  const restore = (t) => {
    S.note = t;
    save();
    S.visible = true;
    applyLayout();
    renderContent();
    closeOverlay();
    toast('Đã lấy nội dung ra ghi chú');
  };
  const del = (i) => {
    S.archive = S.archive.filter((_, k) => k !== i);
    store.set('archive', S.archive);
    layer.querySelector('.menu.arch')?.remove();
    fill();
    toast('Đã xóa mục lưu trữ');
  };
  function fill() {
    list.replaceChildren(...(S.archive.length === 0
      ? [h('div', { class: 'empty' }, 'Chưa có ghi chú nào trong kho lưu trữ.')]
      : S.archive.map((t, i) => {
        const b = (cls, ic, label, fn) => h('button', { class: 'btn ' + cls, onclick: fn }, icon(ic), label);
        return h('div', { class: 'acard', oncontextmenu: (e) => {
          e.preventDefault();
          e.stopPropagation();
          layer.querySelector('.menu.arch')?.remove();
          const mi = (label, fn) => h('button', { class: 'mi', onclick: () => (layer.querySelector('.menu.arch')?.remove(), fn()) }, label);
          layer.append(h('div', { class: 'menu arch', style: `left:${Math.max(4, Math.min(e.clientX, innerWidth - 206))}px;top:${Math.max(4, Math.min(e.clientY, innerHeight - 180))}px`, onclick: (ev) => ev.stopPropagation() },
            mi('Ghi note', () => restore(t)),
            mi('Sao chép tất cả', () => copy(t, 'Đã sao chép toàn bộ văn bản')),
            mi('Xóa mục lưu trữ này', () => del(i)),
            mi('Xuất ra file...', () => exportTxt(t, i))));
        } },
          h('pre', {}, t),
          h('div', { class: 'abtns' },
            b('ind', 'file', 'Ghi note', () => restore(t)),
            b('', 'copy', 'Sao chép tất cả', () => copy(t, 'Đã sao chép vào bộ nhớ tạm')),
            b('', 'download', 'Xuất file .txt', () => exportTxt(t, i)),
            b('red', 'trash', 'Xóa', () => del(i))));
      })));
  }
  fill();
  overlay(box, 0.6);
}

// ---------- "Hello, Etar nè" ----------
const ringSet = (angles, art) => angles.map((a) => `<g transform="rotate(${a} 200 200)">${art}</g>`).join('');
const circle = (r, w, stroke, o, extra = '') => `<circle cx="200" cy="200" r="${r}" fill="none" stroke="${stroke}" stroke-width="${w}" opacity="${o}" ${extra}/>`;
const dashed = (d) => `stroke-linecap="round" stroke-dasharray="${d}"`;
const HEX = [0, 60, 120, 180, 240, 300], OCT = [0, 45, 90, 135, 180, 225, 270, 315];

function magic() {
  layer.querySelector('.magic')?.remove();
  const stage = (d, s, ccw, glow, art) =>
    `<div class="mst" style="--d:${d}s;--s:${s}s">${glow}${art.replace('<svg', `<svg class="${ccw ? 'ccw' : ''}"`)}</div>`;
  const blob = (size, c) => `<div class="glow" style="width:${size}px;height:${size}px;background:radial-gradient(circle,${c} 0%,transparent 75%);filter:blur(24px)"></div>`;
  const core = stage(0.05, 12, false, blob(208, 'rgba(165,188,255,.48)'),
    svg(circle(56, 1.2, '#9eb5ff', 0.8) + circle(63, 1.9, '#dbe5ff', 0.92, dashed('34 6 3 6 8 8'))) + '<img class="mcore" src="logo.png" alt="">');
  const hex = stage(0.42, 9, true, '', svg(
    circle(116, 1.8, '#eef3ff', 0.95) + circle(106, 1.5, '#a8bfff', 0.88, dashed('52 7 3 7 18 7 3 14')) +
    '<polygon points="200,84 300,258 100,258" fill="none" stroke="#e4ebff" stroke-width="1.7" opacity=".92"/>' +
    `<polygon points="200,316 300,142 100,142" fill="none" stroke="#eef3ff" stroke-width="1.9" opacity=".95" ${dashed('42 9 6 9 68 9 6 9 42.7')}/>` +
    ringSet(HEX, '<path d="M193 87A7.5 7.5 0 1 1 207 87" fill="none" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/><polygon points="200,77 203.5,84 200,90 196.5,84" fill="#fff" opacity=".95"/>')));
  const oct = stage(0.82, 12, false, '', svg(
    circle(152, 1.8, '#dbe3ff', 0.9, dashed('62 8 3 8 16.4 8 3 11')) + circle(138, 1.3, '#9fb6ff', 0.82) +
    '<rect x="78" y="78" width="244" height="244" fill="none" stroke="#c8d6ff" stroke-width="1.5" opacity=".88"/>' +
    `<rect x="78" y="78" width="244" height="244" fill="none" stroke="#eef3ff" stroke-width="1.8" opacity=".92" transform="rotate(45 200 200)" ${dashed('46 10 5 10 102 10 5 10 46')}/>`));
  const rim = stage(1.22, 9, true, blob(440, 'rgba(145,170,255,.28)'), svg(
    circle(188, 1.7, '#eef3ff', 0.9, dashed('74 9 4 9 24.65 9 4 14')) + circle(176, 2.3, '#aec4ff', 0.95) +
    circle(167, 1.2, '#dbe3ff', 0.78, 'stroke-dasharray="6 6"') +
    ringSet(OCT, '<path d="M200 7L205.5 20 203 22.5 205 28 200 39 195 28 197 22.5 194.5 20z" fill="none" stroke="#eef3ff" stroke-width="1.5" stroke-linejoin="round" opacity=".95"/><polygon points="200,12 203,22 200,33 197,22" fill="#dbe3ff" opacity=".85"/><circle cx="184" cy="25" r="1.8" fill="#eef3ff" opacity=".85"/><circle cx="216" cy="25" r="1.8" fill="#eef3ff" opacity=".85"/>')));
  // sparse stardust over the whole screen (fixed seed: same pattern every time)
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const stars = Array.from({ length: 18 }, () => h('span', { class: 'star', style:
    `left:${(rnd() * 90 + 4).toFixed(0)}%;top:${(rnd() * 70 + 12).toFixed(0)}%;width:${3 + Math.floor(rnd() * 4)}px;height:${3 + Math.floor(rnd() * 4)}px;` +
    `--de:${(rnd() * 0.8).toFixed(2)}s;--du:${(3.6 + rnd() * 0.9).toFixed(1)}s;--op:${(0.35 + rnd() * 0.2).toFixed(2)}` }));
  const scale = Math.min(1, (Math.min(innerWidth, innerHeight) - 16) / 480);
  const m = h('div', { class: 'magic' }, ...stars,
    h('div', { class: 'mwrap', style: `transform:scale(${scale})` }, h('div', { class: 'mmaster', innerHTML:
      '<svg width="0" height="0" style="position:absolute"><defs><filter id="bloom" x="-35%" y="-35%" width="170%" height="170%">' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="2" result="a"/><feGaussianBlur in="SourceGraphic" stdDeviation="6.5" result="b"/>' +
      '<feGaussianBlur in="SourceGraphic" stdDeviation="14" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs></svg>' +
      core + hex + oct + rim })));
  layer.append(m);
  setTimeout(() => m.remove(), 4850);
}

// ---------- keyboard ----------
addEventListener('keydown', (e) => {
  if (!e.ctrlKey && !e.metaKey) return;
  const k = e.key.toLowerCase();
  const act = {
    s: saveAndExitWriting,
    w: () => saveAndHide('Đã lưu & thu nhỏ cửa sổ'),
    n: newNote,
    m: insertCheckbox,
    t: () => {
      const on = S.style.bgMode !== 'translucent';
      setStyle({ bgMode: on ? 'translucent' : 'solid' });
      toast(on ? 'Đã bật chế độ nền mờ' : 'Đã tắt chế độ nền mờ');
    },
    r: () => (setStyle({ bgMode: 'transparent' }), toast('Đã bật chế độ nền trong suốt')),
    y: () => (setStyle(DEFAULT_STYLE), toast('Khôi phục giao diện mặc định')),
  }[k];
  if (act) {
    e.preventDefault();
    act();
  }
});

addEventListener('resize', () => {
  if (!IS_DESKTOP) {
    S.pos = { x: clamp(S.pos.x, 12, Math.max(12, innerWidth - S.size.w - 16)), y: clamp(S.pos.y, 12, Math.max(12, innerHeight - S.size.h - 16)) };
    applyLayout();
  }
});
$('#restore').addEventListener('click', () => ((S.visible = true), applyLayout()));

// ---------- start ----------
if (IS_DESKTOP) {
  rpc('set_always_on_top', { flag: S.pinned }).catch(() => {});
  rpc('get_startup').then((v) => (S.startup = v), () => {});
  T.event.listen('tray-action', (e) => (e.payload === 'help' ? openHelp() : magic()));
}
renderAll();
