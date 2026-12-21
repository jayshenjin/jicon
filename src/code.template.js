/* My Icon · Figma 插件主线程（模板） */
/* eslint-disable no-undef */

// ⚠️ 这是模板文件，不要直接把它当成插件入口。
// 运行 `npm run build` 后，scripts/build-icons.js 会把图标数据注入下面的占位符，
// 在仓库根目录生成真正的 code.js（manifest.json 的 main 指向它）。

// ===================== 内置图标数据 =====================
// 图标数据由构建脚本在本地生成，不随本仓库分发。
// 数据结构：id / name(显示名) / original / category / tags / style('line'|'fill') / body
// body 为 24x24 网格内 <svg> 的内容。也可以在插件面板点「+ 添加图标」（保存在本地，不写文件）。
const SEED_ICONS = /*__SEED_ICONS__*/[];

// ===================== 存储键 =====================
const CUSTOM_KEY = 'myicons.custom.v1';
const CUSTOM_LABEL_KEY = 'myicons.customLabel.v1';
const SETTINGS_KEY = 'myicons.settings.v1';
const FAV_KEY = 'myicons.favorites.v1';
const RECENT_KEY = 'myicons.recent.v1';
const UI_SIZE_KEY = 'myicons.uiSize.v1';

const DEFAULT_SETTINGS = { size: 24, color: '#000000', strokeWidth: 1.5, strokeOverride: false };
const DEFAULT_UI_SIZE = { width: 380, height: 600 };

const state = {
  custom: [],
  customLabel: '',
  favorites: [],
  recent: [],
  settings: Object.assign({}, DEFAULT_SETTINGS),
  uiSize: Object.assign({}, DEFAULT_UI_SIZE)
};

figma.showUI(__html__, { width: DEFAULT_UI_SIZE.width, height: DEFAULT_UI_SIZE.height, title: 'My Icon' });

function clampUiSize(w, h) {
  const cw = Math.min(1400, Math.max(280, Math.round(Number(w) || DEFAULT_UI_SIZE.width)));
  const ch = Math.min(1600, Math.max(400, Math.round(Number(h) || DEFAULT_UI_SIZE.height)));
  return { width: cw, height: ch };
}

const DOC_CUSTOM_KEY = 'myicons:custom:v1';

async function getStore(key, fallback) {
  try {
    const value = await figma.clientStorage.getAsync(key);
    return value == null ? fallback : value;
  } catch (e) {
    return fallback;
  }
}

// 文档级兜底：clientStorage 不可用（例如开发插件缺少 id）时从当前文件恢复自定义图标
function readDocCustom() {
  try {
    const raw = figma.root.getPluginData(DOC_CUSTOM_KEY);
    if (!raw) return null;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : null;
  } catch (e) {
    return null;
  }
}

function writeDocCustom(list) {
  try {
    if (Array.isArray(list) && list.length) figma.root.setPluginData(DOC_CUSTOM_KEY, JSON.stringify(list));
    else figma.root.setPluginData(DOC_CUSTOM_KEY, '');
  } catch (e) {}
}

async function setStore(key, value) {
  try {
    await figma.clientStorage.setAsync(key, value);
  } catch (e) {
    figma.notify('本地保存失败：' + e.message);
  }
}

function stripAttr(attrs, name) {
  return attrs
    .replace(new RegExp('\\b' + name + '\\s*=\\s*"[^"]*"', 'g'), '')
    .replace(new RegExp("\\b" + name + "\\s*=\\s*'[^']*'", 'g'), '');
}

function buildSvg(icon, settings) {
  const size = Math.max(1, Number(settings.size) || 24);

  if (icon.kind === 'custom' && icon.attrs) {
    let attrs = stripAttr(stripAttr(icon.attrs, 'width'), 'height');
    attrs = attrs.replace(/\bon\w+\s*=\s*"[^"]*"/gi, '').replace(/\bon\w+\s*=\s*'[^']*'/gi, '');
    if (settings.color) attrs = attrs.replace(/currentColor/g, settings.color);
    if (!/viewBox/i.test(attrs)) attrs += ' viewBox="0 0 24 24"';
    return '<svg ' + attrs + ' width="' + size + '" height="' + size + '">' + (icon.body || '') + '</svg>';
  }

  const color = settings.color || '#000000';
  let body = (icon.body || '').replace(/currentColor/g, color);

  // 用户主动设置了线宽覆盖时才改写描边；否则完全尊重图标自带的原始线宽
  // （Iconsax 线性原始为 1.5，Bold 为纯填充不描边）。
  if (settings.strokeOverride && icon.style !== 'fill') {
    const sw = Number(settings.strokeWidth) || 1.5;
    body = body.replace(/stroke-width="[^"]*"/g, 'stroke-width="' + sw + '"');
    if (!/stroke-width=/.test(body)) {
      body = body.replace(/<path /g, '<path stroke-width="' + sw + '" ');
    }
  }

  const attrs = 'viewBox="0 0 24 24" fill="none"';
  return '<svg ' + attrs + ' width="' + size + '" height="' + size + '">' + body + '</svg>';
}

