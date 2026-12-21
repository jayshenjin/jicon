#!/usr/bin/env node
'use strict';

/**
 * 构建脚本：在本地准备图标数据，并生成 Figma 插件真正加载的 code.js。
 *
 * 为什么需要它？
 *   本仓库只开源插件框架（界面 + 主线程逻辑），不包含任何第三方图标素材。
 *   运行本脚本后，会按你现在本地的设置：
 *     1) 读取 icons.json（如果不存在，则用 npm pack 下载 iconsax-react 并提取 Linear + Bold 图标，
 *        写入 icons.json 作为本地缓存；icons.json 已被 .gitignore 忽略，不会被提交）；
 *     2) 把图标数据注入 src/code.template.js 的占位符，在根目录生成 code.js。
 *
 * 用法：
 *   npm run build               # 有 icons.json 就复用，没有就下载图标包并提取
 *   npm run build -- --fresh    # 忽略已有 icons.json，重新下载并提取
 *   npm run build -- --offline  # 不联网：只允许使用已有的 icons.json 或 .cache 缓存
 *
 * 换成自己的图标集：
 *   把 icons.json 换成你自己的数组即可（字段：id / name / original / category / tags / style / body），
 *   再运行 npm run build。
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT, '.cache');
const PKG_ROOT = path.join(CACHE_DIR, 'iconsax-react');
const PKG_DIR = path.join(PKG_ROOT, 'package');
const ICONS_JSON = path.join(ROOT, 'icons.json');
const TEMPLATE = path.join(ROOT, 'src', 'code.template.js');
const OUT_CODE = path.join(ROOT, 'code.js');

// 固定版本，保证不同时间构建出的图标集合一致（0.0.8 为开发插件时验证过的版本）
const ICONSAX_PKG = 'iconsax-react@0.0.8';

const FLAGS = new Set(process.argv.slice(2));
const FRESH = FLAGS.has('--fresh');
const OFFLINE = FLAGS.has('--offline');

// 官方 32 个分类的英文 → 中文映射
const CATEGORY_ZH = {
  'Archive': '归档', 'Arrow': '箭头', 'Astrology': '星座', 'Building': '建筑',
  'Business': '商务', 'Call': '通话', 'Car': '汽车',
  'Computers, Devices, Electronics': '数码设备', 'Content-Edit': '内容编辑',
  'Crypto, Company': '加密货币·公司', 'Crypto, Currency': '加密货币·货币',
  'Delivery': '物流配送', 'Design, Tools': '设计工具',
  'Emails, Messages': '邮件消息', 'Essetional': '常用', 'Files': '文件',
  'Grid': '网格布局', 'Location': '位置', 'Money': '金融货币',
  'Notifications': '通知提醒', 'Programing': '编程开发',
  'School, Learning': '学习教育', 'Search': '搜索', 'Security': '安全',
  'Settings': '设置', 'Shop': '商店购物', 'Support, Like, Question': '支持与反馈',
  'Time': '时间日期', 'Type, Paragraph, Character': '文字排版', 'Users': '用户人物',
  'Video, Audio, Image': '音视频图像', 'Weather': '天气', 'Other': '其他'
};

function toKebab(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
}

function extractVariantBody(src, variant) {
  const m = src.match(new RegExp('var ' + variant + ' = function[^{]*\\{[\\s\\S]*?return ([\\s\\S]*?);\\n\\};'));
  return m ? m[1] : null;
}

// Linear（线性）变体：保留 Iconsax 原始 stroke-width(1.5) / linecap / linejoin
function lineJsxToSvgBody(jsx) {
  const paths = [];
  const re = /React\.createElement\("path",\s*\{([\s\S]*?)\}\)/g;
  let m;
  while ((m = re.exec(jsx)) !== null) {
    const seg = m[1];
    const d = (seg.match(/\bd:\s*"([^"]*)"/) || [])[1];
    if (!d) continue;

    const fillVal = (seg.match(/\bfill:\s*"([^"]*)"/) || [])[1];
    const strokeVal = (seg.match(/\bstroke:\s*"([^"]*)"/) || [])[1];
    const sw = (seg.match(/\bstrokeWidth:\s*"([^"]*)"/) || [])[1] || '1.5';
    const lc = (seg.match(/\bstrokeLinecap:\s*"([^"]*)"/) || [])[1] || 'round';
    const lj = (seg.match(/\bstrokeLinejoin:\s*"([^"]*)"/) || [])[1] || 'round';
    const fillRule = (seg.match(/\bfillRule:\s*"([^"]*)"/) || [])[1];
    const clipRule = (seg.match(/\bclipRule:\s*"([^"]*)"/) || [])[1];

    let a = 'd="' + d + '"';
    if (fillRule) a += ' fill-rule="' + fillRule + '"';
    if (clipRule) a += ' clip-rule="' + clipRule + '"';

    // 有明确 fill 的 path（如 Data2 的高亮块）：忠实保留颜色语义
    if (fillVal && fillVal !== 'none') {
      const f = fillVal === 'color' ? 'currentColor' : fillVal;
      a += ' fill="' + f + '"';
      if (strokeVal) a += ' stroke="' + (strokeVal === 'color' ? 'currentColor' : strokeVal) + '" stroke-width="' + sw + '"';
    } else {
      a += ' fill="none" stroke="currentColor" stroke-width="' + sw +
        '" stroke-linecap="' + lc + '" stroke-linejoin="' + lj + '"';
    }
    paths.push('<path ' + a + '/>');
  }
  return paths.join('');
}

// Bold（粗体填充）变体：纯填充，不做任何描边改写
const BOLD_KEEP_ATTRS = {
  opacity: 'opacity',
  fillRule: 'fill-rule',
  clipRule: 'clip-rule',
  strokeWidth: 'stroke-width',
  strokeLinecap: 'stroke-linecap',
  strokeLinejoin: 'stroke-linejoin',
  strokeMiterlimit: 'stroke-miterlimit'
};

function boldJsxToSvgBody(jsx) {
  const paths = [];
  const re = /React\.createElement\("path",\s*\{([\s\S]*?)\}\)/g;
  let m;
  while ((m = re.exec(jsx)) !== null) {
    const seg = m[1];
    const d = (seg.match(/\bd:\s*"([^"]*)"/) || [])[1];
    if (!d) continue;
    const hasFill = /\bfill:\s*"[^"]*"/.test(seg);
    const hasStroke = /\bstroke:\s*"[^"]*"/.test(seg);
    let attrs = 'd="' + d + '"';
    Object.keys(BOLD_KEEP_ATTRS).forEach(function (k) {
      const v = (seg.match(new RegExp('\\b' + k + ':\\s*"([^"]*)"')) || [])[1];
      if (v) attrs += ' ' + BOLD_KEEP_ATTRS[k] + '="' + v + '"';
    });
    if (hasFill) attrs += ' fill="currentColor"';
    else if (hasStroke) attrs += ' fill="none" stroke="currentColor"';
    else attrs += ' fill="currentColor"';
    paths.push('<path ' + attrs + '/>');
  }
  return paths.join('');
}

function run(cmd, cmdArgs, opts) {
  const isWin = process.platform === 'win32';
  const bin = isWin && cmd === 'npm' ? 'npm.cmd' : cmd;
  return execFileSync(bin, cmdArgs, Object.assign({ cwd: ROOT, encoding: 'utf8' }, opts || {}));
}

function packageReady(dir) {
  return fs.existsSync(path.join(dir, 'dist', 'esm')) && fs.existsSync(path.join(dir, 'dist', 'meta-data.json'));
}

function ensurePackage() {
  if (!FRESH && packageReady(PKG_DIR)) {
    console.log('• 复用本地缓存 .cache/iconsax-react');
    return PKG_DIR;
  }
  if (OFFLINE) {
    throw new Error('指定了 --offline，但本地没有可用的 .cache/iconsax-react 缓存。去掉 --offline 后重试即可联网下载。');
  }

  console.log('• 正在用 npm pack 下载 ' + ICONSAX_PKG + '（仅下载到本机 .cache 目录）…');
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.rmSync(PKG_ROOT, { recursive: true, force: true });
  fs.rmSync(PKG_DIR, { recursive: true, force: true });

  const packed = run('npm', ['pack', ICONSAX_PKG, '--pack-destination', CACHE_DIR]);
  const tgzName = packed.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return /\.tgz$/.test(s); }).pop();
  if (!tgzName) throw new Error('npm pack 没有返回 tarball 文件名：\n' + packed);
  const tgzPath = path.join(CACHE_DIR, tgzName);
  if (!fs.existsSync(tgzPath)) throw new Error('找不到下载的压缩包：' + tgzPath);

  fs.mkdirSync(PKG_ROOT, { recursive: true });
  run('tar', ['-xzf', tgzPath, '-C', PKG_ROOT]);
  try { fs.unlinkSync(tgzPath); } catch (e) {}

  if (!packageReady(PKG_DIR)) throw new Error('解压后的图标包结构不符合预期：' + PKG_DIR);
  console.log('• 图标包已就绪：dist/esm + dist/meta-data.json');
  return PKG_DIR;
}

function extractIcons(pkgDir) {
  const esmDir = path.join(pkgDir, 'dist', 'esm');
  const meta = JSON.parse(fs.readFileSync(path.join(pkgDir, 'dist', 'meta-data.json'), 'utf8'));

  const nameToCat = {};
  meta.categories.forEach(function (c) {
    c.icons.forEach(function (icon) { nameToCat[icon] = c.name; });
  });

  const files = fs.readdirSync(esmDir).filter(function (f) {
    return /\.js$/.test(f) && !f.startsWith('_');
  });

  const line = [];
  const bold = [];
  const seen = new Set();
  const failed = [];

  files.forEach(function (file) {
    const iconName = path.basename(file, '.js');
    const src = fs.readFileSync(path.join(esmDir, file), 'utf8');
    const catEn = nameToCat[iconName] || 'Other';
    const kebab = toKebab(iconName);

    // Linear
    const lineJsx = extractVariantBody(src, 'Linear');
    if (lineJsx) {
      const body = lineJsxToSvgBody(lineJsx);
      const id = 'ia-' + kebab;
      if (body && !seen.has(id)) {
        seen.add(id);
        line.push({
          id: id,
          name: iconName,
          original: kebab,
          category: 'Iconsax·' + (CATEGORY_ZH[catEn] || catEn),
          tags: [kebab, iconName.toLowerCase(), catEn.toLowerCase(), 'linear', '线性'],
          style: 'line',
          body: body
        });
      } else {
        failed.push(iconName + ':empty-or-duplicate-linear');
      }
    } else {
      failed.push(iconName + ':no-linear');
    }

    // Bold
    const boldJsx = extractVariantBody(src, 'Bold');
    if (boldJsx) {
      const body = boldJsxToSvgBody(boldJsx);
      const id = 'ib-' + kebab;
      if (body && !seen.has(id)) {
        seen.add(id);
        bold.push({
          id: id,
          name: iconName,
          original: kebab,
          category: 'Iconsax粗·' + (CATEGORY_ZH[catEn] || catEn),
          tags: [kebab, iconName.toLowerCase(), catEn.toLowerCase(), 'bold', '粗体'],
          style: 'fill',
          body: body
        });
      } else {
        failed.push(iconName + ':empty-or-duplicate-bold');
      }
    } else {
      failed.push(iconName + ':no-bold');
    }
  });

  line.sort(function (a, b) { return a.name.localeCompare(b.name); });
  bold.sort(function (a, b) { return a.name.localeCompare(b.name); });

  return { icons: line.concat(bold), failed: failed, lineCount: line.length, boldCount: bold.length };
}

function validate(icons) {
  if (!Array.isArray(icons) || icons.length === 0) {
    throw new Error('icons.json 为空或不是数组。删掉 icons.json 后重新运行 npm run build 可自动生成。');
  }
  const ids = new Set();
  icons.forEach(function (icon, i) {
    if (!icon || typeof icon !== 'object') throw new Error('icons[' + i + '] 不是对象');
    if (!icon.id) throw new Error('icons[' + i + '] 缺少 id');
    if (ids.has(icon.id)) throw new Error('图标 id 重复：' + icon.id);
    ids.add(icon.id);
    if (typeof icon.body !== 'string' || !icon.body.trim()) throw new Error('图标 ' + icon.id + ' 缺少 body');
  });
}

function buildCode(icons) {
  const template = fs.readFileSync(TEMPLATE, 'utf8');
  const marker = '/*__SEED_ICONS__*/[]';
  if (template.indexOf(marker) === -1) {
    throw new Error('src/code.template.js 里找不到占位符 ' + marker);
  }
  const code = template.replace(marker, function () { return JSON.stringify(icons, null, 2); });
  fs.writeFileSync(OUT_CODE, code, 'utf8');
  return code;
}

