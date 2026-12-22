import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { atomicWriteJson as safeAtomicWriteJson } from "./fs-safe.mjs";

/**
 * Exact category taxonomy & ordering matching `dsh-skill-groups`.
 */
export const SKILL_CATEGORIES = [
  { key: "ppt", label: "PPT 制作", icon: "📊" },
  { key: "ppt-animation", label: "PPT 动画", icon: "🎬" },
  { key: "word-pdf", label: "Word / PDF", icon: "📄" },
  { key: "excel-data", label: "Excel / 数据", icon: "📈" },
  { key: "media", label: "图像设计", icon: "🎨" },
  { key: "motion", label: "视频与动效", icon: "🎞️" },
  { key: "dev", label: "编程开发", icon: "⚙️" },
  { key: "automation", label: "自动化", icon: "🤖" },
  { key: "research", label: "研究搜索", icon: "🔎" },
  { key: "memory", label: "记忆与知识", icon: "🧠" },
  { key: "other", label: "其他", icon: "📦" },
];

export const CATEGORY_INDEX = new Map(SKILL_CATEGORIES.map((c, idx) => [c.key, idx]));
export const CATEGORY_BY_KEY = new Map(SKILL_CATEGORIES.map((c) => [c.key, c]));

/**
 * Complete merged curated Chinese metadata (DSH curated.js v1 + Antigravity curated.mjs v4).
 * User overrides in overrides.json always take precedence over this catalog.
 */
