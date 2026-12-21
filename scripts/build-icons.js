#!/usr/bin/env node
'use strict';

/**
 * 构建脚本：在本地准备图标数据，并生成 Figma 插件真正加载的 code.js。
 *
 * 为什么需要它？
 *   本仓库只开源插件框架（界面 + 主线程逻辑），不包含图标素材，仓库体积很小。
 *   运行本脚本后，会：
 *     1) 读取 icons.json（如果不存在，则用 npm pack 下载 @tabler/icons，提取
 *        outline（描边，stroke-width 可调）与 filled（面性）两套图标，写入 icons.json
 *        作为本地缓存；icons.json 与 code.js 已被 .gitignore 忽略，不会被提交）；
 *     2) 把图标数据注入 src/code.template.js 的占位符，在根目录生成 code.js。
 *
 * 图标来源：Tabler Icons（https://tabler.io/icons），MIT License，
 *   包名 @tabler/icons（锁定 3.60.0 版本）。MIT 许可允许随插件一起分发，
 *   因此构建出的插件可以发布到 Figma Community；署名信息见 NOTICE。
 *
 * 用法：
 *   npm run build               # 有 icons.json 就复用，没有就下载图标包并提取
 *   npm run build -- --fresh    # 忽略已有 icons.json，重新下载并提取
 *   npm run build -- --offline  # 不联网：只允许使用已有的 icons.json 或 .cache 缓存
 *
 * 换成自己的图标集：
 *   把 icons.json 换成你自己的数组即可（字段：id / name / original / category / tags /
 *   style / viewBox / body），再运行 npm run build。
 */

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CACHE_DIR = path.join(ROOT, '.cache');
const PKG_ROOT = path.join(CACHE_DIR, 'tabler-icons');
const PKG_DIR = path.join(PKG_ROOT, 'package');
const ICONS_JSON = path.join(ROOT, 'icons.json');
const TEMPLATE = path.join(ROOT, 'src', 'code.template.js');
const OUT_CODE = path.join(ROOT, 'code.js');

// 固定版本，保证不同时间构建出的图标集合一致
// Tabler Icons：MIT 许可，outline 为真正的描边图标（stroke-width 可调），filled 为面性图标
const TABLER_PKG = '@tabler/icons@3.60.0';

const FLAGS = new Set(process.argv.slice(2));
const FRESH = FLAGS.has('--fresh');
const OFFLINE = FLAGS.has('--offline');

// Tabler 官方 categories（41 个）英文 → 中文映射
const CATEGORY_ZH = {
  'Animals': '动物', 'Arrows': '箭头方向', 'Badges': '徽章', 'Brand': '品牌标识',
  'Buildings': '建筑', 'Charts': '图表统计', 'Communication': '通讯消息', 'Computers': '电脑',
  'Currencies': '货币', 'Database': '数据库', 'Design': '设计工具', 'Development': '开发代码',
  'Devices': '设备', 'Document': '文档', 'E-commerce': '电商购物', 'Electrical': '电力',
  'Extensions': '扩展插件', 'Food': '食物餐饮', 'Games': '游戏', 'Gender': '性别',
  'Gestures': '手势', 'Health': '健康医疗', 'Laundry': '洗衣', 'Letters': '字母',
  'Logic': '逻辑', 'Map': '地图出行', 'Math': '数学', 'Media': '媒体影音',
  'Mood': '情绪', 'Nature': '自然', 'Numbers': '数字', 'Photography': '摄影',
  'Shapes': '形状', 'Sport': '运动体育', 'Symbols': '符号', 'System': '系统',
  'Text': '文字排版', 'Vehicles': '交通车辆', 'Version control': '版本控制',
  'Weather': '天气', 'Zodiac': '星座'
};

