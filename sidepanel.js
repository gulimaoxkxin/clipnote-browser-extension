'use strict';

/* ============================================================
 * ClipNote 随手记 —— 侧边栏逻辑
 * 数据保存在 chrome.storage.local；当在普通网页中预览时，
 * 自动降级为 localStorage，方便本地 UI 调试。
 * ============================================================ */

const STORAGE_KEY = 'clipnote.v1';
const DEFAULT_CATEGORIES = ['灵感', '文章', '设计', '工具', '待阅读', '未分类'];
const DEFAULT_CATEGORY = '未分类';
const PALETTE = ['#e6defa', '#fdeec8', '#c9f2dd', '#fbd9e8', '#d8e8fb', '#ece7f3'];

// 存储抽象：优先 chrome.storage.local，普通网页预览时退回 localStorage。
const hasExtStorage = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;

let state = {
  notes: [],
  categories: DEFAULT_CATEGORIES.slice(),
  query: '',
  catFilter: '',
  favOnly: false
};
let editingId = null;
let armedDelete = null;

const $ = (s) => document.querySelector(s);
const uid = () => 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const pad = (x) => String(x).padStart(2, '0');

const URL_RE = /(https?:\/\/[^\s<>"'）】)]+)/i;
const detectUrl = (t) => {
  const m = (t || '').match(URL_RE);
  return m ? m[1].replace(/[.,;:!?]+$/, '') : null;
};

/* ---------------- 存取 ---------------- */
async function load() {
  let saved = null;
  if (hasExtStorage) {
    const data = await chrome.storage.local.get(STORAGE_KEY);
    saved = data[STORAGE_KEY];
  } else {
    try { saved = JSON.parse(localStorage.getItem(STORAGE_KEY)); } catch (e) { saved = null; }
  }
  if (saved && Array.isArray(saved.notes)) state.notes = saved.notes.map(normalizeNote);
  if (saved && Array.isArray(saved.categories)) {
    state.categories = Array.from(new Set([...DEFAULT_CATEGORIES, ...saved.categories]));
  }
}

async function save() {
  const payload = structuredClone({ notes: state.notes, categories: state.categories });
  document.body.inert = true;
  try {
  if (hasExtStorage) {
    await chrome.storage.local.set({ [STORAGE_KEY]: payload });
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  }
  } catch {
    await load(); render(); throw Error("保存未确认，已重新读取笔记，请核对后重试");
  } finally { document.body.inert = false; }
}

function normalizeNote(n) {
  return {
    id: n.id || uid(),
    title: n.title || '',
    body: n.body || '',
    url: n.url || detectUrl(n.body) || null,
    tags: Array.isArray(n.tags) ? n.tags.filter(Boolean) : [],
    category: n.category || DEFAULT_CATEGORY,
    favorite: !!n.favorite,
    createdAt: n.createdAt || Date.now(),
    updatedAt: n.updatedAt || n.createdAt || Date.now()
  };
}

/* ---------------- 展示辅助 ---------------- */
function fmtTime(ts) {
  const d = new Date(ts), now = new Date();
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(d, now)) return '今天 ' + hm;
  if (same(d, new Date(now.getTime() - 86400000))) return '昨天 ' + hm;
  return `${d.getMonth() + 1}月${d.getDate()}日 ${hm}`;
}
const noteTitle = (n) => n.title || '无标题';
function notePreview(n) {
  const first = (n.body || '').split('\n').map((s) => s.trim()).find(Boolean) || '';
  return first.length > 90 ? first.slice(0, 90) + '…' : first;
}
const catColor = (c) => {
  const i = state.categories.indexOf(c);
  return PALETTE[(i < 0 ? 0 : i) % PALETTE.length];
};

const ic = (paths) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
const ICON = {
  star: ic('<path d="M12 3l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.8l-5.8 3.1 1.1-6.5L2.6 9.8l6.5-.9z"/>'),
  copy: ic('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
  pencil: ic('<path d="M17 3l4 4L8 20l-5 1 1-5z"/>'),
  trash: ic('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
  link: ic('<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>')
};

/* ---------------- 过滤与渲染 ---------------- */
function filteredNotes() {
  let list = state.notes.slice();
  if (state.favOnly) list = list.filter((n) => n.favorite);
  if (state.catFilter) list = list.filter((n) => n.category === state.catFilter);
  const q = state.query.trim().toLowerCase();
  if (q) {
    list = list.filter((n) =>
      [n.title, n.body, (n.tags || []).join(' '), n.url || ''].join(' ').toLowerCase().includes(q));
  }
  list.sort((a, b) => b.createdAt - a.createdAt);
  return list;
}

function noteCard(n) {
  const tagHtml = (n.tags || []).map((t) => `<span class="tag">#${esc(t)}</span>`).join('');
  const urlHtml = n.url
    ? `<button class="card-url" data-act="url" data-url="${esc(n.url)}" title="打开原始链接">${ICON.link}<span>${esc(n.url)}</span></button>`
    : '';
  const deleting = armedDelete === n.id;
  return `
  <article class="card" data-id="${esc(n.id)}">
    <div class="card-head">
      <span class="cat-dot" style="background:${catColor(n.category)}"></span>
      <h3 class="card-title" title="${esc(noteTitle(n))}">${esc(noteTitle(n))}</h3>
      <button class="icon-btn fav ${n.favorite ? 'on' : ''}" data-act="fav" title="收藏">${ICON.star}</button>
    </div>
    <p class="card-body">${esc(notePreview(n))}</p>
    ${urlHtml}
    <div class="card-meta">
      <span class="card-cat">${esc(n.category)}</span>
      ${tagHtml}
    </div>
    <div class="card-foot">
      <span class="card-time">${fmtTime(n.createdAt)}</span>
      <div class="card-actions">
        <button class="icon-btn" data-act="copy" title="复制内容">${ICON.copy}</button>
        <button class="icon-btn" data-act="edit" title="编辑">${ICON.pencil}</button>
        <button class="icon-btn danger ${deleting ? 'armed' : ''}" data-act="delete" title="${deleting ? '确认删除' : '删除'}">${ICON.trash}</button>
      </div>
    </div>
  </article>`;
}

function renderList() {
  const list = filteredNotes();
  const wrap = $('#notesList'), empty = $('#emptyState');
  $('#listMeta').textContent = list.length ? `${list.length} 条` : '';
  if (!list.length) {
    wrap.innerHTML = '';
    empty.hidden = false;
    empty.querySelector('p').textContent = (state.query || state.catFilter || state.favOnly)
      ? '没有匹配的记录'
      : '还没有记录。粘贴链接或文字，随手记一条吧 ✍';
  } else {
    empty.hidden = true;
    wrap.innerHTML = list.map(noteCard).join('');
  }
}

function renderCategories() {
  const wrap = $('#catChips');
  const chips = [`<button class="chip ${!state.catFilter ? 'active' : ''}" data-cat="">全部</button>`];
  state.categories.forEach((c) => {
    chips.push(`<button class="chip ${state.catFilter === c ? 'active' : ''}" data-cat="${esc(c)}"><i class="dot" style="background:${catColor(c)}"></i>${esc(c)}</button>`);
  });
  wrap.innerHTML = chips.join('');
}

function renderCategorySelects() {
  const opts = (cur) => state.categories
    .map((c) => `<option value="${esc(c)}" ${c === cur ? 'selected' : ''}>${esc(c)}</option>`).join('');
  $('#composerCategory').innerHTML = opts(DEFAULT_CATEGORY);
  $('#editCategory').innerHTML = opts('');
}

function render() {
  renderList();
  renderCategories();
  renderCategorySelects();
  $('#countNum').textContent = state.notes.length;
  $('#favChip').classList.toggle('active', !!state.favOnly);
  $('#searchClear').hidden = !$('#searchInput').value;
}

/* ---------------- Toast ---------------- */
let toastTimer;
function flash(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}

/* ---------------- 复制 ---------------- */
async function copyText(text) {
  await navigator.clipboard.writeText(text);
}

/* ---------------- 快速记录 ---------------- */
function parseTags(s) {
  return Array.from(new Set(
    String(s || '').split(/[,，、\s]+/).map((t) => t.replace(/^#/, '').trim()).filter(Boolean)
  ));
}
function onComposerInput() {
  const url = detectUrl($('#composerBody').value);
  const chip = $('#urlChip');
  if (url) {
    chip.hidden = false;
    chip.querySelector('span').textContent = url;
  } else {
    chip.hidden = true;
  }
}
function resetComposer() {
  $('#composerTitle').value = '';
  $('#composerBody').value = '';
  $('#composerTags').value = '';
  $('#composerCategory').value = DEFAULT_CATEGORY;
  $('#urlChip').hidden = true;
}
function onSaveNew() {
  const body = $('#composerBody').value.trim();
  if (!body) { flash('先粘贴或输入一点内容'); $('#composerBody').focus(); return; }
  const url = detectUrl(body);
  let title = $('#composerTitle').value.trim();
  if (!title) title = (body.split('\n').map((s) => s.trim()).find(Boolean) || '').slice(0, 40) || url || '无标题';
  const note = normalizeNote({
    id: uid(), title, body, url,
    tags: parseTags($('#composerTags').value),
    category: $('#composerCategory').value || DEFAULT_CATEGORY,
    favorite: false, createdAt: Date.now(), updatedAt: Date.now()
  });
  state.notes.push(note);
  save().then(() => { resetComposer(); render(); flash('已保存'); }).catch(() => flash('保存未确认，请重新打开核对后重试'));
}

/* ---------------- 编辑弹窗 ---------------- */
function openEdit(id) {
  const n = state.notes.find((x) => x.id === id);
  if (!n) return;
  editingId = id;
  $('#editTitle').value = n.title || '';
  $('#editBody').value = n.body || '';
  $('#editTags').value = (n.tags || []).join(', ');
  $('#editCategory').value = n.category || DEFAULT_CATEGORY;
  const url = detectUrl(n.body) || n.url;
  $('#editUrl').hidden = !url;
  if (url) $('#editUrl').textContent = url;
  $('#modal').hidden = false;
  $('#editBody').focus();
}
function closeEdit() { $('#modal').hidden = true; editingId = null; }
function onEditSave() {
  const n = state.notes.find((x) => x.id === editingId);
  if (!n) return;
  const body = $('#editBody').value.trim();
  if (!body) { flash('内容不能为空'); return; }
  n.body = body;
  n.title = $('#editTitle').value.trim()
    || (body.split('\n').map((s) => s.trim()).find(Boolean) || '').slice(0, 40)
    || '无标题';
  n.tags = parseTags($('#editTags').value);
  n.category = $('#editCategory').value || DEFAULT_CATEGORY;
  n.url = detectUrl(body) || n.url;
  n.updatedAt = Date.now();
  save().then(() => { closeEdit(); render(); flash('已更新'); }).catch(() => flash('保存未确认，请重新打开核对后重试'));
}

/* ---------------- 列表操作 ---------------- */
function onFav(id) {
  const n = state.notes.find((x) => x.id === id);
  if (!n) return;
  n.favorite = !n.favorite;
  n.updatedAt = Date.now();
  save().then(() => render()).catch(() => flash('保存未确认，请重新打开核对后重试'));
}
function onCopy(id) {
  const n = state.notes.find((x) => x.id === id);
  if (!n) return;
  const text = n.url ? `${n.body}\n\n${n.url}` : n.body;
  copyText(text).then(() => flash('已复制'), () => flash('未能访问剪贴板，请选择文字手动复制'));
}
function onDelete(id) {
  if (armedDelete === id) {
    state.notes = state.notes.filter((n) => n.id !== id);
    armedDelete = null;
    save().then(() => { render(); flash('已删除'); }).catch(() => flash('保存未确认，请重新打开核对后重试'));
  } else {
    armedDelete = id;
    render();
    flash('再点一次确认删除');
    setTimeout(() => {
      if (armedDelete === id) { armedDelete = null; render(); }
    }, 2500);
  }
}
function onOpenUrl(url) {
  if (!/^https?:\/\//i.test(url)) return;
  if (hasExtStorage && chrome.tabs && chrome.tabs.create) chrome.tabs.create({ url });
  else window.open(url, '_blank');
}

/* ---------------- 分类 ---------------- */
function onAddCategory() {
  const input = $('#newCatInput');
  const name = input.value.trim();
  if (!name) return;
  if (state.categories.includes(name)) { flash('分类已存在'); return; }
  state.categories.push(name);
  input.value = '';
  save().then(() => { render(); flash('已添加分类'); }).catch(() => flash('保存未确认，请重新打开核对后重试'));
}

/* ---------------- 备份 / 恢复 / 清空 ---------------- */
function exportJson() {
  const data = {
    app: 'ClipNote', version: 1,
    exportedAt: new Date().toISOString(),
    categories: state.categories,
    notes: state.notes
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  const d = new Date();
  a.download = `clipnote-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  flash('已导出 JSON 备份');
}
function askBeforeReplace(message) {
  const dialog = document.createElement('dialog');
  const prompt = document.createElement('p');
  prompt.textContent = message;
  dialog.className = 'clipnote-confirm';
  dialog.setAttribute('aria-label', message);
  const cancel = document.createElement('button'), confirm = document.createElement('button');
  cancel.textContent = '取消'; confirm.textContent = '确定';
  dialog.append(prompt, cancel, confirm); document.body.appendChild(dialog);
  return new Promise(resolve => {
    cancel.onclick = () => dialog.close('cancel');
    confirm.onclick = () => dialog.close('confirm');
    dialog.onclose = () => { const ok = dialog.returnValue === 'confirm'; dialog.remove(); resolve(ok); };
    dialog.showModal(); cancel.focus();
  });
}
function validateBackup(data) {
  const notes = Array.isArray(data) ? data : data?.notes;
  const strings = value => Array.isArray(value) && value.every(v => typeof v === 'string');
  if (!Array.isArray(notes) || notes.length > 20000 ||
    (data.categories !== undefined && !strings(data.categories))) throw Error('invalid');
  const ids = new Set();
  return notes.map(n => {
    if (!n || typeof n !== 'object' || Array.isArray(n) || typeof n.body !== 'string' ||
      ['id','title','category'].some(k => n[k] !== undefined && typeof n[k] !== 'string') ||
      (n.tags !== undefined && !strings(n.tags)) ||
      (n.favorite !== undefined && typeof n.favorite !== 'boolean') ||
      ['createdAt','updatedAt'].some(k => n[k] !== undefined && (!Number.isSafeInteger(n[k]) || n[k]<0 || n[k]>8640000000000000)) ||
      (n.url != null && (typeof n.url !== 'string' || !/^https?:\/\//i.test(n.url)))) throw Error('invalid');
    const note = normalizeNote(n);
    if(ids.has(note.id)) throw Error('duplicate');
    ids.add(note.id); return note;
  });
}
async function importJson(file) {
  if(file.size > 5*1024*1024) { flash('备份超过 5 MiB，请缩小文件'); return; }
  try {
    const data=JSON.parse(await file.text()), notes=validateBackup(data);
    if(!await askBeforeReplace('将用 '+notes.length+' 条记录覆盖当前 '+state.notes.length+' 条笔记，继续吗？')) return;
    state.notes=notes;
    if(Array.isArray(data.categories)) state.categories=[...new Set([...DEFAULT_CATEGORIES,...data.categories])];
    await save(); render(); flash('数据已恢复');
  } catch(e) { flash(e.message?.includes('保存') ? e.message : '导入失败，请检查备份格式或存储空间'); }
}
async function onClear() {
  if(!state.notes.length) {flash('已经是空的');return;}
  if(!await askBeforeReplace('确定清空全部 '+state.notes.length+' 条记录吗？此操作不可撤销。')) return;
  state.notes=[];
  try {await save();render();flash('已清空');} catch {flash('清空未确认，请重新打开核对');}
}

/* ---------------- 事件绑定 ---------------- */
function onListClick(e) {
  const btn = e.target.closest('[data-act]');
  const card = e.target.closest('.card');
  if (!btn || !card) return;
  const id = card.dataset.id;
  const act = btn.dataset.act;
  if (act === 'fav') onFav(id);
  else if (act === 'copy') onCopy(id);
  else if (act === 'edit') openEdit(id);
  else if (act === 'delete') onDelete(id);
  else if (act === 'url') onOpenUrl(btn.dataset.url);
}

function bindEvents() {
  $('#saveBtn').addEventListener('click', onSaveNew);
  $('#composerBody').addEventListener('input', onComposerInput);
  $('#newBtn').addEventListener('click', () => { resetComposer(); $('#composerBody').focus(); });

  $('#searchInput').addEventListener('input', () => {
    state.query = $('#searchInput').value;
    render();
  });
  $('#searchClear').addEventListener('click', () => {
    $('#searchInput').value = '';
    state.query = '';
    render();
  });

  $('#notesList').addEventListener('click', onListClick);
  $('#catChips').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-cat]');
    if (!btn) return;
    state.catFilter = btn.dataset.cat || '';
    render();
  });
  $('#favChip').addEventListener('click', () => {
    state.favOnly = !state.favOnly;
    render();
  });

  $('#addCatBtn').addEventListener('click', onAddCategory);
  $('#newCatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') onAddCategory(); });

  $('#exportBtn').addEventListener('click', exportJson);
  $('#importBtn').addEventListener('click', () => $('#importFile').click());
  $('#importFile').addEventListener('change', (e) => {
    if (e.target.files[0]) importJson(e.target.files[0]);
    e.target.value = '';
  });
  $('#clearBtn').addEventListener('click', onClear);

  $('#editSave').addEventListener('click', onEditSave);
  $('#editCancel').addEventListener('click', closeEdit);
  $('#modal').addEventListener('click', (e) => {
    if (e.target.dataset.act === 'close-modal') closeEdit();
  });

  document.addEventListener('keydown', (e) => {
    if ($('dialog[open]')) return;
    if (e.key === 'Escape') closeEdit();
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      if (!$('#modal').hidden) onEditSave();
      else onSaveNew();
    }
  });
}

async function init() {
  await load();
  bindEvents();
  render();
}

document.addEventListener('DOMContentLoaded', init);