export const CURATED_SKILLS = {
  "ai-teardown": {
    zh: "「AI 拆机课」系列课工作室：一个主题产出一整套由浅入深的中文讲解视频系列、互动网页与课程总页",
    category: "motion",
    capabilities: [
      "输入一个主题（AI 产品、开源项目/书、人物历史、软件教程），规划完整系列课大纲与逐节旁白",
      "支持 scenes.json 画面编排（Notion 极简手绘引擎 / 马卡龙模板引擎，IconPark 图标、X6 流程图、像素小人、终端录屏）",
      "支持 film.js 代码成片（cine 引擎：Three.js、粒子、着色器、真片段叠加、曲库配乐）",
      "Hyperframes / 无头 GPU 逐帧 1080p 渲染，同时产出同源互动版网页与课程总页",
    ],
    fits: [
      "做体系化系列课、教学视频、开源项目/书籍拆解课、导学视频",
      "需要先整理体系化知识原理大纲、再做视频或互动课件的场景",
    ],
    notFits: [
      "单条 1–3 分钟抖音风短视频（用 vibe-knowledge）",
      "10–30 秒无旁白卡点快剪宣传片（用 kinetic-cut-video）",
    ],
    diff: "和 vibe-knowledge 的区别：ai-teardown 面向「多节体系化系列课 + 大纲 + 互动课件」，vibe-knowledge 面向「单条知识点爆款短片 + 44 套视觉风格选择」。和 animation-html 的区别：animation-html 只产出单个分步讲解 HTML 网页，不渲染配音视频。",
    example: "/ai-teardown 把《MCP 协议原理与实战》做成一套 6 节的拆机课大纲与第 1 节脚本",
    reviewed: "2026-11-22",
  },
  "vibe-knowledge": {
    zh: "「Vibe知识大赏」精品知识短片：6 种爆款脚本母版 × 8 大家族 44 套视觉风格，产出带配音的 1080p60 知识视频",
    category: "motion",
    capabilities: [
      "内置 6 种脚本母版（猜谜概念片、两难选择片、痛点原理片、一条主线片、闯关片、六面轮转片）",
      "内置 8 个家族 44 套视觉风格库（东方、暗场概念、明亮流行、印刷与纸、图解与设计、剪辑与纪实、电影感、游戏）",
      "基础档 0 积分（Opus 手写 SVG 分层插画 + 粒子 + know.js 组件 + 默认 BGM + 代码音效）与 Renoise 增强档",
      "复用 cine 引擎逐帧 1080p60 渲染 + OCR 回读质检 + 发布包（标题、封面、简介）",
    ],
    fits: [
      "45 秒～5 分钟的单期知识科普短片（抖音知识区风格）",
      "想要明确挑选视觉风格和叙事母版的单知识点视频",
    ],
    notFits: [
      "多节课的体系化课程与课程总页（用 ai-teardown）",
      "纯交互式网页演示（用 animation-html）",
    ],
    diff: "和 ai-teardown 的区别：本技能专注「单期知识点短片 + 丰富视觉风格库选择」；ai-teardown 专注「多节系列课体系化大纲与课件」。和 code-animation-studio 的区别：本技能是旁白驱动的知识短片流水线，后者是通用代码动画/MV 引擎。",
    example: "/vibe-knowledge 做一期「本福特定律」的知识短片，推荐 3 套适合的视觉风格",
    reviewed: "2026-11-22",
  },
  "animated-native-pptx": {
    zh: "从零生成整套带原生动画的可编辑 PPT：版式、配色、图标、配乐按内容重做",
    category: "ppt-animation",
    capabilities: [
      "用 Playwright 渲染背景与图标，再用 python-pptx 在 1920×1080 网格上摆版",
      "向每页注入原生 <p:transition> 与 <p:timing>，进入页面自动播放动画",
      "按内容定主题、版式与配乐，可嵌入背景音乐",
      "按批注修改既有稿件的版式与动效",
    ],
    fits: [
      "要做汇报、课件、答辩或产品介绍，且希望成品自带动效",
      "需要文字、卡片、图标仍可编辑，而不是视频或图片拼贴",
    ],
    notFits: [
      "只给一份现成 PPT 追加动画 —— 用 pptx-motion-lite",
      "逐帧渲染的视频成片；复杂 Morph 或自定义运动路径",
    ],
    diff: "和 pptx-motion-lite 的分工：本技能连版式、配色、素材一起从零生成；后者只给已有 PPT 改动画时间轴不碰版面。",
    example: "/animated-native-pptx 做一份 8 页的季度复盘，深蓝配色，页间淡入",
    reviewed: "2026-11-18",
  },
  ppt: {
    zh: "手动别名：/ppt → animated-native-pptx（从零做动画 PPT）",
    category: "ppt",
    capabilities: ["等价于 /animated-native-pptx；别名只负责加载真身"],
    fits: ["记不住长名、想快速从零做一份带动画的 PPT"],
    notFits: ["不是独立功能，不能给出现成 PPT 加动画"],
    diff: "与 animated-native-pptx 完全相同，只是入口别名；给现成 PPT 加动画请用 ppt-motion。",
    example: "/ppt 做一份 6 页的产品介绍，浅色极简",
    reviewed: "2026-11-18",
  },
  "pptx-motion-lite": {
    zh: "给已有 .pptx 注入转场与入场动画：按内容分组点击，不改版面，输出仍可编辑",
    category: "ppt-animation",
    capabilities: [
      "用 Python 标准库后处理 OOXML，写入 <p:transition> 与 <p:timing>",
      "转场：cut / fade / push / wipe / split / cover / dissolve 等",
      "入场：appear / fade / wipe / fly / zoom，支持 grouped-clicks、after-previous 等触发",
      "默认跳过页眉、页脚、页码、logo 等静态装饰",
    ],
    fits: [
      "已有静态 deck，需要 presenter 点击推进的演示节奏",
      "只想加动效、保留原版式与全部可编辑内容",
    ],
    notFits: [
      "从零设计版面或重做视觉 —— 用 animated-native-pptx",
      "Morph 转场、复杂运动路径、逐帧视频",
    ],
    diff: "和 animated-native-pptx 相反：本技能假定版面已经存在，只写动画时间轴。",
    example: "/pptx-motion-lite 给 deck.pptx 加分组点击的淡入，保留原稿",
    reviewed: "2026-11-18",
  },
  "ppt-motion": {
    zh: "手动别名：/ppt-motion → pptx-motion-lite（给现成 PPT 加原生动画）",
    category: "ppt-animation",
    capabilities: ["等价于 /pptx-motion-lite；别名只负责加载真身"],
    fits: ["已有一份 .pptx，只想补动画但懒得记长名"],
    notFits: ["不是独立功能；从零做 PPT 请用 /ppt"],
    diff: "与 pptx-motion-lite 完全相同，只是入口别名；与 /ppt（animated-native-pptx）的区别是它不改版面。",
    example: "/ppt-motion 给 deck.pptx 的要点加逐条淡入",
    reviewed: "2026-11-18",
  },
  "office-pptx": {
    zh: "创建、读取、编辑、校验 .pptx 的文字、表格、图片和原生图表；只管文件，不做动画",
    category: "ppt",
    capabilities: [
      "用 python-pptx 检查与修改现有 slides、文本 run、图片、表格与图表",
      "新建可编辑 deck，显式设置尺寸、字号与图表数据",
      "重开文件校验页数、内容、格式与图表数据是否保留",
    ],
    fits: ["改现成 PPT 的标题、图表数据或增删页", "生成结构化的可编辑 deck，不要求视觉设计"],
    notFits: [
      "入场动画、转场与点击节奏 —— 用 pptx-motion-lite",
      "版式渲染与视觉检查 —— 用 office-render",
      "重建 slide 时保留 SmartArt 等扩展内容（可能丢失）",
    ],
    diff: "和 animated-native-pptx 的区别：它只做文件结构，不设计视觉与动效。和 pptx-motion-lite 的区别：它不写 timing。和 office-render 的区别：它不渲染。",
    example: "/office-pptx 把第 3 页标题改成“Q4 复盘”，保留原有图表",
    reviewed: "2026-11-18",
  },
  "office-docx": {
    zh: "创建、读取、编辑、校验 .docx 的段落、表格、样式和东亚洲字体；不做分页渲染",
    category: "word-pdf",
    capabilities: [
      "用 python-docx 定位文本/run 并保留混合格式",
      "段落样式、表格（含合并单元格）、CJK eastAsia 字体设置",
      "重开文件校验内容、格式与未改动部分",
    ],
    fits: ["生成或修改 Word 报告、说明文档、合同", "需要保留原文档样式的小范围编辑"],
    notFits: [
      "分页、渲染与版式检查 —— 用 office-render",
      "把普通替换伪装成 tracked changes；复杂 OOXML 特性的完整保真",
    ],
    diff: "和 office-render 的区别：docx 只改包内容，render 才出图看版式。和 office-export-pdf 的区别：后者只负责转 PDF。",
    example: "/office-docx 生成一份两页项目说明，含一张 3×4 表格",
    reviewed: "2026-11-18",
  },
  "office-xlsx": {
    zh: "读取、创建、修改 .xlsx 的数据、公式与格式，并用 pandas 做表内分析",
    category: "excel-data",
    capabilities: [
      "用 openpyxl / pandas 读写工作簿、单元格、公式与样式",
      "创建图表与数据表，保留原生公式",
      "重开校验数据、公式与格式",
    ],
    fits: ["整理或生成 Excel 报表", "在表内做统计、清洗与图表"],
    notFits: ["需要重算公式缓存并核对结果 —— 用 office-recalculate", "复杂 Excel 模型的完整兼容性保证"],
    diff: "和 office-recalculate 的区别：本技能改文件，后者只重算并核对结果。和 office-render 的区别：不负责视觉渲染。",
    example: "/office-xlsx 把 sales.xlsx 按月份汇总并加一张柱状图",
    reviewed: "2026-11-18",
  },
  "office-recalculate": {
    zh: "用 LibreOffice Kit 重算 Excel 公式缓存，并核对计算后的值",
    category: "excel-data",
    capabilities: ["触发公式重算", "读取并比对计算值", "在交付前确认公式结果不是过期缓存"],
    fits: ["公式结果需要刷新后交付", "核对计算值与预期是否一致"],
    notFits: ["编辑数据或设计报表 —— 用 office-xlsx", "渲染版式 —— 用 office-render"],
    diff: "只解决“公式缓存过期”，不创建也不修改内容；与 office-xlsx 是前后衔接关系。",
    example: "/office-recalculate 重算 report.xlsx 并告诉我哪些值变了",
    reviewed: "2026-11-18",
  },
  "office-render": {
    zh: "把已保存的 Office 文档渲染成图片，检查版式、间距与文字溢出",
    category: "other",
    capabilities: ["用 LibreOffice Kit 转 PDF/图片", "逐页看排版与对比度", "定位空白页、溢出与错位"],
    fits: ["交付前的视觉验收", "调整间距、字号、对齐后确认效果"],
    notFits: ["修改文档内容", "需要像素级设计还原或前端渲染"],
    diff: "和 office-docx/pptx/xlsx 的区别：它只读不写；和 office-export-pdf 的区别：它为了看，不为交付 PDF。",
    example: "/office-render 把 report.docx 渲染成图，检查第 2 页表格有没有溢出",
    reviewed: "2026-11-18",
  },
  "office-export-pdf": {
    zh: "把 Office 文档导出为 PDF（LibreOffice Kit），用于交付或打印",
    category: "word-pdf",
    capabilities: ["docx/pptx/xlsx 转 PDF", "保留分页与基本版式", "产出可交付文件"],
    fits: ["需要 PDF 版本用于打印、归档或发送", "不想让接收方装 Office"],
    notFits: ["版式检查与修改 —— 用 office-render", "复杂字体/宏/动画的完全保真"],
    diff: "和 office-render 的区别：它是导出，不负责审阅；和 office-docx 的区别：它不改源文件。",
    example: "/office-export-pdf 把 report.docx 导出成 PDF",
    reviewed: "2026-11-18",
  },
  office: {
    zh: "办公文档总入口：按任务分派到 Word / PPT / Excel / 渲染 / PDF 导出",
    category: "other",
    capabilities: ["判断该用哪个 office-* 子技能", "把请求路由到具体工作流"],
    fits: ["不确定该用哪个办公技能时先加载它", "跨 Word/PPT/Excel 的复合任务"],
    notFits: ["它本身不产出文件；需要具体子技能执行"],
    diff: "它是路由器，不执行具体编辑；和 office-docx/pptx/xlsx 是入口与实现的关系。",
    example: "/office 我要改一份 PPT 的图表并导成 PDF",
    reviewed: "2026-11-18",
  },
  "kinetic-cut-video": {
    zh: "卡点快剪视频：每秒一镜、硬切冲击、运动模糊与合成配乐，输出 1080p60 MP4",
    category: "motion",
    capabilities: [
      "Canvas 画面作为时间的纯函数，Playwright 逐帧渲染 + ffmpeg 编码",
      "硬切、闪白、镜头推进、运动模糊、辉光与色散",
      "numpy 合成配乐，切点与鼓点对齐",
      "并行渲染、断点续渲与成片质检报告",
    ],
    fits: ["片头、开场、产品/活动宣传、数据亮点、年会暖场", "10–30 秒的高冲击短片"],
    notFits: ["长片叙事、访谈或实拍素材剪辑", "需要逐帧手绘或复杂 3D 场景"],
    diff: "和 code-animation-studio 的区别：本技能专注“卡点快剪”节奏；后者覆盖更广的代码动画/3D/MV 与多引擎。和 animation-html 的区别：一个出 MP4，一个出可交互网页。",
    example: "/kinetic-cut-video 做 20 秒的咖啡馆快剪，暖色调，配乐 100 BPM",
    reviewed: "2026-11-18",
  },
  video: {
    zh: "手动别名：/video → kinetic-cut-video（卡点快剪视频）",
    category: "motion",
    capabilities: ["等价于 /kinetic-cut-video；别名只负责加载真身"],
    fits: ["想快速做 10–30 秒高冲击短片"],
    notFits: ["不是独立功能；长片或实拍剪辑不在能力内"],
    diff: "与 kinetic-cut-video 完全相同，只是入口别名。",
    example: "/video 做 20 秒的咖啡馆快剪",
    reviewed: "2026-11-18",
  },
  "code-animation-studio": {
    zh: "代码动画工作室：Canvas/p5/Three/Manim 等确定性渲染，支持配乐、TTS 与歌词卡点",
    category: "motion",
    capabilities: [
      "确定性 frame(t) 动画，多引擎：Canvas 2D、p5.js、SVG/HTML/CSS、Three.js、WebGL、Remotion、Manim",
      "多 worker 无头浏览器逐帧渲染并编码 H.264",
      "程序化配乐、TTS 旁白、.krc/.lrc 歌词卡点",
      "像素级质检与可复现渲染",
    ],
    fits: ["代码驱动的动效片、3D 场景、讲解片、音乐视频", "需要精确到帧、可重复渲染的项目"],
    notFits: ["纯实拍剪辑与复杂后期合成", "需要人工逐帧绘制的传统动画"],
    diff: "和 kinetic-cut-video 的区别：覆盖面更广、引擎更多，不限于卡点快剪。和 animation-html 的区别：输出视频而非网页。",
    example: "/code-animation-studio 用 p5.js 做 30 秒的歌词卡点 MV",
    reviewed: "2026-11-18",
  },
  studio: {
    zh: "手动别名：/studio → code-animation-studio（代码动画 / 3D / MV）",
    category: "motion",
    capabilities: ["等价于 /code-animation-studio；别名只负责加载真身"],
    fits: ["需要代码动画、3D 或音乐视频但记不住长名"],
    notFits: ["不是独立功能"],
    diff: "与 code-animation-studio 完全相同，只是入口别名。",
    example: "/studio 做一段 20 秒的 3D 产品开场",
    reviewed: "2026-11-18",
  },
  "animation-html": {
    zh: "单文件分步讲解网页：步骤条、SVG 舞台、逐段旁白与放映/编辑模式",
    category: "motion",
    capabilities: [
      "生成单文件 HTML，按时间轴逐步展示",
      "步骤条、旁白、细节与出处、参考表",
      "空格暂停、方向键跳步、F 全屏、翻页笔",
      "网页内像 PPT 一样直接编辑并可写回文件",
    ],
    fits: ["把技术流程、实验、架构或对比讲清楚", "需要可交互、可全屏演示的讲解页"],
    notFits: ["多页站点或后端应用", "导出 MP4；需要视频请用 kinetic-cut-video / code-animation-studio"],
    diff: "和视频技能的区别：产物是可播放的交互式单文件网页，读者能暂停、跳步、编辑。和 pptx 系列的区别：不需要 Office。",
    example: "/animation-html 用动画解释 TCP 三次握手",
    reviewed: "2026-11-18",
  },
  explainer: {
    zh: "手动别名：/explainer → animation-html（分步讲解动画网页）",
    category: "motion",
    capabilities: ["等价于 /animation-html；别名只负责加载真身"],
    fits: ["想快速生成一个可交互的分步讲解页"],
    notFits: ["不是独立功能；视频或 PPT 不在能力内"],
    diff: "与 animation-html 完全相同，只是入口别名。",
    example: "/explainer 解释一下 RAG 的检索流程",
    reviewed: "2026-11-18",
  },
  generative_ui: {
    zh: "在对话或文档中生成交互式 HTML 可视化小组件、图表、控制面板与教学演示",
    category: "media",
    capabilities: [
      "在 Antigravity 对话内直接渲染交互式图表、可视化控件与动态演示",
      "支持自适应明暗主题、内联交互控件与实时数据展示",
    ],
    fits: ["需要在聊天窗口直接展示交互式图表或可视化解释", "小型前端原型预览"],
    notFits: ["带完整时间轴播放器和翻页笔的单文件课程网页（用 animation-html）", "导出 MP4 视频（用 code-animation-studio）"],
    diff: "和 animation-html 的区别：generative_ui 是 Antigravity 内置的轻量对话内嵌 UI 组件；animation-html 是带完整时间轴播放器、旁白字幕和编辑模式的独立单文件动画网页。",
    example: "/generative_ui 做一个可拖动参数的 PID 控制器响应曲线交互演示",
    reviewed: "2026-11-22",
  },
  "app-ui-mockups": {
    category: "motion",
  },
  "video-shotcraft": {
    category: "motion",
  },
  "video-style": {
    category: "motion",
  },
};