// 图标名称里的高频英文词 → 中文搜索词（仅用于中文检索，可自行增删）
const TOKEN_ZH = {
  // 方向
  arrow: '箭头', arrows: '箭头', up: '上', down: '下', left: '左', right: '右',
  caret: '箭头', chevron: '箭头', back: '返回', forward: '前进', straight: '直',
  clockwise: '顺时针', rotate: '旋转', shuffle: '随机', repeat: '循环', swap: '交换',
  bend: '弯', elbow: '折角', top: '顶部', bottom: '底部',
  // 人物
  user: '用户', users: '用户', person: '人物', people: '人物', hand: '手', hands: '双手',
  thumbs: '点赞', smiley: '表情', baby: '婴儿', gender: '性别', wheelchair: '轮椅',
  // 建筑与自然
  house: '首页房子', home: '首页', building: '建筑', office: '办公', chair: '椅子',
  door: '门', window: '窗口', lamp: '灯', lightbulb: '灯泡灵感', tree: '树', plant: '植物',
  flower: '花', sun: '太阳', moon: '月亮', cloud: '云', drop: '水滴', teardrop: '水滴',
  fire: '火', rainbow: '彩虹', horizon: '地平线', snowflake: '雪花',
  // 文件与编辑
  file: '文件', folder: '文件夹', note: '笔记', notes: '笔记', article: '文章',
  newspaper: '报纸新闻', book: '书', books: '书', bookmark: '书签', bookmarks: '书签',
  copy: '复制', clipboard: '剪贴板', pencil: '铅笔编辑', pen: '钢笔', brush: '画笔',
  paint: '绘画', palette: '调色板', eyedropper: '吸管取色', ruler: '尺子', scissors: '剪刀',
  text: '文字', line: '线条', lines: '线条', list: '列表', rows: '行', columns: '分栏',
  table: '表格', grid: '网格', number: '数字', letter: '字母', hash: '井号',
  underline: '下划线', highlighter: '高亮', selection: '选区选择',
  cursor: '光标', click: '点击', scribble: '涂鸦', vector: '矢量',
  // 通讯
  chat: '聊天消息', chats: '聊天消息', envelope: '信封邮件', mail: '邮件', phone: '电话',
  call: '通话', bell: '铃铛通知', megaphone: '喇叭公告', microphone: '麦克风',
  speaker: '扬声器声音', headphones: '耳机', share: '分享', link: '链接',
  // 媒体
  video: '视频', film: '影片', image: '图片', images: '图片', camera: '相机',
  picture: '图片', music: '音乐', play: '播放', pause: '暂停', stop: '停止',
  record: '录制', rewind: '快退', skip: '跳过', subtitles: '字幕', television: '电视',
  radio: '收音机', podcasts: '播客', waveform: '波形', wave: '波形',
  // 设备与技术
  device: '设备', devices: '设备', mobile: '手机', tablet: '平板', desktop: '电脑桌面',
  monitor: '显示器', screen: '屏幕', laptop: '笔记本电脑', mouse: '鼠标', keyboard: '键盘',
  printer: '打印机', webcam: '摄像头', battery: '电池', charging: '充电', wifi: '无线网络',
  bluetooth: '蓝牙', signal: '信号', cell: '信号', code: '代码', terminal: '终端',
  git: 'Git', gitlab: 'GitLab', github: 'GitHub', google: '谷歌', apple: '苹果',
  microsoft: '微软', network: '网络', globe: '地球全球', cpu: '处理器', bug: '漏洞',
  brackets: '括号', database: '数据库', server: '服务器', tower: '信号塔',
  // 时间
  clock: '时钟时间', calendar: '日历日期', hourglass: '沙漏', timer: '计时器',
  alarm: '闹钟', sunrise: '日出', sunset: '日落',
  // 金融与商业
  currency: '货币', money: '钱货币', coin: '硬币', coins: '硬币', dollar: '美元',
  percent: '百分比', chart: '图表', trend: '趋势', receipt: '收据小票',
  shopping: '购物', cart: '购物车', bag: '包购物袋', basket: '篮子', tag: '标签',
  storefront: '商店', briefcase: '公文包', suitcase: '行李箱', bank: '银行',
  // 状态与符号
  check: '对勾勾选', checks: '对勾', x: '关闭叉', plus: '加号添加', minus: '减号移除',
  warning: '警告', question: '问题帮助', info: '信息', prohibit: '禁止', lock: '锁',
  unlock: '解锁', key: '钥匙', shield: '盾牌安全', eye: '眼睛查看', eyes: '眼睛',
  star: '星星收藏', heart: '爱心喜欢', flag: '旗帜', seal: '印章认证', medal: '奖牌',
  crown: '皇冠', gear: '设置齿轮', sliders: '滑块调节', faders: '滑块调节',
  funnel: '筛选漏斗', magnifying: '放大镜搜索', trash: '垃圾桶删除', spinner: '加载',
  toggle: '开关', power: '电源', download: '下载', upload: '上传',
  // 地点与交通
  map: '地图', pin: '定位图钉', gps: '定位', compass: '指南针', airplane: '飞机',
  plane: '飞机', car: '汽车', bus: '公交', train: '火车', truck: '卡车', bicycle: '自行车',
  moped: '电动车', rocket: '火箭', anchor: '锚点', traffic: '交通', escalator: '扶梯',
  // 其他常见
  simple: '简约', logo: '标志', circle: '圆形', circles: '圆形', square: '方形',
  squares: '方形', rectangle: '矩形', triangle: '三角形', diamond: '钻石', cube: '立方体',
  stack: '堆叠', box: '盒子', package: '包裹', archive: '归档', tray: '托盘',
  glass: '杯子', coffee: '咖啡', bowl: '碗', fork: '叉子', knife: '刀', egg: '蛋',
  orange: '橙子', fish: '鱼', beer: '啤酒', bottle: '瓶子', shirt: '衬衫',
  sneaker: '运动鞋', hat: '帽子', glasses: '眼镜', umbrella: '雨伞', magnet: '磁铁',
  ladder: '梯子', wrench: '扳手工具', hammer: '锤子', plug: '插头', pipe: '管道',
  thermometer: '温度计', fingerprint: '指纹', scan: '扫描', ticket: '票', gift: '礼物',
  balloon: '气球', trophy: '奖杯', dice: '骰子', game: '游戏', controller: '手柄',
  ball: '球', football: '足球', basketball: '篮球', baseball: '棒球', first: '第一',
  aid: '急救', pill: '药片', one: '一', two: '二', three: '三', four: '四',
  five: '五', six: '六', seven: '七', eight: '八', nine: '九', zero: '零',
  half: '半', double: '双', full: '满', empty: '空', open: '打开', closed: '关闭',
  dashed: '虚线', placeholder: '占位'
};

