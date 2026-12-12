"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Database, Loader2 } from "lucide-react";
import type { BeforeMount, OnMount } from "@monaco-editor/react";

import {
  BINDING_OPTIONS,
  DATA_DTS,
  DATA_MARK,
  EMPTY_DATA,
  LOOP_SNIPPET,
  injectReactData,
  resolveText,
  tokenFor,
  type FieldOption,
  type InvitationData,
} from "@/lib/elementor/invitation-data";

const Monaco = dynamic(
  () => import("@monaco-editor/react").then((m) => m.default),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center bg-[#0f172a] text-slate-500">
        <Loader2 className="size-5 animate-spin" />
      </div>
    ),
  },
);

export type CodeLang = "html" | "css" | "jsx" | "tsx";

const LANGS: { id: CodeLang; label: string; monaco: string; file: string }[] = [
  { id: "html", label: "HTML", monaco: "html", file: "index.html" },
  { id: "css", label: "CSS", monaco: "css", file: "styles.css" },
  { id: "jsx", label: "JSX", monaco: "javascript", file: "App.jsx" },
  { id: "tsx", label: "TSX", monaco: "typescript", file: "App.tsx" },
];

type PosLike = { lineNumber: number; column: number };
type ModelLike = {
  getValueInRange(r: {
    startLineNumber: number;
    startColumn: number;
    endLineNumber: number;
    endColumn: number;
  }): string;
  getWordUntilPosition(p: PosLike): { startColumn: number };
};

let completionsRegistered = false;

const beforeMount: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("riwa-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#0f172a",
      "editorLineNumber.foreground": "#475569",
      "editorLineNumber.activeForeground": "#fb923c",
      "editor.lineHighlightBackground": "#1e293b66",
      "editorCursor.foreground": "#f97316",
      "editor.selectionBackground": "#f9731640",
    },
  });

  const ts = monaco.languages.typescript;
  const opts = {
    jsx: ts.JsxEmit.React,
    target: ts.ScriptTarget.ES2020,
    allowNonTsExtensions: true,
    allowJs: true,
    esModuleInterop: true,
  };
  ts.typescriptDefaults.setCompilerOptions(opts);
  ts.javascriptDefaults.setCompilerOptions(opts);
  const diag = { noSemanticValidation: true, noSyntaxValidation: false };
  ts.typescriptDefaults.setDiagnosticsOptions(diag);
  ts.javascriptDefaults.setDiagnosticsOptions(diag);

  if (completionsRegistered) return;
  completionsRegistered = true;

  // IntelliSense for `data.names.bride` etc.
  ts.typescriptDefaults.addExtraLib(DATA_DTS, "ts:riwa-invitation-data.d.ts");
  ts.javascriptDefaults.addExtraLib(DATA_DTS, "ts:riwa-invitation-data.d.ts");

  // {{token}} completion for HTML / CSS
  for (const lang of ["html", "css"] as const) {
    monaco.languages.registerCompletionItemProvider(lang, {
      triggerCharacters: ["{", "."],
      provideCompletionItems: (model: ModelLike, position: PosLike) => {
        const before = model.getValueInRange({
          startLineNumber: position.lineNumber,
          startColumn: 1,
          endLineNumber: position.lineNumber,
          endColumn: position.column,
        });
        const m = /\{{1,2}[\w.]*$/.exec(before);
        const word = model.getWordUntilPosition(position);
        const range = {
          startLineNumber: position.lineNumber,
          endLineNumber: position.lineNumber,
          startColumn: m ? position.column - m[0].length : word.startColumn,
          endColumn: position.column,
        };
        return {
          suggestions: BINDING_OPTIONS.map((o: FieldOption) => {
            const text = tokenFor(o.value, "html");
            return {
              label: text,
              detail: o.label,
              kind: monaco.languages.CompletionItemKind.Variable,
              insertText: text,
              filterText: text,
              range,
            };
          }),
        };
      },
    });
  }
};

type EditorInstance = Parameters<OnMount>[0];