export const CURATED_CATEGORIES = Object.fromEntries(
  Object.entries(CURATED_SKILLS)
    .filter(([, v]) => v.category)
    .map(([k, v]) => [k, v.category]),
);

const AUTO_RULES = [
  { key: "memory", re: /(memory|记忆|知识库|knowledge base|长时记忆)/iu },
  { key: "ppt-animation", re: /(pptx?\s*motion|powerpoint motion|幻灯片动画|ppt\s*动画|给.{0,12}ppt.{0,12}动画)/iu },
  { key: "ppt", re: /(pptx|powerpoint|幻灯片|演示文稿|slide deck)/iu },
  { key: "word-pdf", re: /(docx|word 文档|word document|pdf|文档转换)/iu },
  { key: "excel-data", re: /(xlsx|excel|spreadsheet|工作簿|公式重算)/iu },
  { key: "media", re: /(image|photo|illustration|海报|图像|视觉设计|ui\/ux|generative_ui)/iu },
  { key: "motion", re: /(video|motion|animation|视频|动效|动画|mv|拆机课|知识大赏)/iu },
  { key: "research", re: /(research|paper|thesis|文献|论文|检索|survey)/iu },
  { key: "automation", re: /(automat|workflow|批处理|定时任务|自动化)/iu },
  { key: "dev", re: /(plugin|skill|debug|git|code review|sandbox|开发|调试|编程|easyeda|pcb|eda|mcp|customization)/iu },
];