function run(cmd, cmdArgs, opts) {
  const isWin = process.platform === 'win32';
  const bin = isWin && cmd === 'npm' ? 'npm.cmd' : cmd;
  return execFileSync(bin, cmdArgs, Object.assign({ cwd: ROOT, encoding: 'utf8' }, opts || {}));
}

function packageReady(dir) {
  return fs.existsSync(path.join(dir, 'icons.json')) &&
    fs.existsSync(path.join(dir, 'icons', 'outline')) &&
    fs.existsSync(path.join(dir, 'icons', 'filled')) &&
    fs.existsSync(path.join(dir, 'LICENSE'));
}

function ensurePackage() {
  if (!FRESH && packageReady(PKG_DIR)) {
    console.log('• 复用本地缓存 .cache/tabler-icons');
    return PKG_DIR;
  }
  if (OFFLINE) {
    throw new Error('指定了 --offline，但本地没有可用的 .cache/tabler-icons 缓存。去掉 --offline 后重试即可联网下载。');
  }

  console.log('• 正在用 npm pack 下载 ' + TABLER_PKG + '（仅下载到本机 .cache 目录）…');
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.rmSync(PKG_ROOT, { recursive: true, force: true });
  fs.rmSync(PKG_DIR, { recursive: true, force: true });

  const packed = run('npm', ['pack', TABLER_PKG, '--pack-destination', CACHE_DIR]);
  const tgzName = packed.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(function (s) { return /\.tgz$/.test(s); }).pop();
  if (!tgzName) throw new Error('npm pack 没有返回 tarball 文件名：\n' + packed);
  const tgzPath = path.join(CACHE_DIR, tgzName);
  if (!fs.existsSync(tgzPath)) throw new Error('找不到下载的压缩包：' + tgzPath);

  fs.mkdirSync(PKG_ROOT, { recursive: true });
  run('tar', ['-xzf', tgzPath, '-C', PKG_ROOT]);
  try { fs.unlinkSync(tgzPath); } catch (e) {}

  if (!packageReady(PKG_DIR)) throw new Error('解压后的图标包结构不符合预期：' + PKG_DIR);
  console.log('• 图标包已就绪：icons/outline + icons/filled + icons.json');
  return PKG_DIR;
}

// Tabler 的 SVG：根 <svg> 上带 fill/stroke/stroke-width 等表现属性，path 继承它们。
// 把根上的表现属性（除尺寸/class/命名空间外）下推到每个 path，使插件能统一改色与改线宽。
// 跳过第一个仅用于撑开 viewBox 的占位 path（d="M0 0h24v24H0z"）。
function svgToParts(svg) {
  const vb = (svg.match(/viewBox="([^"]+)"/) || [])[1] || '0 0 24 24';
  let inner = (svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/) || [])[1] || '';
  // 去掉占位 path
  inner = inner.replace(/<path[^>]*\bd="M0 0h24v24H0z"[^>]*\/>/gi, '');
  // 从根标签提取表现属性
  const openTag = (svg.match(/<svg[^>]*>/) || [])[0] || '';
  const keep = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'];
  const attrs = [];
  keep.forEach(function (k) {
    const m = openTag.match(new RegExp('\\b' + k + '\\s*=\\s*"([^"]*)"'));
    if (m) attrs.push(k + '="' + m[1] + '"');
  });
  const attrStr = attrs.length ? ' ' + attrs.join(' ') : '';
  // 给每个没有自己 fill/stroke 的 path 补上根属性，颜色统一用 currentColor
  let body = inner.trim();
  body = body.replace(/currentColor/g, 'currentColor'); // 保留占位，交给插件替换
  body = body.replace(/<path(?![^>]*\bfill=)(?![^>]*\bstroke=)/g, '<path' + attrStr);
  return { viewBox: vb, body: body };
}