function main() {
  let icons;
  let lineCount = 0;
  let boldCount = 0;

  if (!FRESH && fs.existsSync(ICONS_JSON)) {
    console.log('• 复用已有 icons.json（如需重新提取请加 --fresh）');
    icons = JSON.parse(fs.readFileSync(ICONS_JSON, 'utf8'));
  } else {
    const pkgDir = ensurePackage();
    const result = extractIcons(pkgDir);
    icons = result.icons;
    lineCount = result.lineCount;
    boldCount = result.boldCount;
    if (result.failed.length) {
      console.log('  跳过 ' + result.failed.length + ' 条（' + result.failed.slice(0, 5).join(', ') + (result.failed.length > 5 ? ' …' : '') + '）');
    }
    validate(icons);
    fs.writeFileSync(ICONS_JSON, JSON.stringify(icons, null, 2), 'utf8');
    console.log('• 已提取图标并写入 icons.json（本地缓存，不会提交到 Git）');
  }

  validate(icons);
  if (!lineCount) {
    lineCount = icons.filter(function (i) { return i.style === 'line'; }).length;
    boldCount = icons.filter(function (i) { return i.style !== 'line'; }).length;
  }

  const code = buildCode(icons);
  const sizeMB = (Buffer.byteLength(code) / 1024 / 1024).toFixed(2);

  console.log('');
  console.log('✔ 图标数据：线性 ' + lineCount + ' 个 + 粗体 ' + boldCount + ' 个 = 共 ' + icons.length + ' 个');
  console.log('✔ 已生成 code.js（' + sizeMB + ' MB）');
  console.log('');
  console.log('下一步：Figma 桌面端 → Plugins → Development → Import plugin from manifest… → 选择本目录的 manifest.json');
}

try {
  main();
} catch (err) {
  console.error('');
  console.error('✖ 构建失败：' + (err && err.message ? err.message : err));
  console.error('  检查网络后重试；若图标包下载失败，也可以手动把 icons.json 放入仓库根目录再运行 npm run build。');
  process.exit(1);
}