export function autoClassifySkill(name, description = "") {
  const hay = `${name || ""} ${description || ""}`;
  for (const rule of AUTO_RULES) {
    if (rule.re.test(hay)) return rule.key;
  }
  return "other";
}

export function resolveAutoCategory(name, description = "") {
  const curated = CURATED_CATEGORIES[name];
  if (curated && CATEGORY_INDEX.has(curated)) return curated;
  return autoClassifySkill(name, description);
}

export function resolveSkillCategory(name, description, overrides = {}) {
  const manual = overrides?.categories?.[name];
  if (typeof manual === "string" && CATEGORY_INDEX.has(manual)) return manual;
  return resolveAutoCategory(name, description);
}

// ---- SKILL.md Parser & Automatic Excerpt Extractor (exact dsh-skill-groups parity) ----

function splitFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/u.exec(String(raw || ""));
  if (!match) return { front: "", body: String(raw || "") };
  return { front: match[1], body: String(raw || "").slice(match[0].length) };
}

function frontmatterValue(front, key) {
  const lines = front.split(/\r?\n/u);
  const re = new RegExp(`^${key}:\\s*(.*)$`, "u");
  for (let i = 0; i < lines.length; i += 1) {
    const m = re.exec(lines[i]);
    if (!m) continue;
    let value = m[1].trim();
    if (/^[|>][+-]?$/u.test(value)) {
      const parts = [];
      for (let j = i + 1; j < lines.length; j += 1) {
        if (lines[j].trim() === "") {
          parts.push("");
          continue;
        }
        if (!/^\s/u.test(lines[j])) break;
        parts.push(lines[j].trim());
      }
      return parts.join(" ").replace(/\s+/gu, " ").trim();
    }
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    return value;
  }
  return "";
}