// 名称逐词翻译成中文搜索词（仅用于检索，不改显示名）
function zhSearchTerms(name) {
  const tokens = name.split('-');
  const words = [];
  let allKnown = true;
  tokens.forEach(function (t) {
    const z = TOKEN_ZH[t];
    if (z) {
      if (words.indexOf(z) === -1) words.push(z);
    } else {
      allKnown = false;
    }
  });
  const phrase = allKnown ? tokens.map(function (t) { return TOKEN_ZH[t]; }).join('') : '';
  return { words: words, phrase: phrase };
}

function buildTags(name, entry, styleWords, catZh) {
  const zh = zhSearchTerms(name);
  const catEn = String(entry.category || '').toLowerCase();
  const raw = [name, name.replace(/-/g, '')].concat(styleWords);
  if (zh.phrase) raw.push(zh.phrase);
  raw.push(catZh, catEn);
  zh.words.forEach(function (w) { raw.push(w); });
  (entry.tags || []).forEach(function (t) {
    if (t && !/^\*.*\*$/.test(t)) raw.push(String(t).toLowerCase());
  });
  const seen = new Set();
  const out = [];
  raw.forEach(function (t) {
    const v = String(t).trim().toLowerCase();
    if (v && !seen.has(v)) { seen.add(v); out.push(v); }
  });
  return out.slice(0, 24);
}

function extractIcons(pkgDir) {
  const catalog = JSON.parse(fs.readFileSync(path.join(pkgDir, 'icons.json'), 'utf8'));
  const outlineDir = path.join(pkgDir, 'icons', 'outline');
  const filledDir = path.join(pkgDir, 'icons', 'filled');
  const names = Object.keys(catalog);
  if (!names.length) throw new Error('无法读取 Tabler 图标目录（icons.json）');

  const line = [];
  const bold = [];
  const failed = [];

  names.forEach(function (name) {
    const entry = catalog[name] || {};
    const catEn = entry.category || '';
    const catZh = CATEGORY_ZH[catEn] || '其他';
    const tagEntry = { category: catEn, tags: entry.tags || [] };

    // outline：真正的描边图标，stroke-width 可调
    if (entry.styles && entry.styles.outline) {
      const file = path.join(outlineDir, name + '.svg');
      if (fs.existsSync(file)) {
        const parts = svgToParts(fs.readFileSync(file, 'utf8'));
        if (parts.body) {
          line.push({
            id: 'tb-o-' + name,
            name: name,
            original: name,
            category: catZh,
            tags: buildTags(name, tagEntry, ['outline', 'line', 'stroke', '描边', '线性', '可调线宽'], catZh),
            style: 'line',
            viewBox: parts.viewBox,
            body: parts.body
          });
        } else failed.push(name + ':empty-outline');
      } else failed.push(name + ':no-outline');
    }

    // filled：面性实心图标
    if (entry.styles && entry.styles.filled) {
      const file = path.join(filledDir, name + '.svg');
      if (fs.existsSync(file)) {
        const parts = svgToParts(fs.readFileSync(file, 'utf8'));
        if (parts.body) {
          bold.push({
            id: 'tb-f-' + name,
            name: name,
            original: name,
            category: catZh,
            tags: buildTags(name, tagEntry, ['filled', 'solid', '面性', '实心', '填充'], catZh),
            style: 'bold',
            viewBox: parts.viewBox,
            body: parts.body
          });
        } else failed.push(name + ':empty-filled');
      } else failed.push(name + ':no-filled');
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
  // 图标数据用紧凑 JSON 写入，避免 code.js 因缩进膨胀
  const code = template.replace(marker, function () { return JSON.stringify(icons); });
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
  console.log('✔ 图标来源：Tabler Icons（MIT License）');
  console.log('✔ 图标数据：描边 ' + lineCount + ' 个 + 面性 ' + boldCount + ' 个 = 共 ' + icons.length + ' 个');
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