export function CodeEditor({
  value,
  onChange,
  language,
  onLanguageChange,
}: {
  value: string;
  onChange: (v: string) => void;
  language: CodeLang;
  onLanguageChange: (l: CodeLang) => void;
}) {
  const cfg = LANGS.find((l) => l.id === language) ?? LANGS[0];
  const editorRef = React.useRef<EditorInstance | null>(null);
  const [fieldsOpen, setFieldsOpen] = React.useState(false);
  const isReact = language === "jsx" || language === "tsx";

  const insert = (text: string) => {
    const ed = editorRef.current;
    if (!ed) return;
    const sel = ed.getSelection();
    if (!sel) return;
    ed.executeEdits("insert-field", [
      { range: sel, text, forceMoveMarkers: true },
    ]);
    ed.focus();
    setFieldsOpen(false);
  };

  return (
    <div
      data-lenis-prevent
      className="flex h-full min-h-0 flex-col bg-[#0f172a]"
    >
      {" "}
      <div className="relative flex shrink-0 items-center gap-1 border-b border-slate-800 bg-[#0b1220] p-1.5">
        <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto [&::-webkit-scrollbar]:hidden">
          {LANGS.map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => onLanguageChange(l.id)}
              className={`shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                language === l.id
                  ? "bg-orange-500 text-white"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFieldsOpen((o) => !o)}
          className="flex shrink-0 items-center gap-1.5 rounded-md border border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-orange-400 hover:text-orange-300"
        >
          <Database className="size-3.5" />
          Fields
        </button>

        {fieldsOpen && (
          <div className="absolute inset-x-1.5 top-full z-50 mt-1 max-h-72 overflow-y-auto rounded-lg border border-slate-700 bg-[#0b1220] p-1 shadow-2xl">
            <p className="px-2 py-1 text-[10px] text-slate-500">
              Click to insert at cursor
            </p>
            {BINDING_OPTIONS.map((o: FieldOption) => (
              <button
                key={o.value}
                type="button"
                onClick={() => insert(tokenFor(o.value, language))}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs text-slate-300 hover:bg-slate-800"
              >
                <span>{o.label}</span>
                <code className="truncate text-[10px] text-orange-300">
                  {tokenFor(o.value, language)}
                </code>
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                insert(isReact ? LOOP_SNIPPET.react : LOOP_SNIPPET.html)
              }
              className="mt-1 w-full rounded-md border border-dashed border-slate-700 px-2 py-1.5 text-left text-xs text-slate-300 hover:border-orange-400"
            >
              Gallery loop (all images)
            </button>
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1">
        <Monaco
          path={cfg.file}
          language={cfg.monaco}
          theme="riwa-dark"
          value={value}
          onChange={(v) => onChange(v ?? "")}
          beforeMount={beforeMount}
          onMount={(ed: EditorInstance) => {
            editorRef.current = ed;
          }}
          options={{
            minimap: { enabled: false },
            fontSize: 12.5,
            lineHeight: 20,
            fontFamily: "ui-monospace, 'JetBrains Mono', Menlo, monospace",
            fontLigatures: true,
            tabSize: 2,
            wordWrap: "on",
            automaticLayout: true,
            scrollBeyondLastLine: false,
            padding: { top: 12, bottom: 12 },
            bracketPairColorization: { enabled: true },
            formatOnPaste: true,
            smoothScrolling: true,
            renderLineHighlight: "all",
            mouseWheelScrollSensitivity: 1.5,
            scrollbar: {
              verticalScrollbarSize: 12,
              horizontalScrollbarSize: 12,
              alwaysConsumeMouseWheel: false,
            },
          }}
        />
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Sandboxed preview.                                                          */
/*  - HTML / CSS: scripts disabled; the parent measures height directly        */
/*    (sandbox="allow-same-origin", never combined with allow-scripts).        */
/*  - JSX / TSX: isolated origin; the iframe reports height via postMessage.   */
/*  - Height = the #root content, never the iframe viewport.                   */
/*  - vh units are pinned to the device's viewport height so a section with    */
/*    "90vh" can't feed back into the iframe's own height.                     */
/* -------------------------------------------------------------------------- */

/** Viewport heights used to resolve `vh` inside the preview, per device. */
export const PREVIEW_VIEWPORT_HEIGHT = {
  desktop: 900,
  tablet: 1024,
  mobile: 760,
} as const;

const DEFAULT_VIEWPORT_HEIGHT = PREVIEW_VIEWPORT_HEIGHT.desktop;
const MAX_PREVIEW_HEIGHT = 20000;

/**
 * The Canvas provides the current device's viewport height here, so every
 * CodePreview (however deep inside WidgetRenderer) resolves vh correctly
 * without passing a prop through every layer.
 */
export const PreviewViewportContext = React.createContext<number>(
  DEFAULT_VIEWPORT_HEIGHT,
);

const clampHeight = (n: number) =>
  Math.min(Math.max(Math.ceil(n), 1), MAX_PREVIEW_HEIGHT);

const esc = (s: string) => s.replace(/<\/script/gi, "<\\/script");

/** Safely embeds any string as a JS string literal inside a <script>. */
const jsString = (s: string) =>
  JSON.stringify(s)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");

/** 90vh -> calc(90 * var(--riwa-vh)) — also handles dvh / svh / lvh. */
const VH_RE = /(?<![\w.$-])(-?\d*\.?\d+)[dsl]?vh\b/g;
const rewriteViewportUnits = (s: string) =>
  s.replace(VH_RE, "calc($1 * var(--riwa-vh, 1vh))");

/** Turns a component module into plain script code that defines `App`. */
function toRunnableSource(src: string): string {
  let out = src
    // side-effect imports: import "./x.css";
    .replace(/^\s*import\s*['"][^'"]+['"]\s*;?/gm, "")
    // normal + multi-line + type imports
    .replace(/^\s*import\s+[\s\S]*?\sfrom\s*['"][^'"]+['"]\s*;?/gm, "")
    .replace(/^\s*["']use (?:client|strict)["']\s*;?/gm, "");

  // export default function Name / class Name
  const named =
    /export\s+default\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_$][\w$]*)/.exec(
      out,
    );
  if (named) {
    out = out.replace(
      /export\s+default\s+(?=(?:async\s+)?(?:function|class)\s)/,
      "",
    );
    if (named[1] !== "App") out += `\nconst App = ${named[1]};`;
  } else if (/export\s+default\s+(?:async\s+)?function\s*\(/.test(out)) {
    // export default function (props) { ... }
    out = out.replace(
      /export\s+default\s+(async\s+)?function\s*\(/,
      "$1function App(",
    );
  } else {
    const ident = /export\s+default\s+([A-Za-z_$][\w$]*)\s*;?\s*$/m.exec(out);
    if (ident) {
      out = out.replace(
        ident[0],
        ident[1] === "App" ? "" : `const App = ${ident[1]};`,
      );
    } else {
      // export default (props) => ... / export default memo(X)
      out = out.replace(/export\s+default\s+/, "const App = ");
    }
  }

  // named exports: export const X / export function Y
  out = out.replace(
    /^(\s*)export\s+(?=(?:const|let|var|function|class|async|type|interface|enum)\b)/gm,
    "$1",
  );
  return out;
}

/** Height reporter injected into JSX/TSX previews. */
const heightScript = (docId: string) => `
<script>
(function () {
  var ID = ${jsString(docId)};
  var timer = 0;
  var last = -1;

  function measure() {
    // setTimeout, not requestAnimationFrame: rAF is paused in off-screen
    // cross-origin iframes, which left stale heights for blocks below the fold.
    clearTimeout(timer);
    timer = setTimeout(function () {
      var root = document.getElementById("root");
      if (!root) return;
      var h = Math.ceil(Math.max(root.scrollHeight, root.getBoundingClientRect().height));
      h = Math.max(1, h);
      if (Math.abs(h - last) > 1) {
        last = h;
        parent.postMessage({ __riwaH: h, __riwaId: ID }, "*");
      }
    }, 16);
  }

  function start() {
    var root = document.getElementById("root");
    if (!root) return;
    measure();
    if (window.ResizeObserver) new ResizeObserver(measure).observe(root);
    new MutationObserver(measure).observe(root, {
      childList: true, subtree: true, attributes: true, characterData: true
    });
    window.addEventListener("resize", measure);
    ["load", "loadedmetadata", "loadeddata", "canplay", "transitionend", "animationend"]
      .forEach(function (t) { document.addEventListener(t, measure, true); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    [100, 300, 700, 1200, 2500].forEach(function (ms) { setTimeout(measure, ms); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
</script>`;

export type PreviewOptions = {
  /** Height (px) that 100vh resolves to inside the preview. */
  viewportHeight?: number;
  /** Identifies this document so stale height messages are ignored. */
  docId?: string;
};

export function buildPreviewDoc(
  lang: CodeLang,
  code: string,
  css = "",
  data: InvitationData = EMPTY_DATA,
  options: PreviewOptions = {},
): string {
  const viewportHeight = options.viewportHeight ?? DEFAULT_VIEWPORT_HEIGHT;
  const docId = options.docId ?? "riwa";

  const reset = `<style>
:root{--riwa-vh:${viewportHeight / 100}px}
*{box-sizing:border-box}
html,body{
  margin:0;
  padding:0;
  width:100%;
  height:auto;
  min-height:0;
  overflow:hidden;
  font-family:ui-sans-serif,system-ui,sans-serif;
}
#root{
  display:flow-root;
  width:100%;
  min-height:0;
}
${rewriteViewportUnits(css).replace(/<\/style/gi, "")}
</style>`;

  if (lang === "html") {
    const html = resolveText(rewriteViewportUnits(code), data, true);
    return `<!doctype html><html><head><meta charset="utf-8">${reset}</head><body><div id="root">${esc(html)}</div></body></html>`;
  }

  if (lang === "css") {
    const styles = resolveText(rewriteViewportUnits(code), data, false);
    return `<!doctype html><html><head><meta charset="utf-8">${reset}<style>${styles.replace(/<\/style/gi, "")}</style></head><body><div id="root" class="preview">CSS preview</div></body></html>`;
  }

  // JSX / TSX — inject `data` once (resolver may already have done it)
  const withVh = rewriteViewportUnits(code);
  const injected = withVh.includes(DATA_MARK)
    ? withVh
    : injectReactData(withVh, data);
  const src = toRunnableSource(injected);

  const presets =
    lang === "tsx"
      ? [["typescript", { isTSX: true, allExtensions: true }], "react"]
      : ["react"];

  return `<!doctype html><html><head><meta charset="utf-8">${reset}
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.3.1/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.3.1/umd/react-dom.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/babel-standalone/7.26.4/babel.min.js"></script>
</head>
<body><div id="root"></div>
<script>
(function () {
  var rootEl = document.getElementById("root");

  function showError(title, message) {
    rootEl.innerHTML = "";
    var box = document.createElement("div");
    box.style.cssText = "color:#991b1b;padding:20px;font-family:monospace;background:#fee2e2;border:1px solid #f87171;border-radius:8px;margin:20px;";
    var h = document.createElement("h3");
    h.style.cssText = "margin:0 0 8px;font-size:14px;";
    h.textContent = title;
    var pre = document.createElement("pre");
    pre.style.cssText = "white-space:pre-wrap;font-size:12px;margin:0;";
    pre.textContent = String(message);
    box.appendChild(h);
    box.appendChild(pre);
    rootEl.appendChild(box);
  }

  window.onerror = function (message) {
    showError("Runtime error", message);
    return true;
  };

  if (!window.React || !window.ReactDOM || !window.Babel) {
    showError("Preview failed", "Could not load React or Babel. Check your connection.");
    return;
  }

  var compiled;
  try {
    compiled = Babel.transform(${jsString(src)}, {
      filename: ${jsString(lang === "tsx" ? "App.tsx" : "App.jsx")},
      presets: ${JSON.stringify(presets)}
    }).code;
  } catch (e) {
    showError("Syntax error", e && e.message ? e.message : e);
    return;
  }

  var mod;
  try {
    // Hooks live in the outer scope; user code runs in its own scope so it
    // can still write "const { useState } = React" without a redeclare error.
    mod = new Function(
      "React", "ReactDOM",
      "const { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback, useReducer, useContext, useId, Fragment } = React;\\n" +
      "return (function () {\\n" + compiled +
      "\\n;return { App: typeof App !== 'undefined' ? App : null, data: typeof data !== 'undefined' ? data : undefined };\\n})();"
    )(React, ReactDOM);
  } catch (e) {
    showError("Runtime error", e && e.message ? e.message : e);
    return;
  }

  if (!mod || !mod.App) {
    showError("Nothing to render", "Export a component, e.g. export default function App() { ... }");
    return;
  }

  ReactDOM.createRoot(rootEl).render(React.createElement(mod.App, { data: mod.data }));
})();
</script>${heightScript(docId)}</body></html>`;
}

/* -------------------------------------------------------------------------- */

export type CodePreviewProps = {
  lang: CodeLang;
  code: string;
  css?: string;
  data?: InvitationData;
  /** Pass PREVIEW_VIEWPORT_HEIGHT[device] from the canvas. */
  viewportHeight?: number;
};

let previewSeq = 0;

function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const t = window.setTimeout(() => setDebounced(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return debounced;
}

export function CodePreview({
  lang,
  code,
  css = "",
  data,
  viewportHeight: viewportHeightProp,
}: CodePreviewProps) {
  const contextViewportHeight = React.useContext(PreviewViewportContext);
  const viewportHeight = viewportHeightProp ?? contextViewportHeight;
  const ref = React.useRef<HTMLIFrameElement>(null);
  const [h, setH] = React.useState(1);
  const isReact = lang === "jsx" || lang === "tsx";

  // Don't reload the iframe on every keystroke.
  const debouncedCode = useDebouncedValue(code, 300);
  const debouncedCss = useDebouncedValue(css, 300);

  // Rebuild only when data actually changes, not when its object identity does.
  const dataRef = React.useRef<InvitationData>(data ?? EMPTY_DATA);
  dataRef.current = data ?? EMPTY_DATA;
  const dataKey = React.useMemo(() => {
    try {
      return JSON.stringify(data ?? EMPTY_DATA);
    } catch {
      return String(Math.random());
    }
  }, [data]);

  const { doc, docId } = React.useMemo(() => {
    const id = `riwa-${++previewSeq}`;
    return {
      docId: id,
      doc: buildPreviewDoc(lang, debouncedCode, debouncedCss, dataRef.current, {
        viewportHeight,
        docId: id,
      }),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, debouncedCode, debouncedCss, dataKey, viewportHeight]);

  const docIdRef = React.useRef(docId);
  React.useLayoutEffect(() => {
    docIdRef.current = docId;
  }, [docId]);

  const apply = React.useCallback((raw: number) => {
    if (!Number.isFinite(raw)) return;
    const next = clampHeight(raw);
    setH((prev) => (Math.abs(prev - next) > 1 ? next : prev));
  }, []);

  /* JSX / TSX: height arrives by postMessage from the current document only. */
  React.useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow) return;
      const payload = e.data as {
        __riwaH?: unknown;
        __riwaId?: unknown;
      } | null;
      if (!payload || payload.__riwaId !== docIdRef.current) return;
      if (typeof payload.__riwaH === "number") apply(payload.__riwaH);
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, [apply]);

  /* HTML / CSS: scripts are off, so the parent measures #root itself. */
  const cleanupRef = React.useRef<(() => void) | null>(null);
  const remeasureRef = React.useRef<(() => void) | null>(null);

  const handleLoad = React.useCallback(() => {
    cleanupRef.current?.();
    cleanupRef.current = null;
    remeasureRef.current = null;
    if (isReact) return;

    const frameDoc = ref.current?.contentDocument;
    const root = frameDoc?.getElementById("root");
    if (!frameDoc || !root) return;

    let t = 0;
    const measure = () => {
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        apply(Math.max(root.scrollHeight, root.getBoundingClientRect().height));
      }, 16);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(root);
    const mo = new MutationObserver(measure);
    mo.observe(root, {
      childList: true,
      subtree: true,
      attributes: true,
      characterData: true,
    });
    frameDoc.addEventListener("load", measure, true);
    frameDoc.fonts?.ready.then(measure).catch(() => {});
    const timers = [100, 300, 700, 1200].map((ms) =>
      window.setTimeout(measure, ms),
    );

    remeasureRef.current = measure;
    cleanupRef.current = () => {
      ro.disconnect();
      mo.disconnect();
      window.clearTimeout(t);
      timers.forEach((id) => window.clearTimeout(id));
      frameDoc.removeEventListener("load", measure, true);
    };
  }, [isReact, apply]);

  // Width changes (device switch) re-measure HTML/CSS previews.
  React.useEffect(() => {
    const el = ref.current;
    if (!el || isReact) return;
    const ro = new ResizeObserver(() => remeasureRef.current?.());
    ro.observe(el);
    return () => ro.disconnect();
  }, [isReact]);

  React.useEffect(() => () => cleanupRef.current?.(), []);

  return (
    <iframe
      ref={ref}
      title="Custom code preview"
      srcDoc={doc}
      onLoad={handleLoad}
      // Never give both allow-scripts and allow-same-origin to one frame.
      sandbox={isReact ? "allow-scripts" : "allow-same-origin"}
      scrolling="no"
      style={{
        display: "block",
        width: "100%",
        height: `${h}px`,
        minHeight: 0,
        border: 0,
        margin: 0,
        padding: 0,
        verticalAlign: "top",
        overflow: "hidden",
      }}
    />
  );
}