function hasChinese(text) {
  return /[\u4e00-\u9fff]/u.test(String(text || ""));
}

export function chineseLine(text, limit = 88) {
  const cleaned = String(text || "").replace(/\s+/gu, " ").trim();
  if (!cleaned) return "";
  const sentences = cleaned.split(/(?<=[。！？；.!?])\s*/u);
  let out = "";
  for (const sentence of sentences) {
    if (!hasChinese(sentence)) continue;
    if (out === "") out = sentence;
    else if ((out + sentence).length <= limit) out += sentence;
    else break;
    if (out.length >= limit * 0.6) break;
  }
  if (!out) return "";
  return out.length > limit ? `${out.slice(0, limit - 1)}…` : out;
}

export function shortExcerpt(text, limit = 88) {
  const cleaned = String(text || "").replace(/\s+/gu, " ").trim();
  if (!cleaned) return "";
  const zh = chineseLine(cleaned, limit);
  if (zh) return zh;
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/u)[0] || cleaned;
  return firstSentence.length > limit ? `${firstSentence.slice(0, limit - 1)}…` : firstSentence;
}

const SECTION_PATTERNS = {
  capabilities: /(核心能力|能力|功能|特性|capabilit|features?|what (it|this) does)/iu,
  fits: /(适用|适合|使用场景|用途|when to use|use cases?)/iu,
  notFits: /(不适用|不适合|限制|局限|注意|limits?|constraints?|not for|avoid)/iu,
  example: /(示例|例子|用法|example|usage|quick start)/iu,
};

