window.__ModuleLoader__.load({ id: "dsh-learn-english", factory: (require) => {
  var module = { exports: {} }
  var exports = module.exports
  ;(function (module, exports, require) {
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name2 in all)
    __defProp(target, name2, { get: all[name2], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  Page: () => Page,
  apply: () => apply,
  inject: () => inject,
  name: () => name
});
module.exports = __toCommonJS(index_exports);
var import_react = __toESM(require("react"), 1);

// lib/contract.js
var PANEL_ID = "english";
var API_PREFIX = "/english/api";
var MAX_BODY_BYTES = 64 * 1024;
var TAGS = ["cet4", "cet6", "ky", "ielts", "toefl", "gre"];
var TAG_LABELS = {
  cet4: "\u56DB\u7EA7",
  cet6: "\u516D\u7EA7",
  ky: "\u8003\u7814",
  ielts: "\u96C5\u601D",
  toefl: "\u6258\u798F",
  gre: "GRE"
};
var COUNTS = [10, 20, 30, 50];
var RATING = Object.freeze({
  again: 1,
  hard: 2,
  good: 3,
  easy: 4
});

// src/client/index.jsx
var TAG_OPTIONS = TAGS.map((tag) => [tag, TAG_LABELS[tag]]);
var CSS = `
.dle-root {
  height: 100%;
  overflow: auto;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-family: -apple-system, "SF Pro Text", "PingFang SC", "Helvetica Neue", system-ui, sans-serif;
}
.dle-inner {
  width: 100%; max-width: 960px; margin: 0 auto; padding: 34px 32px 56px;
  box-sizing: border-box; flex: 1 0 auto; display: flex; flex-direction: column;
}
.dle-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.dle-brand { display: flex; align-items: center; gap: 12px; }
.dle-logo {
  width: 38px; height: 38px; border-radius: 11px;
  display: grid; place-items: center;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-brand-primary);
  font-size: 19px; font-weight: 650; letter-spacing: .02em;
}
.dle-title { margin: 0; font-size: 17px; font-weight: 650; letter-spacing: .01em; }
.dle-sub { margin: 3px 0 0; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-head-right { display: flex; align-items: center; gap: 8px; }
.dle-pill {
  display: inline-flex; align-items: center; gap: 6px;
  height: 28px; padding: 0 10px; border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  font-size: 12px; color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.dle-pill b { color: var(--dsw-alias-label-primary); font-weight: 600; }
.dle-icon-btn {
  width: 28px; height: 28px; display: grid; place-items: center;
  border-radius: 8px; border: 1px solid transparent; background: transparent;
  color: var(--dsw-alias-label-secondary); cursor: pointer;
}
.dle-icon-btn:hover { background: var(--dsw-alias-bg-layer-1); border-color: var(--dsw-alias-border-l1); color: var(--dsw-alias-label-primary); }
.dle-meter { margin-top: 22px; height: 5px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.dle-meter > i { display: block; height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary); transition: width .35s ease; }
.dle-meter-row { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-tabs { display: flex; gap: 4px; margin-top: 22px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.dle-tab {
  position: relative; border: 0; background: transparent; cursor: pointer;
  padding: 9px 14px 11px; font-size: 13px; font-weight: 550; color: var(--dsw-alias-label-secondary);
  display: inline-flex; align-items: center; gap: 7px;
}
.dle-tab:hover { color: var(--dsw-alias-label-primary); }
.dle-tab[data-on="1"] { color: var(--dsw-alias-label-primary); }
.dle-tab[data-on="1"]::after {
  content: ""; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 2px;
  border-radius: 2px; background: var(--dsw-alias-brand-primary);
}
.dle-tab small { font-size: 11px; font-weight: 500; color: var(--dsw-alias-label-secondary); }
.dle-body { flex: 1 0 auto; display: flex; flex-direction: column; padding-top: 24px; padding-bottom: 100px; }
.dle-body > * { width: 100%; margin-block: auto; }
.dle-card {
  background: var(--dsw-alias-bg-layer-1);
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 20px;
  padding: 34px;
}
.dle-word-card {
  display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;
  min-height: 400px; padding: 64px 44px 56px;
}
.dle-word { font-size: 64px; font-weight: 600; letter-spacing: .01em; line-height: 1.1; max-width: 100%; overflow-wrap: break-word; }
.dle-phonetic {
  margin-top: 16px; display: inline-flex; align-items: center; gap: 8px;
  font-size: 15px; color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums;
}
.dle-speaking { color: var(--dsw-alias-brand-primary); background: transparent; border: 0; padding: 2px; cursor: pointer; display: inline-grid; place-items: center; border-radius: 6px; }
.dle-speaking:hover { background: var(--dsw-alias-bg-layer-2); }
.dle-meaning {
  margin-top: 26px; max-width: 600px; font-size: 16px; line-height: 1.8;
  color: var(--dsw-alias-label-primary); white-space: pre-line;
}
.dle-meaning.masked { color: var(--dsw-alias-label-secondary); }
.dle-actions { display: flex; flex-wrap: wrap; gap: 12px; justify-content: center; margin-top: 34px; }
.dle-btn {
  height: 36px; padding: 0 18px; border-radius: 10px; font-size: 14px; font-weight: 550;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); cursor: pointer;
  transition: background .15s ease, border-color .15s ease, opacity .15s ease;
}
.dle-btn:hover { background: var(--dsw-alias-bg-layer-2); }
.dle-btn.primary { background: var(--dsw-alias-brand-primary); border-color: transparent; color: var(--dsw-alias-label-primary-inverted, var(--dsw-alias-bg-base)); }
.dle-btn.primary:hover { opacity: .92; }
.dle-btn.primary .dle-kbd { color: inherit; border-color: color-mix(in srgb, currentColor 40%, transparent); }
.dle-btn.quiet { background: transparent; border-color: transparent; color: var(--dsw-alias-label-secondary); }
.dle-btn.quiet:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.dle-btn:disabled { opacity: .45; cursor: not-allowed; }
.dle-empty { text-align: center; padding: 56px 20px; color: var(--dsw-alias-label-secondary); font-size: 13px; line-height: 1.9; }
.dle-sentence { font-size: 26px; line-height: 2; letter-spacing: .002em; }
.dle-blank {
  display: inline-block; vertical-align: baseline; min-width: 3ch;
  margin: 0 2px; padding: 0 6px 2px;
  background: transparent; border: 0; border-bottom: 2px solid var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary); font: inherit; line-height: 1.25; text-align: center; outline: none;
}
.dle-blank:focus { background: var(--dsw-alias-bg-layer-2); border-radius: 5px 5px 0 0; }
.dle-blank[data-state="ok"] { color: var(--dsw-alias-state-success-primary); border-bottom-color: var(--dsw-alias-state-success-primary); }
.dle-blank[data-state="bad"] { color: var(--dsw-alias-state-error-primary); border-bottom-color: var(--dsw-alias-state-error-primary); }
.dle-trans { margin-top: 18px; font-size: 13px; line-height: 1.85; color: var(--dsw-alias-label-secondary); }
.dle-feedback { margin-top: 18px; font-size: 13px; min-height: 20px; }
.dle-feedback.ok { color: var(--dsw-alias-state-success-primary); }
.dle-feedback.bad { color: var(--dsw-alias-state-error-primary); }
.dle-taskbar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 14px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-article-title { font-size: 26px; font-weight: 600; margin: 0 0 20px; }
.dle-article-text { font-size: 17px; line-height: 1.95; white-space: pre-wrap; }
.dle-article-text p { margin: 0 0 14px; }
.dle-wordmark {
  border: 0; background: transparent; padding: 0; margin: 0; font: inherit;
  color: var(--dsw-alias-label-primary); font-weight: 650; cursor: pointer;
  border-bottom: 1px dashed var(--dsw-alias-border-l2);
}
.dle-wordmark:hover { color: var(--dsw-alias-brand-primary); border-bottom-color: currentColor; }
.dle-article-foot { margin-top: 22px; display: flex; gap: 10px; flex-wrap: wrap; }
.dle-translation { margin-top: 20px; padding-top: 18px; border-top: 1px solid var(--dsw-alias-border-l1); font-size: 13px; line-height: 1.9; color: var(--dsw-alias-label-secondary); white-space: pre-wrap; }
.dle-loading { display: inline-flex; align-items: center; gap: 9px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
.dle-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-brand-primary); animation: dle-pulse 1.1s ease-in-out infinite; }
.dle-dot:nth-child(2) { animation-delay: .16s; }
.dle-dot:nth-child(3) { animation-delay: .32s; }
@keyframes dle-pulse { 0%, 100% { opacity: .25; transform: scale(.85); } 50% { opacity: 1; transform: scale(1); } }
.dle-mask {
  position: fixed; inset: 0; z-index: 40; display: grid; place-items: center;
  background: var(--dsw-alias-bg-overlay);
  background: color-mix(in srgb, var(--dsw-alias-bg-overlay) 72%, transparent);
  padding: 20px;
}
.dle-sheet {
  width: min(560px, 100%); max-height: min(76vh, 720px); overflow: auto;
  background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 16px; box-shadow: 0 18px 48px rgba(0,0,0,.18); padding: 22px 22px 18px;
}
.dle-sheet h3 { margin: 0 0 4px; font-size: 15px; font-weight: 650; }
.dle-sheet p.hint { margin: 0 0 18px; font-size: 12px; color: var(--dsw-alias-label-secondary); line-height: 1.7; }
.dle-field { margin-bottom: 18px; }
.dle-field > label { display: block; font-size: 12px; font-weight: 600; margin-bottom: 8px; color: var(--dsw-alias-label-secondary); }
.dle-chips { display: flex; flex-wrap: wrap; gap: 7px; }
.dle-chip {
  height: 28px; padding: 0 12px; border-radius: 8px; font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l1); background: transparent;
  color: var(--dsw-alias-label-primary); cursor: pointer;
}
.dle-chip:hover { background: var(--dsw-alias-bg-layer-1); }
.dle-chip[data-on="1"] { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 9%, transparent); }
.dle-input {
  width: 100%; height: 32px; padding: 0 10px; border-radius: 8px; font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary); outline: none;
}
.dle-input:focus { border-color: var(--dsw-alias-brand-primary); }
.dle-sheet-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; margin-top: 8px; }
.dle-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
.dle-row:first-of-type { border-top: 0; }
.dle-row b { font-weight: 600; font-size: 14px; }
.dle-row span { font-size: 12px; color: var(--dsw-alias-label-secondary); }
.dle-toast {
  position: fixed; left: 50%; bottom: 26px; transform: translateX(-50%);
  z-index: 60; max-width: min(560px, 90vw);
  background: var(--dsw-alias-bg-layer-2); border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 10px; padding: 10px 14px; font-size: 12.5px; color: var(--dsw-alias-label-primary);
  box-shadow: 0 10px 28px rgba(0,0,0,.16); line-height: 1.6;
}
.dle-toast.bad { border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, var(--dsw-alias-border-l1)); }
.dle-kbd { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 11px; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); }
`;
function Icon() {
  return /* @__PURE__ */ import_react.default.createElement("svg", { viewBox: "0 0 24 24", width: "18", height: "18", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M4 19.5V6.2c0-.7.5-1.2 1.2-1.2H9c1.7 0 3 1.3 3 3v11.3c0-1.4-1.1-2.5-2.5-2.5H4Z" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M20 19.5V6.2c0-.7-.5-1.2-1.2-1.2H15c-1.7 0-3 1.3-3 3v11.3c0-1.4 1.1-2.5 2.5-2.5H20Z" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M9.6 13.6 12 7.4l2.4 6.2" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M10.4 11.6h3.2" }));
}
async function api(path, body) {
  const init = body === void 0 ? { method: "GET" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) };
  let response;
  try {
    response = await fetch(API_PREFIX + path, init);
  } catch {
    throw new Error("\u8FDE\u4E0D\u4E0A\u672C\u5730\u670D\u52A1\uFF0C\u8BF7\u786E\u8BA4 DSH \u4ECD\u5728\u8FD0\u884C");
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`\u670D\u52A1\u8FD4\u56DE\u4E86\u65E0\u6CD5\u89E3\u6790\u7684\u5185\u5BB9\uFF08HTTP ${response.status}\uFF09`);
  }
  if (!response.ok || data.ok === false) throw new Error(data.error || `\u8BF7\u6C42\u5931\u8D25\uFF08HTTP ${response.status}\uFF09`);
  return data;
}
function makeAttemptId() {
  return globalThis.crypto?.randomUUID?.() || `a-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
function speak(text, accent) {
  try {
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const lang = accent === "en-GB" ? "en-GB" : "en-US";
    utterance.lang = lang;
    utterance.rate = 0.92;
    const voices = synth.getVoices();
    const voice = voices.find((item) => item.lang === lang) || voices.find((item) => item.lang?.startsWith("en"));
    if (voice) utterance.voice = voice;
    synth.speak(utterance);
  } catch {
  }
}
function Speaker({ text, accent }) {
  return /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-speaking", type: "button", title: "\u6717\u8BFB", onClick: () => speak(text, accent) }, /* @__PURE__ */ import_react.default.createElement("svg", { viewBox: "0 0 24 24", width: "17", height: "17", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M11 5 6.5 9H3v6h3.5L11 19V5Z" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M15.5 9.2a4 4 0 0 1 0 5.6" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M18.2 6.7a7.5 7.5 0 0 1 0 10.6" })));
}
function splitBlank(sentence, word) {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = new RegExp(`\\b${escaped}\\b`, "i").exec(sentence);
  if (!match) return [{ text: sentence }];
  return [
    { text: sentence.slice(0, match.index) },
    { blank: true },
    { text: sentence.slice(match.index + match[0].length) }
  ];
}
function blankWidth(word) {
  return `${Math.max(4, Math.min(16, word.length + 1))}ch`;
}
function ReadPane({ state, onRecognised, onKnown, onToast, busy }) {
  const { settings } = state;
  const entries = state.today.entries;
  const [revealed, setRevealed] = (0, import_react.useState)(false);
  const pending = entries.filter((entry) => !entry.recognised);
  const current = pending[0];
  (0, import_react.useEffect)(() => setRevealed(false), [current?.w]);
  if (!current) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, "\u4ECA\u5929\u7684\u8BCD\u90FD\u8BA4\u8FC7\u4E86\u3002", /* @__PURE__ */ import_react.default.createElement("br", null), "\u53BB\u300C\u62FC\u5199\u300D\u628A\u5B83\u4EEC\u5199\u51FA\u6765\uFF0C\u6216\u8005\u76F4\u63A5\u770B\u300C\u6210\u6587\u300D\u3002");
  }
  return /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-taskbar" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u8BA4\u8BFB \xB7 \u8FD8\u5269 ", pending.length, " \u4E2A"), /* @__PURE__ */ import_react.default.createElement("span", null, current.kind === "new" ? "\u65B0\u8BCD" : current.recognitionOnly ? "\u590D\u4E60 \xB7 \u8BA4\u8BC6\u5373\u53EF" : "\u590D\u4E60\u8BCD")), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-card dle-word-card" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-word" }, current.w), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-phonetic" }, /* @__PURE__ */ import_react.default.createElement("span", null, "/", current.p || "\u2014", "/"), /* @__PURE__ */ import_react.default.createElement(Speaker, { text: current.w, accent: settings.accent })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-meaning", style: { visibility: revealed ? "visible" : "hidden" } }, current.t || "\u6682\u65E0\u91CA\u4E49"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-actions" }, !revealed && /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn", type: "button", onClick: () => setRevealed(true) }, "\u770B\u91CA\u4E49"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", disabled: busy, onClick: () => onRecognised(current.w) }, "\u8BB0\u4E0B\u4E86"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn quiet", type: "button", disabled: busy, onClick: () => onKnown(current.w) }, "\u5DF2\u4F1A\uFF0C\u8DF3\u8FC7"))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-trans", style: { textAlign: "center" } }, "\u5148\u5728\u5FC3\u91CC\u8BFB\u4E00\u904D\uFF1B", /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-kbd" }, "\u5DF2\u4F1A"), " \u7684\u8BCD 30 \u5929\u540E\u518D\u89C1\uFF0C\u4E0D\u8003\u62FC\u5199\u3002"));
}
function SpellPane({ state, draft, setDraft, onGraded, onToast, busy, setBusy, queue, setQueue, index, setIndex, requeued, setRequeued }) {
  const { settings } = state;
  const [attempts, setAttempts] = (0, import_react.useState)(0);
  const [hint, setHint] = (0, import_react.useState)(0);
  const [feedback, setFeedback] = (0, import_react.useState)(null);
  const [revealed, setRevealed] = (0, import_react.useState)(false);
  const [sentence, setSentence] = (0, import_react.useState)(null);
  const [sentenceLoading, setSentenceLoading] = (0, import_react.useState)(false);
  const inputRef = (0, import_react.useRef)(null);
  const submittingRef = (0, import_react.useRef)(false);
  const attemptRef = (0, import_react.useRef)(null);
  const timerRef = (0, import_react.useRef)(null);
  const word = queue[index];
  (0, import_react.useEffect)(() => {
    clearTimeout(timerRef.current);
    timerRef.current = null;
    submittingRef.current = false;
    attemptRef.current = null;
    setAttempts(0);
    setHint(0);
    setFeedback(null);
    setRevealed(false);
    setSentence(null);
    setDraft("");
    inputRef.current?.focus();
    return () => {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    };
  }, [word, setDraft]);
  (0, import_react.useEffect)(() => {
    if (!word) return;
    const cached = state.today.entries.find((entry2) => entry2.w === word)?.sentence;
    if (cached) {
      setSentence(cached);
      return;
    }
    let alive = true;
    setSentenceLoading(true);
    api("/sentence", { word }).then((result) => {
      if (alive) setSentence(result.sentence);
    }).catch((error) => {
      if (alive) onToast(error.message, true);
    }).finally(() => {
      if (alive) setSentenceLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [word, state.today.entries, onToast]);
  const finish = (0, import_react.useCallback)(
    async (rating) => {
      if (!word) return;
      submittingRef.current = true;
      setBusy(true);
      try {
        await onGraded(word, rating, attemptRef.current);
        setDraft("");
        setIndex((current) => current + 1);
      } catch (error) {
        submittingRef.current = false;
        onToast(error.message, true);
      } finally {
        setBusy(false);
      }
    },
    [word, onGraded, onToast, setBusy, setDraft, setIndex]
  );
  const submit = (0, import_react.useCallback)(
    (rating) => {
      if (!word || submittingRef.current) return;
      attemptRef.current = makeAttemptId();
      finish(rating);
    },
    [word, finish]
  );
  const check = (0, import_react.useCallback)(() => {
    if (!word || revealed || submittingRef.current) return;
    const value = draft.trim().toLowerCase();
    if (value === word.toLowerCase()) {
      const rating = attempts === 0 && hint === 0 ? 3 : 2;
      submittingRef.current = true;
      attemptRef.current = makeAttemptId();
      setFeedback({ ok: true, text: "\u5BF9\u4E86\uFF0C\u8FDB\u5165\u4E0B\u4E00\u4E2A\u8BCD\u3002" });
      clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        finish(rating);
      }, 520);
      return;
    }
    const next = attempts + 1;
    setAttempts(next);
    if (next >= 3) {
      setRevealed(true);
      setFeedback({ ok: false, text: `\u6B63\u786E\u7B54\u6848\uFF1A${word}` });
      if (!requeued.has(word)) {
        setRequeued((previous) => new Set(previous).add(word));
        setQueue((previous) => [...previous, word]);
      }
      return;
    }
    setFeedback({ ok: false, text: next === 1 ? "\u8FD8\u4E0D\u5BF9\uFF0C\u518D\u60F3\u60F3\u3002" : "\u518D\u8BD5\u4E00\u6B21\uFF0C\u6216\u8005\u7528\u63D0\u793A\u3002" });
    inputRef.current?.focus();
  }, [word, revealed, draft, attempts, hint, finish, requeued, setQueue, setRequeued]);
  const nextHint = (0, import_react.useCallback)(() => {
    if (!word || revealed || submittingRef.current) return;
    const level = Math.min(3, hint + 1);
    setHint(level);
    if (level >= 3) {
      setRevealed(true);
      setFeedback({ ok: false, text: `\u6B63\u786E\u7B54\u6848\uFF1A${word}` });
      if (!requeued.has(word)) {
        setRequeued((previous) => new Set(previous).add(word));
        setQueue((previous) => [...previous, word]);
      }
    }
  }, [word, revealed, hint, requeued, setQueue, setRequeued]);
  if (!word) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, "\u4ECA\u5929\u7684\u62FC\u5199\u90FD\u5B8C\u6210\u4E86\u3002", /* @__PURE__ */ import_react.default.createElement("br", null), "\u53BB\u300C\u6210\u6587\u300D\u770B\u770B\u8FD9\u4E9B\u8BCD\u8FDE\u8D77\u6765\u662F\u4EC0\u4E48\u6837\u5B50\u3002");
  }
  const done = state.today.entries.filter((entry2) => entry2.spelled || entry2.recognitionOnly).length;
  const total = state.today.entries.length;
  const entry = state.today.entries.find((item) => item.w === word);
  const blankInput = () => /* @__PURE__ */ import_react.default.createElement(
    "input",
    {
      ref: inputRef,
      className: "dle-blank",
      style: { width: blankWidth(word) },
      value: revealed ? word : draft,
      "data-state": feedback?.ok ? "ok" : attempts > 0 && !revealed ? "bad" : void 0,
      placeholder: hint >= 1 ? `${word[0]}${"_".repeat(Math.max(0, word.length - 1))}` : "",
      disabled: revealed || busy,
      autoCapitalize: "off",
      autoComplete: "off",
      autoCorrect: "off",
      spellCheck: false,
      onChange: (event) => setDraft(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          check();
        }
      }
    }
  );
  return /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-taskbar" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u62FC\u5199 \xB7 ", Math.min(index + 1, queue.length), "/", queue.length), /* @__PURE__ */ import_react.default.createElement("span", null, "\u4ECA\u65E5\u5B8C\u6210 ", done, "/", total)), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-card" }, sentenceLoading && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-loading" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), "\u6B63\u5728\u4E3A\u8FD9\u4E2A\u8BCD\u9020\u4E00\u4E2A\u53E5\u5B50\u2026"), sentence && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sentence" }, splitBlank(sentence.s, word).map((piece, i) => piece.blank ? /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, { key: "blank" }, blankInput()) : /* @__PURE__ */ import_react.default.createElement("span", { key: `t${i}` }, piece.text))), sentence && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-trans" }, sentence.t), !sentenceLoading && !sentence && /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-taskbar", style: { marginBottom: 10 } }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u4F8B\u53E5\u6682\u65F6\u751F\u6210\u4E0D\u4E86\uFF0C\u5148\u5C06\u8FD9\u4E2A\u8BCD\u62FC\u51FA\u6765")), /* @__PURE__ */ import_react.default.createElement("div", { style: { display: "flex", alignItems: "center", gap: 14 } }, blankInput(), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-trans", style: { marginTop: 0 } }, entry?.t?.split("\n")[0]))), hint >= 2 && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-trans" }, "\u91CA\u4E49\uFF1A", entry?.t), /* @__PURE__ */ import_react.default.createElement("div", { className: `dle-feedback ${feedback ? feedback.ok ? "ok" : "bad" : ""}` }, feedback?.text), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-actions", style: { justifyContent: "flex-start" } }, !revealed && /* @__PURE__ */ import_react.default.createElement(import_react.default.Fragment, null, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", disabled: busy || sentenceLoading, onClick: check }, "\u68C0\u67E5 ", /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-kbd" }, "\u21B5")), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn", type: "button", disabled: busy || hint >= 3, onClick: nextHint }, "\u63D0\u793A ", hint, "/3")), revealed && /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", disabled: busy, onClick: () => submit(1) }, "\u4E0B\u4E00\u8BCD"))));
}
function WritePane({ state, onToast, busy, setBusy, refresh }) {
  const { settings } = state;
  const article = state.today.article;
  const [showingTranslation, setShowingTranslation] = (0, import_react.useState)(false);
  const [picked, setPicked] = (0, import_react.useState)(null);
  const words = state.today.entries.map((entry) => entry.w);
  (0, import_react.useEffect)(() => setShowingTranslation(false), [article?.createdAt]);
  const generate = async (force) => {
    if (busy) return;
    setBusy(true);
    try {
      await api("/article", { force });
      await refresh();
      onToast(force ? "\u6362\u4E86\u4E00\u4E2A\u7248\u672C" : "\u6587\u7AE0\u751F\u6210\u597D\u4E86", false);
    } catch (error) {
      onToast(error.message, true);
    } finally {
      setBusy(false);
    }
  };
  const paragraphs = (0, import_react.useMemo)(() => {
    if (!article?.text) return [];
    return String(article.text).split(/\n{2,}/).filter(Boolean);
  }, [article?.text]);
  const mark = (0, import_react.useMemo)(() => {
    if (!article?.text) return null;
    const escaped = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    if (!escaped.length) return null;
    return new RegExp(`\\b(${escaped.join("|")})\\b`, "gi");
  }, [article?.text, words]);
  const renderParagraph = (paragraph) => {
    if (!mark) return paragraph;
    const nodes = [];
    let last = 0;
    let key = 0;
    let match;
    mark.lastIndex = 0;
    while (match = mark.exec(paragraph)) {
      nodes.push(paragraph.slice(last, match.index));
      const hit = state.today.entries.find((entry) => entry.w.toLowerCase() === match[1].toLowerCase());
      nodes.push(
        /* @__PURE__ */ import_react.default.createElement("button", { key: `w${key++}`, className: "dle-wordmark", type: "button", onClick: () => setPicked(hit || { w: match[1], p: "", t: "" }) }, match[0])
      );
      last = match.index + match[0].length;
    }
    nodes.push(paragraph.slice(last));
    return nodes;
  };
  if (!article) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-card dle-empty", style: { borderStyle: "dashed" } }, "\u628A\u4ECA\u5929\u7684 ", state.today.entries.length, " \u4E2A\u8BCD\u7F16\u8FDB\u4E00\u4E2A\u5C0F\u6545\u4E8B\u3002", /* @__PURE__ */ import_react.default.createElement("br", null), "\u6BCF\u4E2A\u8BCD\u4F1A\u5728\u8BED\u5883\u91CC\u518D\u51FA\u73B0\u4E00\u6B21\uFF0C\u4E2D\u6587\u7FFB\u8BD1\u53EF\u968F\u65F6\u5C55\u5F00\u3002", /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", disabled: busy || !state.model?.ready, onClick: () => generate(false) }, busy ? "\u6B63\u5728\u5199\u2026" : "\u751F\u6210\u4ECA\u5929\u7684\u6587\u7AE0")), !state.model?.ready && /* @__PURE__ */ import_react.default.createElement("div", { style: { marginTop: 12, fontSize: 12 } }, "\u8FD8\u6CA1\u6709\u53EF\u7528\u7684\u6A21\u578B\u914D\u7F6E\uFF0C\u6545\u4E8B\u6682\u65F6\u751F\u6210\u4E0D\u4E86\u3002"));
  }
  return /* @__PURE__ */ import_react.default.createElement("div", null, busy && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-loading", style: { marginBottom: 14 } }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), "\u6B63\u5728\u91CD\u5199\u8FD9\u4E2A\u6545\u4E8B\u2026"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-card" }, /* @__PURE__ */ import_react.default.createElement("h2", { className: "dle-article-title" }, article.title), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-article-text" }, paragraphs.map((paragraph, i) => /* @__PURE__ */ import_react.default.createElement("p", { key: i }, renderParagraph(paragraph)))), Array.isArray(article.missing) && article.missing.length > 0 && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-trans", style: { marginTop: 14 } }, "\u8FD9\u6B21\u6CA1\u7528\u4E0A\uFF1A", article.missing.join("\u3001"), "\uFF08\u53EF\u4EE5\u70B9\u300C\u91CD\u65B0\u751F\u6210\u300D\u518D\u8BD5\uFF09"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-article-foot" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn", type: "button", onClick: () => setShowingTranslation((value) => !value) }, showingTranslation ? "\u6536\u8D77\u4E2D\u6587" : "\u770B\u4E2D\u6587"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn", type: "button", disabled: busy, onClick: () => generate(true) }, "\u91CD\u65B0\u751F\u6210")), showingTranslation && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-translation" }, article.translation)), picked && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-mask", onClick: () => setPicked(null) }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sheet", style: { width: "min(420px, 100%)" }, onClick: (event) => event.stopPropagation() }, /* @__PURE__ */ import_react.default.createElement("h3", null, picked.w), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-phonetic", style: { marginTop: 6 } }, /* @__PURE__ */ import_react.default.createElement("span", null, "/", picked.p || "\u2014", "/"), /* @__PURE__ */ import_react.default.createElement(Speaker, { text: picked.w, accent: settings.accent })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-meaning", style: { marginTop: 14 } }, picked.t))));
}
function SettingsSheet({ state, onClose, onSaved, onToast, busy, setBusy }) {
  const [settings, setSettings] = (0, import_react.useState)(state.settings);
  const [exporting, setExporting] = (0, import_react.useState)(false);
  const [exported, setExported] = (0, import_react.useState)(null);
  const save = async (patch) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    setBusy(true);
    try {
      const result = await api("/settings", patch);
      onSaved(result.state);
    } catch (error) {
      onToast(error.message, true);
      setSettings(state.settings);
    } finally {
      setBusy(false);
    }
  };
  const exportDay = async () => {
    setExporting(true);
    try {
      const result = await api("/export", { dir: settings.exportDir });
      setExported(result.path);
      onToast(`\u5DF2\u5BFC\u51FA\u5230 ${result.path}`, false);
    } catch (error) {
      onToast(error.message, true);
    } finally {
      setExporting(false);
    }
  };
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-mask", onClick: onClose }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sheet", onClick: (event) => event.stopPropagation() }, /* @__PURE__ */ import_react.default.createElement("h3", null, "\u5B66\u4E60\u8BBE\u7F6E"), /* @__PURE__ */ import_react.default.createElement("p", { className: "hint" }, "\u6BCF\u5929\u7684\u8BCD\u6570\u548C\u8BCD\u5E93\u8303\u56F4\u4ECE\u660E\u5929\u5F00\u59CB\u751F\u6548\uFF1B\u4ECA\u5929\u7684\u8BCD\u5355\u4FDD\u6301\u4E0D\u53D8\u3002"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-field" }, /* @__PURE__ */ import_react.default.createElement("label", null, "\u6BCF\u65E5\u65B0\u8BCD"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-chips" }, COUNTS.map((count) => /* @__PURE__ */ import_react.default.createElement("button", { key: count, className: "dle-chip", "data-on": settings.dailyCount === count ? "1" : "0", type: "button", onClick: () => save({ dailyCount: count }) }, count)))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-field" }, /* @__PURE__ */ import_react.default.createElement("label", null, "\u8BCD\u5E93\u8303\u56F4"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-chips" }, TAG_OPTIONS.map(([tag, label]) => /* @__PURE__ */ import_react.default.createElement("button", { key: tag, className: "dle-chip", "data-on": settings.tag === tag ? "1" : "0", type: "button", onClick: () => save({ tag }) }, label, " \xB7 ", state.bankMeta?.[tag] || 0)))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-field" }, /* @__PURE__ */ import_react.default.createElement("label", null, "\u53D1\u97F3"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-chips" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-chip", "data-on": settings.accent === "en-US" ? "1" : "0", type: "button", onClick: () => save({ accent: "en-US" }) }, "\u7F8E\u97F3"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-chip", "data-on": settings.accent === "en-GB" ? "1" : "0", type: "button", onClick: () => save({ accent: "en-GB" }) }, "\u82F1\u97F3"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-chip", type: "button", onClick: () => speak("This is how the word sounds.", settings.accent) }, "\u8BD5\u542C"))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-field" }, /* @__PURE__ */ import_react.default.createElement("label", null, "\u5BFC\u51FA\u76EE\u5F55\uFF08\u4ECA\u65E5\u8BCD\u5355 + \u6587\u7AE0 + \u9519\u8BCD\u672C\uFF09"), /* @__PURE__ */ import_react.default.createElement("input", { className: "dle-input", value: settings.exportDir, onChange: (event) => setSettings({ ...settings, exportDir: event.target.value }), onBlur: () => save({ exportDir: settings.exportDir }) })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-field", style: { marginBottom: 10 } }, /* @__PURE__ */ import_react.default.createElement("label", null, "\u5F53\u524D\u914D\u7F6E"), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-row" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u590D\u4E60\u7B97\u6CD5"), /* @__PURE__ */ import_react.default.createElement("span", null, "FSRS \xB7 \u76EE\u6807\u4FDD\u6301\u7387 ", Math.round(settings.retention * 100), "%")), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-row" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u751F\u6210\u6A21\u578B"), /* @__PURE__ */ import_react.default.createElement("span", null, state.model?.ready ? `${state.model.provider} / ${state.model.model}` : "\u672A\u914D\u7F6E")), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-row" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u5DF2\u5B66\u8BCD\u6570"), /* @__PURE__ */ import_react.default.createElement("span", null, state.stats.learned, " \u4E2A \xB7 \u5F85\u590D\u4E60 ", state.stats.due, " \u4E2A")), exported && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-row" }, /* @__PURE__ */ import_react.default.createElement("span", null, "\u4E0A\u6B21\u5BFC\u51FA"), /* @__PURE__ */ import_react.default.createElement("span", { style: { wordBreak: "break-all" } }, exported))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sheet-foot" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn", type: "button", disabled: exporting || busy, onClick: exportDay }, exporting ? "\u5BFC\u51FA\u4E2D\u2026" : "\u5BFC\u51FA\u4ECA\u5929"), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", onClick: onClose }, "\u5B8C\u6210"))));
}
function WrongBook({ onClose, accent }) {
  const [words, setWords] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)(null);
  (0, import_react.useEffect)(() => {
    let alive = true;
    api("/wrongbook").then((result) => {
      if (alive) setWords(result.words);
    }).catch((err) => {
      if (alive) setError(err.message);
    });
    return () => {
      alive = false;
    };
  }, []);
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-mask", onClick: onClose }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sheet", onClick: (event) => event.stopPropagation() }, /* @__PURE__ */ import_react.default.createElement("h3", null, "\u9519\u8BCD\u672C"), /* @__PURE__ */ import_react.default.createElement("p", { className: "hint" }, "\u62FC\u5199\u8FDE\u7EED\u4E09\u6B21\u6CA1\u5199\u5BF9\u7684\u8BCD\u4F1A\u7559\u5728\u8FD9\u91CC\uFF0C\u4F18\u5148\u56DE\u5230\u590D\u4E60\u3002"), error && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, error), !words && !error && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-loading" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot" }), "\u8BFB\u53D6\u4E2D\u2026"), words && words.length === 0 && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, "\u8FD8\u6CA1\u6709\u9519\u8BCD\u3002\u4FDD\u6301\u4F4F\u3002"), words && words.length > 0 && words.map((word) => /* @__PURE__ */ import_react.default.createElement("div", { key: word.w, className: "dle-row" }, /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("b", null, word.w), /* @__PURE__ */ import_react.default.createElement("div", { style: { fontSize: 12, color: "var(--dsw-alias-label-secondary)", marginTop: 2 } }, "/", word.p || "\u2014", "/ \xB7 ", word.t.replace(/\n/g, " "))), /* @__PURE__ */ import_react.default.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ import_react.default.createElement("span", { style: { fontSize: 11, color: "var(--dsw-alias-state-error-primary)" } }, "\u9519 ", word.wrong), /* @__PURE__ */ import_react.default.createElement(Speaker, { text: word.w, accent })))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-sheet-foot" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", onClick: onClose }, "\u5173\u95ED"))));
}
function Page() {
  const [state, setState] = (0, import_react.useState)(null);
  const [error, setError] = (0, import_react.useState)(null);
  const [tab, setTab] = (0, import_react.useState)("read");
  const [sheet, setSheet] = (0, import_react.useState)(null);
  const [toast, setToast] = (0, import_react.useState)(null);
  const [busy, setBusy] = (0, import_react.useState)(false);
  const [queue, setQueue] = (0, import_react.useState)([]);
  const [index, setIndex] = (0, import_react.useState)(0);
  const [requeued, setRequeued] = (0, import_react.useState)(() => /* @__PURE__ */ new Set());
  const [draft, setDraft] = (0, import_react.useState)("");
  const notify = (0, import_react.useCallback)((message, bad = false) => {
    setToast({ message, bad });
  }, []);
  (0, import_react.useEffect)(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);
  const refresh = (0, import_react.useCallback)(async () => {
    try {
      const next = await api("/state");
      setState(next);
      setError(null);
      return next;
    } catch (err) {
      setError(err.message);
      return null;
    }
  }, []);
  (0, import_react.useEffect)(() => {
    refresh();
  }, [refresh]);
  (0, import_react.useEffect)(() => {
    if (!state) return;
    const words = state.today.entries.filter((entry) => !entry.spelled && !entry.recognitionOnly).map((entry) => entry.w);
    setQueue(words);
    setIndex(0);
    setRequeued(/* @__PURE__ */ new Set());
  }, [state?.dayKey, state?.today?.total]);
  const landedRef = (0, import_react.useRef)(null);
  (0, import_react.useEffect)(() => {
    if (!state || landedRef.current === state.dayKey) return;
    landedRef.current = state.dayKey;
    const entries2 = state.today.entries;
    const readLeft2 = entries2.filter((entry) => !entry.recognised).length;
    const spellLeft2 = entries2.filter((entry) => !entry.spelled && !entry.recognitionOnly).length;
    if (readLeft2 > 0) setTab("read");
    else if (spellLeft2 > 0) setTab("spell");
    else if (entries2.length > 0) setTab("write");
  }, [state]);
  const applyState = (0, import_react.useCallback)((next) => {
    if (next) setState(next);
    return next;
  }, []);
  const handleRecognised = (0, import_react.useCallback)(
    async (word) => {
      setBusy(true);
      try {
        await api("/recognised", { word });
        await refresh();
      } catch (err) {
        notify(err.message, true);
      } finally {
        setBusy(false);
      }
    },
    [refresh, notify]
  );
  const handleKnown = (0, import_react.useCallback)(
    async (word) => {
      setBusy(true);
      try {
        const result = await api("/known", { word });
        applyState(result);
        const position = queue.indexOf(word);
        if (position >= 0) {
          setQueue((previous) => previous.filter((item) => item !== word));
          setIndex((current) => position < current ? current - 1 : current);
        }
      } catch (err) {
        notify(err.message, true);
      } finally {
        setBusy(false);
      }
    },
    [applyState, notify, queue, setIndex, setQueue]
  );
  const handleGraded = (0, import_react.useCallback)(
    async (word, rating, attemptId) => {
      const result = await api("/grade", { word, rating, attemptId });
      setState(result);
      return result;
    },
    []
  );
  const openTab = (0, import_react.useCallback)(
    (next) => {
      setTab(next);
      if (next === "spell") {
        const words = state?.today?.entries.filter((entry) => !entry.spelled && !entry.recognitionOnly).map((entry) => entry.w) || [];
        if (queue.length === 0 && words.length) setQueue(words);
      }
    },
    [state, queue.length]
  );
  if (error && !state) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-root" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-inner" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, "\u82F1\u8BED\u5B66\u4E60\u6682\u65F6\u6253\u4E0D\u5F00\u3002", /* @__PURE__ */ import_react.default.createElement("br", null), error, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-actions" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-btn primary", type: "button", onClick: () => {
      setError(null);
      refresh();
    } }, "\u91CD\u8BD5")))));
  }
  if (!state) {
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-root" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-inner" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-empty" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-dot", style: { display: "inline-block", marginRight: 8 } }), "\u6B63\u5728\u51C6\u5907\u4ECA\u5929\u7684\u8BCD\u5355\u2026")));
  }
  const entries = state.today.entries;
  const readLeft = entries.filter((entry) => !entry.recognised).length;
  const spellLeft = entries.filter((entry) => !entry.spelled && !entry.recognitionOnly).length;
  const writeState = state.today.article ? "\u5DF2\u751F\u6210" : "\u5F85\u751F\u6210";
  const doneCount = state.today.doneCount;
  const total = Math.max(1, state.today.total);
  const percent = state.today.total === 0 ? 100 : Math.round(doneCount / total * 100);
  return /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-root" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-inner" }, /* @__PURE__ */ import_react.default.createElement("header", { className: "dle-header" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-brand" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-logo" }, "A"), /* @__PURE__ */ import_react.default.createElement("div", null, /* @__PURE__ */ import_react.default.createElement("h1", { className: "dle-title" }, "\u82F1\u8BED\u5B66\u4E60"), /* @__PURE__ */ import_react.default.createElement("p", { className: "dle-sub" }, state.settings.tag.toUpperCase(), " \xB7 \u6BCF\u65E5 ", state.settings.dailyCount, " \u8BCD \xB7 ", state.dayKey))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-head-right" }, /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-pill" }, "\u{1F525} \u8FDE\u7EED ", /* @__PURE__ */ import_react.default.createElement("b", null, state.streaks.current), " \u5929"), /* @__PURE__ */ import_react.default.createElement("span", { className: "dle-pill" }, "\u5F85\u590D\u4E60 ", /* @__PURE__ */ import_react.default.createElement("b", null, state.stats.due)), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-icon-btn", type: "button", title: "\u9519\u8BCD\u672C", onClick: () => setSheet("wrong") }, /* @__PURE__ */ import_react.default.createElement("svg", { viewBox: "0 0 24 24", width: "17", height: "17", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("path", { d: "M5 5.5A1.5 1.5 0 0 1 6.5 4H18v14.5H6.5A1.5 1.5 0 0 0 5 20Z" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M5 18.5A1.5 1.5 0 0 1 6.5 17H18" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "m9.5 11 1.8 1.8L15 9" }))), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-icon-btn", type: "button", title: "\u8BBE\u7F6E", onClick: () => setSheet("settings") }, /* @__PURE__ */ import_react.default.createElement("svg", { viewBox: "0 0 24 24", width: "17", height: "17", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round", strokeLinejoin: "round" }, /* @__PURE__ */ import_react.default.createElement("circle", { cx: "12", cy: "12", r: "3" }), /* @__PURE__ */ import_react.default.createElement("path", { d: "M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.11-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.11 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1Z" }))))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-meter" }, /* @__PURE__ */ import_react.default.createElement("i", { style: { width: `${percent}%` } })), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-meter-row" }, /* @__PURE__ */ import_react.default.createElement("span", null, state.today.completed ? "\u4ECA\u5929\u7684\u8BCD\u5355\u5B8C\u6210\u4E86" : `\u5DF2\u5B8C\u6210 ${doneCount}/${state.today.total}`), /* @__PURE__ */ import_react.default.createElement("span", null, state.today.completed ? "\u8FDE\u7EED\u5929\u6570\u5DF2\u7ECF\u8BB0\u4E0A" : "\u62FC\u5B8C\u4ECA\u5929\u6240\u6709\u8BCD\u7B97\u6253\u5361")), state.generationError && /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-toast bad", style: { position: "static", transform: "none", marginTop: 16, maxWidth: "none" } }, "\u4E0A\u6B21\u751F\u6210\u5931\u8D25\uFF1A", state.generationError), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-tabs" }, /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-tab", "data-on": tab === "read" ? "1" : "0", type: "button", onClick: () => openTab("read") }, "\u8BA4\u8BFB ", /* @__PURE__ */ import_react.default.createElement("small", null, readLeft ? `\u5269 ${readLeft}` : "\u5B8C\u6210")), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-tab", "data-on": tab === "spell" ? "1" : "0", type: "button", onClick: () => openTab("spell") }, "\u62FC\u5199 ", /* @__PURE__ */ import_react.default.createElement("small", null, spellLeft ? `\u5269 ${spellLeft}` : "\u5B8C\u6210")), /* @__PURE__ */ import_react.default.createElement("button", { className: "dle-tab", "data-on": tab === "write" ? "1" : "0", type: "button", onClick: () => openTab("write") }, "\u6210\u6587 ", /* @__PURE__ */ import_react.default.createElement("small", null, writeState))), /* @__PURE__ */ import_react.default.createElement("div", { className: "dle-body" }, tab === "read" && /* @__PURE__ */ import_react.default.createElement(ReadPane, { state, onRecognised: handleRecognised, onKnown: handleKnown, onToast: notify, busy }), tab === "spell" && /* @__PURE__ */ import_react.default.createElement(
    SpellPane,
    {
      state,
      draft,
      setDraft,
      onGraded: handleGraded,
      onToast: notify,
      busy,
      setBusy,
      queue,
      setQueue,
      index,
      setIndex,
      requeued,
      setRequeued
    }
  ), tab === "write" && /* @__PURE__ */ import_react.default.createElement(WritePane, { state, onToast: notify, busy, setBusy, refresh }))), sheet === "settings" && /* @__PURE__ */ import_react.default.createElement(SettingsSheet, { state, onClose: () => setSheet(null), onSaved: applyState, onToast: notify, busy, setBusy }), sheet === "wrong" && /* @__PURE__ */ import_react.default.createElement(WrongBook, { onClose: () => setSheet(null), onToast: notify, accent: state.settings.accent }), toast && /* @__PURE__ */ import_react.default.createElement("div", { className: `dle-toast ${toast.bad ? "bad" : ""}` }, toast.message));
}
var name = "learn-english";
var inject = ["slots", "layout"];
function apply(ctx) {
  if (typeof document !== "undefined") {
    const style = document.createElement("style");
    style.setAttribute("data-dsh-learn-english", "");
    style.textContent = CSS;
    document.head.appendChild(style);
    ctx.effect(() => () => style.remove(), "learn-english: styles");
  }
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      {
        name: "sidebar.panellist",
        id: PANEL_ID,
        order: 40,
        label: () => "\u82F1\u8BED\u5B66\u4E60"
      },
      Icon
    )
  );
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      {
        name: "main",
        key: PANEL_ID,
        label: () => "\u82F1\u8BED\u5B66\u4E60"
      },
      Page
    )
  );
}

  })(module, module.exports, require)
  return module.exports
} })