function findIcon(id) {
  const all = SEED_ICONS.concat(state.custom);
  for (let i = 0; i < all.length; i++) if (all[i].id === id) return all[i];
  return null;
}

function pushState() {
  figma.ui.postMessage({
    type: 'state',
    icons: SEED_ICONS,
    custom: state.custom,
    customLabel: state.customLabel,
    favorites: state.favorites,
    recent: state.recent,
    settings: state.settings,
    ui: state.uiSize
  });
}

(async function init() {
  let savedCustom = await getStore(CUSTOM_KEY, null);
  if (!Array.isArray(savedCustom)) {
    // clientStorage 不可用（如开发插件缺少 id）→ 回退到文档内保存的数据
    const docCustom = readDocCustom();
    if (docCustom) {
      savedCustom = docCustom;
      try { await figma.clientStorage.setAsync(CUSTOM_KEY, docCustom); } catch (e) {}
    }
  }
  state.custom = Array.isArray(savedCustom) ? savedCustom : [];
  const savedLabel = await getStore(CUSTOM_LABEL_KEY, '');
  state.customLabel = typeof savedLabel === 'string' ? savedLabel.slice(0, 24) : '';
  state.favorites = await getStore(FAV_KEY, []);
  state.recent = await getStore(RECENT_KEY, []);
  state.settings = Object.assign({}, DEFAULT_SETTINGS, await getStore(SETTINGS_KEY, {}));
  const savedUi = await getStore(UI_SIZE_KEY, null);
  if (savedUi && savedUi.width && savedUi.height) {
    state.uiSize = clampUiSize(savedUi.width, savedUi.height);
    try { figma.ui.resize(state.uiSize.width, state.uiSize.height); } catch (e) {}
  }
  pushState();
})();

figma.ui.onmessage = async function (msg) {
  if (!msg || !msg.type) return;

  if (msg.type === 'insert') {
    const icon = findIcon(msg.id);
    if (!icon) return;

    let node;
    try {
      node = figma.createNodeFromSvg(buildSvg(icon, state.settings));
    } catch (e) {
      figma.notify('插入失败：' + e.message);
      return;
    }

    const size = Math.max(1, Number(state.settings.size) || 24);
    node.name = icon.name || icon.original || 'icon';
    node.x = Math.round(figma.viewport.center.x - size / 2);
    node.y = Math.round(figma.viewport.center.y - size / 2);

    // 打上来源标记，方便日后识别 / 批量替换
    try {
      node.setPluginData('myicons:id', icon.id);
      node.setPluginData('myicons:name', node.name);
    } catch (e) {}

    figma.currentPage.selection = [node];
    state.recent = [icon.id].concat(state.recent.filter(function (x) { return x !== icon.id; })).slice(0, 12);
    await setStore(RECENT_KEY, state.recent);
    figma.ui.postMessage({ type: 'inserted', id: icon.id, recent: state.recent });
    return;
  }

  if (msg.type === 'save-custom') {
    state.custom = Array.isArray(msg.icons) ? msg.icons : [];
    await setStore(CUSTOM_KEY, state.custom);
    writeDocCustom(state.custom);
    pushState();
    return;
  }

  if (msg.type === 'save-custom-label') {
    // 「自定义添加」标签的自定义名称；空字符串表示恢复默认
    state.customLabel = String(msg.label == null ? '' : msg.label).trim().slice(0, 24);
    await setStore(CUSTOM_LABEL_KEY, state.customLabel);
    return;
  }

  if (msg.type === 'toggle-favorite') {
    const id = msg.id;
    const set = new Set(state.favorites);
    if (set.has(id)) set.delete(id); else set.add(id);
    state.favorites = Array.from(set);
    await setStore(FAV_KEY, state.favorites);
    figma.ui.postMessage({ type: 'favorites', favorites: state.favorites });
    return;
  }

  if (msg.type === 'save-settings') {
    state.settings = Object.assign({}, state.settings, msg.settings || {});
    await setStore(SETTINGS_KEY, state.settings);
    figma.ui.postMessage({ type: 'state', icons: SEED_ICONS, custom: state.custom, customLabel: state.customLabel, favorites: state.favorites, recent: state.recent, settings: state.settings });
    return;
  }

  if (msg.type === 'resize-ui') {
    state.uiSize = clampUiSize(msg.width, msg.height);
    try { figma.ui.resize(state.uiSize.width, state.uiSize.height); } catch (e) {}
    if (msg.save) await setStore(UI_SIZE_KEY, state.uiSize);
    return;
  }

  if (msg.type === 'notify') {
    figma.notify(msg.message);
    return;
  }

  if (msg.type === 'close') figma.closePlugin();
};