function markdownSections(body) {
  const lines = String(body || "").split(/\r?\n/u);
  const sections = [];
  let current = { heading: "", bullets: [], prose: [], code: [] };
  let inCode = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) {
      if (trimmed) current.code.push(trimmed);
      continue;
    }
    const heading = /^#{2,3}\s+(.+)$/u.exec(trimmed);
    if (heading) {
      if (current.heading || current.bullets.length > 0) sections.push(current);
      current = { heading: heading[1].trim(), bullets: [], prose: [], code: [] };
      continue;
    }
    if (/^[-*+]\s+/u.test(trimmed)) current.bullets.push(trimmed.replace(/^[-*+]\s+/u, ""));
    else if (trimmed && !trimmed.startsWith("#")) current.prose.push(trimmed);
  }
  if (current.heading || current.bullets.length > 0) sections.push(current);
  return sections;
}

function pickBullets(sections, kind, limit = 6) {
  for (const section of sections) {
    if (!SECTION_PATTERNS[kind].test(section.heading)) continue;
    if (section.bullets.length > 0) return section.bullets.slice(0, limit);
    if (kind === "example" && section.code.length > 0) return section.code.slice(0, 4);
    if (section.prose.length > 0) return section.prose.slice(0, limit);
  }
  return [];
}

export function parseSkillMarkdown(raw) {
  const { front, body } = splitFrontmatter(raw);
  const sections = markdownSections(body);
  const prose =
    body
      .split(/\r?\n/u)
      .map((l) => l.trim())
      .find(
        (l) =>
          l !== "" &&
          !l.startsWith("#") &&
          !l.startsWith(">") &&
          !l.startsWith("-") &&
          !l.startsWith("*") &&
          !l.startsWith("|"),
      ) || "";
  return {
    name: frontmatterValue(front, "name") || "",
    description: frontmatterValue(front, "description") || "",
    prose: prose.replace(/\s+/gu, " "),
    capabilities: pickBullets(sections, "capabilities"),
    fits: pickBullets(sections, "fits"),
    notFits: pickBullets(sections, "notFits"),
    example: pickBullets(sections, "example", 4),
    headings: sections.map((s) => s.heading).filter(Boolean).slice(0, 24),
  };
}

