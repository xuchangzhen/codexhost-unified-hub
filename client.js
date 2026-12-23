window.__ModuleLoader__.load({
  id: "codexhost-unified-hub",
  factory: (req) => {
    const mod = { exports: {} };
    const exportsObj = mod.exports;
    Object.defineProperty(exportsObj, Symbol.toStringTag, { value: "Module" });

    const React = req("react");
    const {
      createElement: h,
      useCallback,
      useEffect,
      useLayoutEffect,
      useMemo,
      useRef,
      useState,
      useSyncExternalStore,
    } = React;

    const PANEL_ID = "codexhost-capability-hub";
    const FILTER_STORAGE_KEY = "codexhost.unifiedHub.filter.v1";
    const STYLE_ID = "codexhost-unified-hub/styles-v35";

    const DEFAULT_SKILL_CATEGORIES = [
      { key: "ppt", label: "PPT 制作" },
      { key: "ppt-animation", label: "PPT 动画" },
      { key: "word-pdf", label: "Word / PDF" },
      { key: "excel-data", label: "Excel / 数据" },
      { key: "media", label: "图像设计" },
      { key: "motion", label: "视频与动效" },
      { key: "dev", label: "编程开发" },
      { key: "automation", label: "自动化" },
      { key: "research", label: "研究搜索" },
      { key: "memory", label: "记忆与知识" },
      { key: "other", label: "其他" },
    ];

    // Crisp custom SVG icons per category (renders identically sharp on macOS & Linux — zero emoji tofu boxes)
    function CategoryIcon({ catKey, size = 15 }) {
      const common = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        strokeWidth: 1.85,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        style: { flexShrink: 0, display: "block" },
      };
      switch (catKey) {
        case "ppt":
          return h("svg", { ...common, stroke: "#f97316" },
            h("rect", { x: 3, y: 4, width: 18, height: 12, rx: 2 }),
            h("path", { d: "M8 20h8M12 16v4M8 10v2M12 8v4M16 9v3" }),
          );
        case "ppt-animation":
          return h("svg", { ...common, stroke: "#a78bfa" },
            h("rect", { x: 3, y: 5, width: 18, height: 14, rx: 2.2 }),
            h("path", { d: "m10 9.5 5 2.5-5 2.5v-5Z", fill: "#a78bfa", stroke: "none" }),
          );
        case "word-pdf":
          return h("svg", { ...common, stroke: "#60a5fa" },
            h("path", { d: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" }),
            h("path", { d: "M14 3v5h5M9 13h6M9 17h4" }),
          );
        case "excel-data":
          return h("svg", { ...common, stroke: "#34d399" },
            h("rect", { x: 3, y: 4, width: 18, height: 16, rx: 2 }),
            h("path", { d: "M3 10h18M9 4v16M15 10v10" }),
          );
        case "media":
          return h("svg", { ...common, stroke: "#f472b6" },
            h("circle", { cx: 12, cy: 12, r: 9 }),
            h("circle", { cx: 9, cy: 10, r: 1.1, fill: "#f472b6" }),
            h("circle", { cx: 13.5, cy: 8.5, r: 1.1, fill: "#f472b6" }),
            h("circle", { cx: 16, cy: 12, r: 1.1, fill: "#f472b6" }),
            h("path", { d: "M12 21a3 3 0 0 1 0-6h1.5" }),
          );
        case "motion":
          return h("svg", { ...common, stroke: "#fbbf24" },
            h("rect", { x: 2.5, y: 4.5, width: 19, height: 15, rx: 2.2 }),
            h("path", { d: "M7 4.5v15M17 4.5v15M2.5 9.5H7M17 9.5h4.5M2.5 14.5H7M17 14.5h4.5" }),
          );
        case "dev":
          return h("svg", { ...common, stroke: "#94a3b8" },
            h("polyline", { points: "8 9 4 12 8 15" }),
            h("polyline", { points: "16 9 20 12 16 15" }),
            h("line", { x1: 13.5, y1: 6, x2: 10.5, y2: 18 }),
          );
        case "automation":
          return h("svg", { ...common, stroke: "#22d3ee" },
            h("rect", { x: 5, y: 7, width: 14, height: 11, rx: 2.5 }),
            h("path", { d: "M12 3v4M9 12h.01M15 12h.01M9.5 15.5h5" }),
          );
        case "research":
          return h("svg", { ...common, stroke: "#38bdf8" },
            h("circle", { cx: 11, cy: 11, r: 6.5 }),
            h("path", { d: "m20 20-4.2-4.2" }),
          );
        case "memory":
          return h("svg", { ...common, stroke: "#c084fc" },
            h("path", { d: "M12 3a6 6 0 0 0-4 10.5V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-3.5A6 6 0 0 0 12 3Z" }),
            h("path", { d: "M9.5 21h5" }),
          );
        default:
          return h("svg", { ...common, stroke: "#d97706" },
            h("path", { d: "m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" }),
            h("path", { d: "M12 12 20 7.5M12 12v9M12 12 4 7.5" }),
          );
      }
    }

    // Remove legacy style tag if hot-reloaded in same page
    if (typeof document !== "undefined") {
      document.querySelectorAll('style[data-plugin="codexhost-unified-hub"]').forEach((el) => {
        if (el.dataset.pluginCss !== STYLE_ID) el.remove();
      });
    }

    // Inject refined native-themed CSS using CodexHost's exact --dsw-* design tokens
    if (typeof document !== "undefined" && !document.querySelector(`style[data-plugin-css="${STYLE_ID}"]`)) {
      const style = document.createElement("style");
      style.dataset.plugin = "codexhost-unified-hub";
      style.dataset.pluginCss = STYLE_ID;
      style.textContent = `
[data-ch-hub-hidden="1"] { display: none !important; }

/* ---- Sidebar Agent Filter Bar (Icon + Name 2-column cards + Scope Segmented Control) ---- */
.ch-af-wrap {
  padding: 8px 8px 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
  margin-top: 4px;
}
.ch-af-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  padding: 0 2px;
}
.ch-af-head-label {
  font-size: 11px;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-af-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 5px;
}
.ch-af-card {
  appearance: none;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.16));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05));
  color: var(--dsw-alias-label-secondary, #9ca3af);
  font-size: 12px;
  line-height: 16px;
  padding: 6px 8px;
  border-radius: 8px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  transition: background-color .12s ease, color .12s ease, border-color .12s ease;
  white-space: nowrap;
  overflow: hidden;
}
.ch-af-card:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12));
  border-color: var(--dsw-alias-border-l2, rgba(128,128,128,.28));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-af-card.active {
  background: rgba(59, 130, 246, .15);
  border-color: rgba(59, 130, 246, .55);
  color: var(--dsw-alias-label-primary, #f4f6fa);
  font-weight: 550;
}
.ch-af-card-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ch-af-icon-btn {
  appearance: none;
  border: 1px solid transparent;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  font-size: 11px;
  line-height: 15px;
  padding: 2px 6px;
  border-radius: 5px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex-shrink: 0;
  transition: background-color .12s ease, color .12s ease, border-color .12s ease;
}
.ch-af-icon-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.1));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-af-icon-btn.on {
  color: #60a5fa;
  background: rgba(59, 130, 246, .1);
  border-color: rgba(59, 130, 246, .28);
}
.ch-af-scope {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 3px;
  padding: 2px;
  border-radius: 7px;
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.08));
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
}
.ch-af-scope-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  font-size: 11px;
  line-height: 16px;
  padding: 3px 6px;
  border-radius: 5px;
  cursor: pointer;
  transition: background-color .12s ease, color .12s ease;
  white-space: nowrap;
}
.ch-af-scope-btn:hover {
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-af-scope-btn.active {
  background: var(--dsw-alias-interactive-bg-active, rgba(128,128,128,.2));
  color: var(--dsw-alias-label-primary, inherit);
  font-weight: 500;
}
.ch-af-count {
  font-size: 10.5px;
  color: var(--dsw-alias-label-tertiary, #717682);
  font-variant-numeric: tabular-nums;
}

/* ---- Sidebar Relay Badge & Conversation Header Relay Notice ---- */
.ch-relay-badge {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 10px;
  line-height: 14px;
  padding: 0 5px;
  border-radius: 4px;
  background: var(--dsw-alias-interactive-bg-active, rgba(128,128,128,.14));
  color: var(--dsw-alias-label-secondary, #9ca3af);
  margin-right: 5px;
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}
.ch-relay-notice {
  margin: 8px 16px 2px;
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.16));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05));
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #9ca3af);
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ch-relay-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}
.ch-relay-step {
  appearance: none;
  font-size: 11.5px;
  padding: 2px 8px;
  border-radius: 6px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.18));
  background: transparent;
  color: var(--dsw-alias-label-secondary, inherit);
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: background-color .12s, color .12s, border-color .12s;
}
.ch-relay-step:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.1));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-relay-step.current {
  background: var(--dsw-alias-interactive-bg-active, rgba(128,128,128,.16));
  border-color: var(--dsw-alias-border-l2, rgba(128,128,128,.28));
  color: var(--dsw-alias-label-primary, inherit);
  font-weight: 500;
}

/* ---- Composer Skill Trigger & Categorized Popover (faithful to dsh-skill-groups) ---- */
.ch-sg-wrap {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.ch-sg-trigger {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #9ca3af);
  height: 28px;
  padding: 0 8px;
  border-radius: 7px;
  font-size: 13px;
  line-height: 1;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color .12s ease, color .12s ease;
  white-space: nowrap;
}
.ch-sg-trigger:hover,
.ch-sg-trigger.open {
  background: var(--dsw-alias-button-tool-bar-hover, var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12)));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-popover {
  position: fixed;
  width: 452px;
  max-width: calc(100vw - 24px);
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(255,255,255,.1));
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #16171a) 95%, var(--dsw-alias-label-primary, #ffffff) 5%);
  color: var(--dsw-alias-label-primary, #eceef2);
  box-shadow: 0 20px 54px rgba(0, 0, 0, .58), 0 2px 10px rgba(0, 0, 0, .32);
  z-index: 9000;
  overflow: hidden;
  isolation: isolate;
}
.ch-sg-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
}
.ch-sg-head-back {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #9ca3af);
  width: 24px;
  height: 24px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}
.ch-sg-head-back:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-head-title {
  font-size: 13px;
  font-weight: 550;
  color: var(--dsw-alias-label-primary, inherit);
  white-space: nowrap;
  flex-shrink: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 190px;
}
.ch-sg-search-box {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
}
.ch-sg-search {
  width: 100%;
  height: 28px;
  padding: 0 24px 0 9px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.18));
  background: var(--dsw-alias-bg-base, rgba(0,0,0,.14));
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12.5px;
  outline: none;
  box-sizing: border-box;
  transition: border-color .12s ease;
}
.ch-sg-search::placeholder {
  color: var(--dsw-alias-label-tertiary, #717682);
}
.ch-sg-search:focus {
  border-color: var(--dsw-alias-border-l3, rgba(128,128,128,.4));
}
.ch-sg-search-clear {
  position: absolute;
  right: 4px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #717682);
  width: 20px;
  height: 20px;
  border-radius: 4px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
}
.ch-sg-search-clear:hover {
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-refresh {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #8e95a2);
  width: 26px;
  height: 26px;
  border-radius: 6px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: background-color .12s ease, color .12s ease;
}
.ch-sg-refresh:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12));
  color: var(--dsw-alias-label-primary, inherit);
}
@keyframes ch-sg-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.ch-sg-refresh.spinning svg {
  animation: ch-sg-spin .75s linear infinite;
}
.ch-sg-body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}
.ch-sg-cat-row {
  appearance: none;
  width: 100%;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-primary, inherit);
  padding: 9px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
  text-align: left;
  font-size: 13px;
  transition: background-color .1s ease;
}
.ch-sg-cat-row:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12));
}
.ch-sg-cat-left {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.ch-sg-cat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}
.ch-sg-cat-label {
  font-size: 13px;
  font-weight: 450;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-cat-right {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  flex-shrink: 0;
  font-variant-numeric: tabular-nums;
}
.ch-sg-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.12));
  margin-bottom: 2px;
}
.ch-sg-back {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #9ca3af);
  padding: 4px 7px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 12.5px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ch-sg-back:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-subhead-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12.5px;
  font-weight: 500;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-list-caption {
  padding: 8px 14px 4px;
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-sg-skill-row {
  width: 100%;
  box-sizing: border-box;
  padding: 9px 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  transition: background-color .1s ease;
}
.ch-sg-skill-row:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.11));
}
.ch-sg-skill-left {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  flex: 1;
}
.ch-sg-skill-title-line {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.ch-sg-skill-name {
  font-size: 13px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-pill-muted {
  font-size: 10.5px;
  line-height: 15px;
  padding: 1px 6px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.14));
  color: var(--dsw-alias-label-secondary, #9ca3af);
  white-space: nowrap;
}
.ch-sg-pill-blue {
  font-size: 10.5px;
  line-height: 15px;
  padding: 0.5px 6px;
  border-radius: 999px;
  border: 1px solid rgba(59, 130, 246, .48);
  color: #60a5fa;
  background: rgba(59, 130, 246, .08);
  white-space: nowrap;
}
.ch-sg-skill-summary {
  font-size: 12px;
  line-height: 1.45;
  color: var(--dsw-alias-label-secondary, #9ca3af);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ch-sg-insert-btn {
  appearance: none;
  padding: 4px 11px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.26));
  background: transparent;
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12px;
  font-weight: 450;
  cursor: pointer;
  flex-shrink: 0;
  transition: background-color .12s ease, border-color .12s ease;
}
.ch-sg-insert-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.18));
  border-color: var(--dsw-alias-border-l3, rgba(128,128,128,.4));
}

/* ---- Level 3 Skill Detail & Custom Note Editor ---- */
.ch-sg-detail {
  padding: 12px 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  user-select: text;
}
.ch-sg-detail-head {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ch-sg-detail-title-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}
.ch-sg-detail-name {
  font-size: 15px;
  font-weight: 650;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-detail-zh {
  font-size: 13px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-detail-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
  align-items: center;
}
.ch-sg-btn {
  appearance: none;
  padding: 5px 11px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.24));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.08));
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12px;
  font-weight: 450;
  cursor: pointer;
  transition: background-color .12s ease, border-color .12s ease, opacity .12s ease;
}
.ch-sg-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.18));
}
.ch-sg-btn:disabled {
  opacity: .45;
  cursor: default;
}
.ch-sg-btn.blue {
  background: #3b82f6;
  border-color: #3b82f6;
  color: #ffffff;
  font-weight: 500;
}
.ch-sg-btn.blue:hover {
  background: #2563eb;
  border-color: #2563eb;
}
.ch-sg-sec {
  display: flex;
  flex-direction: column;
  gap: 5px;
}
.ch-sg-sec-label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-sg-ul {
  margin: 0;
  padding-left: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.5px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-prose {
  font-size: 12.5px;
  line-height: 1.55;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-codebox {
  position: relative;
  padding: 10px 50px 10px 12px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.18));
  background: var(--dsw-alias-bg-base, rgba(0,0,0,.22));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;
  color: var(--dsw-alias-label-primary, inherit);
  white-space: pre-wrap;
  word-break: break-word;
}
.ch-sg-code-copy {
  position: absolute;
  top: 7px;
  right: 8px;
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  font-size: 11px;
  padding: 2px 6px;
  border-radius: 5px;
  cursor: pointer;
}
.ch-sg-code-copy:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.16));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-sg-editor {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.18));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.05));
}
.ch-sg-editor-hint {
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-sg-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.ch-sg-field-label {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary, #9ca3af);
}
.ch-sg-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 9px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.24));
  background: var(--dsw-alias-bg-base, rgba(0,0,0,.22));
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12px;
  line-height: 1.5;
  font-family: inherit;
  resize: vertical;
  outline: none;
}
.ch-sg-textarea:focus {
  border-color: #3b82f6;
}
.ch-sg-cat-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding-top: 4px;
}
.ch-sg-cat-select {
  height: 28px;
  padding: 0 8px;
  border-radius: 7px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.26));
  background: var(--dsw-alias-bg-base, #16171a);
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12px;
  cursor: pointer;
}
.ch-sg-path-block {
  padding-top: 10px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ch-sg-path-text {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11.5px;
  line-height: 1.45;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  word-break: break-all;
}
.ch-sg-raw-md {
  max-height: 220px;
  overflow: auto;
  padding: 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.18));
  background: var(--dsw-alias-bg-base, rgba(0,0,0,.25));
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
}
.ch-sg-saved-banner {
  padding: 6px 10px;
  border-radius: 7px;
  background: rgba(34, 197, 94, .12);
  color: #4ade80;
  font-size: 11.5px;
}
.ch-sg-empty {
  padding: 22px 14px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-sg-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-sg-foot-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}
.ch-sg-foot-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  font-size: 11.5px;
  padding: 2px 5px;
  border-radius: 5px;
  cursor: pointer;
  transition: color .12s ease, background-color .12s ease;
}
.ch-sg-foot-btn:hover {
  color: var(--dsw-alias-label-primary, inherit);
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.1));
}
.ch-sg-foot-btn.active {
  color: #4ade80;
  font-weight: 500;
}

/* ---- Main Capability Hub Panel (refined neutral minimalist dashboard) ---- */
.ch-hub-panel {
  height: 100%;
  overflow-y: auto;
  padding: 24px 30px 44px;
  color: var(--dsw-alias-label-primary, inherit);
  max-width: 1100px;
  margin: 0 auto;
  box-sizing: border-box;
}
.ch-hub-header {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  margin-bottom: 18px;
}
.ch-hub-title {
  font-size: 19px;
  font-weight: 600;
  letter-spacing: -0.01em;
  margin: 0 0 4px;
}
.ch-hub-sub {
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary, #8e95a2);
  margin: 0;
}
.ch-hub-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
.ch-hub-btn {
  appearance: none;
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.22));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.06));
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12.5px;
  font-weight: 450;
  cursor: pointer;
  transition: background-color .12s ease, border-color .12s ease;
}
.ch-hub-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.14));
}
.ch-hub-btn:disabled {
  opacity: .55;
  cursor: default;
}
.ch-hub-btn.primary {
  background: var(--dsw-alias-label-primary, #eceef2);
  border-color: transparent;
  color: var(--dsw-alias-bg-base, #141518);
  font-weight: 500;
}
.ch-hub-btn.primary:hover {
  opacity: .9;
}
.ch-hub-btn.ghost {
  border-color: transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #8e95a2);
  padding: 4px 8px;
  font-size: 12px;
}
.ch-hub-btn.ghost:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.12));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-hub-btn.danger-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #8e95a2);
  padding: 4px 8px;
  font-size: 12px;
}
.ch-hub-btn.danger-ghost:hover {
  background: var(--dsw-alias-interactive-bg-hover-danger, rgba(248,113,113,.12));
  color: #f87171;
}
.ch-hub-devices {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 16px;
}
.ch-hub-device-chip {
  font-size: 12px;
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.16));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.04));
  color: var(--dsw-alias-label-primary, inherit);
  display: inline-flex;
  align-items: center;
  gap: 7px;
}
.ch-hub-dot {
  width: 6.5px;
  height: 6.5px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}
.ch-hub-dot.on { background: #22c55e; }
.ch-hub-dot.off { background: #717682; }
.ch-hub-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 16px;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.14));
}
.ch-hub-seg {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 2px;
  align-items: center;
}
.ch-hub-seg-btn {
  appearance: none;
  border: none;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #8e95a2);
  font-size: 12.5px;
  padding: 5px 9px;
  border-radius: 7px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  transition: background-color .12s ease, color .12s ease;
}
.ch-hub-seg-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover, rgba(128,128,128,.1));
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-hub-seg-btn.active {
  background: var(--dsw-alias-interactive-bg-active, rgba(128,128,128,.16));
  color: var(--dsw-alias-label-primary, inherit);
  font-weight: 500;
}
.ch-hub-input, .ch-hub-select, .ch-hub-textarea {
  padding: 6px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.22));
  background: var(--dsw-alias-bg-base, transparent);
  color: var(--dsw-alias-label-primary, inherit);
  font-size: 12.5px;
  outline: none;
  box-sizing: border-box;
}
.ch-hub-input:focus, .ch-hub-select:focus, .ch-hub-textarea:focus {
  border-color: var(--dsw-alias-border-l3, rgba(128,128,128,.45));
}
.ch-hub-input { min-width: 190px; flex: 1; }
.ch-hub-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(316px, 1fr));
  gap: 10px;
}
.ch-hub-card {
  padding: 13px 15px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.16));
  background: var(--dsw-alias-bg-layer-1, rgba(128,128,128,.04));
  display: flex;
  flex-direction: column;
  gap: 7px;
  transition: border-color .14s ease, background-color .14s ease;
}
.ch-hub-card:hover {
  border-color: var(--dsw-alias-border-l2, rgba(128,128,128,.28));
}
.ch-hub-card.disabled { opacity: .55; }
.ch-hub-card-top {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}
.ch-hub-card-name {
  font-weight: 550;
  font-size: 13.5px;
  word-break: break-word;
  color: var(--dsw-alias-label-primary, inherit);
}
.ch-hub-card-zh {
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #a1a7b3);
  margin-top: 2px;
}
.ch-hub-card-desc {
  font-size: 12px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.ch-hub-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary, #7c8290);
}
.ch-hub-tag {
  font-size: 10.5px;
  padding: 1.5px 6px;
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.1));
  color: var(--dsw-alias-label-secondary, #9ca3af);
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.ch-hub-tag.ok { color: #4ade80; background: rgba(74,222,128,.1); }
.ch-hub-tag.warn { color: #fbbf24; background: rgba(251,191,36,.1); }
.ch-hub-card-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 6px;
  margin-top: auto;
  padding-top: 7px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(128,128,128,.12));
}
.ch-hub-toast {
  padding: 8px 12px;
  margin-bottom: 12px;
  border-radius: 8px;
  font-size: 12px;
  border: 1px solid transparent;
}
.ch-hub-toast.ok {
  background: rgba(34,197,94,.1);
  border-color: rgba(34,197,94,.22);
  color: #4ade80;
}
.ch-hub-toast.err {
  background: rgba(248,113,113,.1);
  border-color: rgba(248,113,113,.22);
  color: #f87171;
}
.ch-hub-toast.warn {
  background: rgba(251,191,36,.1);
  border-color: rgba(251,191,36,.22);
  color: #fbbf24;
}
.ch-hub-modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,.52);
  backdrop-filter: blur(2px);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.ch-hub-modal {
  width: 100%;
  max-width: 500px;
  background: color-mix(in srgb, var(--dsw-alias-bg-base, #1a1b1e) 95%, var(--dsw-alias-label-primary, #ffffff) 5%);
  border: 1px solid var(--dsw-alias-border-l2, rgba(128,128,128,.24));
  border-radius: 12px;
  padding: 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  box-shadow: 0 20px 50px rgba(0,0,0,.55);
}
.ch-hub-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--dsw-alias-label-secondary, #9ca3af);
}
`;
      document.head.appendChild(style);
    }

    // ---- Shared Reactive Store (Agent Filter + Handoff Chains) ----
    const HARNESS_LABELS = {
      all: "全部",
      codex: "Codex",
      antigravity: "Antigravity",
      "deepseek-harness": "DSH",
      "claude-code": "Claude",
      "cursor-cli": "Cursor",
      pi: "Pi",
      hermes: "Hermes",
    };

    function harnessLabel(id) {
      return HARNESS_LABELS[id] || id || "未知";
    }

    function loadSavedFilter() {
      try {
        const raw = JSON.parse(localStorage.getItem(FILTER_STORAGE_KEY) || "null");
        if (raw && typeof raw === "object") {
          return {
            agent: typeof raw.agent === "string" ? raw.agent : "all",
            aggregateHandoffs: raw.aggregateHandoffs !== false,
            matchParticipants: raw.matchParticipants !== false,
          };
        }
      } catch {
        // ignore
      }
      return { agent: "all", aggregateHandoffs: true, matchParticipants: true };
    }

    function createHubStore() {
      let state = {
        filter: loadSavedFilter(),
        handoffs: {
          list: [],
          supersededIds: [],
          chainByThreadId: {},
          participantsByThreadId: {},
        },
        delegations: {},
        threadsMeta: {},
        activeSessionId: null,
      };
      const listeners = new Set();
      const notify = () => {
        for (const fn of listeners) fn();
      };

      return {
        subscribe(fn) {
          listeners.add(fn);
          return () => listeners.delete(fn);
        },
        getSnapshot() {
          return state;
        },
        setFilter(patch) {
          const next = { ...state.filter, ...patch };
          state = { ...state, filter: next };
          try {
            localStorage.setItem(FILTER_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          notify();
        },
        setHandoffGraph(graph) {
          if (!graph) return;
          state = {
            ...state,
            handoffs: graph.chains ?? state.handoffs,
            delegations: graph.delegations ?? {},
            threadsMeta: graph.threads ?? {},
          };
          notify();
        },
        setActiveSessionId(id) {
          if (state.activeSessionId === id) return;
          state = { ...state, activeSessionId: id };
          notify();
        },
      };
    }

    function extractSessionHarness(sessionObj) {
      if (!sessionObj) return "codex";
      const pv = sessionObj.projectionValues || {};
      if (pv.harnessIdentity?.id) return pv.harnessIdentity.id;
      if (pv.harnessId) return pv.harnessId;
      if (sessionObj.harnessId) return sessionObj.harnessId;
      return "codex";
    }

    function extractSessionHostLabel(sessionObj, threadsMeta) {
      const pv = sessionObj?.projectionValues || {};
      if (pv.remoteHost?.displayName) return pv.remoteHost.displayName;
      if (pv.remoteHost?.hostname) return pv.remoteHost.hostname;
      if (pv.remoteHost?.hostId) return pv.remoteHost.hostId;
      if (threadsMeta?.hostName) return threadsMeta.hostName;
      return "本机";
    }

    // Shared cache for CodexHost built-in `/harness-icons/presentation.json`
    const harnessPresentationStore = (() => {
      let state = { loaded: false, icons: {} };
      let inFlight = null;
      const listeners = new Set();
      const notify = () => {
        for (const fn of listeners) fn();
      };
      const load = () => {
        if (state.loaded || inFlight) return;
        inFlight = fetch("/harness-icons/presentation.json", { credentials: "same-origin" })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data && typeof data === "object" && !Array.isArray(data)) {
              state = { loaded: true, icons: data };
              notify();
            }
          })
          .catch(() => {})
          .finally(() => {
            inFlight = null;
          });
      };
      return {
        subscribe(fn) {
          listeners.add(fn);
          load();
          return () => listeners.delete(fn);
        },
        getSnapshot() {
          return state;
        },
      };
    })();

    function FallbackAgentIcon({ agentId, size = 16 }) {
      const base = {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: "none",
        style: { flexShrink: 0, display: "block" },
      };
      switch (agentId) {
        case "all":
          return h("svg", { ...base, stroke: "#64748b", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" },
            h("rect", { x: 3.5, y: 3.5, width: 6.5, height: 6.5, rx: 1.5 }),
            h("rect", { x: 14, y: 3.5, width: 6.5, height: 6.5, rx: 1.5 }),
            h("rect", { x: 3.5, y: 14, width: 6.5, height: 6.5, rx: 1.5 }),
            h("rect", { x: 14, y: 14, width: 6.5, height: 6.5, rx: 1.5 }),
          );
        case "codex":
          // Official Codex glossy cloud + >_ app icon bundled with CodexHost
          return h("img", {
            src: "/codex.png",
            alt: "Codex",
            width: size,
            height: size,
            draggable: false,
            style: {
              width: `${size}px`,
              height: `${size}px`,
              objectFit: "contain",
              flexShrink: 0,
              display: "block",
            },
          });
        case "antigravity":
          // Official Antigravity multi-radial-gradient vector icon
          return h("svg", {
            width: size,
            height: size,
            viewBox: "18 18 144 144",
            fill: "none",
            style: { flexShrink: 0, display: "block" },
          },
            h("defs", null,
              h("clipPath", { id: "ch-hub-ag-clip" },
                h("path", {
                  d: "M144.248 149.062C151.748 154.688 162.998 150.938 152.685 140.625C121.748 110.625 128.31 28.125 89.8727 28.125C51.4352 28.125 57.9977 110.625 27.0602 140.625C15.8102 151.875 27.9977 154.688 35.4977 149.062C64.5602 129.375 62.6852 94.6875 89.8727 94.6875C117.06 94.6875 115.185 129.375 144.248 149.062Z",
                }),
              ),
              h("radialGradient", {
                id: "ch-hub-ag-green",
                cx: "0",
                cy: "0",
                r: "1",
                gradientUnits: "userSpaceOnUse",
                gradientTransform: "translate(55 64) rotate(56) scale(56 48)",
              },
                h("stop", { offset: "0", stopColor: "#19B95C" }),
                h("stop", { offset: "0.56", stopColor: "#19B95C", stopOpacity: "0.7" }),
                h("stop", { offset: "1", stopColor: "#19B95C", stopOpacity: "0" }),
              ),
              h("radialGradient", {
                id: "ch-hub-ag-red",
                cx: "0",
                cy: "0",
                r: "1",
                gradientUnits: "userSpaceOnUse",
                gradientTransform: "translate(116 46) rotate(32) scale(54 46)",
              },
                h("stop", { offset: "0", stopColor: "#F14336" }),
                h("stop", { offset: "0.55", stopColor: "#F14336", stopOpacity: "0.82" }),
                h("stop", { offset: "1", stopColor: "#F14336", stopOpacity: "0" }),
              ),
              h("radialGradient", {
                id: "ch-hub-ag-yellow",
                cx: "0",
                cy: "0",
                r: "1",
                gradientUnits: "userSpaceOnUse",
                gradientTransform: "translate(77 35) rotate(12) scale(36 30)",
              },
                h("stop", { offset: "0", stopColor: "#F6B81A", stopOpacity: "0.9" }),
                h("stop", { offset: "0.55", stopColor: "#F6B81A", stopOpacity: "0.58" }),
                h("stop", { offset: "1", stopColor: "#F6B81A", stopOpacity: "0" }),
              ),
              h("radialGradient", {
                id: "ch-hub-ag-blue",
                cx: "0",
                cy: "0",
                r: "1",
                gradientUnits: "userSpaceOnUse",
                gradientTransform: "translate(90 120) scale(74 56)",
              },
                h("stop", { offset: "0", stopColor: "#3186FF" }),
                h("stop", { offset: "0.62", stopColor: "#3186FF", stopOpacity: "0.8" }),
                h("stop", { offset: "1", stopColor: "#3186FF", stopOpacity: "0" }),
              ),
            ),
            h("g", { clipPath: "url(#ch-hub-ag-clip)" },
              h("rect", { x: 18, y: 18, width: 144, height: 144, fill: "#3186FF" }),
              h("rect", { x: 18, y: 18, width: 144, height: 144, fill: "url(#ch-hub-ag-green)" }),
              h("rect", { x: 18, y: 18, width: 144, height: 144, fill: "url(#ch-hub-ag-red)" }),
              h("rect", { x: 18, y: 18, width: 144, height: 144, fill: "url(#ch-hub-ag-yellow)" }),
              h("rect", { x: 18, y: 18, width: 144, height: 144, fill: "url(#ch-hub-ag-blue)" }),
            ),
          );
        case "deepseek-harness":
          // Official DeepSeek whale vector icon
          return h("svg", {
            width: size,
            height: size,
            viewBox: "-0.65 -3.71 24.46 24.46",
            fill: "none",
            style: { flexShrink: 0, display: "block" },
          },
            h("path", {
              fill: "#4D6BFE",
              d: "M22.9168 1.43018C22.6713 1.31018 22.5658 1.53918 22.4223 1.65519C22.3733 1.69269 22.3318 1.74169 22.2903 1.78669C21.9317 2.1697 21.5127 2.42121 20.9657 2.39121C20.1657 2.34621 19.4827 2.59771 18.8787 3.20973C18.7502 2.45521 18.3236 2.0047 17.6746 1.71569C17.3351 1.56568 16.9916 1.41518 16.7536 1.08867C16.5876 0.856163 16.5421 0.597155 16.4591 0.341647C16.4061 0.187643 16.3536 0.0301382 16.1761 0.00363739C15.9836 -0.0263635 15.9081 0.135141 15.8326 0.270145C15.5306 0.822162 15.4136 1.43018 15.4251 2.0462C15.4516 3.43174 16.0366 4.53527 17.1991 5.3203C17.3311 5.4103 17.3651 5.5003 17.3236 5.63181C17.2441 5.90231 17.1501 6.16482 17.0671 6.43533C17.0141 6.60784 16.9351 6.64584 16.7501 6.57033C16.1121 6.30383 15.5611 5.90931 15.074 5.4328C14.2475 4.63328 13.5 3.75075 12.568 3.05973C12.349 2.89822 12.13 2.74822 11.9034 2.60522C10.9524 1.68169 12.028 0.923165 12.277 0.833162C12.5375 0.739159 12.3675 0.41615 11.5259 0.42015C10.6844 0.42365 9.91439 0.705658 8.93286 1.08117C8.78935 1.13767 8.63835 1.17867 8.48384 1.21267C7.59332 1.04367 6.66829 1.00617 5.70226 1.11517C3.88321 1.31768 2.43016 2.1777 1.36213 3.64575C0.0790928 5.4103 -0.222916 7.41536 0.146595 9.50642C0.535106 11.7105 1.66014 13.535 3.38869 14.9616C5.18125 16.4406 7.24581 17.1657 9.60138 17.0266C11.0319 16.9441 12.6245 16.7526 14.421 15.2321C14.874 15.4576 15.3496 15.5476 16.1381 15.6151C16.7456 15.6716 17.3306 15.5851 17.7836 15.4911C18.4931 15.3411 18.4441 14.6841 18.1876 14.5636C16.1081 13.595 16.5646 13.9891 16.1496 13.67C17.2061 12.42 18.8202 10.1979 19.3182 7.17235C19.3672 6.83834 19.4297 6.36783 19.4222 6.09732C19.4182 5.93231 19.4562 5.86831 19.6447 5.84931C20.1657 5.78931 20.6712 5.64681 21.1357 5.3913C22.4833 4.65528 23.0268 3.44624 23.1548 1.9972C23.1738 1.77569 23.1508 1.54668 22.9168 1.43018ZM11.1749 14.4736C9.15936 12.889 8.18184 12.3675 7.77832 12.39C7.40081 12.4125 7.46881 12.8445 7.55182 13.126C7.63882 13.404 7.75182 13.5955 7.91033 13.8396C8.01983 14.0011 8.09533 14.2411 7.80083 14.4216C7.15181 14.8231 6.02327 14.2866 5.97027 14.2601C4.65673 13.4865 3.5587 12.4655 2.78467 11.069C2.03715 9.72493 1.60314 8.28289 1.53164 6.74384C1.51264 6.37233 1.62214 6.24082 1.99215 6.17332C2.47916 6.08332 2.98118 6.06432 3.46769 6.13582C5.52476 6.43633 7.27581 7.35586 8.74385 8.8129C9.58188 9.64243 10.2159 10.634 10.8689 11.6025C11.5634 12.631 12.3105 13.611 13.262 14.4146C13.598 14.6961 13.866 14.9101 14.1225 15.0681C13.349 15.1546 12.058 15.1731 11.1749 14.4746L11.1749 14.4736ZM12.141 8.25988C12.141 8.09488 12.273 7.96338 12.439 7.96338C12.4765 7.96338 12.5105 7.97088 12.541 7.98188C12.5825 7.99688 12.6205 8.01938 12.6505 8.05338C12.7035 8.10588 12.7335 8.18088 12.7335 8.25988C12.7335 8.42489 12.6015 8.55639 12.4355 8.55639C12.2695 8.55639 12.141 8.42489 12.141 8.25988ZM15.1415 9.79893C14.949 9.87793 14.7565 9.94544 14.5715 9.95294C14.2845 9.96794 13.9715 9.85143 13.8015 9.70893C13.5375 9.48742 13.3485 9.36342 13.2695 8.97691C13.2355 8.8119 13.2545 8.55639 13.2845 8.40989C13.3525 8.09438 13.277 7.89187 13.0545 7.70787C12.8735 7.55786 12.643 7.51636 12.39 7.51636C12.2955 7.51636 12.209 7.47486 12.1445 7.44136C12.039 7.38886 11.9519 7.25735 12.035 7.09585C12.0615 7.04335 12.19 6.91584 12.22 6.89334C12.5635 6.69784 12.9595 6.76184 13.326 6.90834C13.6655 7.04735 13.9225 7.30236 14.292 7.66287C14.6695 8.09838 14.7375 8.21838 14.9525 8.54539C15.1225 8.8009 15.277 9.06341 15.3831 9.36392C15.4471 9.55142 15.3641 9.70493 15.1415 9.79893Z",
            }),
          );
        case "claude-code":
          // Official Claude Code starburst vector icon
          return h("svg", {
            width: size,
            height: size,
            viewBox: "-1.3 -1.3 26.6 26.6",
            fill: "none",
            style: { flexShrink: 0, display: "block" },
          },
            h("path", {
              fill: "#D97757",
              fillRule: "nonzero",
              d: "M4.709 15.955l4.72-2.647.08-.23-.08-.128H9.2l-.79-.048-2.698-.073-2.339-.097-2.266-.122-.571-.121L0 11.784l.055-.352.48-.321.686.06 1.52.103 2.278.158 1.652.097 2.449.255h.389l.055-.157-.134-.098-.103-.097-2.358-1.596-2.552-1.688-1.336-.972-.724-.491-.364-.462-.158-1.008.656-.722.881.06.225.061.893.686 1.908 1.476 2.491 1.833.365.304.145-.103.019-.073-.164-.274-1.355-2.446-1.446-2.49-.644-1.032-.17-.619a2.97 2.97 0 01-.104-.729L6.283.134 6.696 0l.996.134.42.364.62 1.414 1.002 2.229 1.555 3.03.456.898.243.832.091.255h.158V9.01l.128-1.706.237-2.095.23-2.695.08-.76.376-.91.747-.492.584.28.48.685-.067.444-.286 1.851-.559 2.903-.364 1.942h.212l.243-.242.985-1.306 1.652-2.064.73-.82.85-.904.547-.431h1.033l.76 1.129-.34 1.166-1.064 1.347-.881 1.142-1.264 1.7-.79 1.36.073.11.188-.02 2.856-.606 1.543-.28 1.841-.315.833.388.091.395-.328.807-1.969.486-2.309.462-3.439.813-.042.03.049.061 1.549.146.662.036h1.622l3.02.225.79.522.474.638-.079.485-1.215.62-1.64-.389-3.829-.91-1.312-.329h-.182v.11l1.093 1.068 2.006 1.81 2.509 2.33.127.578-.322.455-.34-.049-2.205-1.657-.851-.747-1.926-1.62h-.128v.17l.444.649 2.345 3.521.122 1.08-.17.353-.608.213-.668-.122-1.374-1.925-1.415-2.167-1.143-1.943-.14.08-.674 7.254-.316.37-.729.28-.607-.461-.322-.747.322-1.476.389-1.924.315-1.53.286-1.9.17-.632-.012-.042-.14.018-1.434 1.967-2.18 2.945-1.726 1.845-.414.164-.717-.37.067-.662.401-.589 2.388-3.036 1.44-1.882.93-1.086-.006-.158h-.055L4.132 18.56l-1.13.146-.487-.456.061-.746.231-.243 1.908-1.312-.006.006z",
            }),
          );
        case "cursor-cli":
          return h("svg", {
            width: size,
            height: size,
            viewBox: "0 0 512 512",
            fill: "none",
            style: { flexShrink: 0, display: "block" },
          },
            h("rect", { x: 24, y: 24, width: 464, height: 464, rx: 112, fill: "#14120b" }),
            h("path", {
              fill: "#edecec",
              d: "m415.035 156.35-151.503-87.4695c-4.865-2.8094-10.868-2.8094-15.733 0l-151.4969 87.4695c-4.0897 2.362-6.6146 6.729-6.6146 11.459v176.383c0 4.73 2.5249 9.097 6.6146 11.458l151.5039 87.47c4.865 2.809 10.868 2.809 15.733 0l151.504-87.47c4.089-2.361 6.614-6.728 6.614-11.458v-176.383c0-4.73-2.525-9.097-6.614-11.459zm-9.516 18.528-146.255 253.32c-.988 1.707-3.599 1.01-3.599-.967v-165.872c0-3.314-1.771-6.379-4.644-8.044l-143.645-82.932c-1.707-.988-1.01-3.599.968-3.599h292.509c4.154 0 6.75 4.503 4.673 8.101h-.007z",
            }),
          );
        default:
          return h("svg", { ...base, stroke: "#6366f1", strokeWidth: 1.9, strokeLinecap: "round", strokeLinejoin: "round" },
            h("rect", { x: 4, y: 5, width: 16, height: 14, rx: 2.5 }),
            h("path", { d: "m8 10 2.5 2L8 14M13 14h3" }),
          );
      }
    }

    function AgentIcon({ agentId, peerId, size = 16 }) {
      const presState = useSyncExternalStore(
        harnessPresentationStore.subscribe,
        harnessPresentationStore.getSnapshot,
      );
      const [imgStage, setImgStage] = useState(0);

      useEffect(() => {
        setImgStage(0);
      }, [agentId, peerId]);

      if (!agentId || agentId === "all") {
        return h(FallbackAgentIcon, { agentId: "all", size });
      }

      const pres = presState.icons?.[agentId];
      if (pres?.vector && Array.isArray(pres.vector.paths)) {
        const { paths, color, viewBox } = pres.vector;
        return h(
          "svg",
          {
            width: size,
            height: size,
            viewBox: viewBox || "0 0 24 24",
            "aria-hidden": "true",
            focusable: "false",
            style: { fill: color || "currentColor", flexShrink: 0, display: "block" },
          },
          paths.map((p, idx) =>
            h("path", {
              key: idx,
              d: p.d,
              fillRule: p.fillRule,
              fill: p.fill,
            }),
          ),
        );
      }

      // Stage 0: local CodexHost `/harness-icons/<id>`, Stage 1: remote peer icon (if any), Stage 2: built-in fallback
      const candidateSrc =
        imgStage === 0
          ? `/harness-icons/${encodeURIComponent(agentId)}`
          : imgStage === 1 && peerId
            ? `/harness-icons/peer/${encodeURIComponent(peerId)}/${encodeURIComponent(agentId)}`
            : null;

      if (!candidateSrc) {
        return h(FallbackAgentIcon, { agentId, size });
      }

      return h("img", {
        src: candidateSrc,
        alt: "",
        "aria-hidden": "true",
        width: size,
        height: size,
        draggable: false,
        style: {
          width: `${size}px`,
          height: `${size}px`,
          objectFit: "contain",
          flexShrink: 0,
          display: "block",
          ...(pres?.borderRadius !== undefined ? { borderRadius: `${pres.borderRadius}%` } : {}),
          ...(pres?.background ? { background: pres.background } : {}),
          ...(pres?.paddingRatio
            ? { boxSizing: "border-box", padding: Math.max(1, Math.round(size * pres.paddingRatio)) }
            : {}),
        },
        onError: () => {
          setImgStage((cur) => (cur === 0 && peerId ? 1 : 2));
        },
      });
    }

    // ---- Goal 1 Component A: Sidebar Agent Filter + Workspace & Session Filtering ----
    function sessionMatchesAgentFilter(sid, sObj, hubState) {
      const targetAgent = hubState.filter.agent;
      if (targetAgent === "all") return true;
      if (!sObj) return false;
      if (extractSessionHarness(sObj) === targetAgent) return true;
      if (hubState.filter.matchParticipants) {
        const chain = hubState.handoffs.chainByThreadId?.[sid];
        if (chain && Array.isArray(chain.participants) && chain.participants.includes(targetAgent)) {
          return true;
        }
        const parts = hubState.handoffs.participantsByThreadId?.[sid];
        if (Array.isArray(parts) && parts.includes(targetAgent)) {
          return true;
        }
      }
      return false;
    }

    const EMPTY_WS_SNAPSHOT = { items: [], archivedSessionIds: [] };

    function AgentFilterBar({ store, sessionsList, workspacesList }) {
      const hubState = useSyncExternalStore(store.subscribe, store.getSnapshot);
      const sessSnap = useSyncExternalStore(
        (cb) => sessionsList.subscribe(cb),
        () => sessionsList.getSnapshot(),
      );
      const wsSnap = useSyncExternalStore(
        (cb) => (workspacesList ? workspacesList.subscribe(cb) : () => {}),
        () => (workspacesList ? workspacesList.getSnapshot() : EMPTY_WS_SNAPSHOT),
      );

      const { agents, hiddenHandoffCount, agentPeerIds } = useMemo(() => {
        const byId = sessSnap?.byId || {};
        const superseded = new Set(hubState.handoffs.supersededIds || []);
        const present = new Set();
        const peerByAgent = {};
        let folded = 0;

        for (const [sid, sObj] of Object.entries(byId)) {
          if (!sObj || sObj.archived) continue;
          if (hubState.filter.aggregateHandoffs && superseded.has(sid)) {
            folded += 1;
            continue;
          }
          const hId = extractSessionHarness(sObj);
          present.add(hId);
          if (!peerByAgent[hId]) {
            const m = /^web-remote:([^:]+):/u.exec(sid);
            if (m?.[1]) peerByAgent[hId] = m[1];
          }
          for (const p of hubState.handoffs.participantsByThreadId[sid] || []) {
            present.add(p);
          }
        }
        for (const ws of wsSnap?.items || []) {
          const dh = ws?.defaultHarnessId || ws?.defaultHarness || ws?.projectionValues?.defaultHarness;
          if (typeof dh === "string" && dh) present.add(dh);
        }

        const preferred = ["codex", "antigravity", "deepseek-harness", "claude-code"];
        const others = [...present].filter((k) => !preferred.includes(k)).sort();
        const ordered = ["all", ...preferred.filter((k) => present.has(k)), ...others];
        return { agents: ordered, hiddenHandoffCount: folded, agentPeerIds: peerByAgent };
      }, [sessSnap, wsSnap, hubState.filter.aggregateHandoffs, hubState.handoffs]);

      // Compute which sidebar Workspaces match the selected Agent filter
      const workspaceFilterState = useMemo(() => {
        const targetAgent = hubState.filter.agent;
        const byId = sessSnap?.byId || {};
        const loadedCount = Object.keys(byId).length;
        const wsItems = wsSnap?.items || [];
        const archivedSet = new Set(wsSnap?.archivedSessionIds || []);
        const knownWorkspaceIds = new Set();
        const matchingWorkspaceIds = new Set();

        if (
          targetAgent === "all" ||
          loadedCount === 0 ||
          (sessSnap?.phase && sessSnap.phase !== "ready")
        ) {
          return { active: false, knownWorkspaceIds, matchingWorkspaceIds };
        }

        const sessionsByWs = new Map();
        const addWsSess = (wsId, sid) => {
          if (!wsId || !sid) return;
          if (!sessionsByWs.has(wsId)) sessionsByWs.set(wsId, new Set());
          sessionsByWs.get(wsId).add(sid);
        };

        for (const ws of wsItems) {
          if (!ws?.workspaceId) continue;
          knownWorkspaceIds.add(ws.workspaceId);
          for (const sid of ws.sessionIds || []) {
            addWsSess(ws.workspaceId, sid);
          }
        }
        for (const [sid, sObj] of Object.entries(byId)) {
          const wsId = sObj?.workspaceId || sObj?.projectionValues?.workspaceId;
          if (wsId) {
            knownWorkspaceIds.add(wsId);
            addWsSess(wsId, sid);
          }
        }

        const wsMetaById = new Map(wsItems.map((w) => [w.workspaceId, w]));
        for (const wsId of knownWorkspaceIds) {
          const sids = sessionsByWs.get(wsId);
          let hasMatch = false;
          let hasAnyActiveSession = false;

          if (sids && sids.size > 0) {
            for (const sid of sids) {
              const sObj = byId[sid];
              if (!sObj || sObj.archived || archivedSet.has(sid) || sObj.blank) continue;
              hasAnyActiveSession = true;
              if (
                sid === hubState.activeSessionId ||
                sessionMatchesAgentFilter(sid, sObj, hubState)
              ) {
                hasMatch = true;
                break;
              }
            }
          }

          if (!hasMatch && !hasAnyActiveSession) {
            const ws = wsMetaById.get(wsId);
            const dh =
              ws?.defaultHarnessId || ws?.defaultHarness || ws?.projectionValues?.defaultHarness;
            if (dh === targetAgent) hasMatch = true;
          }

          if (hasMatch) matchingWorkspaceIds.add(wsId);
        }

        return { active: true, knownWorkspaceIds, matchingWorkspaceIds };
      }, [sessSnap, wsSnap, hubState]);

      // Apply workspace visibility reactively to [data-sidebar-group] nodes (including after expand/host-switch)
      useEffect(() => {
        if (typeof document === "undefined") return;
        // When filtering by a specific Agent, auto-expand the "Show all workspaces" fold so matching workspaces below the top 5 appear immediately
        if (workspaceFilterState.active) {
          const expandBtn = document.querySelector('[data-row-key="overflow:workspaces"]');
          if (expandBtn instanceof HTMLElement) {
            expandBtn.click();
          }
        }
        const applyWorkspaceFilter = () => {
          const nodes = document.querySelectorAll("[data-sidebar-group]");
          for (const el of nodes) {
            const groupKey = el.getAttribute("data-sidebar-group") || "";
            if (!groupKey) {
              el.removeAttribute("data-ch-hub-hidden");
              continue;
            }
            if (!workspaceFilterState.active) {
              el.removeAttribute("data-ch-hub-hidden");
              continue;
            }
            if (workspaceFilterState.knownWorkspaceIds.has(groupKey)) {
              if (workspaceFilterState.matchingWorkspaceIds.has(groupKey)) {
                el.removeAttribute("data-ch-hub-hidden");
              } else {
                el.setAttribute("data-ch-hub-hidden", "1");
              }
            } else {
              // Unknown/custom container: keep visible if it has any non-hidden descendant workspace or session
              el.removeAttribute("data-ch-hub-hidden");
            }
          }
        };

        applyWorkspaceFilter();
        let raf = 0;
        const schedule = () => {
          if (raf) return;
          raf = window.requestAnimationFrame(() => {
            raf = 0;
            applyWorkspaceFilter();
          });
        };
        schedule();
        const obs = new MutationObserver(schedule);
        obs.observe(document.body, { childList: true, subtree: true });
        return () => {
          obs.disconnect();
          if (raf) window.cancelAnimationFrame(raf);
          if (!workspaceFilterState.active) {
            document
              .querySelectorAll('[data-sidebar-group][data-ch-hub-hidden="1"]')
              .forEach((el) => el.removeAttribute("data-ch-hub-hidden"));
          }
        };
      }, [workspaceFilterState]);

      return h(
        "div",
        { className: "ch-af-wrap", "data-ch-hub-filter-bar": "1" },
        h(
          "div",
          { className: "ch-af-head" },
          h("span", { className: "ch-af-head-label" }, "Agent 筛选"),
          h(
            "button",
            {
              type: "button",
              className: `ch-af-icon-btn${hubState.filter.aggregateHandoffs ? " on" : ""}`,
              onClick: () =>
                store.setFilter({ aggregateHandoffs: !hubState.filter.aggregateHandoffs }),
              title: hubState.filter.aggregateHandoffs
                ? `接力聚合已开启（已折叠 ${hiddenHandoffCount} 条前置接力会话），点击展开`
                : "接力聚合已关闭，点击开启以折叠历史接力会话",
            },
            h("span", null, "⇄ 聚合"),
          ),
        ),
        h(
          "div",
          { className: "ch-af-grid" },
          agents.map((agentId) =>
            h(
              "button",
              {
                key: agentId,
                type: "button",
                className: `ch-af-card${hubState.filter.agent === agentId ? " active" : ""}`,
                "data-ch-af-agent": agentId,
                onClick: () => store.setFilter({ agent: agentId }),
                title: `按 Agent 筛选：${harnessLabel(agentId)}`,
              },
              h(AgentIcon, { agentId, peerId: agentPeerIds[agentId], size: 16 }),
              h("span", { className: "ch-af-card-name" }, harnessLabel(agentId)),
            ),
          ),
        ),
        hubState.filter.agent !== "all" &&
          h(
            "div",
            { className: "ch-af-scope", "data-ch-af-scope": "1" },
            h(
              "button",
              {
                type: "button",
                className: `ch-af-scope-btn${hubState.filter.matchParticipants ? " active" : ""}`,
                onClick: () => store.setFilter({ matchParticipants: true }),
                title: "显示当前主 Agent 是它、或历史接力中它曾参与过的所有相关对话",
              },
              "所有对话",
            ),
            h(
              "button",
              {
                type: "button",
                className: `ch-af-scope-btn${!hubState.filter.matchParticipants ? " active" : ""}`,
                onClick: () => store.setFilter({ matchParticipants: false }),
                title: "仅显示当前主 Agent 是该 Agent 的对话",
              },
              "仅主 Agent",
            ),
          ),
      );
    }

    // ---- Goal 1 Component B: Sidebar Session Row Filter Marker & Relay Badge ----
    function SessionRowOverlay({ sessionId, store, sessionsList }) {
      const markerRef = useRef(null);
      const hubState = useSyncExternalStore(store.subscribe, store.getSnapshot);
      const sessionObj = useSyncExternalStore(
        (cb) => sessionsList.subscribe(cb),
        () => sessionsList.getSnapshot()?.byId?.[sessionId],
      );

      const currentHarness = extractSessionHarness(sessionObj);
      const chain = hubState.handoffs.chainByThreadId?.[sessionId] || null;
      const isSuperseded = Boolean(
        chain && chain.headThreadId !== sessionId && hubState.filter.aggregateHandoffs,
      );
      const isPinned = Boolean(sessionObj?.pinned || sessionObj?.projectionValues?.pinned);
      const isCurrentActive = hubState.activeSessionId === sessionId;

      let matchesAgent = true;
      if (hubState.filter.agent !== "all") {
        if (currentHarness === hubState.filter.agent) {
          matchesAgent = true;
        } else if (hubState.filter.matchParticipants && chain) {
          matchesAgent = chain.participants.includes(hubState.filter.agent);
        } else {
          matchesAgent = false;
        }
      }

      const shouldHide = !isCurrentActive && (!matchesAgent || (isSuperseded && !isPinned));

      useLayoutEffect(() => {
        const el = markerRef.current;
        if (!el) return;
        const row =
          el.closest('[data-session-row], [role="treeitem"], li, a, [role="button"]') ||
          el.parentElement;
        if (!row) return;
        if (shouldHide) {
          row.setAttribute("data-ch-hub-hidden", "1");
        } else {
          row.removeAttribute("data-ch-hub-hidden");
        }
        return () => {
          row.removeAttribute("data-ch-hub-hidden");
        };
      }, [shouldHide, sessionId]);

      const showBadge = Boolean(chain && chain.headThreadId === sessionId && chain.hopCount > 0);
      const tooltip = chain
        ? `跨 Agent 接力链 (${chain.steps.length} 步): ${chain.steps
            .map((s) => `${harnessLabel(s.harnessId)}${s.hostName ? "@" + s.hostName : ""}`)
            .join(" → ")}`
        : "";

      return h(
        React.Fragment,
        null,
        h("span", { ref: markerRef, style: { display: "none" } }),
        showBadge &&
          h(
            "span",
            { className: "ch-relay-badge", title: tooltip },
            `⇄${chain.steps.length}`,
          ),
      );
    }

    // ---- Goal 1 Component C: Conversation Header Relay Timeline & Provenance Bar ----
    function ConversationRelayNotice({ sessionId, store, sessionsList, uiWorkspace }) {
      const hubState = useSyncExternalStore(store.subscribe, store.getSnapshot);
      const sessionObj = useSyncExternalStore(
        (cb) => sessionsList.subscribe(cb),
        () => (sessionId ? sessionsList.getSnapshot()?.byId?.[sessionId] : undefined),
      );

      useEffect(() => {
        store.setActiveSessionId(sessionId ?? null);
      }, [sessionId]);

      if (!sessionId) return null;
      const chain = hubState.handoffs.chainByThreadId?.[sessionId] || null;
      const del = hubState.delegations?.[sessionId] || null;
      const meta = hubState.threadsMeta?.[sessionId] || null;

      if (!chain && !del && !meta?.forkedFromThreadId) return null;

      const currentHarness = extractSessionHarness(sessionObj);
      const hostLabel = extractSessionHostLabel(sessionObj, meta);

      return h(
        "div",
        { className: "ch-relay-notice" },
        chain &&
          h(
            "div",
            { className: "ch-relay-row" },
            h(
              "span",
              { style: { fontWeight: 500, color: "var(--dsw-alias-label-primary, inherit)" } },
              `⇄ 接力链 (${chain.steps.length} 步 · ${chain.participants.map(harnessLabel).join(" / ")})`,
            ),
            chain.steps.map((step, idx) =>
              h(
                React.Fragment,
                { key: step.threadId },
                idx > 0 && h("span", { style: { opacity: 0.45 } }, "→"),
                h(
                  "button",
                  {
                    type: "button",
                    className: `ch-relay-step${step.threadId === sessionId ? " current" : ""}`,
                    onClick: () => uiWorkspace.openSession(step.threadId),
                    title: `${step.title || step.threadId} | 模型: ${step.model || "默认"} | 设备: ${step.hostName || "本机"}`,
                  },
                  `${idx + 1}. ${harnessLabel(step.harnessId)}`,
                  step.model && h("span", { style: { opacity: 0.65 } }, step.model),
                  step.hostName && h("span", { style: { opacity: 0.55 } }, `@${step.hostName}`),
                ),
              ),
            ),
          ),
        (del || meta?.forkedFromThreadId) &&
          h(
            "div",
            { className: "ch-relay-row", style: { fontSize: "11.5px" } },
            h("span", null, `当前 Agent: ${harnessLabel(currentHarness)} · 执行设备: ${hostLabel}`),
            del?.parentThreadId &&
              h(
                "button",
                {
                  type: "button",
                  className: "ch-relay-step",
                  onClick: () => uiWorkspace.openSession(del.parentThreadId),
                },
                "↗ 返回委派父会话",
              ),
            meta?.forkedFromThreadId &&
              h(
                "button",
                {
                  type: "button",
                  className: "ch-relay-step",
                  onClick: () => uiWorkspace.openSession(meta.forkedFromThreadId),
                },
                "⑂ 查看 Fork 源会话",
              ),
          ),
      );
    }

    // ---- Goal 2 Component A: Sidebar Primary Action Button (能力中心) ----
    function CapabilityHubNavAction({ size, renderAction, usePanelInfo, openHub }) {
      const active = usePanelInfo((info) => info.activePanelId === PANEL_ID);
      const icon = h(
        "svg",
        {
          width: size || 16,
          height: size || 16,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.75,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("circle", { cx: 12, cy: 5, r: 2.3 }),
        h("circle", { cx: 5.2, cy: 17.8, r: 2.3 }),
        h("circle", { cx: 18.8, cy: 17.8, r: 2.3 }),
        h("path", { d: "M10.9 7.1 6.3 15.6M13.1 7.1l4.6 8.5M7.6 17.8h8.8" }),
      );
      return renderAction({ label: "能力中心", active, onClick: openHub, icon });
    }

    // ---- Goal 2 Component B: Main Panel (Global Capability Sync Hub) ----
    const TYPE_TABS = [
      { id: "all", label: "全部" },
      { id: "skill", label: "Skills" },
      { id: "mcp", label: "MCP" },
      { id: "rule", label: "Rules" },
      { id: "hook", label: "Hooks" },
      { id: "plugin", label: "Plugins" },
      { id: "role", label: "Roles" },
    ];

    const SCOPE_LABELS = {
      global: "全局共享",
      project: "项目专属",
      device: "设备专属",
      agent: "Agent 专属",
    };

    const SYNC_LABELS = {
      "synced-mesh": "多端已同步",
      "synced-peer": "对端同步",
      "synced-local": "本机已分发",
      "local-only": "仅本机",
      "remote-bridged": "远程 MCP 已桥接",
      "remote-available": "可跨机桥接",
    };

    function CapabilityHubPanel() {
      const [data, setData] = useState(null);
      const [loading, setLoading] = useState(true);
      const [syncing, setSyncing] = useState(false);
      const [error, setError] = useState("");
      const [toast, setToast] = useState("");
      const [tab, setTab] = useState("all");
      const [scopeFilter, setScopeFilter] = useState("all");
      const [query, setQuery] = useState("");
      const [showInstall, setShowInstall] = useState(false);
      const [form, setForm] = useState({
        type: "skill",
        name: "",
        description: "",
        scope: "global",
        sourceType: "inline",
        sourceUrl: "",
        localPath: "",
        url: "",
        command: "",
        args: "",
        content: "",
      });

      const showMsg = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(""), 3500);
      };

      const fetchData = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
          const resp = await fetch("/hub/api/capabilities", { credentials: "same-origin" });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "加载失败");
          setData(json);
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setLoading(false);
        }
      }, []);

      useEffect(() => {
        fetchData();
      }, [fetchData]);

      const categories = data?.skillCategories?.length ? data.skillCategories : DEFAULT_SKILL_CATEGORIES;
      const catByKey = useMemo(() => {
        const m = {};
        for (const c of categories) m[c.key] = c;
        return m;
      }, [categories]);

      const triggerSync = async () => {
        setSyncing(true);
        setError("");
        try {
          const resp = await fetch("/hub/api/capabilities/sync", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: "{}",
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "同步失败");
          setData((prev) => ({
            ...(prev || {}),
            skillCategories: json.skillCategories || prev?.skillCategories,
            items: json.items,
            peers: json.peers,
            conflicts: json.conflicts,
            lastScanAt: json.lastScanAt,
            lastPeerSyncAt: json.lastPeerSyncAt,
          }));
          const pulled = json.result?.peer?.pulled?.length || 0;
          const skills = json.result?.local?.applied?.skills || 0;
          showMsg(`同步完成：拉取 ${pulled} 项，本机分发 ${skills} 项`);
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        } finally {
          setSyncing(false);
        }
      };

      const updateItem = async (id, patch) => {
        try {
          const resp = await fetch("/hub/api/capabilities/update", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id, patch }),
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "更新失败");
          setData((prev) => ({
            ...prev,
            items: (prev?.items || []).map((it) => (it.id === id ? json.item : it)),
          }));
          showMsg("已更新并同步至本机兼容 Agent");
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      };

      const updateSkillCategory = async (skillName, category) => {
        try {
          const payload =
            category === "auto"
              ? { name: skillName, resetCategory: true }
              : { name: skillName, category };
          const resp = await fetch("/hub/api/skills/override", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "分类修改失败");
          if (Array.isArray(json.items)) {
            setData((prev) => ({ ...prev, items: json.items }));
          }
          const catLabel = category === "auto" ? "自动分类" : catByKey[category]?.label || category;
          showMsg(`已将 ${skillName} 设为「${catLabel}」`);
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      };

      const uninstallItem = async (item) => {
        if (!window.confirm(`确定卸载能力 "${item.name}"？将移除同步分发副本。`)) return;
        try {
          const resp = await fetch("/hub/api/capabilities/uninstall", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id: item.id }),
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "卸载失败");
          setData((prev) => ({
            ...prev,
            items: (prev?.items || []).filter((it) => it.id !== item.id),
          }));
          showMsg(`已卸载 ${item.name}`);
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      };

      const submitInstall = async (e) => {
        e.preventDefault();
        try {
          const resp = await fetch("/hub/api/capabilities/install", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(form),
          });
          const json = await resp.json();
          if (!json.ok) throw new Error(json.error || "安装失败");
          setData((prev) => ({ ...prev, items: json.items }));
          setShowInstall(false);
          setForm({
            type: "skill",
            name: "",
            description: "",
            scope: "global",
            sourceType: "inline",
            sourceUrl: "",
            localPath: "",
            url: "",
            command: "",
            args: "",
            content: "",
          });
          showMsg("安装成功，已分发至本机 Agent 并将同步到配对设备");
        } catch (err) {
          setError(err instanceof Error ? err.message : String(err));
        }
      };

      const items = data?.items || [];
      const typeCounts = useMemo(() => {
        const c = { all: items.length };
        for (const it of items) c[it.type] = (c[it.type] || 0) + 1;
        return c;
      }, [items]);

      const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return items
          .filter((it) => (tab === "all" ? true : it.type === tab))
          .filter((it) => (scopeFilter === "all" ? true : it.scope === scopeFilter))
          .filter((it) => {
            if (!q) return true;
            const catLabel = it.category ? catByKey[it.category]?.label || "" : "";
            return (
              String(it.name || "").toLowerCase().includes(q) ||
              String(it.description || "").toLowerCase().includes(q) ||
              String(it.note?.zh || "").toLowerCase().includes(q) ||
              String(catLabel).toLowerCase().includes(q) ||
              String(it.sourceAgent || "").toLowerCase().includes(q) ||
              String(it.sourceDeviceName || "").toLowerCase().includes(q)
            );
          })
          .sort((a, b) => a.type.localeCompare(b.type) || (a.categoryOrder ?? 99) - (b.categoryOrder ?? 99) || a.name.localeCompare(b.name));
      }, [items, tab, scopeFilter, query, catByKey]);

      return h(
        "div",
        { className: "ch-hub-panel" },
        h(
          "div",
          { className: "ch-hub-header" },
          h(
            "div",
            null,
            h("h2", { className: "ch-hub-title" }, "全局能力中心"),
            h(
              "p",
              { className: "ch-hub-sub" },
              "跨设备、跨 Agent 统一管理与同步 Skills、MCP、Rules、Hooks、Plugins 与 Roles。",
            ),
          ),
          h(
            "div",
            { className: "ch-hub-actions" },
            h(
              "button",
              { className: "ch-hub-btn", onClick: triggerSync, disabled: syncing },
              syncing ? "同步中..." : "↻ 立即同步",
            ),
            h(
              "button",
              { className: "ch-hub-btn primary", onClick: () => setShowInstall(true) },
              "+ 安装能力",
            ),
          ),
        ),
        data &&
          h(
            "div",
            { className: "ch-hub-devices" },
            h(
              "div",
              { className: "ch-hub-device-chip" },
              h("span", { className: "ch-hub-dot on" }),
              h("span", { style: { fontWeight: 500 } }, `${data.deviceName || "本机"} (本机)`),
              h(
                "span",
                { style: { color: "var(--dsw-alias-label-tertiary, #7c8290)" } },
                (data.detectedAgents || []).join(" · "),
              ),
            ),
            (data.peers || []).map((peer) =>
              h(
                "div",
                { key: peer.peerId, className: "ch-hub-device-chip" },
                h("span", { className: `ch-hub-dot ${peer.online ? "on" : "off"}` }),
                h("span", { style: { fontWeight: 500 } }, peer.name || peer.peerId),
                h(
                  "span",
                  { style: { color: "var(--dsw-alias-label-tertiary, #7c8290)" } },
                  peer.online ? `${peer.itemCount || 0} 项` : "离线",
                ),
              ),
            ),
          ),
        toast && h("div", { className: "ch-hub-toast ok" }, toast),
        error && h("div", { className: "ch-hub-toast err" }, error),
        (data?.conflicts || []).length > 0 &&
          h(
            "div",
            { className: "ch-hub-toast warn" },
            `检测到 ${data.conflicts.length} 条历史同步冲突（已自动保留备份于 ~/.codexhost/capability-hub/conflicts/）`,
          ),
        h(
          "div",
          { className: "ch-hub-toolbar" },
          h(
            "div",
            { className: "ch-hub-seg" },
            TYPE_TABS.map((t) =>
              h(
                "button",
                {
                  key: t.id,
                  type: "button",
                  className: `ch-hub-seg-btn${tab === t.id ? " active" : ""}`,
                  onClick: () => setTab(t.id),
                },
                h("span", null, t.label),
                h("span", { className: "ch-af-count" }, String(typeCounts[t.id] || 0)),
              ),
            ),
          ),
          h("input", {
            className: "ch-hub-input",
            placeholder: "搜索名称、中文备注、分类或来源设备...",
            value: query,
            onChange: (e) => setQuery(e.target.value),
          }),
          h(
            "select",
            {
              className: "ch-hub-select",
              value: scopeFilter,
              onChange: (e) => setScopeFilter(e.target.value),
            },
            h("option", { value: "all" }, "全部作用域"),
            h("option", { value: "global" }, "全局共享"),
            h("option", { value: "project" }, "项目专属"),
            h("option", { value: "device" }, "设备专属"),
            h("option", { value: "agent" }, "Agent 专属"),
          ),
        ),
        loading
          ? h("p", { className: "ch-hub-sub" }, "正在加载能力清单...")
          : h(
              "div",
              { className: "ch-hub-grid" },
              filtered.map((item) => {
                const isRemoteMcp = item.id.startsWith("remote-mcp:");
                const catInfo = item.category ? catByKey[item.category] : null;
                return h(
                  "div",
                  {
                    key: item.id,
                    className: `ch-hub-card${item.enabled === false ? " disabled" : ""}`,
                  },
                  h(
                    "div",
                    { className: "ch-hub-card-top" },
                    h(
                      "div",
                      { style: { minWidth: 0 } },
                      h("div", { className: "ch-hub-card-name" }, item.name),
                      (item.zh || item.note?.zh) &&
                        h("div", { className: "ch-hub-card-zh" }, item.zh || item.note?.zh),
                    ),
                    h(
                      "span",
                      {
                        className: `ch-hub-tag${
                          item.scope === "global"
                            ? " ok"
                            : item.scope === "device"
                              ? " warn"
                              : ""
                        }`,
                      },
                      SCOPE_LABELS[item.scope] || item.scope,
                    ),
                  ),
                  h(
                    "div",
                    { className: "ch-hub-card-desc" },
                    item.diff || item.note?.diff || item.description || item.id,
                  ),
                  h(
                    "div",
                    { className: "ch-hub-meta" },
                    catInfo &&
                      h(
                        "span",
                        { className: "ch-hub-tag" },
                        h(CategoryIcon, { catKey: catInfo.key, size: 12 }),
                        h("span", null, catInfo.label),
                      ),
                    h("span", null, item.type.toUpperCase()),
                    h("span", null, "·"),
                    h("span", null, harnessLabel(item.sourceAgent)),
                    item.sourceDeviceName && h("span", null, `· ${item.sourceDeviceName}`),
                    item.syncStatus &&
                      h("span", null, `· ${SYNC_LABELS[item.syncStatus] || item.syncStatus}`),
                  ),
                  h(
                    "div",
                    { className: "ch-hub-card-foot" },
                    h(
                      "div",
                      { style: { display: "flex", gap: "6px", alignItems: "center", flexWrap: "wrap" } },
                      !isRemoteMcp &&
                        h(
                          "button",
                          {
                            type: "button",
                            className: "ch-hub-btn ghost",
                            onClick: () => updateItem(item.id, { enabled: item.enabled === false }),
                          },
                          item.enabled === false ? "启用" : "禁用",
                        ),
                      isRemoteMcp &&
                        h(
                          "button",
                          {
                            type: "button",
                            className: `ch-hub-btn${item.remoteBridgeEnabled ? " primary" : ""}`,
                            style: { padding: "3px 9px", fontSize: "11.5px" },
                            onClick: () =>
                              updateItem(item.id, {
                                remoteBridgeEnabled: !item.remoteBridgeEnabled,
                              }),
                          },
                          item.remoteBridgeEnabled ? "✓ 远程 MCP 已桥接" : "启用远程 MCP 桥接",
                        ),
                      item.type === "skill" &&
                        h(
                          "select",
                          {
                            className: "ch-sg-cat-select",
                            style: { height: "24px", fontSize: "11px" },
                            value: item.manualCategory ? item.category : "auto",
                            title: "调整技能分类",
                            onChange: (e) => updateSkillCategory(item.name, e.target.value),
                          },
                          h("option", { value: "auto" }, `自动分类（${item.autoCategoryLabel || "其他"}）`),
                          categories.map((c) =>
                            h("option", { key: c.key, value: c.key }, c.label),
                          ),
                        ),
                      !isRemoteMcp &&
                        item.portable &&
                        h(
                          "select",
                          {
                            className: "ch-sg-cat-select",
                            value: item.scope,
                            title: "同步作用域",
                            onChange: (e) => updateItem(item.id, { scope: e.target.value }),
                          },
                          h("option", { value: "global" }, "全局"),
                          h("option", { value: "device" }, "仅本机"),
                          h("option", { value: "agent" }, "单 Agent"),
                        ),
                    ),
                    !isRemoteMcp &&
                      ["skill", "mcp", "rule", "role"].includes(item.type) &&
                      h(
                        "button",
                        {
                          type: "button",
                          className: "ch-hub-btn danger-ghost",
                          onClick: () => uninstallItem(item),
                        },
                        "卸载",
                      ),
                  ),
                );
              }),
            ),
        showInstall &&
          h(
            "div",
            {
              className: "ch-hub-modal-backdrop",
              onClick: (e) => e.target === e.currentTarget && setShowInstall(false),
            },
            h(
              "form",
              { className: "ch-hub-modal", onSubmit: submitInstall },
              h(
                "h3",
                { style: { margin: 0, fontSize: "15px", fontWeight: 550 } },
                "安装新能力（自动跨 Agent / 跨设备同步）",
              ),
              h(
                "div",
                { style: { display: "flex", gap: "8px" } },
                h(
                  "label",
                  { className: "ch-hub-field", style: { flex: 1 } },
                  "类型",
                  h(
                    "select",
                    {
                      className: "ch-hub-select",
                      value: form.type,
                      onChange: (e) => setForm({ ...form, type: e.target.value }),
                    },
                    h("option", { value: "skill" }, "Skill"),
                    h("option", { value: "mcp" }, "MCP Server"),
                    h("option", { value: "rule" }, "Rule"),
                    h("option", { value: "role" }, "Role"),
                  ),
                ),
                h(
                  "label",
                  { className: "ch-hub-field", style: { flex: 1 } },
                  "作用域",
                  h(
                    "select",
                    {
                      className: "ch-hub-select",
                      value: form.scope,
                      onChange: (e) => setForm({ ...form, scope: e.target.value }),
                    },
                    h("option", { value: "global" }, "全局共享（跨设备+跨 Agent）"),
                    h("option", { value: "device" }, "仅本机设备"),
                    h("option", { value: "agent" }, "单 Agent"),
                  ),
                ),
              ),
              h(
                "label",
                { className: "ch-hub-field" },
                "名称",
                h("input", {
                  className: "ch-hub-input",
                  required: true,
                  placeholder: "例如: my-skill 或 docs-mcp",
                  value: form.name,
                  onChange: (e) => setForm({ ...form, name: e.target.value }),
                }),
              ),
              h(
                "label",
                { className: "ch-hub-field" },
                "简介",
                h("input", {
                  className: "ch-hub-input",
                  placeholder: "简短说明用途",
                  value: form.description,
                  onChange: (e) => setForm({ ...form, description: e.target.value }),
                }),
              ),
              form.type === "skill" &&
                h(
                  React.Fragment,
                  null,
                  h(
                    "label",
                    { className: "ch-hub-field" },
                    "安装来源",
                    h(
                      "select",
                      {
                        className: "ch-hub-select",
                        value: form.sourceType,
                        onChange: (e) => setForm({ ...form, sourceType: e.target.value }),
                      },
                      h("option", { value: "inline" }, "直接编写 SKILL.md"),
                      h("option", { value: "github" }, "GitHub 仓库 URL"),
                      h("option", { value: "local" }, "本机目录绝对路径"),
                    ),
                  ),
                  form.sourceType === "github" &&
                    h("input", {
                      className: "ch-hub-input",
                      placeholder: "https://github.com/owner/repo.git",
                      value: form.sourceUrl,
                      onChange: (e) => setForm({ ...form, sourceUrl: e.target.value }),
                    }),
                  form.sourceType === "local" &&
                    h("input", {
                      className: "ch-hub-input",
                      placeholder: "/path/to/skill-dir",
                      value: form.localPath,
                      onChange: (e) => setForm({ ...form, localPath: e.target.value }),
                    }),
                  form.sourceType === "inline" &&
                    h("textarea", {
                      className: "ch-hub-textarea",
                      rows: 6,
                      placeholder: "填写 Skill Markdown 指令内容...",
                      value: form.content,
                      onChange: (e) => setForm({ ...form, content: e.target.value }),
                    }),
                ),
              form.type === "mcp" &&
                h(
                  React.Fragment,
                  null,
                  h(
                    "label",
                    { className: "ch-hub-field" },
                    "远程 HTTP/SSE MCP URL（优先，跨平台通用）",
                    h("input", {
                      className: "ch-hub-input",
                      placeholder: "https://example.com/mcp",
                      value: form.url,
                      onChange: (e) => setForm({ ...form, url: e.target.value }),
                    }),
                  ),
                  h(
                    "label",
                    { className: "ch-hub-field" },
                    "或本地 Stdio 命令 + 参数",
                    h("input", {
                      className: "ch-hub-input",
                      placeholder: "例如: npx",
                      value: form.command,
                      onChange: (e) => setForm({ ...form, command: e.target.value }),
                    }),
                    h("input", {
                      className: "ch-hub-input",
                      placeholder: "参数（空格分隔），例如: -y @modelcontextprotocol/server-filesystem /tmp",
                      value: form.args,
                      onChange: (e) => setForm({ ...form, args: e.target.value }),
                    }),
                  ),
                ),
              (form.type === "rule" || form.type === "role") &&
                h(
                  "label",
                  { className: "ch-hub-field" },
                  "Markdown 内容",
                  h("textarea", {
                    className: "ch-hub-textarea",
                    rows: 6,
                    required: true,
                    placeholder: "输入 Rule 或 Role 提示词正文...",
                    value: form.content,
                    onChange: (e) => setForm({ ...form, content: e.target.value }),
                  }),
                ),
              h(
                "div",
                { style: { display: "flex", justifyContent: "flex-end", gap: "8px", marginTop: "6px" } },
                h(
                  "button",
                  { type: "button", className: "ch-hub-btn", onClick: () => setShowInstall(false) },
                  "取消",
                ),
                h("button", { type: "submit", className: "ch-hub-btn primary" }, "安装并同步"),
              ),
            ),
          ),
      );
    }

    // ---- Goal 2 Component C: Categorized Skill Library in Composer (`conversation.input.left`) ----
    function insertTextIntoComposer(text) {
      const textarea =
        document.querySelector('textarea[data-composer-input], textarea[placeholder], main textarea') ||
        document.querySelector("textarea");
      if (textarea) {
        textarea.focus();
        const proto = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, "value");
        const start = textarea.selectionStart ?? textarea.value.length;
        const end = textarea.selectionEnd ?? textarea.value.length;
        const prefix = start > 0 && !/\s$/u.test(textarea.value.slice(0, start)) ? " " : "";
        const nextVal = textarea.value.slice(0, start) + prefix + text + " " + textarea.value.slice(end);
        if (proto?.set) proto.set.call(textarea, nextVal);
        else textarea.value = nextVal;
        const cursor = start + prefix.length + text.length + 1;
        textarea.setSelectionRange?.(cursor, cursor);
        textarea.dispatchEvent(new Event("input", { bubbles: true }));
        return true;
      }
      const editable =
        document.querySelector('main [contenteditable="true"], [role="textbox"][contenteditable="true"]') ||
        document.querySelector('[contenteditable="true"]');
      if (editable) {
        editable.focus();
        try {
          document.execCommand("insertText", false, ` ${text} `);
        } catch {
          editable.textContent = (editable.textContent || "") + ` ${text} `;
          editable.dispatchEvent(new Event("input", { bubbles: true }));
        }
        return true;
      }
      return false;
    }

    function PuzzleIcon() {
      return h(
        "svg",
        {
          width: 15,
          height: 15,
          viewBox: "0 0 24 24",
          fill: "#65c466",
          style: { flexShrink: 0, display: "block" },
        },
        h("path", {
          d: "M20.5 11H19V7a2 2 0 0 0-2-2h-4V3.5a2.5 2.5 0 0 0-5 0V5H4a2 2 0 0 0-2 2v3.8h1.5a2.7 2.7 0 0 1 0 5.4H2V20a2 2 0 0 0 2 2h3.8v-1.5a2.7 2.7 0 0 1 5.4 0V22H17a2 2 0 0 0 2-2v-4h1.5a2.5 2.5 0 0 0 0-5Z",
        }),
      );
    }

    function RefreshIcon() {
      return h(
        "svg",
        {
          width: 14,
          height: 14,
          viewBox: "0 0 24 24",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: 1.9,
          strokeLinecap: "round",
          strokeLinejoin: "round",
        },
        h("path", { d: "M21 12a9 9 0 1 1-2.64-6.36" }),
        h("path", { d: "M21 3v6h-6" }),
      );
    }

    async function copyToClipboard(text) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(text);
          return true;
        }
      } catch {
        // fallback below
      }
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        return true;
      } catch {
        return false;
      }
    }

    function QuickSkillPicker({ openHub }) {
      const [open, setOpen] = useState(false);
      const [skills, setSkills] = useState([]);
      const [categories, setCategories] = useState(DEFAULT_SKILL_CATEGORIES);
      const [loading, setLoading] = useState(false);
      const [query, setQuery] = useState("");
      const [activeCat, setActiveCat] = useState(null);
      const [selectedSkillName, setSelectedSkillName] = useState(null);
      const [editingNote, setEditingNote] = useState(false);
      const [noteDraft, setNoteDraft] = useState({
        zh: "",
        capabilities: "",
        fits: "",
        notFits: "",
        diff: "",
        example: "",
      });
      const [saving, setSaving] = useState(false);
      const [feedback, setFeedback] = useState("");
      const [copiedKey, setCopiedKey] = useState("");
      const [rawMdOpen, setRawMdOpen] = useState(false);
      const [rawMdText, setRawMdText] = useState("");
      const [rawMdLoading, setRawMdLoading] = useState(false);
      const [popoverStyle, setPopoverStyle] = useState({});
      const boxRef = useRef(null);

      const updatePopoverPosition = useCallback(() => {
        const el = boxRef.current;
        if (!el || typeof window === "undefined") return;
        const rect = el.getBoundingClientRect();
        const pad = 16;
        const gap = 10;
        const width = Math.min(452, window.innerWidth - pad * 2);
        const left = Math.max(pad, Math.min(rect.left, window.innerWidth - width - pad));
        const spaceAbove = rect.top - gap - pad;
        const spaceBelow = window.innerHeight - rect.bottom - gap - pad;
        if (spaceAbove >= 320 || spaceAbove >= spaceBelow) {
          const maxHeight = Math.max(240, Math.min(620, spaceAbove));
          setPopoverStyle({
            left: `${Math.round(left)}px`,
            bottom: `${Math.round(window.innerHeight - rect.top + gap)}px`,
            top: "auto",
            width: `${Math.round(width)}px`,
            maxHeight: `${Math.round(maxHeight)}px`,
          });
        } else {
          const maxHeight = Math.max(240, Math.min(620, spaceBelow));
          setPopoverStyle({
            left: `${Math.round(left)}px`,
            top: `${Math.round(rect.bottom + gap)}px`,
            bottom: "auto",
            width: `${Math.round(width)}px`,
            maxHeight: `${Math.round(maxHeight)}px`,
          });
        }
      }, []);

      useLayoutEffect(() => {
        if (!open) return;
        updatePopoverPosition();
        window.addEventListener("resize", updatePopoverPosition);
        window.addEventListener("scroll", updatePopoverPosition, true);
        return () => {
          window.removeEventListener("resize", updatePopoverPosition);
          window.removeEventListener("scroll", updatePopoverPosition, true);
        };
      }, [open, updatePopoverPosition]);

      const flashFeedback = (msg) => {
        setFeedback(msg);
        setTimeout(() => setFeedback((cur) => (cur === msg ? "" : cur)), 2500);
      };

      const flashCopied = (key) => {
        setCopiedKey(key);
        setTimeout(() => setCopiedKey((cur) => (cur === key ? "" : cur)), 1600);
      };

      const applyItemsResponse = useCallback((json) => {
        if (!json?.ok || !Array.isArray(json.items)) return;
        if (Array.isArray(json.skillCategories) && json.skillCategories.length > 0) {
          setCategories(json.skillCategories);
        }
        setSkills(
          json.items
            .filter((i) => i.type === "skill" && i.enabled !== false)
            .sort(
              (a, b) =>
                (a.categoryOrder ?? 99) - (b.categoryOrder ?? 99) ||
                a.name.localeCompare(b.name),
            ),
        );
      }, []);

      const loadSkills = useCallback(
        async (forceSync = false) => {
          setLoading(true);
          try {
            const resp = forceSync
              ? await fetch("/hub/api/capabilities/sync", {
                  method: "POST",
                  credentials: "same-origin",
                  headers: { "content-type": "application/json" },
                  body: "{}",
                })
              : await fetch("/hub/api/capabilities", { credentials: "same-origin" });
            applyItemsResponse(await resp.json());
          } catch {
            // ignore
          } finally {
            setLoading(false);
          }
        },
        [applyItemsResponse],
      );

      useEffect(() => {
        if (open) {
          loadSkills(false);
        } else {
          setQuery("");
          setActiveCat(null);
          setSelectedSkillName(null);
          setEditingNote(false);
          setRawMdOpen(false);
          setRawMdText("");
          setFeedback("");
        }
      }, [open, loadSkills]);

      useEffect(() => {
        if (!open) return;
        const onDocMouseDown = (e) => {
          if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
        };
        const onKeyDown = (e) => {
          if (e.key === "Escape") {
            if (editingNote) setEditingNote(false);
            else if (selectedSkillName) {
              setSelectedSkillName(null);
              setRawMdOpen(false);
            } else if (activeCat) setActiveCat(null);
            else setOpen(false);
          }
        };
        document.addEventListener("mousedown", onDocMouseDown);
        document.addEventListener("keydown", onKeyDown);
        return () => {
          document.removeEventListener("mousedown", onDocMouseDown);
          document.removeEventListener("keydown", onKeyDown);
        };
      }, [open, activeCat, selectedSkillName, editingNote]);

      const catByKey = useMemo(() => {
        const m = {};
        for (const c of categories) m[c.key] = c;
        return m;
      }, [categories]);

      const groupedCategories = useMemo(() => {
        const buckets = new Map();
        for (const c of categories) buckets.set(c.key, []);
        for (const s of skills) {
          const k = buckets.has(s.category) ? s.category : "other";
          buckets.get(k).push(s);
        }
        return categories
          .map((c) => ({ ...c, items: buckets.get(c.key) || [] }))
          .filter((c) => c.items.length > 0);
      }, [categories, skills]);

      const selectedSkill = useMemo(
        () => (selectedSkillName ? skills.find((s) => s.name === selectedSkillName) || null : null),
        [selectedSkillName, skills],
      );

      const searchResults = useMemo(() => {
        const needle = query.trim().toLowerCase();
        if (!needle) return null;
        return skills.filter((s) => {
          const catLabel = catByKey[s.category]?.label || "";
          return (
            s.name.toLowerCase().includes(needle) ||
            String(s.zh || "").toLowerCase().includes(needle) ||
            String(s.description || "").toLowerCase().includes(needle) ||
            String(s.diff || "").toLowerCase().includes(needle) ||
            catLabel.toLowerCase().includes(needle)
          );
        });
      }, [skills, query, catByKey]);

      const activeCategoryObj = useMemo(
        () => (activeCat ? groupedCategories.find((c) => c.key === activeCat) || null : null),
        [activeCat, groupedCategories],
      );

      const openDetail = (skill) => {
        setSelectedSkillName(skill.name);
        setEditingNote(false);
        setRawMdOpen(false);
        setRawMdText("");
        setFeedback("");
      };

      const startEditing = (skill) => {
        setNoteDraft({
          zh: skill.detailZh || skill.zh || "",
          capabilities: (skill.capabilities || []).join("\n"),
          fits: (skill.fits || []).join("\n"),
          notFits: (skill.notFits || []).join("\n"),
          diff: skill.diff || "",
          example: skill.example || "",
        });
        setEditingNote(true);
        setRawMdOpen(false);
      };

      const saveNoteDraft = async (skill) => {
        setSaving(true);
        try {
          const splitLines = (str) =>
            String(str || "")
              .split(/\r?\n/u)
              .map((l) => l.trim())
              .filter(Boolean);
          const resp = await fetch("/hub/api/skills/override", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              name: skill.name,
              note: {
                zh: noteDraft.zh,
                capabilities: splitLines(noteDraft.capabilities),
                fits: splitLines(noteDraft.fits),
                notFits: splitLines(noteDraft.notFits),
                diff: noteDraft.diff,
                example: noteDraft.example,
              },
            }),
          });
          const json = await resp.json();
          if (json?.ok) {
            applyItemsResponse(json);
            setEditingNote(false);
            flashFeedback("说明已保存，并将自动同步到配对设备与 DSH");
          }
        } catch {
          // ignore
        } finally {
          setSaving(false);
        }
      };

      const resetNoteToDefault = async (skill) => {
        setSaving(true);
        try {
          const resp = await fetch("/hub/api/skills/override", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ name: skill.name, resetNote: true }),
          });
          const json = await resp.json();
          if (json?.ok) {
            applyItemsResponse(json);
            setEditingNote(false);
            flashFeedback("已恢复默认说明");
          }
        } catch {
          // ignore
        } finally {
          setSaving(false);
        }
      };

      const handleCategoryChange = async (skill, nextCategory) => {
        setSaving(true);
        try {
          const payload =
            nextCategory === "auto"
              ? { name: skill.name, resetCategory: true }
              : { name: skill.name, category: nextCategory };
          const resp = await fetch("/hub/api/skills/override", {
            method: "POST",
            credentials: "same-origin",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload),
          });
          const json = await resp.json();
          if (json?.ok) {
            applyItemsResponse(json);
            const lbl = nextCategory === "auto" ? "自动分类" : catByKey[nextCategory]?.label || nextCategory;
            flashFeedback(`分类已更新为「${lbl}」`);
          }
        } catch {
          // ignore
        } finally {
          setSaving(false);
        }
      };

      const toggleRawSkillMd = async (skill) => {
        if (rawMdOpen) {
          setRawMdOpen(false);
          return;
        }
        setRawMdOpen(true);
        setRawMdLoading(true);
        try {
          const resp = await fetch(`/hub/api/skills/raw?name=${encodeURIComponent(skill.name)}`, {
            credentials: "same-origin",
          });
          const json = await resp.json();
          setRawMdText(json?.ok ? json.content : json?.error || "无法读取 SKILL.md");
        } catch {
          setRawMdText("读取 SKILL.md 失败");
        } finally {
          setRawMdLoading(false);
        }
      };

      const pickSkill = (skill) => {
        const rawPath = skill.localSkillPath || skill.sourcePath || skill.resolvedPath || "";
        const isWinPath = /^[A-Za-z]:\\/u.test(rawPath) || rawPath.startsWith("\\\\");
        const sep = isWinPath ? "\\" : "/";
        const skillMd = rawPath
          ? /[\\/]SKILL\.md$/iu.test(rawPath) || /^SKILL\.md$/iu.test(rawPath)
            ? rawPath
            : `${rawPath.replace(/[\\/]+$/u, "")}${sep}SKILL.md`
          : "";
        const refText = skillMd
          ? `[$${skill.name}](${skillMd.includes(" ") ? `<${skillMd}>` : skillMd} "Read this skill")`
          : `$${skill.name}`;
        insertTextIntoComposer(refText);
        setOpen(false);
      };

      const renderSkillRow = (s, showCategoryTag) => {
        const catInfo = catByKey[s.category] || catByKey.other;
        const sourceTag = s.extractedFromPlugin ? "插件" : "用户";
        return h(
          "div",
          {
            key: s.id,
            className: "ch-sg-skill-row",
            "data-ch-sg-skill": s.name,
            role: "button",
            tabIndex: 0,
            onClick: () => openDetail(s),
            onKeyDown: (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                openDetail(s);
              }
            },
          },
          h(
            "div",
            { className: "ch-sg-skill-left" },
            h(
              "div",
              { className: "ch-sg-skill-title-line" },
              h("span", { className: "ch-sg-skill-name" }, s.name),
              showCategoryTag &&
                catInfo &&
                h("span", { className: "ch-sg-pill-muted" }, catInfo.label),
              h("span", { className: "ch-sg-pill-muted" }, sourceTag),
              s.noteEdited && h("span", { className: "ch-sg-pill-blue" }, "自定义说明"),
              s.manualCategory && h("span", { className: "ch-sg-pill-blue" }, "手动分类"),
            ),
            (s.zh || s.description) &&
              h("div", { className: "ch-sg-skill-summary" }, s.zh || s.description),
          ),
          h(
            "button",
            {
              type: "button",
              className: "ch-sg-insert-btn",
              onClick: (e) => {
                e.stopPropagation();
                pickSkill(s);
              },
            },
            "插入",
          ),
        );
      };

      const renderDetailView = (skill) => {
        const sourceTag = skill.extractedFromPlugin ? "插件" : "用户";
        const catLabel = skill.categoryLabel || catByKey[skill.category]?.label || "其他";
        const autoLabel = skill.autoCategoryLabel || catByKey[skill.autoCategory]?.label || "其他";

        return h(
          "div",
          { className: "ch-sg-detail", "data-ch-sg-detail": skill.name },
          // Title & badges + one-line summary
          h(
            "div",
            { className: "ch-sg-detail-head" },
            h(
              "div",
              { className: "ch-sg-detail-title-row" },
              h("span", { className: "ch-sg-detail-name" }, skill.name),
              h("span", { className: "ch-sg-pill-muted" }, catLabel),
              h("span", { className: "ch-sg-pill-muted" }, sourceTag),
              skill.manualCategory && h("span", { className: "ch-sg-pill-blue" }, "手动修改"),
              skill.noteEdited && h("span", { className: "ch-sg-pill-blue" }, "说明已编辑"),
            ),
            (skill.detailZh || skill.zh) &&
              h("div", { className: "ch-sg-detail-zh" }, skill.detailZh || skill.zh),
          ),
          feedback && h("div", { className: "ch-sg-saved-banner" }, feedback),

          // Inline 6-field editor (when editingNote is true)
          editingNote
            ? h(
                "div",
                { className: "ch-sg-editor", "data-ch-sg-editor": "1" },
                h(
                  "div",
                  { className: "ch-sg-editor-hint" },
                  "说明保存在 skill-overrides.json（与 ~/.dsh/skill-groups/overrides.json 实时互通、跨设备同步）；列表项采用“一行一条”，留空则回退到默认说明。",
                ),
                h(
                  "div",
                  { className: "ch-sg-detail-actions" },
                  h(
                    "button",
                    {
                      type: "button",
                      className: "ch-sg-btn blue",
                      disabled: saving,
                      onClick: () => saveNoteDraft(skill),
                    },
                    saving ? "保存中..." : "保存说明",
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "ch-sg-btn",
                      disabled: saving,
                      onClick: () => setEditingNote(false),
                    },
                    "取消",
                  ),
                  h(
                    "button",
                    {
                      type: "button",
                      className: "ch-sg-btn",
                      disabled: saving || !skill.noteEdited,
                      onClick: () => resetNoteToDefault(skill),
                    },
                    "恢复默认",
                  ),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "一句话说明（防混淆备注）"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 2,
                    value: noteDraft.zh,
                    onChange: (e) => setNoteDraft({ ...noteDraft, zh: e.target.value }),
                    placeholder: skill.defaultNote?.zh || "一句话概括这个技能的用途",
                  }),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "核心能力（一行一条）"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 4,
                    value: noteDraft.capabilities,
                    onChange: (e) => setNoteDraft({ ...noteDraft, capabilities: e.target.value }),
                    placeholder: "每行一条核心能力",
                  }),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "适合（一行一条）"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 3,
                    value: noteDraft.fits,
                    onChange: (e) => setNoteDraft({ ...noteDraft, fits: e.target.value }),
                    placeholder: "每行一条适用场景",
                  }),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "不适合（一行一条）"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 3,
                    value: noteDraft.notFits,
                    onChange: (e) => setNoteDraft({ ...noteDraft, notFits: e.target.value }),
                    placeholder: "每行一条不适用场景或替代技能",
                  }),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "与相似技能的区别"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 3,
                    value: noteDraft.diff,
                    onChange: (e) => setNoteDraft({ ...noteDraft, diff: e.target.value }),
                    placeholder: "说明与相近技能的分工差异",
                  }),
                ),
                h(
                  "label",
                  { className: "ch-sg-field" },
                  h("span", { className: "ch-sg-field-label" }, "调用示例"),
                  h("textarea", {
                    className: "ch-sg-textarea",
                    rows: 2,
                    value: noteDraft.example,
                    onChange: (e) => setNoteDraft({ ...noteDraft, example: e.target.value }),
                    placeholder: `/${skill.name} 示例任务描述`,
                  }),
                ),
              )
            : null,

          // Primary action bar
          h(
            "div",
            { className: "ch-sg-detail-actions" },
            h(
              "button",
              {
                type: "button",
                className: "ch-sg-btn blue",
                onClick: () => pickSkill(skill),
              },
              "插入到输入框",
            ),
            h(
              "button",
              {
                type: "button",
                className: "ch-sg-btn",
                onClick: async () => {
                  await copyToClipboard(`/${skill.name}`);
                  flashCopied("cmd");
                },
              },
              copiedKey === "cmd" ? "已复制 ✓" : "复制命令",
            ),
            h(
              "button",
              {
                type: "button",
                className: "ch-sg-btn",
                "data-ch-sg-edit-btn": "1",
                onClick: () => (editingNote ? setEditingNote(false) : startEditing(skill)),
              },
              editingNote ? "取消编辑" : "编辑说明",
            ),
            h(
              "button",
              {
                type: "button",
                className: "ch-sg-btn",
                onClick: () => toggleRawSkillMd(skill),
              },
              rawMdOpen ? "收起 SKILL.md" : "查看 SKILL.md",
            ),
          ),

          // Read-only structured metadata sections (hidden while editor is expanded)
          !editingNote &&
            h(
              React.Fragment,
              null,
              skill.capabilities?.length > 0 &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "核心能力"),
                  h(
                    "ul",
                    { className: "ch-sg-ul" },
                    skill.capabilities.map((line, i) => h("li", { key: i }, line)),
                  ),
                ),
              skill.fits?.length > 0 &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "适合"),
                  h(
                    "ul",
                    { className: "ch-sg-ul" },
                    skill.fits.map((line, i) => h("li", { key: i }, line)),
                  ),
                ),
              skill.notFits?.length > 0 &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "不适合"),
                  h(
                    "ul",
                    { className: "ch-sg-ul" },
                    skill.notFits.map((line, i) => h("li", { key: i }, line)),
                  ),
                ),
              skill.diff &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "与相似技能的区别"),
                  h("div", { className: "ch-sg-prose" }, skill.diff),
                ),
              skill.example &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "调用示例"),
                  h(
                    "div",
                    { className: "ch-sg-codebox" },
                    skill.example,
                    h(
                      "button",
                      {
                        type: "button",
                        className: "ch-sg-code-copy",
                        onClick: async () => {
                          await copyToClipboard(skill.example);
                          flashCopied("example");
                        },
                      },
                      copiedKey === "example" ? "已复制" : "复制",
                    ),
                  ),
                ),
              !skill.capabilities?.length &&
                !skill.fits?.length &&
                !skill.notFits?.length &&
                !skill.diff &&
                skill.description &&
                h(
                  "div",
                  { className: "ch-sg-sec" },
                  h("div", { className: "ch-sg-sec-label" }, "原始说明"),
                  h("div", { className: "ch-sg-prose" }, skill.description),
                ),
            ),

          // Inline SKILL.md source preview
          rawMdOpen &&
            h(
              "div",
              { className: "ch-sg-raw-md" },
              rawMdLoading ? "正在读取 SKILL.md..." : rawMdText,
            ),

          // Category selector row (自动分类 / 手动分类)
          h(
            "div",
            { className: "ch-sg-cat-bar" },
            h("span", { className: "ch-sg-sec-label" }, "分类"),
            h(
              "select",
              {
                className: "ch-sg-cat-select",
                "data-ch-sg-cat-select": "1",
                value: skill.manualCategory ? skill.category : "auto",
                disabled: saving,
                onChange: (e) => handleCategoryChange(skill, e.target.value),
              },
              h("option", { value: "auto" }, `自动分类（${autoLabel}）`),
              categories.map((c) => h("option", { key: c.key, value: c.key }, c.label)),
            ),
            h(
              "span",
              {
                style: {
                  fontSize: "11.5px",
                  color: skill.manualCategory ? "#60a5fa" : "var(--dsw-alias-label-tertiary, #7c8290)",
                },
              },
              skill.manualCategory ? "手动修改" : "自动分类",
            ),
          ),

          // Bottom path & copy actions
          skill.localSkillPath &&
            h(
              "div",
              { className: "ch-sg-path-block" },
              h("div", { className: "ch-sg-path-text" }, skill.localSkillPath),
              h(
                "div",
                { className: "ch-sg-detail-actions" },
                h(
                  "button",
                  {
                    type: "button",
                    className: "ch-sg-btn",
                    onClick: async () => {
                      await copyToClipboard(skill.localSkillPath);
                      flashCopied("path");
                    },
                  },
                  copiedKey === "path" ? "已复制 ✓" : "复制路径",
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "ch-sg-btn",
                    onClick: () => toggleRawSkillMd(skill),
                  },
                  rawMdOpen ? "收起 SKILL.md" : "查看 SKILL.md",
                ),
              ),
            ),
        );
      };

      const showingDetail = Boolean(selectedSkill);
      const showingSearch = !showingDetail && Boolean(searchResults);
      const showingCategory = !showingDetail && !showingSearch && Boolean(activeCategoryObj);

      return h(
        "div",
        { ref: boxRef, className: "ch-sg-wrap" },
        h(
          "button",
          {
            type: "button",
            className: `ch-sg-trigger${open ? " open" : ""}`,
            "data-ch-hub-skill-picker": "1",
            onClick: () => setOpen((v) => !v),
            title: "分类技能库（跨设备同步）",
          },
          h(PuzzleIcon),
          h("span", null, "技能"),
        ),
        open &&
          h(
            "div",
            {
              className: "ch-sg-popover",
              "data-ch-hub-skill-popover": "1",
              style: popoverStyle,
            },
            // Adaptive header bar for Level 1 / Level 2 / Level 3
            h(
              "div",
              { className: "ch-sg-head" },
              (showingDetail || showingCategory) &&
                h(
                  "button",
                  {
                    type: "button",
                    className: "ch-sg-head-back",
                    "data-ch-sg-back": "1",
                    onClick: () => {
                      if (showingDetail) {
                        setSelectedSkillName(null);
                        setEditingNote(false);
                        setRawMdOpen(false);
                      } else {
                        setActiveCat(null);
                      }
                    },
                    title: "返回上一级",
                  },
                  "←",
                ),
              h(
                "span",
                { className: "ch-sg-head-title" },
                showingDetail
                  ? selectedSkill.name
                  : showingCategory
                    ? activeCategoryObj.label
                    : "技能库",
              ),
              !showingDetail
                ? h(
                    "div",
                    { className: "ch-sg-search-box" },
                    h("input", {
                      className: "ch-sg-search",
                      autoFocus: true,
                      placeholder: "搜索名称 / 描述 / 分类",
                      value: query,
                      onChange: (e) => setQuery(e.target.value),
                    }),
                    query &&
                      h(
                        "button",
                        {
                          type: "button",
                          className: "ch-sg-search-clear",
                          onClick: () => setQuery(""),
                          title: "清空搜索",
                        },
                        "×",
                      ),
                  )
                : h("div", { style: { flex: 1 } }),
              h(
                "button",
                {
                  type: "button",
                  className: `ch-sg-refresh${loading ? " spinning" : ""}`,
                  onClick: () => loadSkills(true),
                  title: "刷新并同步技能库",
                },
                h(RefreshIcon),
              ),
            ),

            // Body: Level 3 Detail OR Search Results OR Level 2 Category Skills OR Level 1 Categories
            h(
              "div",
              { className: "ch-sg-body" },
              loading && skills.length === 0
                ? h("div", { className: "ch-sg-empty" }, "正在加载技能库...")
                : showingDetail
                  ? renderDetailView(selectedSkill)
                  : showingSearch
                    ? searchResults.length === 0
                      ? h("div", { className: "ch-sg-empty" }, "未找到匹配的技能")
                      : h(
                          React.Fragment,
                          null,
                          h(
                            "div",
                            { className: "ch-sg-list-caption" },
                            `搜索结果 · ${searchResults.length} 个技能（点击查看详情与编辑说明）`,
                          ),
                          searchResults.map((s) => renderSkillRow(s, true)),
                        )
                    : showingCategory
                      ? h(
                          React.Fragment,
                          null,
                          h(
                            "div",
                            { className: "ch-sg-list-caption" },
                            `${activeCategoryObj.label} · ${activeCategoryObj.items.length} 个技能`,
                          ),
                          activeCategoryObj.items.map((s) => renderSkillRow(s, false)),
                        )
                      : groupedCategories.length === 0
                        ? h("div", { className: "ch-sg-empty" }, "暂无可用技能")
                        : groupedCategories.map((cat) =>
                            h(
                              "button",
                              {
                                key: cat.key,
                                type: "button",
                                className: "ch-sg-cat-row",
                                "data-ch-sg-cat": cat.key,
                                onClick: () => setActiveCat(cat.key),
                              },
                              h(
                                "span",
                                { className: "ch-sg-cat-left" },
                                h(
                                  "span",
                                  { className: "ch-sg-cat-icon" },
                                  h(CategoryIcon, { catKey: cat.key, size: 15 }),
                                ),
                                h("span", { className: "ch-sg-cat-label" }, cat.label),
                              ),
                              h(
                                "span",
                                { className: "ch-sg-cat-right" },
                                h("span", null, `${cat.items.length} 个`),
                                h("span", { style: { fontSize: "14px", lineHeight: 1 } }, "›"),
                              ),
                            ),
                          ),
            ),

            // Footer bar
            h(
              "div",
              { className: "ch-sg-foot" },
              h("span", null, `${skills.length} 个技能 · 跨设备同步（与 DSH 互通）`),
              h(
                "div",
                { className: "ch-sg-foot-actions" },
                h(
                  "span",
                  { style: { fontSize: "11px", opacity: 0.75 } },
                  "分类与说明可手动调整",
                ),
                h(
                  "button",
                  {
                    type: "button",
                    className: "ch-sg-foot-btn",
                    onClick: () => {
                      setOpen(false);
                      openHub();
                    },
                  },
                  "管理",
                ),
              ),
            ),
          ),
      );
    }

    // ---- Cordis Client Plugin Entry ----
    exportsObj.name = "codexhost-unified-hub";
    exportsObj.inject = ["slots", "layout", "uiWorkspace", "sessions", "workspaces"];
    exportsObj.apply = (ctx) => {
      const store = createHubStore();

      const refreshHandoffs = () => {
        fetch("/hub/api/handoffs", { credentials: "same-origin" })
          .then((r) => (r.ok ? r.json() : null))
          .then((g) => g && store.setHandoffGraph(g))
          .catch(() => {});
      };

      ctx.effect(() => {
        refreshHandoffs();
        const timer = setInterval(refreshHandoffs, 15_000);
        return () => clearInterval(timer);
      }, "codexhost-unified-hub: poll handoff graph");

      // Goal 1: Sidebar Agent Filter + Handoff Aggregation Bar + Workspace Filtering
      ctx.slots.inject("sidebar.primary.action", () =>
        ctx.slots.register(
          {
            name: "sidebar.primary.action",
            id: "codexhost-unified-hub.agent-filter",
            order: 99,
            inject: () => ({
              store,
              sessionsList: ctx.sessions.list,
              workspacesList: ctx.workspaces?.list,
            }),
          },
          AgentFilterBar,
        ),
      );

      // Goal 1: Sidebar Session Row Filter & Relay Badge
      ctx.slots.inject("sidebar.session.row.titlePrefix", () =>
        ctx.slots.register(
          {
            name: "sidebar.session.row.titlePrefix",
            id: "codexhost-unified-hub.row-overlay",
            order: 5,
            inject: () => ({ store, sessionsList: ctx.sessions.list }),
          },
          SessionRowOverlay,
        ),
      );

      // Goal 1: Conversation Header Relay Timeline Notice
      ctx.slots.inject("conversation.header.notice", () =>
        ctx.slots.register(
          {
            name: "conversation.header.notice",
            id: "codexhost-unified-hub.relay-notice",
            order: 15,
            inject: () => ({
              store,
              sessionsList: ctx.sessions.list,
              uiWorkspace: ctx.uiWorkspace,
            }),
          },
          ConversationRelayNotice,
        ),
      );

      // Goal 2: Sidebar Primary Action ("能力中心") + Main Panel
      ctx.slots.inject("main", () =>
        ctx.slots.register(
          {
            name: "main",
            key: PANEL_ID,
            inject: () => ({}),
          },
          CapabilityHubPanel,
        ),
      );

      ctx.slots.inject("sidebar.primary.action", () =>
        ctx.slots.register(
          {
            name: "sidebar.primary.action",
            id: PANEL_ID,
            order: 35,
            label: () => "能力中心",
            inject: () => ({
              openHub: () => ctx.layout.selectPanel(PANEL_ID),
            }),
          },
          CapabilityHubNavAction,
        ),
      );

      // Goal 2: Categorized Skill Library in Composer (`conversation.input.left`)
      ctx.slots.inject("conversation.input.left", () =>
        ctx.slots.register(
          {
            name: "conversation.input.left",
            id: "codexhost-unified-hub.quick-skill-picker",
            order: 50,
            inject: () => ({
              openHub: () => ctx.layout.selectPanel(PANEL_ID),
            }),
          },
          QuickSkillPicker,
        ),
      );
    };

    return mod.exports;
  },
});