export function cleanNote(value) {
  const out = {};
  const source = value && typeof value === "object" ? value : {};
  if (typeof source.zh === "string" && source.zh.trim() !== "") out.zh = source.zh.trim().slice(0, 600);
  if (typeof source.diff === "string" && source.diff.trim() !== "") out.diff = source.diff.trim().slice(0, 3000);
  if (typeof source.example === "string" && source.example.trim() !== "") out.example = source.example.trim().slice(0, 3000);
  for (const key of ["capabilities", "fits", "notFits"]) {
    if (Array.isArray(source[key])) {
      const rows = source[key]
        .map((row) => String(row || "").trim().slice(0, 600))
        .filter(Boolean)
        .slice(0, 10);
      if (rows.length > 0) out[key] = rows;
    }
  }
  return out;
}

const parsedSkillCache = new Map();

export async function readParsedSkillFile(filePath) {
  if (!filePath) return null;
  try {
    const st = await stat(filePath);
    const cached = parsedSkillCache.get(filePath);
    if (cached && cached.mtimeMs === st.mtimeMs && cached.size === st.size) {
      return cached.parsed;
    }
    const raw = await readFile(filePath, "utf8");
    const parsed = parseSkillMarkdown(raw);
    parsedSkillCache.set(filePath, { mtimeMs: st.mtimeMs, size: st.size, parsed });
    return parsed;
  } catch {
    return null;
  }
}

/**
 * 3-layer skill metadata merge: `overrides.notes` > `CURATED_SKILLS` > `parsed SKILL.md`.
 */
export function buildEnrichedSkill(item, overrides, parsed, localSkillPath) {
  const curated = CURATED_SKILLS[item.name] || {};
  const userNote = overrides?.notes?.[item.name] || {};
  const manual = overrides?.categories?.[item.name];
  const manualCategory = typeof manual === "string" && CATEGORY_INDEX.has(manual);
  const autoCategory = resolveAutoCategory(item.name, parsed?.description || item.description || "");
  const category = manualCategory ? manual : autoCategory;

  const defaultZh =
    curated.zh ||
    shortExcerpt(parsed?.description || item.description || "", 88) ||
    shortExcerpt(parsed?.prose || "", 88);
  const zh = userNote.zh || defaultZh;
  const detailZh =
    userNote.zh ||
    curated.zh ||
    shortExcerpt(parsed?.description || item.description || "", 160) ||
    shortExcerpt(parsed?.prose || "", 160);

  const noteEdited = Boolean(
    userNote.zh ||
      (userNote.capabilities && userNote.capabilities.length) ||
      (userNote.fits && userNote.fits.length) ||
      (userNote.notFits && userNote.notFits.length) ||
      userNote.diff ||
      userNote.example,
  );

  const defaultCapabilities = (curated.capabilities || parsed?.capabilities || []).slice(0, 8);
  const defaultFits = (curated.fits || parsed?.fits || []).slice(0, 6);
  const defaultNotFits = (curated.notFits || parsed?.notFits || []).slice(0, 6);
  const defaultDiff = curated.diff || "";
  const defaultExample =
    curated.example || (parsed?.example?.length ? parsed.example.join("\n") : "");

  return {
    ...item,
    description: parsed?.description || item.description || "",
    category,
    categoryLabel: CATEGORY_BY_KEY.get(category)?.label || "其他",
    categoryOrder: CATEGORY_INDEX.get(category) ?? 99,
    autoCategory,
    autoCategoryLabel: CATEGORY_BY_KEY.get(autoCategory)?.label || "其他",
    manualCategory,
    noteEdited,
    quality: userNote.zh ? "edited" : curated.zh ? "curated" : zh ? "extracted" : "missing",
    zh,
    detailZh,
    capabilities: (
      userNote.capabilities?.length ? userNote.capabilities : defaultCapabilities
    ).slice(0, 8),
    fits: (userNote.fits?.length ? userNote.fits : defaultFits).slice(0, 6),
    notFits: (userNote.notFits?.length ? userNote.notFits : defaultNotFits).slice(0, 6),
    diff: userNote.diff || defaultDiff,
    example: userNote.example || defaultExample,
    note: Object.keys(userNote).length > 0 ? userNote : null,
    defaultNote: {
      zh: defaultZh,
      capabilities: defaultCapabilities,
      fits: defaultFits,
      notFits: defaultNotFits,
      diff: defaultDiff,
      example: defaultExample,
    },
    localSkillPath,
  };
}

// ---- Overrides Persistence & Bidirectional Peer Merge ----

async function readJsonSafe(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch {
    return null;
  }
}

async function atomicWriteJson(filePath, obj) {
  await safeAtomicWriteJson(filePath, obj, { trailingNewline: true });
}

async function mirrorToDshIfPresent(homeDir, payload) {
  const dshDir = path.join(homeDir, ".dsh", "skill-groups");
  try {
    if ((await stat(dshDir)).isDirectory()) {
      await atomicWriteJson(path.join(dshDir, "overrides.json"), payload);
    }
  } catch {
    // No ~/.dsh/skill-groups on this machine
  }
}

export async function loadSkillOverrides(homeDir, hubDir) {
  const hubFile = path.join(hubDir, "skill-overrides.json");
  const dshFile = path.join(homeDir, ".dsh", "skill-groups", "overrides.json");

  const [hubData, dshData] = await Promise.all([readJsonSafe(hubFile), readJsonSafe(dshFile)]);
  const hubTs = Date.parse(hubData?.updatedAt || 0) || 0;
  const dshTs = Date.parse(dshData?.updatedAt || 0) || 0;

  if (hubData && dshData) {
    // Let the more recently modified store win for shared keys while preserving unique keys
    const newer = dshTs > hubTs ? dshData : hubData;
    const older = dshTs > hubTs ? hubData : dshData;
    return {
      version: 1,
      updatedAt: newer.updatedAt || older.updatedAt || new Date().toISOString(),
      categories: { ...(older.categories ?? {}), ...(newer.categories ?? {}) },
      notes: { ...(older.notes ?? {}), ...(newer.notes ?? {}) },
    };
  }
  const active = hubData || dshData || {};
  return {
    version: 1,
    updatedAt: active.updatedAt || new Date().toISOString(),
    categories: { ...(active.categories ?? {}) },
    notes: { ...(active.notes ?? {}) },
  };
}

export async function saveSkillOverride(
  homeDir,
  hubDir,
  { name, category, resetCategory, note, resetNote },
) {
  const current = await loadSkillOverrides(homeDir, hubDir);

  if (resetCategory || category === "auto" || category === null || category === "") {
    delete current.categories[name];
  } else if (typeof category === "string" && CATEGORY_INDEX.has(category)) {
    current.categories[name] = category;
  }

  if (resetNote) {
    delete current.notes[name];
  } else if (note && typeof note === "object") {
    const cleaned = cleanNote(note);
    if (Object.keys(cleaned).length === 0) {
      delete current.notes[name];
    } else {
      current.notes[name] = {
        ...cleaned,
        updatedAt: new Date().toISOString(),
      };
    }
  }

  current.updatedAt = new Date().toISOString();
  await atomicWriteJson(path.join(hubDir, "skill-overrides.json"), current);
  await mirrorToDshIfPresent(homeDir, current);
  return current;
}

export async function mergeRemoteSkillOverrides(homeDir, hubDir, remoteOverrides) {
  if (!remoteOverrides || typeof remoteOverrides !== "object") return null;
  const local = await loadSkillOverrides(homeDir, hubDir);
  const remoteTs = Date.parse(remoteOverrides.updatedAt || 0) || 0;
  const localTs = Date.parse(local.updatedAt || 0) || 0;

  let merged;
  if (remoteTs > localTs) {
    // Strictly newer remote wins cleanly (so resets/deletions also propagate!)
    merged = {
      version: 1,
      updatedAt: remoteOverrides.updatedAt,
      categories: { ...(remoteOverrides.categories ?? {}) },
      notes: { ...(remoteOverrides.notes ?? {}) },
    };
  } else if (localTs === 0 && remoteTs === 0) {
    merged = {
      version: 1,
      updatedAt: new Date().toISOString(),
      categories: { ...(remoteOverrides.categories ?? {}), ...(local.categories ?? {}) },
      notes: { ...(remoteOverrides.notes ?? {}), ...(local.notes ?? {}) },
    };
  } else {
    // Local is newer or equal: preserve local edits, fill in any missing keys from remote
    merged = {
      version: 1,
      updatedAt: local.updatedAt,
      categories: { ...(remoteOverrides.categories ?? {}), ...(local.categories ?? {}) },
      notes: { ...(remoteOverrides.notes ?? {}), ...(local.notes ?? {}) },
    };
  }

  await atomicWriteJson(path.join(hubDir, "skill-overrides.json"), merged);
  await mirrorToDshIfPresent(homeDir, merged);
  return merged;
}
