window.__ModuleLoader__.load({
  id: "dsh-files-content-search",
  factory: function factory(require) {
    "use strict";
    var module = { exports: {} };
    var exports = module.exports;
if (typeof document !== 'undefined') {
  if (document.querySelector('style[data-plugin-css=' + "\"dsh-files-content-search/styles.css\"" + ']') === null) {
    const tag = document.createElement('style');
    tag.dataset.plugin = "dsh-files-content-search";
    tag.dataset.pluginCss = "dsh-files-content-search/styles.css";
    tag.textContent = "/* src/client/FilesBody.module.css */\n.FilesBody_page {\n  display: flex;\n  flex: 1 1 auto;\n  flex-direction: column;\n  min-width: 0;\n  height: 100%;\n  min-height: 0;\n  color: var(--dsw-alias-label-primary);\n  font-size: var(--dsh-content-font-size-secondary, 13px);\n  line-height: 1.5;\n}\n.FilesBody_content {\n  position: relative;\n  isolation: isolate;\n  display: flex;\n  flex: 1 1 auto;\n  min-width: 0;\n  min-height: 0;\n}\n.FilesBody_navigator {\n  position: relative;\n  display: flex;\n  flex: none;\n  flex-direction: column;\n  box-sizing: border-box;\n  width: var(--files-navigator-width);\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n  --files-search-bar-height: 42px;\n  color: var(--dsw-alias-label-primary);\n  font-size: var(--dsh-content-font-size-secondary, 13px);\n  line-height: 1.5;\n  background: var(--dsw-alias-bg-base);\n  border-left: 0.5px solid var(--dsw-alias-border-l3);\n}\n.FilesBody_wholePage {\n  flex: 1 1 auto;\n  width: auto;\n  border-left: 0;\n}\n.FilesBody_separator {\n  position: absolute;\n  top: 0;\n  bottom: 0;\n  left: -4px;\n  z-index: 1;\n  width: 8px;\n  cursor: col-resize;\n  touch-action: none;\n}\n.FilesBody_fill {\n  position: absolute;\n  inset: 0;\n  z-index: 2;\n  width: auto;\n  height: auto;\n  border-left: 0;\n}\n[data-files-navigator-row]:has(> .FilesBody_navigator.FilesBody_fill) > :not(.FilesBody_navigator) {\n  visibility: hidden;\n}\n@media (width < 768px) {\n  [data-files-navigator-row]:has(> .FilesBody_navigator:not(.FilesBody_wholePage)) > :not(.FilesBody_navigator) {\n    visibility: hidden;\n  }\n  .FilesBody_navigator {\n    position: absolute;\n    inset: 0;\n    z-index: 2;\n    width: auto;\n    height: auto;\n    border-left: 0;\n  }\n  .FilesBody_separator {\n    display: none;\n  }\n}\n@media (width >= 768px) {\n  .FilesBody_push,\n  .FilesBody_overlay {\n    background: var(--dsw-alias-bg-layer-1);\n    border: 0;\n    border-radius: var(--dsw-radius-lg);\n    --dsw-elevation-stroke-color: var(--dsw-alias-border-l2);\n    box-shadow: var(--dsw-elevation-prominent);\n    --dsh-scrollbar-thumb: var(--dsw-alias-scrollbar-bg-l2);\n    --dsh-scrollbar-thumb-hover: var(--dsw-alias-scrollbar-hover-l2);\n  }\n  .FilesBody_push {\n    align-self: stretch;\n    height: auto;\n    margin: 8px;\n  }\n  .FilesBody_overlay {\n    position: absolute;\n    top: 8px;\n    right: 8px;\n    bottom: 8px;\n    z-index: 2;\n    height: auto;\n  }\n  body[data-ds-dark-theme] .FilesBody_push,\n  body[data-ds-dark-theme] .FilesBody_overlay {\n    --dsw-elevation-stroke-color: var(--dsw-alias-border-l3);\n  }\n  .FilesBody_push .FilesBody_body::-webkit-scrollbar-track,\n  .FilesBody_overlay .FilesBody_body::-webkit-scrollbar-track {\n    margin: var(--dsw-radius-lg) 2px;\n  }\n}\n.FilesBody_dragging {\n  cursor: col-resize;\n  user-select: none;\n}\n.FilesBody_header {\n  display: flex;\n  flex: 0 0 auto;\n  gap: 4px;\n  align-items: center;\n  box-sizing: border-box;\n  height: 38px;\n  padding: 0 6px 0 16px;\n  border-bottom: 0.5px solid var(--dsw-alias-border-l3);\n}\n.FilesBody_path {\n  margin-right: 12px;\n}\n.FilesBody_body {\n  flex: 1 1 auto;\n  min-height: 0;\n  margin-right: 2px;\n  padding: 8px 0 8px 8px;\n  overflow: auto;\n  scrollbar-gutter: stable;\n}\n.FilesBody_body::-webkit-scrollbar-track {\n  margin: 2px;\n}\n.FilesBody_note {\n  margin: 0;\n  padding: 3px 10px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n}\n.FilesBody_emptyNote {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n}\n.FilesBody_infoButton {\n  flex: none;\n  width: 20px;\n  height: 20px;\n  margin-block: -2px;\n  padding: 0;\n  color: var(--dsw-alias-label-caption);\n}\n.FilesBody_status {\n  display: flex;\n  flex-direction: column;\n  padding: 12px 10px;\n}\n.FilesBody_statusLine {\n  margin: 0;\n  color: var(--dsw-alias-label-secondary);\n  font-size: var(--dsh-content-font-size-secondary, 13px);\n  line-height: 1.6;\n}\n.FilesBody_tool {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  padding: 6px;\n  color: var(--dsw-alias-label-secondary);\n  line-height: 1;\n  background: transparent;\n  border: none;\n  border-radius: var(--dsw-radius-sm);\n  cursor: pointer;\n}\n.FilesBody_tool svg {\n  width: 15px;\n  height: 15px;\n}\n@media (hover: hover) {\n  .FilesBody_tool:hover {\n    color: var(--dsw-alias-label-primary);\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n.FilesBody_tool[aria-pressed=true],\n.FilesBody_tool[aria-expanded=true] {\n  color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.FilesBody_titleIcon {\n  flex: none;\n}\n.FilesBody_searchBar {\n  flex: 0 0 auto;\n  box-sizing: border-box;\n  height: var(--files-search-bar-height);\n  padding: 8px 8px 4px;\n}\n.FilesBody_searchField {\n  display: flex;\n  gap: 2px;\n  align-items: center;\n  box-sizing: border-box;\n  height: 100%;\n  padding: 0 2px;\n  background: var(--dsw-alias-bg-layer-1);\n  border: 0.5px solid var(--dsw-alias-border-l4);\n  border-radius: var(--dsw-radius-md);\n}\n.FilesBody_searchField:focus-within {\n  border-color: var(--dsw-alias-state-business-primary);\n}\n.FilesBody_searchTool {\n  width: 24px;\n  height: 24px;\n  padding: 4px;\n}\n.FilesBody_searchTool svg {\n  width: 14px;\n  height: 14px;\n}\n.FilesBody_searchInput {\n  flex: 1 1 auto;\n  min-width: 0;\n  padding: 0 4px;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  background: transparent;\n  border: none;\n  outline: none;\n}\n.FilesBody_searchInput::placeholder {\n  color: var(--dsw-alias-label-dimmed);\n}\n.FilesBody_searchInput::-webkit-search-cancel-button {\n  display: none;\n}\n.FilesBody_searchStatus {\n  display: flex;\n  flex: 0 0 auto;\n  gap: 6px;\n  align-items: center;\n  min-height: 18px;\n  margin: 0;\n  padding: 2px 18px 0;\n  color: var(--dsw-alias-label-tertiary);\n  font: var(--dsw-font-xxs-12);\n}\n.FilesBody_searchStatusLine {\n  display: block;\n  min-width: 0;\n}\n.FilesBody_searchSpinner {\n  flex: none;\n}\n.FilesBody_searchFailure {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  align-items: flex-start;\n  padding-bottom: 6px;\n}\n.FilesBody_searchRetry {\n  margin-left: 10px;\n}\n.FilesBody_settingsOption {\n  border-top: none;\n}\n.FilesBody_searchStatusIdle {\n  min-height: 0;\n  padding: 0;\n}\n.FilesBody_settings {\n  position: absolute;\n  top: var(--files-search-bar-height);\n  right: 8px;\n  bottom: 8px;\n  left: 8px;\n  z-index: 3;\n  display: flex;\n  flex-direction: column;\n  min-height: 0;\n  padding: 6px 4px 6px 10px;\n  background: var(--dsw-alias-bg-base);\n  border-radius: var(--dsw-radius-lg);\n  outline: none;\n  box-shadow: var(--dsw-elevation-prominent);\n}\n.FilesBody_settingsHeader {\n  display: flex;\n  flex: 0 0 auto;\n  gap: 2px;\n  align-items: center;\n}\n.FilesBody_settingsTitle {\n  flex: 1 1 auto;\n  min-width: 0;\n  font-weight: 500;\n}\n.FilesBody_settingsDescription {\n  flex: 0 0 auto;\n  margin: 0 0 4px;\n  padding-right: 6px;\n  color: var(--dsw-alias-label-tertiary);\n  font: var(--dsw-font-xxs-12);\n}\n.FilesBody_rule {\n  display: flex;\n  flex: 0 0 auto;\n  gap: 6px;\n  align-items: center;\n  box-sizing: border-box;\n  min-height: 32px;\n  margin: 0;\n  padding: 0 0 0 2px;\n  border-top: 0.5px solid var(--dsw-alias-border-l3);\n}\n.FilesBody_addRule {\n  padding-right: 6px;\n}\n.FilesBody_addRule .FilesBody_icon {\n  flex: 0 0 auto;\n  color: var(--dsw-alias-label-tertiary);\n}\n.FilesBody_addRule:focus-within {\n  border-top-color: var(--dsw-alias-state-business-primary);\n}\n.FilesBody_ruleInput {\n  flex: 1 1 auto;\n  min-width: 0;\n  padding: 0;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  background: transparent;\n  border: none;\n  outline: none;\n}\n.FilesBody_ruleInput::placeholder {\n  color: var(--dsw-alias-label-dimmed);\n}\n.FilesBody_settingsError {\n  flex: 0 0 auto;\n  margin: 0 0 4px;\n  color: var(--dsw-alias-state-error-primary);\n  font: var(--dsw-font-xxs-12);\n}\n.FilesBody_rules {\n  flex: 1 1 auto;\n  min-height: 0;\n  margin: 0;\n  padding: 0;\n  overflow-y: auto;\n  list-style: none;\n  overscroll-behavior: contain;\n}\n.FilesBody_ruleLabel {\n  display: flex;\n  flex: 1 1 auto;\n  gap: 6px;\n  align-items: center;\n  min-width: 0;\n  cursor: pointer;\n}\n.FilesBody_ruleCheck {\n  flex: 0 0 auto;\n  width: 14px;\n  height: 14px;\n  margin: 0 1px;\n  accent-color: var(--dsw-alias-state-business-primary);\n}\n.FilesBody_ruleCheck:focus-visible {\n  outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));\n  outline-offset: 2px;\n}\n.FilesBody_ruleName {\n  min-width: 0;\n  padding: 6px 0;\n  overflow-wrap: anywhere;\n}\n.FilesBody_ruleOff .FilesBody_ruleName {\n  color: var(--dsw-alias-label-tertiary);\n}\n@media (pointer: coarse) {\n  .FilesBody_searchTool {\n    width: 32px;\n    height: 32px;\n  }\n  .FilesBody_navigator {\n    --files-search-bar-height: 50px;\n  }\n  .FilesBody_rule {\n    min-height: 44px;\n  }\n  .FilesBody_searchInput,\n  .FilesBody_ruleInput {\n    font-size: 16px;\n  }\n}\n.FilesBody_searchResults {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  margin: 0;\n  padding: 0 6px 8px 0;\n  list-style: none;\n}\n.FilesBody_searchResultFile {\n  margin: 0;\n  padding: 0;\n}\n.FilesBody_searchResultFileRow {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  width: 100%;\n  min-width: 0;\n  padding: 4px 6px;\n  color: var(--dsw-alias-label-primary);\n  font: inherit;\n  text-align: left;\n  background: transparent;\n  border: 0;\n  border-radius: var(--dsw-radius-md);\n  cursor: pointer;\n}\n.FilesBody_searchResultFileRow:hover {\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.FilesBody_searchResultCurrent {\n  background: var(--dsw-alias-interactive-bg-active);\n}\n.FilesBody_searchResultCaret {\n  flex: none;\n  width: 10px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 10px;\n  text-align: center;\n}\n.FilesBody_searchResultIcon {\n  flex: none;\n  color: var(--dsw-alias-label-tertiary);\n}\n.FilesBody_searchResultPath {\n  display: flex;\n  flex: 1 1 auto;\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n}\n.FilesBody_searchResultDir {\n  min-width: 0;\n  overflow: hidden;\n  color: var(--dsw-alias-label-tertiary);\n  text-overflow: ellipsis;\n}\n.FilesBody_searchResultName {\n  flex: none;\n  color: var(--dsw-alias-label-primary);\n}\n.FilesBody_searchResultCount {\n  flex: none;\n  min-width: 18px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 11px;\n  line-height: 18px;\n  text-align: right;\n}\n.FilesBody_searchResultMatches {\n  margin: 0;\n  padding: 0 0 4px 24px;\n  list-style: none;\n}\n.FilesBody_searchResultMatchItem {\n  margin: 0;\n  padding: 0;\n}\n.FilesBody_searchResultMatch {\n  display: flex;\n  gap: 8px;\n  align-items: baseline;\n  width: 100%;\n  min-width: 0;\n  padding: 2px 6px;\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  font-size: 12px;\n  text-align: left;\n  background: transparent;\n  border: 0;\n  border-radius: var(--dsw-radius-md);\n  cursor: pointer;\n}\n.FilesBody_searchResultMatch:hover {\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.FilesBody_searchResultLine {\n  flex: none;\n  min-width: 26px;\n  color: var(--dsw-alias-label-tertiary);\n  font: var(--dsw-font-xxs-12);\n  font-variant-numeric: tabular-nums;\n  text-align: right;\n}\n.FilesBody_searchResultText {\n  min-width: 0;\n  overflow: hidden;\n  color: var(--dsw-alias-label-secondary);\n  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);\n  white-space: pre;\n  text-overflow: ellipsis;\n}\n.FilesBody_searchHighlight {\n  padding: 0 1px;\n  color: var(--dsw-alias-label-primary);\n  background: rgba(255, 208, 0, 0.38);\n  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 22%, transparent);\n  border-radius: 2px;\n}\n\n/* src/client/FileTree.module.css */\n.FileTree_level {\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n.FileTree_level .FileTree_level {\n  padding-left: 18px;\n}\n.FileTree_item {\n  margin: 0;\n  padding: 0;\n}\n.FileTree_row {\n  display: flex;\n  align-items: center;\n  width: 100%;\n  min-width: 0;\n  border-radius: var(--dsw-radius-md);\n}\n.FileTree_action {\n  display: flex;\n  flex: 1;\n  gap: 6px;\n  align-items: center;\n  min-width: 0;\n  padding: 5px 10px;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  background: transparent;\n  border: 0;\n  border-radius: var(--dsw-radius-md);\n  cursor: pointer;\n}\n.FileTree_accessory:empty {\n  display: none;\n}\n.FileTree_accessory {\n  display: flex;\n  flex: 0 0 auto;\n  align-items: center;\n  padding-right: 10px;\n}\n@media (hover: hover) {\n  .FileTree_row:hover {\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n  .FileTree_current:hover {\n    background: var(--dsw-alias-interactive-bg-active);\n  }\n}\n.FileTree_current {\n  background: var(--dsw-alias-interactive-bg-active);\n}\n.FileTree_icon {\n  flex: 0 0 auto;\n  color: var(--dsw-alias-label-tertiary);\n}\n.FileTree_fileIcon {\n  flex: 0 0 auto;\n}\n.FileTree_name {\n  min-width: 0;\n  overflow: hidden;\n  white-space: nowrap;\n  text-overflow: ellipsis;\n}\n.FileTree_hidden {\n  color: var(--dsw-alias-label-secondary);\n}\n.FileTree_other {\n  color: var(--dsw-alias-label-tertiary);\n  cursor: default;\n}\n@media (hover: hover) {\n  .FileTree_inactive:hover {\n    background: transparent;\n  }\n}\n.FileTree_note {\n  margin: 0;\n  padding: 3px 10px;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 12px;\n}\n.FileTree_match {\n  color: var(--dsw-alias-state-business-primary);\n  background: transparent;\n}\n.FileTree_matchToggle {\n  flex: none;\n  width: 16px;\n  height: 24px;\n  padding: 0;\n  color: var(--dsw-alias-label-tertiary);\n  font-size: 10px;\n  line-height: 1;\n  text-align: center;\n  background: transparent;\n  border: 0;\n  cursor: pointer;\n}\n\n/* src/client/FindInFile.module.css */\n.FindInFile_anchor {\n  position: relative;\n  z-index: 20;\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n}\n.FindInFile_tool {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  width: 28px;\n  height: 28px;\n  padding: 6px;\n  color: var(--dsw-alias-label-secondary);\n  line-height: 1;\n  background: transparent;\n  border: none;\n  border-radius: var(--dsw-radius-sm);\n  cursor: pointer;\n}\n.FindInFile_tool svg {\n  width: 15px;\n  height: 15px;\n}\n.FindInFile_tool[aria-pressed=true] {\n  color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-interactive-bg-hover);\n}\n.FindInFile_findBar {\n  position: absolute;\n  top: calc(100% + 4px);\n  right: 0;\n  z-index: 30;\n  display: flex;\n  gap: 2px;\n  align-items: center;\n  box-sizing: border-box;\n  width: min(320px, 60vw);\n  padding: 4px;\n  color: var(--dsw-alias-label-primary);\n  font: var(--dsw-font-xxs-12);\n  background: var(--dsw-alias-bg-layer-1);\n  border: 0.5px solid var(--dsw-alias-border-l4);\n  border-radius: var(--dsw-radius-md);\n  box-shadow: 0 8px 24px color-mix(in srgb, var(--dsw-alias-label-primary) 12%, transparent);\n}\n.FindInFile_findBar:focus-within {\n  border-color: var(--dsw-alias-state-business-primary);\n}\n.FindInFile_input {\n  flex: 1 1 auto;\n  min-width: 72px;\n  height: 24px;\n  padding: 0 6px;\n  color: inherit;\n  font: inherit;\n  background: transparent;\n  border: 0;\n  outline: none;\n}\n.FindInFile_input::placeholder {\n  color: var(--dsw-alias-label-dimmed);\n}\n.FindInFile_count {\n  flex: none;\n  min-width: 34px;\n  padding: 0 4px;\n  color: var(--dsw-alias-label-tertiary);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n  text-align: right;\n}\n.FindInFile_option,\n.FindInFile_iconButton {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  justify-content: center;\n  width: 24px;\n  height: 24px;\n  padding: 0;\n  color: var(--dsw-alias-label-secondary);\n  font: inherit;\n  line-height: 1;\n  background: transparent;\n  border: 0;\n  border-radius: var(--dsw-radius-sm);\n  cursor: pointer;\n}\n.FindInFile_option {\n  font-size: 11px;\n}\n.FindInFile_option[aria-pressed=true] {\n  color: var(--dsw-alias-label-primary);\n  background: var(--dsw-alias-interactive-bg-active);\n}\n.FindInFile_iconButton {\n  font-size: 13px;\n}\n.FindInFile_option:disabled,\n.FindInFile_iconButton:disabled {\n  cursor: default;\n  opacity: 0.45;\n}\n@media (hover: hover) {\n  .FindInFile_tool:hover {\n    color: var(--dsw-alias-label-primary);\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n  .FindInFile_option:hover:not(:disabled),\n  .FindInFile_iconButton:hover:not(:disabled) {\n    color: var(--dsw-alias-label-primary);\n    background: var(--dsw-alias-interactive-bg-hover);\n  }\n}\n";
    document.head.appendChild(tag);
  }
}
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.ts
var client_exports = {};
__export(client_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(client_exports);
var import_dsh_client_store3 = require("@deepseek-ai/dsh-client-store");

// src/client/definition.tsx
var import_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
var FILES_KIND = "files";
var FILES_ID = "@deepseek-ai/dsh-client-ui-sidebar-files";
function filesDefinition(t) {
  return {
    id: FILES_ID,
    kind: FILES_KIND,
    priority: "builtin",
    title: () => t("type.label"),
    guide: [{
      id: "workspace",
      commandId: "workspace.files",
      order: 10,
      title: () => t("guide.title"),
      description: () => t("guide.description"),
      icon: import_dsh_client_ui_primitives.GuideArtworkFiles
    }]
  };
}

// src/client/face.ts
var import_dsh_client_store2 = require("@deepseek-ai/dsh-client-store");

// src/client/store.ts
var import_dsh_client_store = require("@deepseek-ai/dsh-client-store");

// ../../node_modules/.pnpm/@deepseek-ai+dsh-util-workspace-path@0.3.0-rc.4_@deepseek-ai+cordis@4.2.1/node_modules/@deepseek-ai/dsh-util-workspace-path/lib/index.js
var FILE_ADDRESS_PREFIX = "dsh-resource://file/";
function encodeSegment(segment) {
  return encodeURIComponent(segment).replace(/%3A/gi, ":");
}
function encodePath(path) {
  return path.split("/").map(encodeSegment).join("/");
}
function isDriveSegment(segment) {
  return segment !== void 0 && /^[A-Za-z]:$/.test(segment);
}
function sessionFileAddress(sessionId, path) {
  const normalized = path.replace(/\\/g, "/").replace(/^(?:\.\/)+/, "");
  return `${FILE_ADDRESS_PREFIX}session/${encodeSegment(sessionId)}/${encodePath(normalized)}`;
}
function parseFileAddress(address) {
  try {
    if (!address.startsWith(FILE_ADDRESS_PREFIX)) return void 0;
    const end = address.search(/[?#]/);
    const [scope, ...rest] = address.slice(20, end === -1 ? void 0 : end).split("/");
    if (scope === "session") {
      const [id, ...segments] = rest;
      if (id === void 0 || id === "" || segments.length === 0) return void 0;
      return {
        scope,
        sessionId: decodeURIComponent(id),
        path: segments.map(decodeURIComponent).join("/")
      };
    }
    if (scope === "absolute") {
      const unc = rest[0] === "" && rest.length > 1;
      const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent);
      if (segments.length === 0 || segments[0] === "") return void 0;
      if (unc) return {
        scope,
        path: `//${segments.join("/")}`
      };
      return {
        scope,
        path: isDriveSegment(segments[0]) ? segments.join("/") : `/${segments.join("/")}`
      };
    }
    return;
  } catch {
    return;
  }
}
function isWindowsStylePath(value) {
  return /^[A-Za-z]:[/\\]/.test(value) || value.startsWith("\\\\");
}
function isAbsoluteWorkspacePath(path) {
  return path.startsWith("/") || isWindowsStylePath(path);
}
function resolveWorkspacePath(cwd, path) {
  if (isAbsoluteWorkspacePath(path)) return path;
  if (cwd === void 0 || cwd === "") return path;
  const separator = isWindowsStylePath(cwd) && cwd.includes("\\") ? "\\" : "/";
  return `${cwd.replace(/[/\\]+$/, "")}${separator}${path.replace(/^(?:\.?[/\\])+/, "")}`;
}
function fileAddressFor(sessionId, cwd, path) {
  return sessionFileAddress(sessionId, resolveWorkspacePath(cwd, path));
}

// src/client/store.ts
var DEFAULT_NAVIGATOR_WIDTH = 260;
var NAVIGATOR_MINIMUM = 180;
var ROW_REMAINDER = 120;
var PUSH_FROM = 560;
var PREVIEW_MINIMUM = 320;
var PUSH_MARGINS = 16;
function navigatorGeometry(available, width) {
  if (available === void 0) {
    const drawn = Math.max(NAVIGATOR_MINIMUM, width);
    return { minimum: NAVIGATOR_MINIMUM, maximum: drawn, width: drawn };
  }
  const maximum = Math.max(0, available - (available >= PUSH_FROM ? PUSH_MARGINS + PREVIEW_MINIMUM : ROW_REMAINDER));
  const minimum = Math.min(NAVIGATOR_MINIMUM, maximum);
  return { minimum, maximum, width: Math.min(Math.max(minimum, width), maximum) };
}
function childPath(parent, name) {
  return `${parent.replace(/[/\\]+$/, "")}/${name}`;
}
function windowsRoot(root) {
  const path = root.replace(/\\/g, "/");
  return /^[A-Za-z]:\//.test(path) || path.startsWith("//");
}
function locateFile(tree2, relativePath) {
  const caseless = windowsRoot(tree2.root);
  const parts = relativePath.split("/");
  const ancestors = [];
  let parent = tree2.root;
  for (const [index, part] of parts.entries()) {
    const level = tree2.levels[parent];
    if (level?.kind !== "ready") return { ancestors, current: void 0, pending: level === void 0 || level.kind === "loading" };
    const type = index === parts.length - 1 ? "file" : "directory";
    const candidates = level.level.entries.filter((entry2) => entry2.type === type);
    const entry = candidates.find((candidate) => candidate.name === part) ?? (caseless ? candidates.find((candidate) => candidate.name.toLowerCase() === part.toLowerCase()) : void 0);
    if (entry === void 0) return { ancestors, current: void 0, pending: level.refreshing === true };
    const path = childPath(parent, entry.name);
    if (type === "directory") ancestors.push({ parent, path });
    parent = path;
  }
  return { ancestors, current: parent, pending: false };
}
function relativeFileOf(address, sessionId, root) {
  const file = parseFileAddress(address);
  if (file?.scope !== "session" || file.sessionId !== sessionId) return void 0;
  const path = file.path.replace(/\\/g, "/");
  const normalized = isAbsoluteWorkspacePath(path) ? underRoot(path, root) : path;
  if (normalized === void 0 || normalized === "" || isAbsoluteWorkspacePath(normalized)) return void 0;
  return normalized.split("/").some((part) => part === "" || part === "." || part === "..") ? void 0 : normalized;
}
function underRoot(path, root) {
  const prefix = `${root.replace(/\\/g, "/").replace(/\/+$/, "")}/`;
  const head = path.slice(0, prefix.length);
  const caseless = windowsRoot(prefix);
  return (caseless ? head.toLowerCase() === prefix.toLowerCase() : head === prefix) ? path.slice(prefix.length) : void 0;
}
function pane(state, paneId) {
  state.byPane[paneId] ??= { open: void 0, width: DEFAULT_NAVIGATOR_WIDTH, tree: void 0, query: "", searchBarOpen: false, search: void 0 };
  return state.byPane[paneId];
}
function tree(state, paneId) {
  const started = state.byPane[paneId]?.tree;
  if (started === void 0) throw new Error(`ui-sidebar-files: no tree for pane "${paneId}"`);
  return started;
}
function createFilesStore() {
  return (0, import_dsh_client_store.defineStore)({
    init: () => ({ byPane: {} }),
    actions: {
      autoRefresh: (d, paneId, enabled) => {
        tree(d, paneId).autoRefresh = enabled;
      },
      /**
       * Seed one pane's tree at its workspace root, with the root expanded.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param root - absolute path of the workspace root.
       */
      start: (d, paneId, root) => {
        pane(d, paneId).tree = { root, levels: {}, expanded: [root], autoRefresh: true };
      },
      /**
       * Mark one directory as being listed; a listed level keeps its entries and is marked refreshing.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute directory path.
       */
      loading: (d, paneId, path) => {
        const state = tree(d, paneId);
        const level = state.levels[path];
        if (level?.kind !== "ready") state.levels[path] = { kind: "loading" };
        else if (level.refreshing !== true) state.levels[path] = { ...level, refreshing: true };
      },
      /**
       * Record one directory's contents.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute directory path.
       * @param level - the listing to show under it.
       */
      loaded: (d, paneId, path, level) => {
        const state = tree(d, paneId);
        const previous = state.levels[path];
        if (previous?.kind === "ready") {
          const directories = new Set(level.entries.filter((entry) => entry.type === "directory").map((entry) => entry.name));
          for (const entry of previous.level.entries) {
            if (entry.type !== "directory" || directories.has(entry.name)) continue;
            const removed = childPath(path, entry.name);
            state.expanded = state.expanded.filter((value) => value !== removed && !value.startsWith(`${removed}/`));
            state.levels = Object.fromEntries(Object.entries(state.levels).filter(([key]) => key !== removed && !key.startsWith(`${removed}/`)));
          }
        }
        state.levels[path] = { kind: "ready", level };
      },
      /**
       * Record why one directory could not be listed, and end the refresh of the levels below it.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute directory path.
       * @param failure - the settled Remote failure.
       */
      failed: (d, paneId, path, failure) => {
        const state = tree(d, paneId);
        const level = state.levels[path];
        state.levels[path] = level?.kind === "ready" ? { kind: "ready", level: level.level, failure } : { kind: "failed", failure };
        const below = `${path.replace(/[/\\]+$/, "")}/`;
        for (const [key, kept] of Object.entries(state.levels)) {
          if (!key.startsWith(below) || kept.kind !== "ready" || kept.refreshing !== true) continue;
          state.levels[key] = kept.failure === void 0 ? { kind: "ready", level: kept.level } : { kind: "ready", level: kept.level, failure: kept.failure };
        }
      },
      /**
       * Open a collapsed directory, or collapse an open one.
       *
       * A collapsed level keeps what it loaded, so reopening it draws at once.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute directory path.
       */
      toggled: (d, paneId, path) => {
        const state = tree(d, paneId);
        const at = state.expanded.indexOf(path);
        if (at >= 0) state.expanded.splice(at, 1);
        else state.expanded.push(path);
      },
      /**
       * Show or hide one pane's navigator.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param open - whether the navigator is shown.
       */
      shown: (d, paneId, open) => {
        pane(d, paneId).open = open;
      },
      /**
       * Show or hide the files page's search bar without changing its search.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param open - whether the search bar is shown.
       */
      searchBarShown: (d, paneId, open) => {
        pane(d, paneId).searchBarOpen = open;
      },
      /**
       * Record one pane's navigator width preference.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param width - the preferred width, in CSS pixels.
       */
      resized: (d, paneId, width) => {
        pane(d, paneId).width = width;
      },
      /**
       * Forget one pane's navigator and tree.
       * @param d - draft state.
       * @param paneId - the pane whose records go.
       */
      forget: (d, paneId) => {
        d.byPane = Object.fromEntries(Object.entries(d.byPane).filter(([id]) => id !== paneId));
      },
      /**
       * Record the search field's text. A blank query ends the search, and the
       * pane draws its tree again; otherwise the last result stays drawn until
       * the next is recorded.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param query - the text as typed.
       */
      queried: (d, paneId, query) => {
        const state = pane(d, paneId);
        state.query = query;
        if (query.trim() === "") state.search = void 0;
      },
      /**
       * Record that a search started, keeping the last result drawn; ignored while the query is blank.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       */
      searching: (d, paneId) => {
        const state = d.byPane[paneId];
        const result = state?.search?.result;
        if (state !== void 0 && state.query.trim() !== "") {
          state.search = { pending: true, result: result?.kind === "failed" ? void 0 : result };
        }
      },
      /**
       * Record a search's result, ending the pending search; ignored while the query is blank.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param result - what the search found, or why it failed.
       */
      searched: (d, paneId, result) => {
        const state = d.byPane[paneId];
        if (state !== void 0 && state.query.trim() !== "") state.search = { pending: false, result };
      },
      /**
       * Open or collapse one directory of the search's result tree.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute directory path.
       */
      searchToggled: (d, paneId, path) => {
        const result = d.byPane[paneId]?.search?.result;
        if (result?.kind !== "found") return;
        const at = result.tree.expanded.indexOf(path);
        if (at >= 0) result.tree.expanded.splice(at, 1);
        else result.tree.expanded.push(path);
      },
      /**
       * Show or hide one result file's matched content lines; the result tree's
       * directory expansion stays as it was.
       * @param d - draft state.
       * @param paneId - the pane being drawn.
       * @param path - absolute file path of the result entry.
       */
      searchMatchesToggled: (d, paneId, path) => {
        const result = d.byPane[paneId]?.search?.result;
        if (result?.kind !== "found") return;
        const at = result.collapsed.indexOf(path);
        if (at >= 0) result.collapsed.splice(at, 1);
        else result.collapsed.push(path);
      }
    }
  });
}

// ../../node_modules/.pnpm/@deepseek-ai+dsh-typert-protocol@0.3.0-rc.4_@deepseek-ai+cordis@4.2.1_@deepseek-ai+dsh-_753bc55e35846aeb95840a51ccc6d8e8/node_modules/@deepseek-ai/dsh-typert-protocol/lib/index.js
var import_cordis = require("@deepseek-ai/cordis");

// ../../node_modules/.pnpm/@deepseek-ai+dsh-error@0.3.0-rc.4_@deepseek-ai+cordis@4.2.1/node_modules/@deepseek-ai/dsh-error/lib/index.js
var HarnessError = class extends Error {
  /** Stable machine-routable failure class (e.g. `RATE_LIMIT`); route on this, never by parsing `message`. */
  code;
  constructor(message, code, options) {
    super(message, options);
    this.code = code;
    this.name = new.target.name;
  }
};

// ../../node_modules/.pnpm/@deepseek-ai+dsh-util-values@0.3.0-rc.4_@deepseek-ai+cordis@4.2.1/node_modules/@deepseek-ai/dsh-util-values/lib/index.js
var SIMPLE_ESCAPES = {
  '"': '"',
  "\\": "\\",
  "/": "/",
  b: "\b",
  f: "\f",
  n: "\n",
  r: "\r",
  t: "	"
};
var CONTENT_ESCAPE = /[\\\u0000-\u001f]/u;
function isWhitespace(c) {
  return c === " " || c === "\n" || c === "\r" || c === "	";
}
function isHex(c) {
  return c >= "0" && c <= "9" || c >= "a" && c <= "f" || c >= "A" && c <= "F";
}
var PartialArguments = class PartialArguments2 {
  /** The view of a call with no arguments available. */
  static EMPTY = PartialArguments2.fromObject({});
  /**
  * View finished argument text without scanning it until a reader asks.
  * @param text - the complete argument JSON text.
  * @returns a sealed view.
  */
  static fromText(text) {
    const view = new PartialArguments2();
    view.append(text);
    view.sealed = true;
    return view;
  }
  /**
  * View an already parsed argument payload, such as a PTC dispatch object.
  * @param value - the parsed argument value.
  * @returns a sealed view; a non-object payload has no fields.
  */
  static fromObject(value) {
    const view = new PartialArguments2();
    view.object = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
    view.sealed = true;
    return view;
  }
  /**
  * The source: text so far or a parsed object, plus whether it can still grow.
  * These are the only enumerable fields, so two views over the same source
  * compare equal structurally however far each has been read.
  */
  chunks = [];
  object;
  sealed = false;
  #ends = [];
  #size = 0;
  #consumed = 0;
  #mode = "root";
  #escape = false;
  #keyStart = 0;
  #keyEscaped = false;
  #key = "";
  #current = null;
  #nestedEnds = [];
  #nestedInString = false;
  #invalidAt;
  #invalidValue = false;
  #entries = /* @__PURE__ */ new Map();
  #order = [];
  #reads = /* @__PURE__ */ new Map();
  /** Whether this view rejects further appends; does not scan text or register reads. */
  get isSealed() {
    return this.sealed;
  }
  /** Whether indexing or a content read found invalid JSON; unread value contents are not validated. */
  get invalid() {
    this.scan();
    return this.#mode === "invalid" || this.#invalidValue;
  }
  /**
  * Retain streamed argument text without scanning or comparing observed answers.
  * @param fragment - the text following every fragment appended before.
  */
  append(fragment) {
    if (this.sealed) throw new Error("PartialArguments: cannot append to a sealed view");
    if (fragment.length === 0) return;
    this.chunks.push(fragment);
    this.#size += fragment.length;
    this.#ends.push(this.#size);
  }
  /**
  * Reconcile a streamed prefix with authoritative complete text without joining the fragments.
  * @param text - the final argument text, which replaces missing or conflicting deltas.
  * @returns this view sealed with its caches retained when every character matches; otherwise a new sealed view.
  */
  settle(text) {
    if (this.object !== void 0 || text.length !== this.#size) return PartialArguments2.fromText(text);
    let offset = 0;
    for (const chunk of this.chunks) {
      if (!text.startsWith(chunk, offset)) return PartialArguments2.fromText(text);
      offset += chunk.length;
    }
    this.chunks = text.length === 0 ? [] : [text];
    this.#ends = text.length === 0 ? [] : [text.length];
    this.sealed = true;
    return this;
  }
  /**
  * Compare observed answers and advance their publication baseline. Unread views remain unscanned.
  * @returns whether any observed answer changed since its first read or the preceding refresh.
  */
  refresh() {
    if (this.#reads.size === 0) return false;
    this.scan();
    let changed = false;
    let completions = false;
    for (const read of this.#reads.values()) {
      if (read.completion) {
        completions = true;
        continue;
      }
      changed = this.refreshRead(read) || changed;
    }
    if (completions) {
      for (const read of this.#reads.values()) if (read.completion) changed = this.refreshRead(read) || changed;
    }
    if (this.sealed) this.#reads.clear();
    return changed;
  }
  refreshRead(read) {
    const now = read.answer();
    if (Object.is(now, read.last)) return false;
    read.last = now;
    return true;
  }
  /**
  * Check whether no further fields can arrive.
  * @returns whether the outer object closed, indexing failed, or the view is sealed; unread values are not validated.
  */
  closed() {
    return this.remember("closed", "", () => this.closedNow());
  }
  /**
  * List discovered fields in first-appearance order.
  * @returns top-level keys seen so far, in first-appearance order.
  */
  keys() {
    return this.remember("keys", "", () => this.keysNow(), (keys) => keys.length);
  }
  /**
  * Check whether a top-level field has appeared.
  * @param key - argument name.
  * @returns whether the field has appeared (a string opened or another value began).
  */
  has(key) {
    return this.remember("has", key, () => this.hasNow(key));
  }
  /**
  * Check whether a field's closing delimiter has arrived, without validating its contents.
  * @param key - argument name.
  * @returns whether its delimiter arrived and no content reader has reported an error for this value.
  */
  complete(key) {
    return this.remember("complete", key, () => this.completeNow(key));
  }
  /**
  * Read string length without materializing its text.
  * @param key - argument name.
  * @param options - change granularity for a streaming string.
  * @returns decoded UTF-16 length of the string field so far; undefined when absent or not a string.
  */
  stringLength(key, options) {
    const step = Math.max(1, Math.floor(options?.step ?? 1));
    const offset = options?.offset ?? 0;
    return this.remember(`length:${step}:${offset}`, key, () => this.lengthNow(key), (length) => length === void 0 ? void 0 : Math.ceil((length + offset) / step));
  }
  /**
  * Check a string against a decoded UTF-16 length limit without materializing it.
  * @param key - argument name.
  * @param maxLength - decoded UTF-16 limit, floored to at least zero.
  * @returns whether the string is longer than the limit; false when absent or not a string.
  */
  stringExceeds(key, maxLength) {
    const limit = Math.max(0, Math.floor(maxLength));
    return this.remember(`exceeds:${limit}`, key, () => (this.lengthNow(key, limit + 1) ?? 0) > limit);
  }
  /**
  * Read a decoded string, including a streaming prefix.
  * @param key - argument name.
  * @returns the string field's decoded text so far; undefined when absent or not a string.
  */
  text(key) {
    return this.remember("text", key, () => this.textNow(key));
  }
  /**
  * Read at most the first decoded UTF-16 units of a string.
  * @param key - argument name.
  * @param maxLength - maximum decoded UTF-16 length, floored to at least one.
  * @returns the bounded string prefix; undefined when absent or not a string.
  */
  textPrefix(key, maxLength) {
    const limit = Math.max(1, Math.floor(maxLength));
    return this.remember(`prefix:${limit}`, key, () => this.textPrefixNow(key, limit));
  }
  /**
  * Read a completed non-string argument.
  * @param key - argument name.
  * @returns the parsed non-string value once it closed; undefined while open, absent, or a string.
  */
  value(key) {
    return this.remember("value", key, () => this.valueNow(key));
  }
  /** Answer a question and, on a streaming view, remember it for change detection. */
  remember(kind, key, read, comparison) {
    this.scan();
    const result = read();
    if (!this.sealed) {
      const id = `${kind}/${key}`;
      if (!this.#reads.has(id)) this.#reads.set(id, {
        completion: kind === "complete",
        answer: comparison === void 0 ? read : () => comparison(read()),
        last: comparison === void 0 ? result : comparison(result)
      });
    }
    return result;
  }
  closedNow() {
    return this.sealed || this.#mode === "closed" || this.#mode === "invalid";
  }
  keysNow() {
    return this.object === void 0 ? this.#order : Object.keys(this.object);
  }
  hasNow(key) {
    return this.object === void 0 ? this.#entries.has(key) : Object.hasOwn(this.object, key);
  }
  completeNow(key) {
    if (this.object !== void 0) return Object.hasOwn(this.object, key);
    const entry = this.#entries.get(key);
    return entry !== void 0 && entry.end >= 0 && (entry.kind === "string" ? entry.invalidAt === void 0 : !entry.invalid);
  }
  lengthNow(key, limit = Number.POSITIVE_INFINITY) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.length : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text !== void 0 && entry.text.at === entry.end) return entry.text.length;
    const read = entry.length ??= {
      at: entry.start,
      length: 0,
      text: ""
    };
    this.readString(entry, read, limit, false);
    return read.length;
  }
  textNow(key) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    if (entry.text === void 0 && entry.end >= 0 && entry.needsDecoding && entry.invalidAt === void 0) {
      let text;
      try {
        text = JSON.parse(`"${this.slice(entry.start, entry.end)}"`);
      } catch (_error) {
      }
      if (text !== void 0) entry.text = {
        at: entry.end,
        length: text.length,
        text
      };
    }
    const read = entry.text ??= {
      at: entry.start,
      length: 0,
      text: ""
    };
    this.readString(entry, read, Number.POSITIVE_INFINITY, true);
    return read.text;
  }
  textPrefixNow(key, maxLength) {
    if (this.object !== void 0) {
      const field = Object.hasOwn(this.object, key) ? this.object[key] : void 0;
      return typeof field === "string" ? field.slice(0, maxLength) : void 0;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "string") return void 0;
    const prefixes = entry.prefixes ??= /* @__PURE__ */ new Map();
    let read = prefixes.get(maxLength);
    if (read === void 0) {
      read = {
        at: entry.start,
        length: 0,
        text: ""
      };
      prefixes.set(maxLength, read);
    }
    this.readString(entry, read, maxLength, true);
    return read.text;
  }
  valueNow(key) {
    if (this.object !== void 0) {
      if (!Object.hasOwn(this.object, key)) return void 0;
      const field = this.object[key];
      return typeof field === "string" ? void 0 : field;
    }
    const entry = this.#entries.get(key);
    if (entry?.kind !== "value" || entry.end < 0 || entry.invalid) return void 0;
    if (entry.parsed === void 0) try {
      entry.parsed = JSON.parse(this.slice(entry.start, entry.end));
    } catch (_error) {
      entry.invalid = true;
      this.#invalidValue = true;
    }
    return entry.parsed;
  }
  chunkAt(at) {
    let low = 0;
    let high = this.#ends.length;
    while (low < high) {
      const mid = low + high >>> 1;
      if (this.#ends[mid] <= at) low = mid + 1;
      else high = mid;
    }
    return low;
  }
  /** Materialize only a requested range, never the cumulative source. */
  slice(start, end) {
    if (start >= end) return "";
    const first = this.chunkAt(start);
    const last = this.chunkAt(end - 1);
    const base = first === 0 ? 0 : this.#ends[first - 1];
    if (first === last) return this.chunks[first].slice(start - base, end - base);
    const parts = [this.chunks[first].slice(start - base)];
    for (let i = first + 1; i < last; i++) parts.push(this.chunks[i]);
    parts.push(this.chunks[last].slice(0, end - this.#ends[last - 1]));
    return parts.join("");
  }
  readString(entry, read, limit, materialize) {
    const end = Math.min(entry.end < 0 ? this.#consumed : entry.end, entry.invalidAt ?? Number.POSITIVE_INFINITY, this.#invalidAt ?? Number.POSITIVE_INFINITY);
    if (!entry.needsDecoding) {
      const length = Math.min(end - read.at, limit - read.length);
      if (length <= 0) return;
      if (materialize) read.text += this.slice(read.at, read.at + length);
      read.at += length;
      read.length += length;
      return;
    }
    let chunkIndex = this.chunkAt(read.at);
    while (read.at < end && read.length < limit) {
      const base = chunkIndex === 0 ? 0 : this.#ends[chunkIndex - 1];
      const chunk = this.chunks[chunkIndex];
      const remaining = chunk.slice(read.at - base, Math.min(chunk.length, end - base));
      const boundary = remaining.search(CONTENT_ESCAPE);
      const length = Math.min(boundary < 0 ? remaining.length : boundary, limit - read.length);
      if (length > 0) {
        if (materialize) read.text += remaining.slice(0, length);
        read.at += length;
        read.length += length;
        if (read.at === base + chunk.length) chunkIndex++;
        continue;
      }
      const type = remaining.length > 1 ? remaining[1] : read.at + 1 < end ? this.chunks[chunkIndex + 1][0] : void 0;
      let decoded;
      let width = 2;
      if (remaining[0] === "\\" && type === void 0 && entry.end < 0) return;
      if (remaining[0] === "\\" && type === "u") {
        const hex = this.slice(read.at + 2, Math.min(end, read.at + 6));
        let valid = true;
        for (let i = 0; i < hex.length; i++) if (!isHex(hex[i])) valid = false;
        if (valid) {
          if (hex.length < 4 && entry.end < 0) return;
          if (hex.length === 4) decoded = String.fromCharCode(Number.parseInt(hex, 16));
        }
        width = 6;
      } else if (remaining[0] === "\\" && type !== void 0) decoded = SIMPLE_ESCAPES[type];
      if (decoded === void 0) {
        entry.invalidAt = read.at;
        this.#invalidValue = true;
        return;
      }
      if (materialize) read.text += decoded;
      read.length++;
      read.at += width;
      while (chunkIndex < this.chunks.length && read.at >= this.#ends[chunkIndex]) chunkIndex++;
    }
  }
  /** Locate new field ranges without decoding or parsing their contents. */
  scan() {
    if (this.object !== void 0 || this.#consumed === this.#size) return;
    for (let i = this.chunkAt(this.#consumed); i < this.chunks.length && this.#invalidAt === void 0; i++) {
      const pending = this.chunks[i];
      const base = i === 0 ? 0 : this.#ends[i - 1];
      for (let index = this.#consumed - base; index < pending.length && this.#mode !== "invalid"; index++) {
        if (this.#mode === "string" || this.#mode === "nested" && this.#nestedInString) {
          const end = this.stringBoundary(pending, index);
          this.#consumed += end - index;
          index = end;
          if (index === pending.length) break;
        }
        this.step(pending[index], this.#consumed);
        this.#consumed++;
      }
    }
  }
  /** Only raw quotes and their preceding backslash runs can terminate a string. */
  stringBoundary(fragment, start) {
    let at = start;
    while (true) {
      const quote = fragment.indexOf('"', at);
      const end = quote < 0 ? fragment.length : quote;
      if (this.#mode === "string") {
        const entry = this.#current;
        if (!entry.needsDecoding && CONTENT_ESCAPE.test(fragment.slice(at, end))) entry.needsDecoding = true;
      }
      let slashStart = end;
      while (slashStart > at && fragment[slashStart - 1] === "\\") slashStart--;
      const escaped = (end - slashStart) % 2 === 1 !== (slashStart === at && this.#escape);
      this.#escape = quote < 0 && escaped;
      if (quote < 0 || !escaped) return end;
      at = quote + 1;
    }
  }
  step(c, at) {
    switch (this.#mode) {
      case "root":
        if (isWhitespace(c)) return;
        if (c === "{") {
          this.#mode = "key-or-end";
          return;
        }
        this.fail();
        return;
      case "key-or-end":
        if (isWhitespace(c)) return;
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key-only":
        if (isWhitespace(c)) return;
        if (c === '"') {
          this.beginKey(at);
          return;
        }
        this.fail();
        return;
      case "key":
        this.stepKey(c, at);
        return;
      case "colon":
        if (isWhitespace(c)) return;
        if (c === ":") {
          this.#mode = "value";
          return;
        }
        this.fail();
        return;
      case "value":
        this.beginValue(c, at);
        return;
      case "string": {
        const entry = this.#current;
        entry.end = at;
        this.#current = null;
        this.#mode = "comma-or-end";
        return;
      }
      case "scalar":
        this.stepScalar(c, at);
        return;
      case "nested":
        this.stepNested(c, at);
        return;
      case "comma-or-end":
        if (isWhitespace(c)) return;
        if (c === ",") {
          this.#mode = "key-only";
          return;
        }
        if (c === "}") {
          this.#mode = "closed";
          return;
        }
        this.fail();
        return;
      case "closed":
        if (isWhitespace(c)) return;
        this.fail();
        return;
      /* v8 ignore next 2 -- scan() stops stepping once the view is invalid. */
      case "invalid":
        return;
      /* v8 ignore next 2 -- Every scanner mode has a handler above. */
      default:
        assertNever(this.#mode);
    }
  }
  fail() {
    this.#invalidAt = this.#consumed;
    this.#mode = "invalid";
    this.#current = null;
  }
  beginKey(at) {
    this.#mode = "key";
    this.#keyStart = at + 1;
    this.#keyEscaped = false;
    this.#escape = false;
  }
  stepKey(c, at) {
    if (c < " ") {
      this.fail();
      return;
    }
    if (this.#escape) {
      this.#escape = false;
      return;
    }
    if (c === "\\") {
      this.#escape = true;
      this.#keyEscaped = true;
      return;
    }
    if (c !== '"') return;
    const raw = this.slice(this.#keyStart, at);
    if (this.#keyEscaped) try {
      this.#key = JSON.parse(`"${raw}"`);
    } catch (_error) {
      this.fail();
      return;
    }
    else this.#key = raw;
    this.#mode = "colon";
  }
  open(entry) {
    if (!this.#entries.has(this.#key)) this.#order.push(this.#key);
    this.#entries.set(this.#key, entry);
    this.#current = entry;
  }
  beginValue(c, at) {
    if (isWhitespace(c)) return;
    if (c === '"') {
      this.open({
        kind: "string",
        start: at + 1,
        end: -1,
        needsDecoding: false,
        invalidAt: void 0,
        length: void 0,
        text: void 0,
        prefixes: void 0
      });
      this.#escape = false;
      this.#mode = "string";
      return;
    }
    if (c === "}" || c === "," || c === ":" || c === "]") {
      this.fail();
      return;
    }
    this.open({
      kind: "value",
      start: at,
      end: -1,
      parsed: void 0,
      invalid: false
    });
    if (c === "{" || c === "[") {
      this.#mode = "nested";
      this.#nestedEnds = [c === "{" ? "}" : "]"];
      this.#nestedInString = false;
      this.#escape = false;
      return;
    }
    this.#mode = "scalar";
  }
  stepScalar(c, at) {
    if (c !== "," && c !== "}" && !isWhitespace(c)) return;
    this.closeValue(at);
    this.#mode = c === "," ? "key-only" : c === "}" ? "closed" : "comma-or-end";
  }
  stepNested(c, at) {
    if (this.#nestedInString) {
      this.#nestedInString = false;
      return;
    }
    if (c === '"') {
      this.#nestedInString = true;
      return;
    }
    if (c === "{" || c === "[") {
      this.#nestedEnds.push(c === "{" ? "}" : "]");
      return;
    }
    if (c === "}" || c === "]") {
      if (this.#nestedEnds.pop() !== c) {
        this.fail();
        return;
      }
      if (this.#nestedEnds.length === 0) {
        this.closeValue(at + 1);
        this.#mode = "comma-or-end";
      }
    }
  }
  closeValue(end) {
    const entry = this.#current;
    entry.end = end;
    this.#current = null;
  }
};
function assertNever(value, context) {
  const rendered = JSON.stringify(value) ?? String(value);
  throw new Error(`unreachable variant${context ? ` in ${context}` : ""}: ${rendered}`);
}

// ../../node_modules/.pnpm/@deepseek-ai+dsh-typert-protocol@0.3.0-rc.4_@deepseek-ai+cordis@4.2.1_@deepseek-ai+dsh-_753bc55e35846aeb95840a51ccc6d8e8/node_modules/@deepseek-ai/dsh-typert-protocol/lib/index.js
var RemoteError = class extends HarnessError {
  code;
  details;
  /** Structural marker: cross-realm/bundle identification never uses instanceof. */
  isDSHRemoteError = true;
  /**
  * @param code - stable failure code declared in {@link RemoteErrorDetailsMap}.
  * @param message - human diagnostic carried across the wire.
  * @param details - structured payload typed by the code.
  * @param options - standard Error options (`cause` survives in-process only).
  */
  constructor(code, message, details, options) {
    super(message, code, options);
    this.code = code;
    this.details = details;
    this.name = "RemoteError";
  }
};
var TYPERT_OWNED_VALUE = Symbol.for("dsh.typert.owned-value");

// src/client/directory-node.ts
var DirectoryNode = class _DirectoryNode {
  constructor(path, load, watch, failed2, lifetime, restore = []) {
    this.path = path;
    this.load = load;
    this.watch = watch;
    this.failed = failed2;
    this.restore = restore;
    this.signal = AbortSignal.any([lifetime, this.controller.signal]);
  }
  /** Open direct-child directories, keyed by absolute path. */
  children = /* @__PURE__ */ new Map();
  controller = new AbortController();
  signal;
  task;
  reading;
  dirty = false;
  initialized = false;
  automatic = true;
  /**
   * Start observation once; readiness triggers the initial listing.
   * @returns this node.
   */
  open() {
    this.task ??= this.follow();
    return this;
  }
  /**
   * Find an active node in this subtree.
   * @param path - absolute directory path.
   * @returns the matching node, or undefined when that directory is closed.
   */
  find(path) {
    if (path === this.path) return this;
    for (const child of this.children.values()) {
      const found = child.find(path);
      if (found !== void 0) return found;
    }
    return void 0;
  }
  /**
   * Update the expansion preferences used by pending directory listings.
   * @param expanded - latest expansion preferences from the store.
   */
  setExpanded(expanded) {
    this.restore = expanded;
    for (const child of this.children.values()) child.setExpanded(expanded);
  }
  /**
   * Open a direct child using this node's lifetime and automatic-refresh setting.
   * @param path - absolute direct-child directory path.
   * @param restore - descendant expansion preferences to restore after listing.
   * @returns the active child, or undefined after cancellation.
   */
  expand(path, restore = []) {
    if (this.signal.aborted) return void 0;
    let child = this.children.get(path);
    if (child === void 0) {
      child = new _DirectoryNode(path, this.load, this.watch, this.failed, this.signal, restore);
      child.automatic = this.automatic;
      this.children.set(path, child);
    }
    return child.open();
  }
  /**
   * Remove a child and its pending restoration preferences.
   * @param path - absolute direct-child directory path.
   * @returns once the child subtree's reads and watches have ended.
   */
  async collapse(path) {
    this.restore = this.restore.filter((value) => value !== path && !value.startsWith(`${path}/`));
    const child = this.children.get(path);
    this.children.delete(path);
    await child?.close();
  }
  /**
   * Control subtree rereads without ending subscriptions.
   * @param enabled - refresh dirty nodes automatically.
   */
  setAutomatic(enabled) {
    this.automatic = enabled;
    if (enabled && this.dirty) void this.refresh();
    for (const child of this.children.values()) child.setAutomatic(enabled);
  }
  /** Queue a reread, coalescing with active work. @returns completion of the active read and its coalesced rereads. */
  refresh() {
    this.dirty = true;
    this.reading ??= this.read();
    return this.reading;
  }
  /** Refresh this node and its open descendants. @returns once their listings settle. */
  async refreshTree() {
    await this.refresh();
    await Promise.all([...this.children.values()].map((child) => child.refreshTree()));
  }
  /** Cancel the active subtree. @returns once all owned reads and watches have ended. */
  async close() {
    this.controller.abort();
    await Promise.all([this.task, this.reading, ...[...this.children.values()].map((child) => child.close())]);
    this.children.clear();
  }
  async follow() {
    try {
      for await (const _event of this.watch(this.path, this.signal)) {
        this.dirty = true;
        if (!this.initialized || this.automatic) void this.refresh();
      }
    } catch (error) {
      if (!this.signal.aborted) {
        if (!this.initialized) await this.refresh();
        if (!(typeof error === "object" && error !== null && "code" in error && error.code === "workspace-file/watch-unsupported")) {
          this.failed(this.path, error);
        }
      }
    }
  }
  async read() {
    const readAgain = () => this.dirty && this.automatic && !this.signal.aborted;
    try {
      do {
        this.dirty = false;
        const level = await this.load(this.path, this.signal);
        if (this.signal.aborted || level === void 0) return;
        this.initialized = true;
        const directories = new Set(level.entries.filter((entry) => entry.type === "directory").map((entry) => `${this.path.replace(/[/\\]+$/, "")}/${entry.name}`));
        for (const path of this.children.keys()) {
          if (!directories.has(path)) await this.collapse(path);
        }
        for (const path of directories) {
          if (this.restore.includes(path)) this.expand(path, this.restore);
        }
        this.restore = [];
      } while (readAgain());
    } finally {
      this.reading = void 0;
    }
  }
};

// src/client/navigator-layout.ts
var FILL_BELOW = 400;
var FULLSCREEN_QUERY = "(width < 768px)";

// src/client/search-rules.ts
var DEFAULT_EXCLUDED_PATHS = [
  ".git",
  ".hg",
  ".next",
  ".pnpm-store",
  ".svn",
  ".turbo",
  ".yarn",
  "build",
  "coverage",
  "dist",
  "node_modules",
  ".DS_Store",
  ".Spotlight-V100",
  ".Trashes",
  ".fseventsd",
  "Thumbs.db",
  "desktop.ini",
  "$RECYCLE.BIN",
  "System Volume Information"
];
var GLOB = /[*?[\]{}!]/;
function normalizeRulePath(input) {
  const slashed = input.trim().replace(/\\/g, "/");
  if (slashed === "") return { kind: "invalid", reason: "empty" };
  if (slashed.includes("\0")) return { kind: "invalid", reason: "nul" };
  const relative = slashed.replace(/\/{2,}/g, "/").replace(/^(?:\s|\.\/)+/, "");
  if (slashed.startsWith("/") || /^(?:\/|~|[A-Za-z]:)/.test(relative)) return { kind: "invalid", reason: "absolute" };
  const path = relative.replace(/^(.*[^\s/])?[\s/]*$/s, "$1");
  if (GLOB.test(path)) return { kind: "invalid", reason: "glob" };
  if (path === "") return { kind: "invalid", reason: "empty" };
  if (path.split("/").some((segment) => segment === "." || segment === "..")) return { kind: "invalid", reason: "parent" };
  return { kind: "ok", path };
}
function defaultRules() {
  return DEFAULT_EXCLUDED_PATHS.map((path) => ({ path, enabled: true }));
}
function defaultSearchPreferences() {
  return { rules: defaultRules(), showHidden: false, respectGitignore: true };
}
function addRule(rules, input) {
  const normalized = normalizeRulePath(input);
  if (normalized.kind === "invalid") return normalized;
  const { path } = normalized;
  return { kind: "ok", rules: [{ path, enabled: true }, ...rules.filter((rule) => rule.path !== path)] };
}
function removeRule(rules, path) {
  return rules.filter((rule) => rule.path !== path);
}
function setRuleEnabled(rules, path, enabled) {
  return rules.map((rule) => rule.path === path && rule.enabled !== enabled ? { path, enabled } : rule);
}
function enabledPaths(rules) {
  return rules.filter((rule) => rule.enabled).map((rule) => rule.path);
}
function isDefaultRules(rules) {
  return rules.length === DEFAULT_EXCLUDED_PATHS.length && rules.every((rule, index) => rule.path === DEFAULT_EXCLUDED_PATHS[index] && rule.enabled);
}
function readSearchPreferences(value) {
  const defaults = defaultSearchPreferences();
  if (typeof value !== "object" || value === null || Array.isArray(value)) return defaults;
  const field = (name) => Object.hasOwn(value, name) ? Object.getOwnPropertyDescriptor(value, name)?.value : void 0;
  const rules = field("rules");
  const showHidden = field("showHidden");
  const respectGitignore = field("respectGitignore");
  return {
    rules: Array.isArray(rules) ? readRules(rules) : defaults.rules,
    showHidden: typeof showHidden === "boolean" ? showHidden : defaults.showHidden,
    respectGitignore: typeof respectGitignore === "boolean" ? respectGitignore : defaults.respectGitignore
  };
}
function readRules(rules) {
  const parsed = [];
  for (const rule of rules) {
    if (typeof rule !== "object" || rule === null || !("path" in rule) || !("enabled" in rule)) continue;
    const { path, enabled } = rule;
    if (typeof path !== "string" || typeof enabled !== "boolean") continue;
    const normalized = normalizeRulePath(path);
    if (normalized.kind === "invalid" || parsed.some((kept) => kept.path === normalized.path)) continue;
    parsed.push({ path: normalized.path, enabled });
  }
  return parsed;
}
function changedSearchPreferences(preferences) {
  const defaults = defaultSearchPreferences();
  const changed = {};
  if (!isDefaultRules(preferences.rules)) changed.rules = preferences.rules.map((rule) => ({ path: rule.path, enabled: rule.enabled }));
  if (preferences.showHidden !== defaults.showHidden) changed.showHidden = preferences.showHidden;
  if (preferences.respectGitignore !== defaults.respectGitignore) changed.respectGitignore = preferences.respectGitignore;
  return Object.keys(changed).length === 0 ? void 0 : changed;
}
function isHiddenEntry(entry) {
  return entry.name.startsWith(".");
}

// src/client/search-tree.ts
function buildSearchTree(root, entries) {
  const children = /* @__PURE__ */ new Map([[root, /* @__PURE__ */ new Map()]]);
  const directory = (path) => {
    const names = children.get(path) ?? /* @__PURE__ */ new Map();
    children.set(path, names);
    return names;
  };
  for (const entry of entries) {
    const parts = entry.path.split("/");
    let parent = root;
    for (const [index, name] of parts.entries()) {
      const type = index === parts.length - 1 ? entry.type : "directory";
      const names = directory(parent);
      if (type === "directory" || !names.has(name)) names.set(name, type);
      parent = childPath(parent, name);
      if (type === "directory") directory(parent);
    }
  }
  const levels = {};
  for (const [path, names] of children) {
    const level = { entries: [...names].map(([name, type]) => ({ name, type })), truncated: false };
    levels[path] = { kind: "ready", level };
  }
  return { autoRefresh: false, root, levels, expanded: [...children.keys()] };
}
function matchRanges(name, query) {
  if (query === "") return [];
  const pattern = new RegExp(query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu");
  return [...name.matchAll(pattern)].map((match) => [match.index, match.index + match[0].length]);
}

// src/client/face.ts
function layoutParent(element) {
  let parent = element.parentElement;
  while (parent !== null && getComputedStyle(parent).display === "contents") parent = parent.parentElement;
  return parent;
}
function createWatch(remote) {
  return async function* (sessionId, path, signal) {
    const aborted = () => signal.aborted;
    if (aborted()) return;
    const stream = remote.$stream({
      name: `directory ${path}`,
      open: (lifetime) => remote.workspaceFiles.changes(sessionId, path, lifetime),
      ended: () => new Error(`Directory watch ended: ${path}`)
    });
    const abort = () => {
      void stream.dispose();
    };
    signal.addEventListener("abort", abort, { once: true });
    try {
      for await (const item of stream) {
        if (aborted()) return;
        if (item.value.kind === "ready") item.accept();
        yield item.value.kind;
      }
    } finally {
      signal.removeEventListener("abort", abort);
      await stream.dispose();
    }
  };
}
function createList(remote) {
  return async (sessionId, path, signal) => {
    const result = await remote.workspaceFiles.list(sessionId, path, signal);
    if (!result.ok) return result;
    return { ok: true, value: { entries: result.value.entries, truncated: result.value.truncated } };
  };
}
function canOpenOf(registry) {
  let seen = registry.entries();
  let check = (address) => registry.candidates(address).length > 0;
  return {
    getSnapshot: () => {
      const entries = registry.entries();
      if (entries !== seen) {
        seen = entries;
        check = (address) => registry.candidates(address).length > 0;
      }
      return check;
    },
    subscribe: (listener) => registry.subscribe(listener)
  };
}
var REQUESTED = { target: "search" };
function filesFace(list, watch, canOpen, navigationOf, search, preferences) {
  return (sessionId, store, place) => {
    const { actions } = store;
    const panes = /* @__PURE__ */ new Map();
    const record = (paneId) => {
      let pane2 = panes.get(paneId);
      if (pane2 === void 0) {
        pane2 = {
          lifetime: void 0,
          mounts: 0,
          tabs: /* @__PURE__ */ new Set(),
          holds: 0,
          root: void 0,
          scrollTop: 0,
          searchScrollTop: 0,
          searchQuery: "",
          following: void 0,
          searching: void 0,
          input: void 0,
          revealed: void 0,
          revealing: void 0,
          drawn: void 0,
          current: void 0,
          scrollToCurrent: false,
          focus: void 0,
          show: false,
          width: (0, import_dsh_client_store2.createSnapshotStore)(void 0),
          navigator: void 0,
          closable: false,
          unobserve: void 0,
          toggle: void 0
        };
        panes.set(paneId, pane2);
      }
      return pane2;
    };
    const homes = /* @__PURE__ */ new Map();
    const forget = (paneId, pane2) => {
      pane2.lifetime?.abort();
      void pane2.root?.close();
      pane2.root = void 0;
      pane2.unobserve?.();
      endSearch(pane2);
      panes.delete(paneId);
      actions.forget(paneId);
    };
    const settle = (paneId, pane2) => {
      if (pane2.mounts > 0 || pane2.tabs.size > 0) return;
      queueMicrotask(() => {
        if (pane2.mounts === 0 && pane2.tabs.size === 0 && panes.get(paneId) === pane2) forget(paneId, pane2);
      });
    };
    const leave = (tabId, home) => {
      home.pane.tabs.delete(tabId);
      settle(home.paneId, home.pane);
    };
    const load = async (paneId, path, signal) => {
      const aborted = () => signal.aborted;
      if (aborted()) return void 0;
      actions.loading(paneId, path);
      const result = await list(sessionId, path, signal);
      if (aborted()) return void 0;
      if (result.ok) actions.loaded(paneId, path, result.value);
      else actions.failed(paneId, path, result.error);
      return result.ok ? result.value : void 0;
    };
    let batching = false;
    const batch = (write) => {
      batching = true;
      try {
        write();
      } finally {
        batching = false;
      }
    };
    const relisting = (paneId, paths) => {
      for (const path of paths) {
        if (store.getSnapshot().byPane[paneId]?.tree?.levels[path]?.kind === "ready") actions.loading(paneId, path);
      }
    };
    const drop = (paneId) => {
      const pane2 = panes.get(paneId);
      if (pane2 !== void 0 && pane2.lifetime === void 0) settle(paneId, pane2);
    };
    const expand = (paneId, parentPath, path, expanded, manual) => {
      const pane2 = panes.get(paneId);
      const root = pane2?.root;
      if (pane2 === void 0 || root === void 0) return;
      const parent = root.find(parentPath);
      if (parent === void 0 && !expanded.includes(parentPath)) return;
      const collapsing = expanded.includes(path);
      if (manual && collapsing && pane2.revealing !== void 0) {
        pane2.revealed = pane2.revealing;
        pane2.revealing = void 0;
      }
      const next = collapsing ? expanded.filter((value) => value !== path) : [...expanded, path];
      root.setExpanded(next);
      if (collapsing) void parent?.collapse(path);
      else parent?.expand(path, next);
      batch(() => {
        actions.toggled(paneId, path);
        if (!collapsing) relisting(paneId, next.filter((value) => value === path || value.startsWith(childPath(path, ""))));
      });
      reveal();
    };
    const resultsShown = (paneId) => store.getSnapshot().byPane[paneId]?.search !== void 0;
    const endSearch = (pane2) => {
      pane2.searchQuery = "";
      pane2.searchScrollTop = 0;
      pane2.following?.stop();
      pane2.following = void 0;
      pane2.searching?.abort();
      pane2.searching = void 0;
    };
    const runSearch = (paneId, pane2, cwd) => {
      pane2.searching?.abort();
      const controller = new AbortController();
      pane2.searching = controller;
      const query = pane2.searchQuery;
      const { rules, showHidden, respectGitignore } = preferences.source(cwd).getSnapshot();
      const excludedPaths = enabledPaths(rules);
      actions.searching(paneId);
      const settle2 = (result) => {
        if (pane2.searching !== controller) return;
        pane2.searching = void 0;
        pane2.searchScrollTop = 0;
        if (pane2.drawn !== void 0) pane2.drawn.body.scrollTop = 0;
        actions.searched(paneId, result);
      };
      search(sessionId, { query, excludedPaths, includeHidden: showHidden, respectGitignore }, controller.signal).then((answer) => {
        if (!answer.ok) {
          settle2({ kind: "failed", query, failure: answer.error });
          return;
        }
        const files = answer.value.files;
        const tree2 = buildSearchTree(cwd, [
          ...files.map((file) => ({ path: file.path, type: "file" })),
          ...answer.value.directories.map((path) => ({ path, type: "directory" }))
        ]);
        const contentMatches = {};
        for (const file of files) {
          if (file.matches.length > 0) contentMatches[childPath(cwd, file.path)] = file.matches;
        }
        settle2({
          kind: "found",
          query,
          files,
          tree: tree2,
          contentMatches,
          count: files.length + answer.value.directories.length,
          matchCount: answer.value.matchCount,
          collapsed: [],
          truncated: answer.value.truncated,
          incomplete: answer.value.incomplete,
          hiddenLeftOut: !showHidden,
          excluded: excludedPaths.length > 0,
          ignored: respectGitignore
        });
      }).catch((error) => {
        settle2({ kind: "failed", query, failure: new RemoteError("gateway/internal", error instanceof Error ? error.message : String(error), {}) });
      });
    };
    const searchAgain = (paneId) => {
      const pane2 = panes.get(paneId);
      if (pane2?.following === void 0) return;
      runSearch(paneId, pane2, pane2.following.cwd);
    };
    const follow = (paneId, pane2, cwd) => {
      if (pane2.following?.cwd === cwd) return;
      pane2.following?.stop();
      const source = preferences.source(cwd);
      let seen = source.getSnapshot();
      const stop = source.subscribe(() => {
        const now = source.getSnapshot();
        if (now === seen) return;
        seen = now;
        runSearch(paneId, pane2, cwd);
      });
      pane2.following = { cwd, stop };
    };
    const focusInput = (pane2) => {
      pane2.focus = void 0;
      queueMicrotask(() => {
        pane2.input?.focus();
      });
    };
    const focusTree = (pane2) => {
      const handoff = { target: "tree" };
      pane2.focus = handoff;
      queueMicrotask(() => {
        if (pane2.focus !== handoff) return;
        pane2.focus = void 0;
        const target = pane2.current ?? pane2.drawn?.body;
        target?.focus();
      });
    };
    const step = (paneId, pane2) => {
      const address = pane2.revealing;
      const tree2 = store.getSnapshot().byPane[paneId]?.tree;
      if (address === void 0 || tree2 === void 0 || pane2.root === void 0) return;
      const path = relativeFileOf(address, sessionId, tree2.root);
      const location = path === void 0 ? void 0 : locateFile(tree2, path);
      const next = location?.ancestors.find((ancestor) => !tree2.expanded.includes(ancestor.path));
      if (next !== void 0) {
        expand(paneId, next.parent, next.path, tree2.expanded, false);
        return;
      }
      if (location?.pending === true) return;
      pane2.revealing = void 0;
      pane2.revealed = address;
      if (location?.current === void 0) return;
      if (pane2.current === void 0) pane2.scrollToCurrent = true;
      else pane2.current.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    const reveal = () => {
      for (const [paneId, pane2] of panes) if (pane2.revealing !== void 0) step(paneId, pane2);
    };
    store.subscribe(() => {
      if (!batching) reveal();
    });
    const open = (paneId, pane2, signal, root) => {
      if (pane2.root?.path === root) return;
      void pane2.root?.close();
      const tree2 = store.getSnapshot().byPane[paneId]?.tree;
      const kept = tree2?.root === root ? tree2 : void 0;
      if (kept === void 0) {
        actions.start(paneId, root);
        pane2.scrollTop = 0;
        pane2.revealed = void 0;
        pane2.revealing = pane2.drawn?.address;
      }
      const node = new DirectoryNode(
        root,
        (path, lifetime) => load(paneId, path, lifetime),
        (path, lifetime) => watch(sessionId, path, lifetime),
        (path, error) => {
          if (pane2.root === node) actions.failed(paneId, path, new RemoteError("gateway/internal", error instanceof Error ? error.message : String(error), {}));
        },
        signal,
        kept?.expanded
      );
      if (kept !== void 0) node.setAutomatic(kept.autoRefresh);
      pane2.root = node;
      node.open();
      if (kept !== void 0) batch(() => {
        relisting(paneId, kept.expanded);
      });
      step(paneId, pane2);
    };
    const answerNavigation = (home) => {
      if (home.mounts === 0) return;
      const navigation = home.navigation.getSnapshot();
      if (navigation.revision <= home.revision) return;
      const { pane: pane2, paneId } = home;
      if (store.getSnapshot().byPane[paneId]?.open !== true) {
        home.revision = navigation.revision;
        return;
      }
      const navigator = pane2.navigator;
      if (navigator === void 0 || pane2.drawn?.address !== navigation.address) return;
      const row = layoutParent(navigator);
      if (row === null) return;
      home.revision = navigation.revision;
      const window2 = row.ownerDocument.defaultView;
      if (pane2.closable && (row.getBoundingClientRect().width < FILL_BELOW || typeof window2?.matchMedia === "function" && window2.matchMedia(FULLSCREEN_QUERY).matches)) face.hide(paneId);
    };
    const answerDrawn = (pane2) => {
      for (const home of homes.values()) if (home.pane === pane2) answerNavigation(home);
    };
    const face = {
      attach(paneId, tabId, tabSignal) {
        if (tabSignal.aborted) {
          drop(paneId);
          return () => {
          };
        }
        const pane2 = record(paneId);
        pane2.lifetime ??= new AbortController();
        if (pane2.show) {
          pane2.show = false;
          if (pane2.navigator === void 0 || pane2.closable) actions.shown(paneId, true);
          else actions.searchBarShown(paneId, true);
        }
        pane2.mounts += 1;
        let home = homes.get(tabId);
        if (home === void 0) {
          const first = { paneId, pane: pane2, mounts: 0, revision: 0, navigation: navigationOf(sessionId, tabId) };
          home = first;
          homes.set(tabId, first);
          const unsubscribe = first.navigation.subscribe(() => {
            answerNavigation(first);
          });
          tabSignal.addEventListener("abort", () => {
            unsubscribe();
            homes.delete(tabId);
            leave(tabId, first);
          }, { once: true });
        } else if (home.pane !== pane2) {
          leave(tabId, home);
          home.paneId = paneId;
          home.pane = pane2;
        }
        home.mounts += 1;
        pane2.tabs.add(tabId);
        answerNavigation(home);
        let attached = true;
        return () => {
          if (!attached) return;
          attached = false;
          pane2.mounts -= 1;
          home.mounts -= 1;
          settle(paneId, pane2);
        };
      },
      placeBeside: (tabId) => place(tabId, face),
      hold(paneId, root) {
        const pane2 = panes.get(paneId);
        if (pane2?.lifetime === void 0) return () => {
        };
        pane2.holds += 1;
        open(paneId, pane2, pane2.lifetime.signal, root);
        let held = true;
        return () => {
          if (!held) return;
          held = false;
          pane2.holds -= 1;
          queueMicrotask(() => {
            if (pane2.holds > 0) return;
            void pane2.root?.close();
            pane2.root = void 0;
          });
        };
      },
      refresh: (paneId) => {
        const pane2 = panes.get(paneId);
        void pane2?.root?.refreshTree();
        searchAgain(paneId);
      },
      setAutoRefresh: (paneId, enabled) => {
        actions.autoRefresh(paneId, enabled);
        panes.get(paneId)?.root?.setAutomatic(enabled);
      },
      toggle: (paneId, parentPath, path, expanded) => {
        expand(paneId, parentPath, path, expanded, true);
      },
      scrolled: (paneId, scrollTop) => {
        const pane2 = panes.get(paneId);
        if (pane2?.lifetime === void 0) return;
        if (resultsShown(paneId)) pane2.searchScrollTop = scrollTop;
        else pane2.scrollTop = scrollTop;
      },
      hide(paneId) {
        const pane2 = panes.get(paneId);
        if (pane2?.lifetime === void 0) return;
        const navigator = pane2.navigator;
        const held = pane2.focus !== void 0 || navigator?.contains(navigator.ownerDocument.activeElement) === true;
        pane2.focus = void 0;
        actions.shown(paneId, false);
        if (held) queueMicrotask(() => {
          panes.get(paneId)?.toggle?.focus();
        });
      },
      focus(paneId) {
        const pane2 = panes.get(paneId);
        if (pane2 === void 0) return;
        if (pane2.lifetime === void 0) pane2.show = true;
        else {
          if (pane2.navigator === void 0 || pane2.closable) actions.shown(paneId, true);
          else actions.searchBarShown(paneId, true);
        }
        if (pane2.input === void 0) pane2.focus = REQUESTED;
        else focusInput(pane2);
      },
      setQuery(paneId, cwd, query) {
        const pane2 = panes.get(paneId);
        if (pane2?.lifetime === void 0) return;
        actions.queried(paneId, query);
        const trimmed = query.trim();
        if (trimmed === "") {
          endSearch(pane2);
          return;
        }
        if (pane2.searchQuery === trimmed && pane2.following?.cwd === cwd) return;
        pane2.searchQuery = trimmed;
        follow(paneId, pane2, cwd);
        runSearch(paneId, pane2, cwd);
      },
      toggleSearch: (paneId, path) => {
        actions.searchToggled(paneId, path);
      },
      toggleSearchMatches: (paneId, path) => {
        actions.searchMatchesToggled(paneId, path);
      },
      retrySearch: searchAgain,
      setSearchPreferences: (cwd, patch) => {
        preferences.update(cwd, patch);
      },
      searchDrawn(paneId, input) {
        if (input === null) {
          const pane3 = panes.get(paneId);
          if (pane3 === void 0) return;
          const gone = pane3.input;
          pane3.input = void 0;
          if (gone === void 0 || gone.ownerDocument.activeElement !== gone) return;
          const handoff = { target: "search" };
          pane3.focus = handoff;
          queueMicrotask(() => {
            if (pane3.focus === handoff) pane3.focus = void 0;
          });
          return;
        }
        const pane2 = record(paneId);
        pane2.input = input;
        if (pane2.focus?.target === "search") focusInput(pane2);
      },
      bodyDrawn(paneId, address, body) {
        if (body === null) {
          const pane3 = panes.get(paneId);
          if (pane3 === void 0) return;
          const gone = pane3.drawn?.body;
          pane3.drawn = void 0;
          pane3.revealing = void 0;
          pane3.scrollToCurrent = false;
          drop(paneId);
          if (gone?.contains(gone.ownerDocument.activeElement) !== true) return;
          const handoff = { target: "tree" };
          pane3.focus = handoff;
          queueMicrotask(() => {
            if (pane3.focus === handoff) pane3.focus = void 0;
          });
          return;
        }
        const pane2 = record(paneId);
        pane2.drawn = { body, address };
        body.scrollTop = resultsShown(paneId) ? pane2.searchScrollTop : pane2.scrollTop;
        if (pane2.focus?.target === "tree") focusTree(pane2);
        pane2.revealing = pane2.revealed === address ? void 0 : address;
        step(paneId, pane2);
      },
      currentDrawn(paneId, row) {
        if (row === null) {
          const pane3 = panes.get(paneId);
          if (pane3 !== void 0) pane3.current = void 0;
          drop(paneId);
          return;
        }
        const pane2 = record(paneId);
        pane2.current = row;
        if (!pane2.scrollToCurrent) return;
        pane2.scrollToCurrent = false;
        row.scrollIntoView({ block: "nearest", inline: "nearest" });
      },
      navigatorDrawn(paneId, navigator, closable) {
        const pane2 = navigator === null ? panes.get(paneId) : record(paneId);
        if (pane2 === void 0) return;
        pane2.unobserve?.();
        pane2.unobserve = void 0;
        pane2.navigator = navigator ?? void 0;
        pane2.closable = closable;
        if (navigator === null) {
          drop(paneId);
          return;
        }
        const row = layoutParent(navigator);
        if (row === null) return;
        const document2 = row.ownerDocument;
        let edge;
        const handOff = () => {
          const held = edge;
          if (held === void 0) return;
          const active = document2.activeElement;
          if (active !== held && active !== document2.body && active !== null) {
            edge = void 0;
            return;
          }
          if (held.isConnected && getComputedStyle(held).display !== "none") {
            if (active !== held) edge = void 0;
            return;
          }
          edge = void 0;
          focusTree(pane2);
        };
        const focusin = (event) => {
          edge = event.target instanceof Element && event.target.hasAttribute("data-files-navigator-resize") ? event.target : void 0;
        };
        const focusout = (event) => {
          if (event.relatedTarget === null) queueMicrotask(handOff);
          else edge = void 0;
        };
        const viewport = closable && typeof matchMedia === "function" ? matchMedia(FULLSCREEN_QUERY) : void 0;
        let filling = false;
        const hidden = (element) => getComputedStyle(element).visibility === "hidden";
        let covered;
        const release = (event) => {
          const target = event.target;
          covered = event.relatedTarget === null && target instanceof Element && !navigator.contains(target) && hidden(target) ? target : void 0;
        };
        const forget2 = () => {
          covered = void 0;
        };
        const measure = () => {
          const active = document2.activeElement;
          const blurred = covered;
          covered = void 0;
          const width = row.getBoundingClientRect().width;
          const fills = closable && (width < FILL_BELOW || viewport?.matches === true);
          const entering = fills && !filling;
          filling = fills;
          pane2.width.set(width);
          answerDrawn(pane2);
          const inContent = active !== null && row.contains(active) && !navigator.contains(active);
          const blurredByFill = blurred !== void 0 && (active === null || active === document2.body) && row.contains(blurred) && hidden(blurred);
          if (entering && store.getSnapshot().byPane[paneId]?.open === true && (inContent || blurredByFill) && pane2.focus === void 0) focusTree(pane2);
          if (edge !== void 0) queueMicrotask(handOff);
        };
        const close = (event) => {
          if (event.key !== "Escape" || event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
          if (!(event.target instanceof Node) || !row.contains(event.target)) return;
          event.preventDefault();
          pane2.toggle?.focus();
          actions.shown(paneId, false);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(row);
        viewport?.addEventListener("change", measure);
        if (closable) {
          document2.addEventListener("keydown", close);
          row.addEventListener("focusout", release);
          document2.addEventListener("focusin", forget2, true);
          document2.addEventListener("pointerdown", forget2, true);
          window.addEventListener("blur", forget2);
        }
        navigator.addEventListener("focusin", focusin);
        navigator.addEventListener("focusout", focusout);
        pane2.unobserve = () => {
          observer.disconnect();
          viewport?.removeEventListener("change", measure);
          document2.removeEventListener("keydown", close);
          row.removeEventListener("focusout", release);
          document2.removeEventListener("focusin", forget2, true);
          document2.removeEventListener("pointerdown", forget2, true);
          window.removeEventListener("blur", forget2);
          navigator.removeEventListener("focusin", focusin);
          navigator.removeEventListener("focusout", focusout);
        };
      },
      toggleDrawn(paneId, toggle) {
        if (toggle !== null) {
          record(paneId).toggle = toggle;
          return;
        }
        const pane2 = panes.get(paneId);
        if (pane2 !== void 0) pane2.toggle = void 0;
        drop(paneId);
      },
      hooks: { canOpen },
      keyedHooks: { rowWidth: (paneId) => record(paneId).width, searchPreferences: (cwd) => preferences.source(cwd) }
    };
    return face;
  };
}

// src/client/content-search.ts
function failed(code, message) {
  return { ok: false, error: { code, message, details: {} } };
}
function createContentSearch() {
  return async (sessionId, request, signal) => {
    let response;
    try {
      response = await fetch("/dsh-files-content-search/search", {
        method: "POST",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ sessionId, ...request }),
        signal
      });
    } catch (error) {
      if (signal.aborted) throw error;
      return failed("files-content-search/failed", error instanceof Error ? error.message : String(error));
    }
    const payload = await response.json().catch(() => void 0);
    if (payload !== null && typeof payload === "object" && "ok" in payload) {
      if (payload.ok === true) return payload;
      const error = payload.error;
      if (error !== null && typeof error === "object") {
        return failed(
          typeof error.code === "string" ? error.code : "files-content-search/failed",
          typeof error.message === "string" ? error.message : `HTTP ${response.status}`
        );
      }
    }
    return failed("files-content-search/failed", `HTTP ${response.status}`);
  };
}

// src/client/search-workspace.ts
function basename(path) {
  return path.slice(path.lastIndexOf("/") + 1);
}
function createSearch(remote) {
  const searchContent = createContentSearch();
  return async (sessionId, request, signal) => {
    const [content, names] = await Promise.all([
      searchContent(sessionId, request, signal),
      remote.workspaceFiles.search(sessionId, request, signal)
    ]);
    if (!content.ok) return content;
    const answer = content.value;
    const byPath = /* @__PURE__ */ new Map();
    const directories = /* @__PURE__ */ new Set();
    for (const file of answer.files) {
      byPath.set(file.path, { ...file, nameMatch: false });
    }
    let truncated = answer.truncated;
    let incomplete = answer.incomplete;
    if (names.ok) {
      for (const match of names.value.matches) {
        if (match.type === "directory") {
          directories.add(match.path);
          continue;
        }
        if (match.type !== "file") continue;
        const existing = byPath.get(match.path);
        if (existing !== void 0) existing.nameMatch = true;
        else byPath.set(match.path, { path: match.path, name: basename(match.path), matches: [], nameMatch: true });
      }
      truncated ||= names.value.truncated;
      incomplete ||= names.value.incomplete;
    }
    const files = [...byPath.values()].sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
    return {
      ok: true,
      value: {
        files,
        directories: [...directories].sort(),
        matchCount: files.reduce((total, file) => total + file.matches.length, 0),
        truncated,
        incomplete
      }
    };
  };
}

// src/client/FileTree.tsx
var import_react = require("react");

// src/client/clsx.ts
function clsx(...values) {
  return values.filter(Boolean).join(" ");
}

// src/client/FileTree.tsx
var import_dsh_client_ui_primitives2 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/FilesBody.module.css
var FilesBody_default = {
  page: "FilesBody_page",
  content: "FilesBody_content",
  navigator: "FilesBody_navigator",
  wholePage: "FilesBody_wholePage",
  separator: "FilesBody_separator",
  fill: "FilesBody_fill",
  push: "FilesBody_push",
  overlay: "FilesBody_overlay",
  body: "FilesBody_body",
  dragging: "FilesBody_dragging",
  header: "FilesBody_header",
  path: "FilesBody_path",
  note: "FilesBody_note",
  emptyNote: "FilesBody_emptyNote",
  infoButton: "FilesBody_infoButton",
  status: "FilesBody_status",
  statusLine: "FilesBody_statusLine",
  tool: "FilesBody_tool",
  titleIcon: "FilesBody_titleIcon",
  searchBar: "FilesBody_searchBar",
  searchField: "FilesBody_searchField",
  searchTool: "FilesBody_searchTool",
  searchInput: "FilesBody_searchInput",
  searchStatus: "FilesBody_searchStatus",
  searchStatusLine: "FilesBody_searchStatusLine",
  searchSpinner: "FilesBody_searchSpinner",
  searchFailure: "FilesBody_searchFailure",
  searchRetry: "FilesBody_searchRetry",
  settingsOption: "FilesBody_settingsOption",
  searchStatusIdle: "FilesBody_searchStatusIdle",
  settings: "FilesBody_settings",
  settingsHeader: "FilesBody_settingsHeader",
  settingsTitle: "FilesBody_settingsTitle",
  settingsDescription: "FilesBody_settingsDescription",
  rule: "FilesBody_rule",
  addRule: "FilesBody_addRule",
  icon: "FilesBody_icon",
  ruleInput: "FilesBody_ruleInput",
  settingsError: "FilesBody_settingsError",
  rules: "FilesBody_rules",
  ruleLabel: "FilesBody_ruleLabel",
  ruleCheck: "FilesBody_ruleCheck",
  ruleName: "FilesBody_ruleName",
  ruleOff: "FilesBody_ruleOff",
  searchResults: "FilesBody_searchResults",
  searchResultFile: "FilesBody_searchResultFile",
  searchResultFileRow: "FilesBody_searchResultFileRow",
  searchResultCurrent: "FilesBody_searchResultCurrent",
  searchResultCaret: "FilesBody_searchResultCaret",
  searchResultIcon: "FilesBody_searchResultIcon",
  searchResultPath: "FilesBody_searchResultPath",
  searchResultDir: "FilesBody_searchResultDir",
  searchResultName: "FilesBody_searchResultName",
  searchResultCount: "FilesBody_searchResultCount",
  searchResultMatches: "FilesBody_searchResultMatches",
  searchResultMatchItem: "FilesBody_searchResultMatchItem",
  searchResultMatch: "FilesBody_searchResultMatch",
  searchResultLine: "FilesBody_searchResultLine",
  searchResultText: "FilesBody_searchResultText",
  searchHighlight: "FilesBody_searchHighlight"
};

// src/client/highlight.tsx
var import_jsx_runtime = require("react/jsx-runtime");
function Highlight({ text, query }) {
  const ranges = matchRanges(text, query);
  if (ranges.length === 0) return text;
  const parts = [];
  let last = 0;
  for (const [from, to] of ranges) {
    if (from > last) parts.push(text.slice(last, from));
    parts.push(/* @__PURE__ */ (0, import_jsx_runtime.jsx)("mark", { className: FilesBody_default.searchHighlight, children: text.slice(from, to) }, from));
    last = to;
  }
  if (last < text.length) parts.push(text.slice(last));
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: parts });
}

// src/client/FileTree.module.css
var FileTree_default = {
  level: "FileTree_level",
  item: "FileTree_item",
  row: "FileTree_row",
  action: "FileTree_action",
  accessory: "FileTree_accessory",
  current: "FileTree_current",
  icon: "FileTree_icon",
  fileIcon: "FileTree_fileIcon",
  name: "FileTree_name",
  hidden: "FileTree_hidden",
  other: "FileTree_other",
  inactive: "FileTree_inactive",
  note: "FileTree_note",
  match: "FileTree_match",
  matchToggle: "FileTree_matchToggle"
};

// src/client/FileTree.tsx
var import_jsx_runtime2 = require("react/jsx-runtime");
function EmptyAccessory() {
  return null;
}
var byName = new Intl.Collator(void 0, { numeric: true, sensitivity: "base" });
function parentOf(path, root) {
  const slash = path.lastIndexOf("/");
  return slash < 0 ? root : path.slice(0, slash);
}
function levelsOf(entries, root) {
  const byPath = /* @__PURE__ */ new Map();
  for (const entry of entries) if (entry.path !== root && !byPath.has(entry.path)) byPath.set(entry.path, entry);
  for (const entry of entries) {
    if (entry.path === root) continue;
    for (let parent = parentOf(entry.path, root); parent !== root && parent !== "" && !byPath.has(parent); parent = parentOf(parent, root)) {
      byPath.set(parent, { path: parent, name: parent.slice(parent.lastIndexOf("/") + 1), meta: { kind: "directory" } });
    }
  }
  const groups = /* @__PURE__ */ new Map();
  for (const entry of byPath.values()) {
    const parent = parentOf(entry.path, root);
    const group = groups.get(parent);
    if (group === void 0) groups.set(parent, [entry]);
    else group.push(entry);
  }
  const levels = /* @__PURE__ */ new Map();
  for (const [parent, group] of groups) {
    levels.set(parent, group.map((entry) => ({ entry, kind: entry.meta?.kind ?? (groups.has(entry.path) ? "directory" : "file") })));
  }
  return levels;
}
function orderOf(level) {
  return level.map((node, index) => ({ node, index })).sort(({ node: left }, { node: right }) => {
    const group = Number(right.kind === "directory") - Number(left.kind === "directory");
    return group !== 0 ? group : byName.compare(left.entry.name, right.entry.name);
  }).map(({ index }) => index);
}
function Name({ name, highlight }) {
  const ranges = highlight === void 0 ? [] : matchRanges(name, highlight);
  if (ranges.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: FileTree_default.name, children: name });
  const parts = [];
  let at = 0;
  for (const [start, end] of ranges) {
    if (start > at) parts.push(name.slice(at, start));
    parts.push(/* @__PURE__ */ (0, import_jsx_runtime2.jsx)("mark", { className: FileTree_default.match, children: name.slice(start, end) }, start));
    at = end;
  }
  if (at < name.length) parts.push(name.slice(at));
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: FileTree_default.name, children: parts });
}
function Entry({ node, tree: tree2 }) {
  const { input, Accessory } = tree2;
  const { entry, kind } = node;
  const hidden = entry.meta?.hidden === true && FileTree_default.hidden;
  const label = /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Name, { name: entry.name, highlight: input.highlight });
  if (kind === "directory") {
    const expanded = tree2.expanded.has(entry.path);
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: FileTree_default.item, "data-files-entry": "directory", "data-files-path": entry.path, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: FileTree_default.row, children: [
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: clsx(FileTree_default.action, hidden),
            "aria-expanded": expanded,
            onClick: () => {
              input.onToggle(entry, !expanded);
            },
            ...input.rowTriggerProps?.(entry, "directory"),
            children: [
              expanded ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconFolderOpenRegular, { className: FileTree_default.icon }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.IconFolderCloseRegular, { className: FileTree_default.icon }),
              label
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: FileTree_default.accessory, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Accessory, { entry }) })
      ] }),
      expanded && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: FileTree_default.level, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Level, { path: entry.path, tree: tree2 }) })
    ] });
  }
  if (kind === "file" && input.canOpen?.(entry) !== false) {
    const current = entry.path === input.current;
    const matches = input.contentMatches?.[entry.path] ?? [];
    const hasMatches = matches.length > 0;
    const matchesExpanded = hasMatches && input.collapsedMatches?.includes(entry.path) !== true;
    return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("li", { className: FileTree_default.item, "data-files-entry": "file", "data-files-path": entry.path, children: [
      /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: clsx(FileTree_default.row, current && FileTree_default.current), children: [
        hasMatches && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(
          "button",
          {
            type: "button",
            className: FileTree_default.matchToggle,
            "aria-label": tree2.t("search.toggleMatches"),
            "aria-expanded": matchesExpanded,
            "data-files-match-toggle": true,
            onClick: () => {
              input.onToggleMatches?.(entry);
            },
            children: matchesExpanded ? "\u25BE" : "\u25B8"
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
          "button",
          {
            type: "button",
            className: clsx(FileTree_default.action, hidden),
            "aria-current": current || void 0,
            ref: current ? input.currentRef : void 0,
            ...input.rowTriggerProps?.(entry, "file"),
            onClick: () => {
              input.onOpen(entry);
            },
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.FileTypeIcon, { kind: (0, import_dsh_client_ui_primitives2.classifyFileType)(entry.name), size: 16, className: FileTree_default.fileIcon }),
              label
            ]
          }
        ),
        /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: FileTree_default.accessory, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Accessory, { entry }) })
      ] }),
      hasMatches && matchesExpanded && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: FilesBody_default.searchResultMatches, children: matches.map((match) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FilesBody_default.searchResultMatchItem, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(
        "button",
        {
          type: "button",
          className: FilesBody_default.searchResultMatch,
          "data-files-result-row": true,
          title: match.text,
          onClick: () => {
            input.onOpenMatch?.(entry, match.line);
          },
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: FilesBody_default.searchResultLine, children: match.line }),
            /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("span", { className: FilesBody_default.searchResultText, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Highlight, { text: match.text, query: input.highlight ?? "" }) })
          ]
        }
      ) }, match.line)) })
    ] });
  }
  const file = kind === "file";
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.item, "data-files-entry": kind, "data-files-path": entry.path, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("div", { className: clsx(FileTree_default.row, FileTree_default.inactive), children: [
    /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)("span", { className: clsx(FileTree_default.action, hidden, FileTree_default.other), "aria-disabled": "true", title: tree2.t(file ? "entry.noViewer" : "entry.other"), children: [
      file && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(import_dsh_client_ui_primitives2.FileTypeIcon, { kind: (0, import_dsh_client_ui_primitives2.classifyFileType)(entry.name), size: 16, className: FileTree_default.fileIcon }),
      label
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("div", { className: FileTree_default.accessory, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Accessory, { entry }) })
  ] }) });
}
var NO_ENTRIES = [];
function Level({ path, tree: tree2 }) {
  const { t } = tree2;
  const state = tree2.input.directories?.[path];
  const level = tree2.levels.get(path) ?? NO_ENTRIES;
  const sortKey = JSON.stringify(level.map((node) => [node.kind === "directory", node.entry.name]));
  const order = (0, import_react.useMemo)(() => orderOf(level), [sortKey]);
  if (state?.loading === true) return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.note, "data-files-row": "loading", children: t("loading") });
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsxs)(import_jsx_runtime2.Fragment, { children: [
    state?.failure !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.note, "data-files-row": "failed", children: state.failure }),
    level.length === 0 && state?.failure === void 0 && state?.omitted !== "unmatched" && (state?.omitted === "hidden" ? /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.note, "data-files-row": "hidden-only", children: t("emptyHidden") }) : /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.note, "data-files-row": "empty", children: t("empty") })),
    order.map((index) => level[index]).filter((node) => node !== void 0).map((node) => /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Entry, { node, tree: tree2 }, node.entry.path)),
    state?.truncated === true && /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("li", { className: FileTree_default.note, "data-files-row": "truncated", children: t("truncated") })
  ] });
}
function FileTreeView({ t, useFactorySlot, ...input }) {
  const Accessory = useFactorySlot("accessory", EmptyAccessory);
  const levels = (0, import_react.useMemo)(() => levelsOf(input.entries, input.root), [input.entries, input.root]);
  const expanded = (0, import_react.useMemo)(() => new Set(input.expanded), [input.expanded]);
  const tree2 = { levels, expanded, input, t, Accessory };
  return /* @__PURE__ */ (0, import_jsx_runtime2.jsx)("ul", { className: FileTree_default.level, children: /* @__PURE__ */ (0, import_jsx_runtime2.jsx)(Level, { path: input.root, tree: tree2 }) });
}
var FileTree = (0, import_react.memo)(FileTreeView);

// src/client/FileNavigator.tsx
var import_react3 = require("react");
var import_dsh_client_ui_primitives4 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/SearchSettings.tsx
var import_react2 = require("react");
var import_dsh_client_ui_primitives3 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime3 = require("react/jsx-runtime");
function SearchSettings({ rules, respectGitignore, onRespectGitignore, trigger, onChange, onClose, t }) {
  const [text, setText] = (0, import_react2.useState)("");
  const [invalid, setInvalid] = (0, import_react2.useState)(void 0);
  const add = (0, import_react2.useRef)(null);
  const title = (0, import_react2.useId)();
  const error = (0, import_react2.useId)();
  const keepFocus = () => {
    add.current?.focus();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)(
    "section",
    {
      className: FilesBody_default.settings,
      role: "dialog",
      "aria-labelledby": title,
      tabIndex: -1,
      "data-files-search-settings": true,
      onKeyDown: (event) => {
        if (event.key !== "Escape" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        onClose(true);
      },
      onBlur: (event) => {
        const next = event.relatedTarget;
        if (next instanceof Node && (event.currentTarget.contains(next) || trigger.current?.contains(next) === true)) return;
        onClose(false);
      },
      children: [
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: FilesBody_default.settingsHeader, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { id: title, className: FilesBody_default.settingsTitle, children: t("settings.title") }),
          !isDefaultRules(rules) && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Tooltip, { label: t("settings.restore"), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              className: FilesBody_default.tool,
              "aria-label": t("settings.restore"),
              "data-files-settings-restore": true,
              onClick: () => {
                keepFocus();
                onChange(defaultRules());
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconRefreshOutlineRegular, {})
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Tooltip, { label: t("settings.close"), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("button", { type: "button", className: FilesBody_default.tool, "aria-label": t("settings.close"), onClick: () => {
            onClose(true);
          }, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconCloseOutlineRegular, {}) }) })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { className: FilesBody_default.settingsDescription, children: t("settings.description") }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("div", { className: clsx(FilesBody_default.rule, FilesBody_default.settingsOption), children: /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: FilesBody_default.ruleLabel, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              type: "checkbox",
              className: FilesBody_default.ruleCheck,
              checked: respectGitignore,
              "data-files-respect-gitignore": true,
              onChange: (event) => {
                onRespectGitignore(event.target.checked);
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: FilesBody_default.ruleName, children: t("settings.respectGitignore") })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("div", { className: clsx(FilesBody_default.rule, FilesBody_default.addRule), children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconPlusOutlineRegular, { className: FilesBody_default.icon }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "input",
            {
              ref: add,
              className: FilesBody_default.ruleInput,
              type: "text",
              value: text,
              placeholder: t("settings.add"),
              "aria-label": t("settings.add"),
              "aria-invalid": invalid !== void 0,
              "aria-describedby": invalid === void 0 ? void 0 : error,
              autoComplete: "off",
              spellCheck: false,
              autoFocus: true,
              onChange: (event) => {
                setText(event.target.value);
                setInvalid(void 0);
              },
              onKeyDown: (event) => {
                if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                event.preventDefault();
                const added = addRule(rules, text);
                if (added.kind === "invalid") {
                  setInvalid(added.reason);
                  return;
                }
                onChange(added.rules);
                setText("");
              }
            }
          )
        ] }),
        invalid !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("p", { id: error, className: FilesBody_default.settingsError, role: "alert", children: t(`settings.invalid.${invalid}`) }),
        /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("ul", { className: FilesBody_default.rules, children: rules.map((rule) => /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("li", { className: clsx(FilesBody_default.rule, !rule.enabled && FilesBody_default.ruleOff), "data-files-rule": rule.path, children: [
          /* @__PURE__ */ (0, import_jsx_runtime3.jsxs)("label", { className: FilesBody_default.ruleLabel, children: [
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
              "input",
              {
                type: "checkbox",
                className: FilesBody_default.ruleCheck,
                checked: rule.enabled,
                "aria-label": t("settings.toggle", { path: rule.path }),
                onChange: (event) => {
                  onChange(setRuleEnabled(rules, rule.path, event.target.checked));
                }
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime3.jsx)("span", { className: FilesBody_default.ruleName, children: rule.path })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.Tooltip, { label: t("settings.remove", { path: rule.path }), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(
            "button",
            {
              type: "button",
              className: FilesBody_default.tool,
              "aria-label": t("settings.remove", { path: rule.path }),
              onClick: () => {
                keepFocus();
                onChange(removeRule(rules, rule.path));
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime3.jsx)(import_dsh_client_ui_primitives3.IconTrashOutlineRegular, {})
            }
          ) })
        ] }, rule.path)) })
      ]
    }
  );
}

// src/client/workspace-tree.ts
function failureLine(t, failure) {
  switch (failure.code) {
    case "workspace-file/not-found":
      return t("error.notFound");
    case "workspace-file/outside-workspace":
      return t("error.outsideWorkspace");
    case "workspace-file/not-directory":
      return t("error.notDirectory");
    // Carrier and unclassified host failures reach the reader as themselves:
    // this tree knows nothing useful to add to a transport-level message.
    default:
      return t("error.unavailable", { message: failure.message });
  }
}
function treeRootOf(root) {
  return root.replace(/[/\\]+$/, "");
}
function parentOf2(tree2, path) {
  const parent = path.slice(0, path.lastIndexOf("/"));
  return parent === treeRootOf(tree2.root) ? tree2.root : parent;
}
function drawnEntries(level, showHidden) {
  return showHidden ? level.entries : level.entries.filter((entry) => !isHiddenEntry(entry));
}
function workspaceEntries(levels, showHidden) {
  const ready = Object.entries(levels).flatMap(([path, level]) => level.kind === "ready" ? [{ path, level: level.level }] : []);
  const hiddenPrefixes = showHidden ? [] : ready.flatMap(({ path, level }) => level.entries.filter((entry) => entry.type === "directory" && isHiddenEntry(entry)).map((entry) => childPath(childPath(path, entry.name), "")));
  return ready.filter(({ path }) => !hiddenPrefixes.some((prefix) => `${path}/`.startsWith(prefix))).flatMap(({ path, level }) => drawnEntries(level, showHidden).map((entry) => ({ path: childPath(path, entry.name), name: entry.name, meta: { kind: entry.type } })));
}
function workspaceDirectories(tree2, t, showHidden) {
  const { root, levels, expanded } = tree2;
  const directories = {};
  const keyOf = (path) => path === root ? treeRootOf(path) : path;
  for (const path of expanded) directories[keyOf(path)] = { loading: true };
  for (const [path, level] of Object.entries(levels)) {
    const key = keyOf(path);
    if (level.kind === "loading") directories[key] = { loading: true };
    else if (level.kind === "failed") directories[key] = { failure: failureLine(t, level.failure) };
    else {
      const state = {};
      if (level.failure !== void 0) state.failure = failureLine(t, level.failure);
      if (level.level.truncated) state.truncated = true;
      if (level.level.entries.length > 0 && drawnEntries(level.level, showHidden).length === 0) state.omitted = "hidden";
      directories[key] = state;
    }
  }
  return directories;
}
function searchDirectories(tree2) {
  return Object.fromEntries(Object.keys(tree2.levels).map((path) => [path === tree2.root ? treeRootOf(path) : path, { omitted: "unmatched" }]));
}

// src/client/FileNavigator.tsx
var import_jsx_runtime4 = require("react/jsx-runtime");
var RESIZE_STEP = 20;
function navigatorMode(rowWidth) {
  if (rowWidth === void 0) return "overlay";
  return rowWidth >= PUSH_FROM ? "push" : rowWidth >= FILL_BELOW ? "overlay" : "fill";
}
function emptyHint(result) {
  const { hiddenLeftOut: hidden, excluded, ignored } = result;
  if (hidden && excluded) return ignored ? "search.emptyHint.all" : "search.emptyHint.both";
  if (hidden) return ignored ? "search.emptyHint.hiddenIgnored" : "search.emptyHint.hidden";
  if (excluded) return ignored ? "search.emptyHint.excludedIgnored" : "search.emptyHint.excluded";
  return ignored ? "search.emptyHint.ignored" : void 0;
}
function moveAlongRows(event) {
  if (event.defaultPrevented || event.nativeEvent.isComposing) return;
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  const stops = [...event.currentTarget.querySelectorAll(
    "[data-files-search], [data-files-body] [data-files-path] > div > button, [data-files-body] [data-files-result-row]"
  )];
  const at = stops.findIndex((stop) => stop === event.target);
  const next = at === -1 ? void 0 : stops[at + (event.key === "ArrowDown" ? 1 : -1)];
  if (next === void 0) return;
  event.preventDefault();
  next.focus();
}
function SearchNotes({ result, t }) {
  const hint = result.count > 0 ? void 0 : emptyHint(result);
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
    result.count === 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: clsx(FilesBody_default.note, FilesBody_default.emptyNote), "data-files-row": "search-empty", children: [
      /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { children: t("search.empty") }),
      hint !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Tooltip, { label: t(hint), side: "bottom", delayMs: 300, maxWidth: 300, portal: true, openOnClick: true, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Button, { variant: "ghost", size: "sm", className: FilesBody_default.infoButton, "aria-label": t("search.emptyHint.label"), "data-files-search-hint": true, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconInfoOutlineRegular, { size: 11, "aria-hidden": "true" }) }) })
    ] }),
    result.truncated && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: FilesBody_default.note, "data-files-row": "search-truncated", children: t("search.truncated", { count: String(result.count) }) }),
    result.incomplete && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: FilesBody_default.note, "data-files-row": "search-incomplete", children: t("search.incomplete") })
  ] });
}
function SearchFailure({ failure, onRetry, t }) {
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: FilesBody_default.searchFailure, "data-files-row": "search-failed", children: [
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: FilesBody_default.note, role: "alert", children: t("search.failed", { message: failureLine(t, failure) }) }),
    /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Button, { variant: "outline", size: "sm", className: FilesBody_default.searchRetry, "data-files-search-retry": true, onClick: onRetry, children: t("search.retry") })
  ] });
}
function FileNavigator({
  useTabInfo,
  page,
  onOpen,
  sessionId,
  useSessions,
  useStore,
  actions,
  useRowWidth,
  useCanOpen,
  useSearchPreferences,
  attach,
  placeBeside,
  hold,
  toggle,
  scrolled,
  bodyDrawn,
  currentDrawn,
  navigatorDrawn,
  setQuery,
  toggleSearch,
  toggleSearchMatches,
  retrySearch,
  setSearchPreferences,
  searchDrawn,
  t,
  renderFactorySlot,
  useContextMenu
}) {
  const { tab, panel } = useTabInfo();
  const { getTriggerProps } = useContextMenu();
  const paneId = panel.id;
  const cwd = useSessions((sessions) => sessions.byId[sessionId]?.cwd);
  const state = useStore((store) => store.byPane[paneId]);
  const rowWidth = useRowWidth(paneId);
  const canOpen = useCanOpen((check) => check);
  const open = page || state?.open === true;
  const mode = navigatorMode(rowWidth);
  const tree2 = state?.tree?.root === cwd ? state?.tree : void 0;
  const preferences = useSearchPreferences(cwd ?? "") ?? defaultSearchPreferences();
  const { showHidden } = preferences;
  const query = state?.query ?? "";
  const searchBarOpen = !page || state?.searchBarOpen === true;
  const search = state?.search;
  const pending = search?.pending === true;
  const result = search?.result;
  const found = result?.kind === "found" ? result : void 0;
  const [dragging, setDragging] = (0, import_react3.useState)(false);
  const [draft, setDraft] = (0, import_react3.useState)(void 0);
  const settings = draft !== void 0;
  const drag = (0, import_react3.useRef)(void 0);
  const input = (0, import_react3.useRef)(null);
  const trigger = (0, import_react3.useRef)(null);
  const navigatorRef = (0, import_react3.useCallback)(
    (element) => {
      navigatorDrawn(paneId, element, !page);
    },
    [navigatorDrawn, paneId, page]
  );
  const resultsShown = search !== void 0;
  const bodyRef = (0, import_react3.useCallback)(
    (body) => {
      bodyDrawn(paneId, tab.contentId, body);
    },
    [bodyDrawn, paneId, tab.contentId, resultsShown]
  );
  const inputRef = (0, import_react3.useCallback)((element) => {
    input.current = element;
    searchDrawn(paneId, element);
  }, [searchDrawn, paneId]);
  const currentRef = (0, import_react3.useCallback)((row) => {
    currentDrawn(paneId, row);
  }, [currentDrawn, paneId]);
  (0, import_react3.useEffect)(() => attach(paneId, tab.id, tab.signal), [attach, paneId, tab.id, tab.signal]);
  (0, import_react3.useEffect)(() => page || cwd === void 0 ? void 0 : placeBeside(tab.id), [page, cwd, placeBeside, tab.id]);
  (0, import_react3.useEffect)(() => cwd === void 0 || !open ? void 0 : hold(paneId, cwd), [cwd, open, paneId, hold]);
  const relativePath = tree2 === void 0 ? void 0 : relativeFileOf(tab.contentId, sessionId, tree2.root);
  const location = (0, import_react3.useMemo)(
    () => tree2 === void 0 || relativePath === void 0 ? void 0 : locateFile(tree2, relativePath),
    [tree2, relativePath]
  );
  const root = tree2?.root;
  const levels = tree2?.levels;
  const expanded = tree2?.expanded;
  const entries = (0, import_react3.useMemo)(() => levels === void 0 ? void 0 : workspaceEntries(levels, showHidden), [levels, showHidden]);
  const directories = (0, import_react3.useMemo)(
    () => root === void 0 || levels === void 0 || expanded === void 0 ? void 0 : workspaceDirectories({ root, levels, expanded }, t, showHidden),
    [root, levels, expanded, t, showHidden]
  );
  const resultTree = found !== void 0 && found.count > 0 ? found.tree : void 0;
  const resultCurrent = (0, import_react3.useMemo)(
    () => resultTree === void 0 || relativePath === void 0 ? void 0 : locateFile(resultTree, relativePath).current,
    [resultTree, relativePath]
  );
  const resultEntries = (0, import_react3.useMemo)(
    () => resultTree === void 0 ? void 0 : workspaceEntries(resultTree.levels, showHidden),
    [resultTree, showHidden]
  );
  const resultDirectories = (0, import_react3.useMemo)(() => resultTree === void 0 ? void 0 : searchDirectories(resultTree), [resultTree]);
  const view = (0, import_react3.useMemo)(() => {
    if (tree2 === void 0) return void 0;
    return {
      root: treeRootOf(tree2.root),
      expanded: tree2.expanded,
      onToggle: (entry) => {
        toggle(paneId, parentOf2(tree2, entry.path), entry.path, tree2.expanded);
      },
      onOpen: (entry) => {
        onOpen(fileAddressFor(sessionId, tree2.root, entry.path));
      },
      canOpen: (entry) => canOpen(fileAddressFor(sessionId, tree2.root, entry.path)),
      rowTriggerProps: (entry, kind) => getTriggerProps(kind === "directory" ? { kind, value: { sessionId, path: entry.path } } : { kind, value: { sessionId, path: entry.path, paneId } })
    };
  }, [tree2, paneId, sessionId, toggle, canOpen, onOpen, getTriggerProps]);
  const resultView = (0, import_react3.useMemo)(() => view === void 0 || resultTree === void 0 ? void 0 : {
    ...view,
    expanded: resultTree.expanded,
    onToggle: (entry) => {
      toggleSearch(paneId, entry.path);
    }
  }, [view, resultTree, toggleSearch, paneId]);
  const openSearchResult = (0, import_react3.useCallback)((path, line) => {
    if (cwd === void 0) return;
    const address = fileAddressFor(sessionId, cwd, path);
    if (line === void 0) {
      onOpen(address);
      return;
    }
    if (page) {
      if (panel.isFloating) tab.actions.openResource(address, { params: { line } });
      else tab.actions.openResource(address, { paneId: panel.id, params: { line } });
    } else {
      tab.actions.openResource(address, { replaceTab: true, params: { line } });
    }
  }, [cwd, onOpen, page, panel.id, panel.isFloating, sessionId, tab.actions]);
  const toggleResultMatches = (0, import_react3.useCallback)((path) => {
    toggleSearchMatches(paneId, path);
  }, [toggleSearchMatches, paneId]);
  const closeSettings = (0, import_react3.useCallback)((rules, refocus) => {
    setDraft(void 0);
    if (refocus) trigger.current?.focus();
    if (cwd !== void 0 && rules !== preferences.rules) setSearchPreferences(cwd, { rules });
  }, [cwd, preferences.rules, setSearchPreferences]);
  if (cwd === void 0 || !open) return null;
  const geometry = navigatorGeometry(rowWidth, state?.width ?? DEFAULT_NAVIGATOR_WIDTH);
  const shown = page ? void 0 : mode;
  const clamp = (next) => Math.min(Math.max(next, geometry.minimum), geometry.maximum);
  const clear = () => {
    setQuery(paneId, cwd, "");
    input.current?.focus();
  };
  return /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(
    "aside",
    {
      ref: navigatorRef,
      className: clsx(FilesBody_default.navigator, shown === void 0 ? FilesBody_default.wholePage : FilesBody_default[shown], dragging && FilesBody_default.dragging),
      style: page ? void 0 : { "--files-navigator-width": `${geometry.width}px` },
      "aria-label": t("guide.title"),
      "data-files-navigator": paneId,
      "data-files-navigator-mode": shown,
      "data-files-state": "tree",
      "data-files-root": cwd,
      onKeyDown: (event) => {
        moveAlongRows(event);
        if (event.key !== "Escape" || event.defaultPrevented || event.nativeEvent.isComposing || query === "") return;
        event.preventDefault();
        event.stopPropagation();
        if (!searchBarOpen) event.currentTarget.querySelector("[data-files-body]")?.focus();
        clear();
      },
      children: [
        shown !== void 0 && shown !== "fill" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "div",
          {
            className: FilesBody_default.separator,
            role: "separator",
            "aria-orientation": "vertical",
            "aria-label": t("navigator.resize"),
            "aria-valuemin": geometry.minimum,
            "aria-valuemax": geometry.maximum,
            "aria-valuenow": geometry.width,
            tabIndex: 0,
            "data-files-navigator-resize": true,
            onKeyDown: (event) => {
              const next = event.key === "ArrowLeft" ? geometry.width + RESIZE_STEP : event.key === "ArrowRight" ? geometry.width - RESIZE_STEP : event.key === "Home" ? geometry.minimum : event.key === "End" ? geometry.maximum : void 0;
              if (next === void 0) return;
              event.preventDefault();
              actions.resized(paneId, clamp(next));
            },
            onPointerDown: (event) => {
              if (event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              drag.current = { x: event.clientX, width: geometry.width };
              setDragging(true);
            },
            onPointerMove: (event) => {
              const origin = drag.current;
              if (origin === void 0) return;
              actions.resized(paneId, clamp(origin.width + origin.x - event.clientX));
            },
            onPointerUp: (event) => {
              event.currentTarget.releasePointerCapture(event.pointerId);
            },
            onLostPointerCapture: () => {
              drag.current = void 0;
              setDragging(false);
            }
          }
        ),
        searchBarOpen && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("div", { className: FilesBody_default.searchBar, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("div", { className: FilesBody_default.searchField, children: [
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Tooltip, { label: t("search.settings"), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              ref: trigger,
              type: "button",
              className: clsx(FilesBody_default.tool, FilesBody_default.searchTool),
              "aria-label": t("search.settings"),
              "aria-haspopup": "dialog",
              "aria-expanded": settings,
              "data-files-search-settings-toggle": true,
              onMouseDown: (event) => {
                if (settings) event.preventDefault();
              },
              onClick: () => {
                if (draft === void 0) setDraft(preferences.rules);
                else closeSettings(draft, true);
              },
              children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconSearchOutlineRegular, {})
            }
          ) }),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "input",
            {
              ref: inputRef,
              className: FilesBody_default.searchInput,
              type: "search",
              value: query,
              placeholder: t("search.placeholder"),
              "aria-label": t("search.placeholder"),
              autoComplete: "off",
              spellCheck: false,
              "data-files-search": true,
              onChange: (event) => {
                setQuery(paneId, cwd, event.target.value);
              }
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Tooltip, { label: t("search.showHidden"), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              type: "button",
              className: clsx(FilesBody_default.tool, FilesBody_default.searchTool),
              "aria-pressed": preferences.showHidden,
              "aria-label": t("search.showHidden"),
              "data-files-show-hidden": true,
              onClick: () => {
                setSearchPreferences(cwd, { showHidden: !preferences.showHidden });
              },
              children: preferences.showHidden ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconEyeOutlineRegular, {}) : /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconEyeOffOutlineRegular, {})
            }
          ) }),
          query !== "" && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.Tooltip, { label: t("search.clear"), side: "bottom", portal: true, children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
            "button",
            {
              type: "button",
              className: clsx(FilesBody_default.tool, FilesBody_default.searchTool),
              "aria-label": t("search.clear"),
              "data-files-search-clear": true,
              onClick: clear,
              children: /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.IconCloseOutlineRegular, {})
            }
          ) })
        ] }) }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)("p", { className: clsx(FilesBody_default.searchStatus, search === void 0 && FilesBody_default.searchStatusIdle), "aria-live": "polite", "data-files-search-status": true, children: [
          found !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("span", { className: FilesBody_default.searchStatusLine, children: t("search.contentResults", { count: String(found.count), matches: String(found.matchCount) }) }),
          pending && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(import_dsh_client_ui_primitives4.StateDot, { state: "ongoing", size: 12, className: FilesBody_default.searchSpinner })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          "div",
          {
            ref: bodyRef,
            className: FilesBody_default.body,
            tabIndex: -1,
            "data-files-body": true,
            "data-files-view": resultsShown ? "search" : "tree",
            "aria-busy": pending,
            onScroll: (event) => {
              scrolled(paneId, event.currentTarget.scrollTop);
            },
            children: view === void 0 || entries === void 0 || directories === void 0 ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)("p", { className: FilesBody_default.note, "data-files-row": "loading", children: t("loading") }) : search !== void 0 ? result?.kind === "failed" ? /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SearchFailure, { failure: result.failure, onRetry: () => {
              retrySearch(paneId);
            }, t }) : found !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsxs)(import_jsx_runtime4.Fragment, { children: [
              resultView !== void 0 && resultEntries !== void 0 && resultDirectories !== void 0 && renderFactorySlot("sidebar.files.tree", {
                ...resultView,
                entries: resultEntries,
                directories: resultDirectories,
                highlight: found.query,
                current: resultCurrent,
                currentRef,
                contentMatches: found.contentMatches,
                collapsedMatches: found.collapsed,
                onToggleMatches: (entry) => {
                  toggleResultMatches(entry.path);
                },
                onOpenMatch: (entry, line) => {
                  openSearchResult(entry.path, line);
                }
              }),
              /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(SearchNotes, { result: found, t })
            ] }) : renderFactorySlot("sidebar.files.tree", { ...view, entries, directories, current: location?.current, currentRef })
          }
        ),
        searchBarOpen && draft !== void 0 && /* @__PURE__ */ (0, import_jsx_runtime4.jsx)(
          SearchSettings,
          {
            rules: draft,
            trigger,
            onChange: setDraft,
            respectGitignore: preferences.respectGitignore,
            onRespectGitignore: (respectGitignore) => {
              setSearchPreferences(cwd, { respectGitignore });
            },
            onClose: (refocus) => {
              closeSettings(draft, refocus);
            },
            t
          }
        )
      ]
    }
  );
}

// src/client/FindInFileAction.tsx
var import_react4 = require("react");
var import_dsh_client_ui_primitives5 = require("@deepseek-ai/dsh-client-ui-primitives");

// src/client/find-in-file.ts
var EMPTY = { count: 0, current: -1, unsupported: false, highlighted: false };
var BLOCK_TAGS = /* @__PURE__ */ new Set([
  "P",
  "DIV",
  "LI",
  "PRE",
  "TR",
  "TD",
  "TH",
  "BLOCKQUOTE",
  "SECTION",
  "ARTICLE",
  "HEADER",
  "FOOTER",
  "H1",
  "H2",
  "H3",
  "H4",
  "H5",
  "H6",
  "FIGCAPTION",
  "DT",
  "DD",
  "TABLE",
  "THEAD",
  "TBODY",
  "TFOOT",
  "UL",
  "OL"
]);
var EXCLUDED_SELECTOR = [
  "button",
  "input",
  "textarea",
  "select",
  '[role="button"]',
  '[contenteditable="true"]',
  '[aria-hidden="true"]',
  "[data-code-block-banner]",
  "[data-text-interaction-exclude]",
  "script",
  "style",
  "svg"
].join(",");
function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function findSearchRoot(previewRoot) {
  const body = previewRoot.querySelector("[data-textpreview-body]");
  if (body === null) return void 0;
  const code = body.querySelector("[data-code-preview] [data-code-block-content] pre") ?? body.querySelector("[data-code-preview] pre");
  if (code !== null) return code;
  const plain = body.querySelector("[data-textpreview-plain]");
  if (plain !== null) return plain;
  const markdown = body.querySelector("[data-document-markdown]");
  if (markdown !== null) return markdown;
  return void 0;
}
function nearestBlock(element, root) {
  let current = element;
  while (current !== null && current !== root.parentElement) {
    if (BLOCK_TAGS.has(current.tagName)) return current;
    current = current.parentElement;
  }
  return root;
}
function collectText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const segments = [];
  let text = "";
  let lastBlock = null;
  let node = walker.nextNode();
  while (node !== null) {
    const textNode = node;
    const parent = textNode.parentElement;
    if (parent !== null && parent.closest(EXCLUDED_SELECTOR) === null) {
      const data = textNode.data;
      if (data.length > 0) {
        const block = nearestBlock(parent, root);
        if (segments.length > 0 && block !== lastBlock) text += "\n";
        const start = text.length;
        text += data;
        segments.push({ node: textNode, start, end: text.length });
        lastBlock = block;
      }
    }
    node = walker.nextNode();
  }
  return { text, segments };
}
function occurrences(text, query, caseSensitive) {
  if (query.length === 0) return [];
  let pattern;
  try {
    pattern = new RegExp(escapeRegExp(query), caseSensitive ? "gu" : "giu");
  } catch {
    return [];
  }
  return [...text.matchAll(pattern)].map((match) => [match.index, match.index + match[0].length]);
}
function rangesFor(segments, [start, end]) {
  const ranges = [];
  for (const segment of segments) {
    if (segment.end <= start) continue;
    if (segment.start >= end) break;
    const from = Math.max(start, segment.start) - segment.start;
    const to = Math.min(end, segment.end) - segment.start;
    if (to <= from) continue;
    const range = document.createRange();
    try {
      range.setStart(segment.node, from);
      range.setEnd(segment.node, to);
      ranges.push(range);
    } catch {
    }
  }
  return ranges;
}
function highlightSupport() {
  const global = globalThis;
  const registry = global.CSS?.highlights;
  const constructor = global.Highlight;
  return registry !== void 0 && typeof constructor === "function" ? { registry, constructor } : void 0;
}
function scrollableAncestor(node, previewRoot) {
  let element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
  while (element !== null) {
    if (element instanceof HTMLElement) {
      const style = getComputedStyle(element);
      if ((style.overflowY === "auto" || style.overflowY === "scroll" || style.overflowY === "overlay") && element.scrollHeight > element.clientHeight + 1) return element;
    }
    if (element === previewRoot) break;
    element = element.parentElement;
  }
  return void 0;
}
function scrollIntoView(range, previewRoot) {
  const rect = range.getClientRects()[0] ?? range.getBoundingClientRect();
  if (rect.width === 0 && rect.height === 0) return;
  const scroller = scrollableAncestor(range.startContainer, previewRoot);
  if (scroller === void 0) return;
  const bounds = scroller.getBoundingClientRect();
  const target = scroller.scrollTop + rect.top - bounds.top - (scroller.clientHeight - rect.height) / 2;
  scroller.scrollTo({ top: Math.max(0, target), behavior: "auto" });
}
var FindController = class {
  allName;
  currentName;
  previewRoot = null;
  matches = [];
  current = -1;
  constructor(instance) {
    this.allName = `dsh-file-find-all-${instance}`;
    this.currentName = `dsh-file-find-current-${instance}`;
  }
  setPreviewRoot(root) {
    this.previewRoot = root;
  }
  /**
   * Search the rendered file content.
   * @param query - literal text to find.
   * @param caseSensitive - whether case must match.
   * @param options - keep the current index and optionally skip scrolling for a DOM refresh.
   */
  search(query, caseSensitive, options = {}) {
    const root = this.previewRoot === null ? void 0 : findSearchRoot(this.previewRoot);
    this.unregister();
    if (query.length === 0 || root === void 0) {
      this.matches = [];
      this.current = -1;
      return root === void 0 && query.length > 0 ? { ...EMPTY, unsupported: true } : EMPTY;
    }
    const { text, segments } = collectText(root);
    const found = occurrences(text, query, caseSensitive).map((span) => ({ ranges: rangesFor(segments, span) })).filter((match) => match.ranges.length > 0);
    this.matches = found;
    const previous = this.current;
    this.current = found.length === 0 ? -1 : options.preserve === true && previous >= 0 && previous < found.length ? previous : 0;
    const highlighted = this.register();
    if (options.scroll !== false) this.scrollToCurrent();
    return { count: found.length, current: this.current, unsupported: false, highlighted };
  }
  /** Move to the next (step 1) or previous (-1) match, wrapping around. */
  move(step) {
    if (this.matches.length === 0) return this.result();
    this.current = (this.current + step + this.matches.length) % this.matches.length;
    const highlighted = this.register();
    this.scrollToCurrent();
    return { count: this.matches.length, current: this.current, unsupported: false, highlighted };
  }
  result() {
    return {
      count: this.matches.length,
      current: this.current,
      unsupported: false,
      highlighted: highlightSupport() !== void 0
    };
  }
  scrollToCurrent() {
    const match = this.matches[this.current];
    if (match === void 0 || this.previewRoot === null) return;
    const range = match.ranges[0];
    if (range !== void 0) scrollIntoView(range, this.previewRoot);
  }
  register() {
    const support = highlightSupport();
    if (support === void 0) return false;
    const current = this.matches[this.current];
    support.registry.set(this.allName, new support.constructor(...this.matches.flatMap((match) => [...match.ranges])));
    if (current === void 0) support.registry.delete(this.currentName);
    else support.registry.set(this.currentName, new support.constructor(...current.ranges));
    return true;
  }
  unregister() {
    const registry = globalThis.CSS?.highlights;
    registry?.delete(this.allName);
    registry?.delete(this.currentName);
  }
  /** Remove all highlight ranges; call when the find bar closes or the component unmounts. */
  clear() {
    this.unregister();
    this.matches = [];
    this.current = -1;
  }
};

// src/client/FindInFile.module.css
var FindInFile_default = {
  anchor: "FindInFile_anchor",
  tool: "FindInFile_tool",
  findBar: "FindInFile_findBar",
  input: "FindInFile_input",
  count: "FindInFile_count",
  option: "FindInFile_option",
  iconButton: "FindInFile_iconButton"
};

// src/client/FindInFileAction.tsx
var import_jsx_runtime5 = require("react/jsx-runtime");
var instanceCounter = 0;
var EMPTY2 = { count: 0, current: -1, unsupported: false, highlighted: false };
function FindInFileAction({ absolutePath, t }) {
  const anchorRef = (0, import_react4.useRef)(null);
  const inputRef = (0, import_react4.useRef)(null);
  const [finder] = (0, import_react4.useState)(() => new FindController(++instanceCounter));
  const [open, setOpen] = (0, import_react4.useState)(false);
  const [query, setQuery] = (0, import_react4.useState)("");
  const [caseSensitive, setCaseSensitive] = (0, import_react4.useState)(false);
  const [result, setResult] = (0, import_react4.useState)(EMPTY2);
  const queryRef = (0, import_react4.useRef)(query);
  const caseSensitiveRef = (0, import_react4.useRef)(caseSensitive);
  const previewRoot = () => {
    const anchor = anchorRef.current;
    if (anchor === null) return null;
    const root = anchor.closest("[data-textpreview-state]");
    return root instanceof HTMLElement ? root : null;
  };
  const closeFind = () => {
    setOpen(false);
    finder.clear();
    setResult(EMPTY2);
  };
  (0, import_react4.useEffect)(() => {
    queryRef.current = query;
  }, [query]);
  (0, import_react4.useEffect)(() => {
    caseSensitiveRef.current = caseSensitive;
  }, [caseSensitive]);
  (0, import_react4.useEffect)(() => {
    setOpen(false);
    setQuery("");
    setResult(EMPTY2);
    finder.clear();
  }, [absolutePath, finder]);
  (0, import_react4.useEffect)(() => () => {
    finder.clear();
  }, [finder]);
  (0, import_react4.useEffect)(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    });
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [open]);
  (0, import_react4.useEffect)(() => {
    if (!open) return;
    const root = previewRoot();
    finder.setPreviewRoot(root);
    if (query.length === 0) {
      finder.search("", caseSensitive);
      setResult(EMPTY2);
      return;
    }
    setResult(finder.search(query, caseSensitive, { preserve: false, scroll: true }));
  }, [open, query, caseSensitive, finder]);
  (0, import_react4.useEffect)(() => {
    if (!open) return;
    const body = previewRoot()?.querySelector("[data-textpreview-body]");
    if (body === null || body === void 0) return;
    let frame = 0;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const nextQuery = queryRef.current;
        if (nextQuery.length === 0) return;
        finder.setPreviewRoot(previewRoot());
        setResult(finder.search(nextQuery, caseSensitiveRef.current, { preserve: true, scroll: false }));
      });
    });
    observer.observe(body, { childList: true, subtree: true, characterData: true });
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [open, finder]);
  const status = query.length === 0 ? "" : result.unsupported ? t("find.unsupported") : result.count === 0 ? t("find.noResults") : `${result.current + 1}/${result.count}`;
  const move = (step) => {
    if (query.length === 0) return;
    setResult(finder.move(step));
  };
  return /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("span", { ref: anchorRef, className: FindInFile_default.anchor, children: [
    /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_dsh_client_ui_primitives5.Tooltip, { label: t("find.open"), side: "bottom", delayMs: 500, children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
      "button",
      {
        type: "button",
        className: FindInFile_default.tool,
        "aria-label": t("find.open"),
        "aria-pressed": open,
        "data-document-find-toggle": true,
        onClick: () => {
          if (open) closeFind();
          else setOpen(true);
        },
        children: /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(import_dsh_client_ui_primitives5.IconSearchOutlineRegular, {})
      }
    ) }),
    open && /* @__PURE__ */ (0, import_jsx_runtime5.jsxs)("div", { className: FindInFile_default.findBar, role: "search", "data-document-find-bar": true, children: [
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "input",
        {
          ref: inputRef,
          className: FindInFile_default.input,
          type: "text",
          value: query,
          placeholder: t("find.placeholder"),
          "aria-label": t("find.placeholder"),
          spellCheck: false,
          autoComplete: "off",
          "data-document-find-input": true,
          onChange: (event) => {
            setQuery(event.target.value);
          },
          onKeyDown: (event) => {
            if (event.nativeEvent.isComposing) return;
            if (event.key === "Enter") {
              event.preventDefault();
              event.stopPropagation();
              move(event.shiftKey ? -1 : 1);
            } else if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              closeFind();
            }
          }
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("span", { className: FindInFile_default.count, "aria-live": "polite", "data-document-find-count": true, children: status }),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: FindInFile_default.option,
          "aria-label": t("find.caseSensitive"),
          "aria-pressed": caseSensitive,
          title: t("find.caseSensitive"),
          "data-document-find-case": true,
          onClick: () => {
            setCaseSensitive((value) => !value);
          },
          children: "Aa"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: FindInFile_default.iconButton,
          "aria-label": t("find.previous"),
          title: t("find.previous"),
          disabled: result.count === 0,
          "data-document-find-prev": true,
          onClick: () => {
            move(-1);
          },
          children: "\u2191"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: FindInFile_default.iconButton,
          "aria-label": t("find.next"),
          title: t("find.next"),
          disabled: result.count === 0,
          "data-document-find-next": true,
          onClick: () => {
            move(1);
          },
          children: "\u2193"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)(
        "button",
        {
          type: "button",
          className: FindInFile_default.iconButton,
          "aria-label": t("find.close"),
          title: t("find.close"),
          "data-document-find-close": true,
          onClick: closeFind,
          children: "\xD7"
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime5.jsx)("style", { children: `::highlight(${finder.allName}) { background-color: rgba(255, 208, 0, 0.38); } ::highlight(${finder.currentName}) { background-color: rgba(255, 140, 0, 0.75); }` })
    ] })
  ] });
}

// src/client/FilesBody.tsx
var import_react5 = require("react");
var import_dsh_client_ui_primitives6 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime6 = require("react/jsx-runtime");
function FilesBody(props) {
  const {
    useTabInfo,
    sessionId,
    useSessions,
    useStore,
    actions,
    refresh,
    focus,
    placeBeside,
    setAutoRefresh,
    renderSlot,
    renderFactorySlot,
    t,
    useContextMenu
  } = props;
  const { tab, panel } = useTabInfo();
  const { getTriggerProps } = useContextMenu();
  const onOpen = (0, import_react5.useCallback)((address) => {
    if (panel.isFloating) tab.actions.openResource(address);
    else tab.actions.openResource(address, { paneId: panel.id });
  }, [tab.actions, panel.id, panel.isFloating]);
  (0, import_react5.useEffect)(
    () => tab.actions.bindCommands({ refresh: () => {
      refresh(panel.id);
    } }),
    [tab.actions, panel.id, refresh]
  );
  const cwd = useSessions((sessions) => sessions.byId[sessionId]?.cwd);
  const autoRefresh = useStore((store) => {
    const tree2 = store.byPane[panel.id]?.tree;
    return tree2?.root === cwd ? tree2?.autoRefresh : void 0;
  });
  const searchBarOpen = useStore((store) => store.byPane[panel.id]?.searchBarOpen) === true;
  (0, import_react5.useEffect)(() => cwd === void 0 ? void 0 : placeBeside(tab.id), [cwd, placeBeside, tab.id]);
  if (cwd === void 0) {
    return /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: FilesBody_default.status, "data-files-state": "no-workspace", children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("p", { className: FilesBody_default.statusLine, children: t("noWorkspace") }) });
  }
  const automatic = autoRefresh ?? true;
  const navigator = renderFactorySlot("sidebar.files.navigator", { useTabInfo, page: true, onOpen });
  return /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: FilesBody_default.page, "data-files-page": true, children: [
    /* @__PURE__ */ (0, import_jsx_runtime6.jsxs)("div", { className: FilesBody_default.header, children: [
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        import_dsh_client_ui_primitives6.PathLabel,
        {
          path: cwd,
          className: FilesBody_default.path,
          "data-files-path": true,
          ...getTriggerProps({ kind: "directory", value: { sessionId, path: cwd } })
        }
      ),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("span", { hidden: true, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          className: FilesBody_default.tool,
          "aria-label": t("autoRefresh"),
          "aria-pressed": automatic,
          disabled: autoRefresh === void 0,
          "data-files-auto-refresh": true,
          title: t(automatic ? "autoRefresh.disable" : "autoRefresh.enable"),
          onClick: () => {
            setAutoRefresh(panel.id, !automatic);
          },
          children: automatic ? /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconPauseOutlineRegular, {}) : /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconPlayOutlineRegular, {})
        }
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.Tooltip, { label: t("reload"), shortcutKeys: tab.refreshShortcut?.keys, side: "bottom", delayMs: 500, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          className: FilesBody_default.tool,
          "aria-label": t("reload"),
          "aria-keyshortcuts": tab.refreshShortcut?.aria,
          "data-files-reload": true,
          onClick: () => {
            refresh(panel.id);
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconRefreshOutlineRegular, {})
        }
      ) }),
      /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.Tooltip, { label: t("search.placeholder"), side: "bottom", delayMs: 500, children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(
        "button",
        {
          type: "button",
          className: FilesBody_default.tool,
          "aria-label": t("search.placeholder"),
          "aria-expanded": searchBarOpen,
          "data-files-search-toggle": true,
          onClick: (event) => {
            if (searchBarOpen) {
              event.currentTarget.focus();
              actions.searchBarShown(panel.id, false);
            } else focus(panel.id);
          },
          children: /* @__PURE__ */ (0, import_jsx_runtime6.jsx)(import_dsh_client_ui_primitives6.IconSearchOutlineRegular, {})
        }
      ) }),
      renderSlot("sidebar.right.tab.files.actions", { absolutePath: cwd })
    ] }),
    /* @__PURE__ */ (0, import_jsx_runtime6.jsx)("div", { className: FilesBody_default.content, "data-files-content": true, "data-files-navigator-row": true, children: navigator })
  ] });
}

// src/client/FilesTitle.tsx
var import_dsh_client_ui_primitives7 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime7 = require("react/jsx-runtime");
function FilesTitle({ useTabInfo }) {
  const { tab } = useTabInfo();
  return /* @__PURE__ */ (0, import_jsx_runtime7.jsxs)(import_jsx_runtime7.Fragment, { children: [
    /* @__PURE__ */ (0, import_jsx_runtime7.jsx)(import_dsh_client_ui_primitives7.FileTypeIcon, { kind: "folder", size: 16, className: FilesBody_default.titleIcon }),
    tab.title
  ] });
}

// src/client/locales.ts
var zh = {
  "shortcut.noSession": "\u8BF7\u5148\u9009\u62E9\u4F1A\u8BDD",
  "type.label": "\u6587\u4EF6",
  "guide.title": "\u5DE5\u4F5C\u533A\u6587\u4EF6",
  "guide.description": "\u6D4F\u89C8\u4F1A\u8BDD\u5DE5\u4F5C\u533A\u7684\u6587\u4EF6",
  loading: "\u6B63\u5728\u8BFB\u53D6\u2026",
  empty: "\u7A7A\u76EE\u5F55",
  emptyHidden: "\u9690\u85CF\u9879\u672A\u663E\u793A",
  truncated: "\u6761\u76EE\u592A\u591A\uFF0C\u53EA\u663E\u793A\u4E86\u4E00\u90E8\u5206\u3002",
  noWorkspace: "\u8FD9\u4E2A\u4F1A\u8BDD\u6CA1\u6709\u5DE5\u4F5C\u533A\u76EE\u5F55\u3002",
  reload: "\u91CD\u65B0\u8BFB\u53D6",
  autoRefresh: "\u81EA\u52A8\u5237\u65B0",
  "autoRefresh.enable": "\u5F00\u542F\u81EA\u52A8\u5237\u65B0",
  "autoRefresh.disable": "\u5173\u95ED\u81EA\u52A8\u5237\u65B0",
  "entry.other": "\u8FD9\u4E0D\u662F\u6587\u4EF6\u6216\u76EE\u5F55\uFF0C\u6CA1\u6CD5\u6253\u5F00\u3002",
  "entry.noViewer": "\u6CA1\u6709\u53EF\u4EE5\u6253\u5F00\u6B64\u6587\u4EF6\u7684\u67E5\u770B\u5668\u3002",
  "navigator.show": "\u663E\u793A\u6587\u4EF6\u6811",
  "navigator.hide": "\u9690\u85CF\u6587\u4EF6\u6811",
  "navigator.resize": "\u8C03\u6574\u6587\u4EF6\u6811\u5BBD\u5EA6",
  "error.notFound": "\u8FD9\u4E2A\u76EE\u5F55\u4E0D\u5728\u4E86\u3002\u53EF\u80FD\u5DF2\u88AB\u79FB\u52A8\u6216\u5220\u9664\u3002",
  "error.outsideWorkspace": "\u8FD9\u4E2A\u76EE\u5F55\u5728\u5DE5\u4F5C\u533A\u4E4B\u5916\uFF0C\u4FA7\u680F\u4E0D\u4F1A\u8BFB\u53D6\u5B83\u3002",
  "error.notDirectory": "\u8FD9\u4E0D\u662F\u4E00\u4E2A\u76EE\u5F55\u3002",
  "error.unavailable": "\u8BFB\u53D6\u5931\u8D25\uFF1A{message}",
  "search.placeholder": "\u641C\u7D22\u6587\u4EF6\u5185\u5BB9",
  "search.settings": "\u641C\u7D22\u8BBE\u7F6E",
  "search.clear": "\u6E05\u7A7A\u641C\u7D22",
  "search.showHidden": "\u663E\u793A\u9690\u85CF\u9879",
  "search.results": "{count} \u4E2A\u7ED3\u679C",
  "search.contentResults": "{count} \u4E2A\u7ED3\u679C \xB7 {matches} \u5904\u5339\u914D",
  "search.toggleMatches": "\u5C55\u5F00\u6216\u6536\u8D77\u5339\u914D\u5185\u5BB9",
  "find.open": "\u5728\u6587\u4EF6\u4E2D\u67E5\u627E",
  "find.placeholder": "\u67E5\u627E\u6587\u4EF6\u5185\u5BB9",
  "find.previous": "\u4E0A\u4E00\u4E2A\u5339\u914D",
  "find.next": "\u4E0B\u4E00\u4E2A\u5339\u914D",
  "find.close": "\u5173\u95ED\u67E5\u627E",
  "find.caseSensitive": "\u533A\u5206\u5927\u5C0F\u5199",
  "find.noResults": "\u65E0\u5339\u914D",
  "find.unsupported": "\u5F53\u524D\u9884\u89C8\u4E0D\u652F\u6301\u5185\u5BB9\u641C\u7D22",
  "search.empty": "\u6CA1\u6709\u5339\u914D\u9879",
  "search.emptyHint.hidden": "\u9690\u85CF\u9879\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.excluded": "\u6392\u9664\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.both": "\u9690\u85CF\u9879\u4EE5\u53CA\u6392\u9664\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.ignored": "\u88AB\u5FFD\u7565\u6587\u4EF6\uFF08\u5982 .gitignore\uFF09\u5FFD\u7565\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.hiddenIgnored": "\u9690\u85CF\u9879\uFF0C\u4EE5\u53CA\u88AB\u5FFD\u7565\u6587\u4EF6\uFF08\u5982 .gitignore\uFF09\u5FFD\u7565\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.excludedIgnored": "\u6392\u9664\u7684\u6587\u4EF6\u548C\u76EE\u5F55\uFF0C\u4EE5\u53CA\u88AB\u5FFD\u7565\u6587\u4EF6\uFF08\u5982 .gitignore\uFF09\u5FFD\u7565\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.all": "\u9690\u85CF\u9879\u3001\u6392\u9664\u7684\u6587\u4EF6\u548C\u76EE\u5F55\uFF0C\u4EE5\u53CA\u88AB\u5FFD\u7565\u6587\u4EF6\uFF08\u5982 .gitignore\uFF09\u5FFD\u7565\u7684\u6587\u4EF6\u548C\u76EE\u5F55\u4E0D\u4F1A\u663E\u793A\u3002",
  "search.emptyHint.label": "\u4E3A\u4EC0\u4E48\u6CA1\u6709\u5339\u914D\u9879",
  "search.truncated": "\u53EA\u663E\u793A\u524D {count} \u4E2A\u7ED3\u679C\uFF0C\u8BF7\u7F29\u5C0F\u641C\u7D22\u8303\u56F4\u3002",
  "search.incomplete": "\u6587\u4EF6\u6570\u8D85\u8FC7\u641C\u7D22\u4E0A\u9650\uFF0C\u6216\u90E8\u5206\u76EE\u5F55\u672A\u80FD\u8BFB\u53D6\uFF0C\u56E0\u6B64\u7ED3\u679C\u53EF\u80FD\u4E0D\u5B8C\u6574\u3002",
  "search.failed": "\u641C\u7D22\u5931\u8D25\uFF1A{message}",
  "search.retry": "\u91CD\u8BD5",
  "settings.title": "\u6392\u9664\u7684\u6587\u4EF6\u548C\u76EE\u5F55",
  "settings.description": "\u53EA\u5F71\u54CD\u641C\u7D22\u7ED3\u679C\uFF0C\u4E0D\u5F71\u54CD\u6587\u4EF6\u6811\u3002",
  "settings.respectGitignore": "\u5C0A\u91CD\u5FFD\u7565\u6587\u4EF6\uFF08.gitignore \u7B49\uFF09",
  "settings.add": "\u6DFB\u52A0\u6587\u4EF6\u6216\u76EE\u5F55",
  "settings.close": "\u5173\u95ED",
  "settings.restore": "\u8FD8\u539F\u9ED8\u8BA4\u5217\u8868",
  "settings.remove": "\u5220\u9664 {path}",
  "settings.toggle": "\u6392\u9664 {path}",
  "settings.invalid.empty": "\u8BF7\u8F93\u5165\u540D\u79F0\u6216\u76F8\u5BF9\u8DEF\u5F84\u3002",
  "settings.invalid.nul": "\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B NUL \u5B57\u7B26\u3002",
  "settings.invalid.absolute": "\u8BF7\u4F7F\u7528\u76F8\u5BF9\u4E8E\u5DE5\u4F5C\u533A\u7684\u8DEF\u5F84\u3002",
  "settings.invalid.parent": "\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B . \u6216 .. \u6BB5\u3002",
  "settings.invalid.glob": "\u8DEF\u5F84\u4E0D\u80FD\u5305\u542B\u901A\u914D\u7B26 * ? [ ] { } !\u3002"
};
var en = {
  "shortcut.noSession": "Select a session first",
  "type.label": "Files",
  "guide.title": "Workspace files",
  "guide.description": "Browse files in this session's workspace",
  loading: "Reading\u2026",
  empty: "Empty directory",
  emptyHidden: "Hidden entries are not shown",
  truncated: "Too many entries, showing only some of them.",
  noWorkspace: "This session has no workspace directory.",
  reload: "Reload",
  autoRefresh: "Auto refresh",
  "autoRefresh.enable": "Enable auto refresh",
  "autoRefresh.disable": "Disable auto refresh",
  "entry.other": "Not a file or a directory, so it cannot be opened.",
  "entry.noViewer": "No viewer can open this file.",
  "navigator.show": "Show file tree",
  "navigator.hide": "Hide file tree",
  "navigator.resize": "Resize file tree",
  "error.notFound": "That directory is gone. It may have been moved or deleted.",
  "error.outsideWorkspace": "That directory is outside the workspace, so the sidebar will not read it.",
  "error.notDirectory": "That is not a directory.",
  "error.unavailable": "Read failed: {message}",
  "search.placeholder": "Search file contents",
  "search.settings": "Search settings",
  "search.clear": "Clear search",
  "search.showHidden": "Show hidden entries",
  "search.results": "Results: {count}",
  "search.contentResults": "{count} results \xB7 {matches} matches",
  "search.toggleMatches": "Show or hide matched lines",
  "find.open": "Find in file",
  "find.placeholder": "Find in file",
  "find.previous": "Previous match",
  "find.next": "Next match",
  "find.close": "Close find",
  "find.caseSensitive": "Match case",
  "find.noResults": "No results",
  "find.unsupported": "Search is unavailable in this preview",
  "search.empty": "No matches",
  "search.emptyHint.hidden": "Hidden entries are not shown.",
  "search.emptyHint.excluded": "Excluded files and directories are not shown.",
  "search.emptyHint.both": "Hidden entries and excluded files and directories are not shown.",
  "search.emptyHint.ignored": "Files and directories ignored by ignore files such as .gitignore are not shown.",
  "search.emptyHint.hiddenIgnored": "Hidden entries, and files and directories ignored by ignore files such as .gitignore, are not shown.",
  "search.emptyHint.excludedIgnored": "Excluded files and directories, and those ignored by ignore files such as .gitignore, are not shown.",
  "search.emptyHint.all": "Hidden entries, excluded files and directories, and those ignored by ignore files such as .gitignore, are not shown.",
  "search.emptyHint.label": "Why there are no matches",
  "search.truncated": "Showing only the first {count} results. Narrow the search to see the rest.",
  "search.incomplete": "The search passed its file limit, or some directories could not be read, so results may be incomplete.",
  "search.failed": "Search failed: {message}",
  "search.retry": "Retry",
  "settings.title": "Excluded files and directories",
  "settings.description": "Only affects search results, not the file tree.",
  "settings.respectGitignore": "Respect ignore files (.gitignore, etc.)",
  "settings.add": "Add file or directory",
  "settings.close": "Close",
  "settings.restore": "Restore default list",
  "settings.remove": "Remove {path}",
  "settings.toggle": "Exclude {path}",
  "settings.invalid.empty": "Enter a name or relative path.",
  "settings.invalid.nul": "The path cannot contain a NUL character.",
  "settings.invalid.absolute": "Use a path relative to the workspace.",
  "settings.invalid.parent": "The path cannot contain . or .. segments.",
  "settings.invalid.glob": "The path cannot contain wildcards * ? [ ] { } !."
};
var ja = {
  "shortcut.noSession": "\u5148\u306B\u30BB\u30C3\u30B7\u30E7\u30F3\u3092\u9078\u629E\u3057\u3066\u304F\u3060\u3055\u3044",
  "type.label": "\u30D5\u30A1\u30A4\u30EB",
  "guide.title": "\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u306E\u30D5\u30A1\u30A4\u30EB",
  "guide.description": "\u3053\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u306E\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u5185\u306E\u30D5\u30A1\u30A4\u30EB\u3092\u53C2\u7167",
  "loading": "\u8AAD\u307F\u53D6\u308A\u4E2D\u2026",
  "empty": "\u7A7A\u306E\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA",
  "emptyHidden": "\u96A0\u3057\u9805\u76EE\u306F\u8868\u793A\u3055\u308C\u3066\u3044\u307E\u305B\u3093",
  "truncated": "\u30A8\u30F3\u30C8\u30EA\u304C\u591A\u3059\u304E\u308B\u305F\u3081\u3001\u4E00\u90E8\u306E\u307F\u8868\u793A\u3057\u3066\u3044\u307E\u3059\u3002",
  "noWorkspace": "\u3053\u306E\u30BB\u30C3\u30B7\u30E7\u30F3\u306B\u306F\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
  "reload": "\u518D\u8AAD\u307F\u8FBC\u307F",
  "autoRefresh": "\u81EA\u52D5\u66F4\u65B0",
  "autoRefresh.enable": "\u81EA\u52D5\u66F4\u65B0\u3092\u6709\u52B9\u306B\u3059\u308B",
  "autoRefresh.disable": "\u81EA\u52D5\u66F4\u65B0\u3092\u7121\u52B9\u306B\u3059\u308B",
  "entry.other": "\u30D5\u30A1\u30A4\u30EB\u3067\u3082\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3067\u3082\u306A\u3044\u305F\u3081\u3001\u958B\u3051\u307E\u305B\u3093\u3002",
  "entry.noViewer": "\u3053\u306E\u30D5\u30A1\u30A4\u30EB\u3092\u958B\u3051\u308B\u30D3\u30E5\u30FC\u30A2\u30FC\u304C\u3042\u308A\u307E\u305B\u3093\u3002",
  "navigator.show": "\u30D5\u30A1\u30A4\u30EB\u30C4\u30EA\u30FC\u3092\u8868\u793A",
  "navigator.hide": "\u30D5\u30A1\u30A4\u30EB\u30C4\u30EA\u30FC\u3092\u975E\u8868\u793A",
  "navigator.resize": "\u30D5\u30A1\u30A4\u30EB\u30C4\u30EA\u30FC\u306E\u5E45\u3092\u8ABF\u6574",
  "error.notFound": "\u305D\u306E\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u5B58\u5728\u3057\u307E\u305B\u3093\u3002\u79FB\u52D5\u307E\u305F\u306F\u524A\u9664\u3055\u308C\u305F\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002",
  "error.outsideWorkspace": "\u305D\u306E\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u5916\u306E\u305F\u3081\u3001\u30B5\u30A4\u30C9\u30D0\u30FC\u3067\u306F\u8AAD\u307F\u53D6\u308A\u307E\u305B\u3093\u3002",
  "error.notDirectory": "\u305D\u308C\u306F\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3067\u306F\u3042\u308A\u307E\u305B\u3093\u3002",
  "error.unavailable": "\u8AAD\u307F\u53D6\u308A\u306B\u5931\u6557\u3057\u307E\u3057\u305F: {message}",
  "search.placeholder": "\u30D5\u30A1\u30A4\u30EB\u3092\u691C\u7D22",
  "search.settings": "\u691C\u7D22\u8A2D\u5B9A",
  "search.clear": "\u691C\u7D22\u3092\u30AF\u30EA\u30A2",
  "search.showHidden": "\u96A0\u3057\u9805\u76EE\u3092\u8868\u793A",
  "search.results": "\u7D50\u679C: {count} \u4EF6",
  "search.contentResults": "{count} \u4EF6\u306E\u7D50\u679C \xB7 {matches} \u4EF6\u4E00\u81F4",
  "search.toggleMatches": "\u4E00\u81F4\u3057\u305F\u884C\u3092\u8868\u793A/\u975E\u8868\u793A",
  "find.open": "\u30D5\u30A1\u30A4\u30EB\u5185\u3092\u691C\u7D22",
  "find.placeholder": "\u30D5\u30A1\u30A4\u30EB\u306E\u5185\u5BB9\u3092\u691C\u7D22",
  "find.previous": "\u524D\u306E\u4E00\u81F4",
  "find.next": "\u6B21\u306E\u4E00\u81F4",
  "find.close": "\u691C\u7D22\u3092\u9589\u3058\u308B",
  "find.caseSensitive": "\u5927\u6587\u5B57\u3068\u5C0F\u6587\u5B57\u3092\u533A\u5225",
  "find.noResults": "\u4E00\u81F4\u306A\u3057",
  "find.unsupported": "\u3053\u306E\u30D7\u30EC\u30D3\u30E5\u30FC\u3067\u306F\u5185\u5BB9\u3092\u691C\u7D22\u3067\u304D\u307E\u305B\u3093",
  "search.empty": "\u4E00\u81F4\u3059\u308B\u9805\u76EE\u306F\u3042\u308A\u307E\u305B\u3093",
  "search.emptyHint.hidden": "\u96A0\u3057\u9805\u76EE\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.excluded": "\u9664\u5916\u3057\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.both": "\u96A0\u3057\u9805\u76EE\u3068\u3001\u9664\u5916\u3057\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.ignored": ".gitignore \u306A\u3069\u306E\u7121\u8996\u30D5\u30A1\u30A4\u30EB\u3067\u7121\u8996\u3055\u308C\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.hiddenIgnored": "\u96A0\u3057\u9805\u76EE\u3068\u3001.gitignore \u306A\u3069\u306E\u7121\u8996\u30D5\u30A1\u30A4\u30EB\u3067\u7121\u8996\u3055\u308C\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.excludedIgnored": "\u9664\u5916\u3057\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3001\u304A\u3088\u3073 .gitignore \u306A\u3069\u306E\u7121\u8996\u30D5\u30A1\u30A4\u30EB\u3067\u7121\u8996\u3055\u308C\u305F\u9805\u76EE\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.all": "\u96A0\u3057\u9805\u76EE\u3001\u9664\u5916\u3057\u305F\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3001\u304A\u3088\u3073 .gitignore \u306A\u3069\u306E\u7121\u8996\u30D5\u30A1\u30A4\u30EB\u3067\u7121\u8996\u3055\u308C\u305F\u9805\u76EE\u306F\u8868\u793A\u3055\u308C\u307E\u305B\u3093\u3002",
  "search.emptyHint.label": "\u4E00\u81F4\u3059\u308B\u9805\u76EE\u304C\u306A\u3044\u7406\u7531",
  "search.truncated": "\u6700\u521D\u306E {count} \u4EF6\u306E\u307F\u8868\u793A\u3057\u3066\u3044\u307E\u3059\u3002\u691C\u7D22\u7BC4\u56F2\u3092\u7D5E\u308A\u8FBC\u3093\u3067\u304F\u3060\u3055\u3044\u3002",
  "search.incomplete": "\u30D5\u30A1\u30A4\u30EB\u6570\u304C\u691C\u7D22\u4E0A\u9650\u3092\u8D85\u3048\u305F\u304B\u3001\u4E00\u90E8\u306E\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3092\u8AAD\u307F\u53D6\u308C\u306A\u304B\u3063\u305F\u305F\u3081\u3001\u7D50\u679C\u304C\u4E0D\u5B8C\u5168\u306A\u53EF\u80FD\u6027\u304C\u3042\u308A\u307E\u3059\u3002",
  "search.failed": "\u691C\u7D22\u306B\u5931\u6557\u3057\u307E\u3057\u305F: {message}",
  "search.retry": "\u518D\u8A66\u884C",
  "settings.title": "\u9664\u5916\u3059\u308B\u30D5\u30A1\u30A4\u30EB\u3068\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA",
  "settings.description": "\u691C\u7D22\u7D50\u679C\u306B\u306E\u307F\u9069\u7528\u3055\u308C\u3001\u30D5\u30A1\u30A4\u30EB\u30C4\u30EA\u30FC\u306B\u306F\u5F71\u97FF\u3057\u307E\u305B\u3093\u3002",
  "settings.respectGitignore": "\u7121\u8996\u30D5\u30A1\u30A4\u30EB\uFF08.gitignore \u306A\u3069\uFF09\u306B\u5F93\u3046",
  "settings.add": "\u30D5\u30A1\u30A4\u30EB\u307E\u305F\u306F\u30C7\u30A3\u30EC\u30AF\u30C8\u30EA\u3092\u8FFD\u52A0",
  "settings.close": "\u9589\u3058\u308B",
  "settings.restore": "\u65E2\u5B9A\u306E\u30EA\u30B9\u30C8\u306B\u623B\u3059",
  "settings.remove": "{path} \u3092\u524A\u9664",
  "settings.toggle": "{path} \u3092\u9664\u5916",
  "settings.invalid.empty": "\u540D\u524D\u307E\u305F\u306F\u76F8\u5BFE\u30D1\u30B9\u3092\u5165\u529B\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
  "settings.invalid.nul": "\u30D1\u30B9\u306B NUL \u6587\u5B57\u306F\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093\u3002",
  "settings.invalid.absolute": "\u30EF\u30FC\u30AF\u30B9\u30DA\u30FC\u30B9\u304B\u3089\u306E\u76F8\u5BFE\u30D1\u30B9\u3092\u4F7F\u7528\u3057\u3066\u304F\u3060\u3055\u3044\u3002",
  "settings.invalid.parent": "\u30D1\u30B9\u306B . \u3084 .. \u306E\u30BB\u30B0\u30E1\u30F3\u30C8\u306F\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093\u3002",
  "settings.invalid.glob": "\u30D1\u30B9\u306B\u30EF\u30A4\u30EB\u30C9\u30AB\u30FC\u30C9 * ? [ ] { } ! \u306F\u4F7F\u7528\u3067\u304D\u307E\u305B\u3093\u3002"
};
var es = {
  "shortcut.noSession": "Seleccione una sesi\xF3n primero",
  "type.label": "Archivos",
  "guide.title": "Archivos de espacio de trabajo",
  "guide.description": "Explorar archivos en el espacio de trabajo de esta sesi\xF3n",
  loading: "Leyendo\u2026",
  empty: "Directorio vac\xEDo",
  emptyHidden: "Las entradas ocultas no se muestran",
  truncated: "Demasiadas entradas y solo se muestran algunas de ellas.",
  noWorkspace: "Esta sesi\xF3n no tiene ning\xFAn directorio de espacio de trabajo.",
  reload: "Recargar",
  autoRefresh: "Actualizaci\xF3n autom\xE1tica",
  "autoRefresh.enable": "Habilitar actualizaci\xF3n autom\xE1tica",
  "autoRefresh.disable": "Deshabilitar la actualizaci\xF3n autom\xE1tica",
  "entry.other": "No es un archivo ni un directorio, por lo que no se puede abrir.",
  "entry.noViewer": "Ning\xFAn visor puede abrir este archivo.",
  "navigator.show": "Mostrar \xE1rbol de archivos",
  "navigator.hide": "Ocultar \xE1rbol de archivos",
  "navigator.resize": "Cambiar el ancho del \xE1rbol de archivos",
  "error.notFound": "Ese directorio desapareci\xF3. Es posible que se haya movido o eliminado.",
  "error.outsideWorkspace": "Ese directorio est\xE1 fuera del espacio de trabajo, por lo que la barra lateral no lo leer\xE1.",
  "error.notDirectory": "Eso no es un directorio.",
  "error.unavailable": "Error de lectura: {message}",
  "search.placeholder": "Buscar archivos",
  "search.settings": "Configuraci\xF3n de b\xFAsqueda",
  "search.clear": "Borrar b\xFAsqueda",
  "search.showHidden": "Mostrar entradas ocultas",
  "search.results": "Resultados: {count}",
  "search.contentResults": "{count} resultados \xB7 {matches} coincidencias",
  "search.toggleMatches": "Mostrar u ocultar l\xEDneas coincidentes",
  "find.open": "Buscar en el archivo",
  "find.placeholder": "Buscar en el archivo",
  "find.previous": "Coincidencia anterior",
  "find.next": "Coincidencia siguiente",
  "find.close": "Cerrar b\xFAsqueda",
  "find.caseSensitive": "Distinguir may\xFAsculas",
  "find.noResults": "Sin coincidencias",
  "find.unsupported": "La b\xFAsqueda no est\xE1 disponible en esta vista previa",
  "search.empty": "Sin coincidencias",
  "search.emptyHint.hidden": "No se muestran las entradas ocultas.",
  "search.emptyHint.excluded": "No se muestran los archivos ni los directorios excluidos.",
  "search.emptyHint.both": "No se muestran las entradas ocultas ni los archivos y directorios excluidos.",
  "search.emptyHint.ignored": "No se muestran los archivos ni los directorios que ignoran los archivos de exclusi\xF3n como .gitignore.",
  "search.emptyHint.hiddenIgnored": "No se muestran las entradas ocultas ni los archivos y directorios que ignoran los archivos de exclusi\xF3n como .gitignore.",
  "search.emptyHint.excludedIgnored": "No se muestran los archivos ni los directorios excluidos o ignorados por archivos de exclusi\xF3n como .gitignore.",
  "search.emptyHint.all": "No se muestran las entradas ocultas, los archivos y directorios excluidos ni los ignorados por archivos de exclusi\xF3n como .gitignore.",
  "search.emptyHint.label": "Por qu\xE9 no hay coincidencias",
  "search.truncated": "Solo se muestran los primeros {count} resultados. Acote la b\xFAsqueda para ver el resto.",
  "search.incomplete": "La b\xFAsqueda super\xF3 su l\xEDmite de archivos o no se pudieron leer algunos directorios, por lo que los resultados pueden estar incompletos.",
  "search.failed": "Error de b\xFAsqueda: {message}",
  "search.retry": "Reintentar",
  "settings.title": "Archivos y directorios excluidos",
  "settings.description": "Solo afecta a los resultados de b\xFAsqueda, no al \xE1rbol de archivos.",
  "settings.respectGitignore": "Respetar archivos de exclusi\xF3n (.gitignore, etc.)",
  "settings.add": "A\xF1adir archivo o directorio",
  "settings.close": "Cerrar",
  "settings.restore": "Restaurar la lista predeterminada",
  "settings.remove": "Eliminar {path}",
  "settings.toggle": "Excluir {path}",
  "settings.invalid.empty": "Introduzca un nombre o una ruta relativa.",
  "settings.invalid.nul": "La ruta no puede contener el car\xE1cter NUL.",
  "settings.invalid.absolute": "Use una ruta relativa al espacio de trabajo.",
  "settings.invalid.parent": "La ruta no puede contener segmentos \xAB.\xBB ni \xAB..\xBB.",
  "settings.invalid.glob": "La ruta no puede contener comodines * ? [ ] { } !."
};
var fr = {
  "shortcut.noSession": "S\xE9lectionnez d'abord une session",
  "type.label": "Fichiers",
  "guide.title": "Fichiers de l'espace de travail",
  "guide.description": "Parcourir les fichiers dans l'espace de travail de cette session",
  loading: "Lecture\u2026",
  empty: "R\xE9pertoire vide",
  emptyHidden: "Les entr\xE9es masqu\xE9es ne sont pas affich\xE9es",
  truncated: "Trop d'entr\xE9es, n'en affichant que certaines.",
  noWorkspace: "Cette session n'a pas de r\xE9pertoire d'espace de travail.",
  reload: "Recharger",
  autoRefresh: "Actualisation automatique",
  "autoRefresh.enable": "Activer l'actualisation automatique",
  "autoRefresh.disable": "D\xE9sactiver l'actualisation automatique",
  "entry.other": "Il ne s'agit pas d'un fichier ou d'un r\xE9pertoire, il ne peut donc pas \xEAtre ouvert.",
  "entry.noViewer": "Aucune visionneuse ne peut ouvrir ce fichier.",
  "navigator.show": "Afficher l'arborescence des fichiers",
  "navigator.hide": "Masquer l'arborescence des fichiers",
  "navigator.resize": "Redimensionner l'arborescence des fichiers",
  "error.notFound": "Ce r\xE9pertoire a disparu. Il a peut-\xEAtre \xE9t\xE9 d\xE9plac\xE9 ou supprim\xE9.",
  "error.outsideWorkspace": "Ce r\xE9pertoire se trouve en dehors de l\u2019espace de travail, donc la barre lat\xE9rale ne le lira pas.",
  "error.notDirectory": "Ce n'est pas un r\xE9pertoire.",
  "error.unavailable": "\xC9chec de lecture\xA0: {message}",
  "search.placeholder": "Rechercher des fichiers",
  "search.settings": "Param\xE8tres de recherche",
  "search.clear": "Effacer la recherche",
  "search.showHidden": "Afficher les entr\xE9es masqu\xE9es",
  "search.results": "R\xE9sultats : {count}",
  "search.contentResults": "{count} r\xE9sultats \xB7 {matches} correspondances",
  "search.toggleMatches": "Afficher ou masquer les lignes correspondantes",
  "find.open": "Rechercher dans le fichier",
  "find.placeholder": "Rechercher dans le fichier",
  "find.previous": "Correspondance pr\xE9c\xE9dente",
  "find.next": "Correspondance suivante",
  "find.close": "Fermer la recherche",
  "find.caseSensitive": "Respecter la casse",
  "find.noResults": "Aucune correspondance",
  "find.unsupported": "La recherche n\u2019est pas disponible dans cet aper\xE7u",
  "search.empty": "Aucune correspondance",
  "search.emptyHint.hidden": "Les entr\xE9es masqu\xE9es ne sont pas affich\xE9es.",
  "search.emptyHint.excluded": "Les fichiers et r\xE9pertoires exclus ne sont pas affich\xE9s.",
  "search.emptyHint.both": "Les entr\xE9es masqu\xE9es et les fichiers et r\xE9pertoires exclus ne sont pas affich\xE9s.",
  "search.emptyHint.ignored": "Les fichiers et r\xE9pertoires ignor\xE9s par des fichiers d\u2019exclusion comme .gitignore ne sont pas affich\xE9s.",
  "search.emptyHint.hiddenIgnored": "Les entr\xE9es masqu\xE9es et les fichiers et r\xE9pertoires ignor\xE9s par des fichiers d\u2019exclusion comme .gitignore ne sont pas affich\xE9s.",
  "search.emptyHint.excludedIgnored": "Les fichiers et r\xE9pertoires exclus ou ignor\xE9s par des fichiers d\u2019exclusion comme .gitignore ne sont pas affich\xE9s.",
  "search.emptyHint.all": "Les entr\xE9es masqu\xE9es, les fichiers et r\xE9pertoires exclus et ceux ignor\xE9s par des fichiers d\u2019exclusion comme .gitignore ne sont pas affich\xE9s.",
  "search.emptyHint.label": "Pourquoi aucune correspondance",
  "search.truncated": "Seuls les {count} premiers r\xE9sultats sont affich\xE9s. Affinez la recherche pour voir les autres.",
  "search.incomplete": "La recherche a d\xE9pass\xE9 sa limite de fichiers, ou certains r\xE9pertoires n\u2019ont pas pu \xEAtre lus, les r\xE9sultats peuvent donc \xEAtre incomplets.",
  "search.failed": "\xC9chec de la recherche : {message}",
  "search.retry": "R\xE9essayer",
  "settings.title": "Fichiers et r\xE9pertoires exclus",
  "settings.description": "Concerne uniquement les r\xE9sultats de recherche, pas l\u2019arborescence des fichiers.",
  "settings.respectGitignore": "Respecter les fichiers d\u2019exclusion (.gitignore, etc.)",
  "settings.add": "Ajouter un fichier ou un r\xE9pertoire",
  "settings.close": "Fermer",
  "settings.restore": "Restaurer la liste par d\xE9faut",
  "settings.remove": "Supprimer {path}",
  "settings.toggle": "Exclure {path}",
  "settings.invalid.empty": "Saisissez un nom ou un chemin relatif.",
  "settings.invalid.nul": "Le chemin ne peut pas contenir de caract\xE8re NUL.",
  "settings.invalid.absolute": "Utilisez un chemin relatif \xE0 l\u2019espace de travail.",
  "settings.invalid.parent": "Le chemin ne peut pas contenir de segments \xAB . \xBB ou \xAB .. \xBB.",
  "settings.invalid.glob": "Le chemin ne peut pas contenir les caract\xE8res g\xE9n\xE9riques * ? [ ] { } !."
};
var de = {
  "shortcut.noSession": "W\xE4hlen Sie zun\xE4chst eine Sitzung aus",
  "type.label": "Dateien",
  "guide.title": "Arbeitsbereichsdateien",
  "guide.description": "Durchsuchen Sie die Dateien im Arbeitsbereich dieser Sitzung",
  loading: "Lesen\u2026",
  empty: "Leeres Verzeichnis",
  emptyHidden: "Versteckte Eintr\xE4ge werden nicht angezeigt",
  truncated: "Zu viele Eintr\xE4ge, es werden nur einige davon angezeigt.",
  noWorkspace: "Diese Sitzung hat kein Arbeitsbereichsverzeichnis.",
  reload: "Neu laden",
  autoRefresh: "Automatische Aktualisierung",
  "autoRefresh.enable": "Aktivieren Sie die automatische Aktualisierung",
  "autoRefresh.disable": "Deaktivieren Sie die automatische Aktualisierung",
  "entry.other": "Keine Datei oder kein Verzeichnis, daher kann sie nicht ge\xF6ffnet werden.",
  "entry.noViewer": "Kein Viewer kann diese Datei \xF6ffnen.",
  "navigator.show": "Dateibaum anzeigen",
  "navigator.hide": "Dateibaum ausblenden",
  "navigator.resize": "Breite des Dateibaums \xE4ndern",
  "error.notFound": "Dieses Verzeichnis ist weg. M\xF6glicherweise wurde es verschoben oder gel\xF6scht.",
  "error.outsideWorkspace": "Dieses Verzeichnis liegt au\xDFerhalb des Arbeitsbereichs und wird daher von der Seitenleiste nicht gelesen.",
  "error.notDirectory": "Das ist kein Verzeichnis.",
  "error.unavailable": "Lesen fehlgeschlagen: {message}",
  "search.placeholder": "Dateien suchen",
  "search.settings": "Sucheinstellungen",
  "search.clear": "Suche l\xF6schen",
  "search.showHidden": "Versteckte Eintr\xE4ge anzeigen",
  "search.results": "Ergebnisse: {count}",
  "search.contentResults": "{count} Ergebnisse \xB7 {matches} Treffer",
  "search.toggleMatches": "\xDCbereinstimmende Zeilen ein-/ausblenden",
  "find.open": "In Datei suchen",
  "find.placeholder": "In Datei suchen",
  "find.previous": "Vorheriger Treffer",
  "find.next": "N\xE4chster Treffer",
  "find.close": "Suche schlie\xDFen",
  "find.caseSensitive": "Gro\xDF-/Kleinschreibung beachten",
  "find.noResults": "Keine Treffer",
  "find.unsupported": "Die Suche ist in dieser Vorschau nicht verf\xFCgbar",
  "search.empty": "Keine Treffer",
  "search.emptyHint.hidden": "Versteckte Eintr\xE4ge werden nicht angezeigt.",
  "search.emptyHint.excluded": "Ausgeschlossene Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.both": "Versteckte Eintr\xE4ge sowie ausgeschlossene Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.ignored": "Von Ignore-Dateien wie .gitignore ignorierte Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.hiddenIgnored": "Versteckte Eintr\xE4ge sowie von Ignore-Dateien wie .gitignore ignorierte Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.excludedIgnored": "Ausgeschlossene sowie von Ignore-Dateien wie .gitignore ignorierte Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.all": "Versteckte Eintr\xE4ge, ausgeschlossene sowie von Ignore-Dateien wie .gitignore ignorierte Dateien und Verzeichnisse werden nicht angezeigt.",
  "search.emptyHint.label": "Warum es keine Treffer gibt",
  "search.truncated": "Nur die ersten {count} Ergebnisse werden angezeigt. Grenzen Sie die Suche ein, um weitere zu sehen.",
  "search.incomplete": "Die Suche hat ihr Dateilimit \xFCberschritten oder einige Verzeichnisse konnten nicht gelesen werden, daher sind die Ergebnisse m\xF6glicherweise unvollst\xE4ndig.",
  "search.failed": "Suche fehlgeschlagen: {message}",
  "search.retry": "Erneut versuchen",
  "settings.title": "Ausgeschlossene Dateien und Verzeichnisse",
  "settings.description": "Wirkt sich nur auf Suchergebnisse aus, nicht auf den Dateibaum.",
  "settings.respectGitignore": "Ignore-Dateien beachten (.gitignore usw.)",
  "settings.add": "Datei oder Verzeichnis hinzuf\xFCgen",
  "settings.close": "Schlie\xDFen",
  "settings.restore": "Standardliste wiederherstellen",
  "settings.remove": "{path} entfernen",
  "settings.toggle": "{path} ausschlie\xDFen",
  "settings.invalid.empty": "Geben Sie einen Namen oder relativen Pfad ein.",
  "settings.invalid.nul": "Der Pfad darf kein NUL-Zeichen enthalten.",
  "settings.invalid.absolute": "Verwenden Sie einen Pfad relativ zum Arbeitsbereich.",
  "settings.invalid.parent": "Der Pfad darf keine Segmente . oder .. enthalten.",
  "settings.invalid.glob": "Der Pfad darf keine Platzhalter * ? [ ] { } ! enthalten."
};
var ru = {
  "shortcut.noSession": "\u0421\u043D\u0430\u0447\u0430\u043B\u0430 \u0432\u044B\u0431\u0435\u0440\u0438\u0442\u0435 \u0441\u0435\u0430\u043D\u0441",
  "type.label": "\u0424\u0430\u0439\u043B\u044B",
  "guide.title": "\u0424\u0430\u0439\u043B\u044B \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438",
  "guide.description": "\u041F\u0440\u043E\u0441\u043C\u043E\u0442\u0440 \u0444\u0430\u0439\u043B\u043E\u0432 \u0432 \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438 \u044D\u0442\u043E\u0433\u043E \u0441\u0435\u0430\u043D\u0441\u0430",
  loading: "\u0427\u0442\u0435\u043D\u0438\u0435\u2026",
  empty: "\u041F\u0443\u0441\u0442\u043E\u0439 \u043A\u0430\u0442\u0430\u043B\u043E\u0433",
  emptyHidden: "\u0421\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u044B",
  truncated: "\u0421\u043B\u0438\u0448\u043A\u043E\u043C \u043C\u043D\u043E\u0433\u043E \u0437\u0430\u043F\u0438\u0441\u0435\u0439, \u043F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0435\u043A\u043E\u0442\u043E\u0440\u044B\u0435 \u0438\u0437 \u043D\u0438\u0445.",
  noWorkspace: "\u0412 \u044D\u0442\u043E\u043C \u0441\u0435\u0430\u043D\u0441\u0435 \u043D\u0435\u0442 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0430 \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438.",
  reload: "\u041F\u0435\u0440\u0435\u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C",
  autoRefresh: "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435",
  "autoRefresh.enable": "\u0412\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435",
  "autoRefresh.disable": "\u041E\u0442\u043A\u043B\u044E\u0447\u0438\u0442\u044C \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u0435\u0441\u043A\u043E\u0435 \u043E\u0431\u043D\u043E\u0432\u043B\u0435\u043D\u0438\u0435",
  "entry.other": "\u042D\u0442\u043E \u043D\u0435 \u0444\u0430\u0439\u043B \u0438 \u043D\u0435 \u043A\u0430\u0442\u0430\u043B\u043E\u0433, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0435\u0433\u043E \u043D\u0435\u043B\u044C\u0437\u044F \u043E\u0442\u043A\u0440\u044B\u0442\u044C.",
  "entry.noViewer": "\u041D\u0435\u0442 \u0441\u0440\u0435\u0434\u0441\u0442\u0432\u0430 \u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0430, \u043A\u043E\u0442\u043E\u0440\u043E\u0435 \u043C\u043E\u0436\u0435\u0442 \u043E\u0442\u043A\u0440\u044B\u0442\u044C \u044D\u0442\u043E\u0442 \u0444\u0430\u0439\u043B.",
  "navigator.show": "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0434\u0435\u0440\u0435\u0432\u043E \u0444\u0430\u0439\u043B\u043E\u0432",
  "navigator.hide": "\u0421\u043A\u0440\u044B\u0442\u044C \u0434\u0435\u0440\u0435\u0432\u043E \u0444\u0430\u0439\u043B\u043E\u0432",
  "navigator.resize": "\u0418\u0437\u043C\u0435\u043D\u0438\u0442\u044C \u0448\u0438\u0440\u0438\u043D\u0443 \u0434\u0435\u0440\u0435\u0432\u0430 \u0444\u0430\u0439\u043B\u043E\u0432",
  "error.notFound": "\u042D\u0442\u043E\u0442 \u043A\u0430\u0442\u0430\u043B\u043E\u0433 \u0438\u0441\u0447\u0435\u0437. \u0412\u043E\u0437\u043C\u043E\u0436\u043D\u043E, \u043E\u043D\u043E \u0431\u044B\u043B\u043E \u043F\u0435\u0440\u0435\u043C\u0435\u0449\u0435\u043D\u043E \u0438\u043B\u0438 \u0443\u0434\u0430\u043B\u0435\u043D\u043E.",
  "error.outsideWorkspace": "\u042D\u0442\u043E\u0442 \u043A\u0430\u0442\u0430\u043B\u043E\u0433 \u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0441\u044F \u0437\u0430 \u043F\u0440\u0435\u0434\u0435\u043B\u0430\u043C\u0438 \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0431\u043E\u043A\u043E\u0432\u0430\u044F \u043F\u0430\u043D\u0435\u043B\u044C \u0435\u0433\u043E \u043D\u0435 \u0447\u0438\u0442\u0430\u0435\u0442.",
  "error.notDirectory": "\u042D\u0442\u043E \u043D\u0435 \u043A\u0430\u0442\u0430\u043B\u043E\u0433.",
  "error.unavailable": "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C: {message}.",
  "search.placeholder": "\u041F\u043E\u0438\u0441\u043A \u0444\u0430\u0439\u043B\u043E\u0432",
  "search.settings": "\u041D\u0430\u0441\u0442\u0440\u043E\u0439\u043A\u0438 \u043F\u043E\u0438\u0441\u043A\u0430",
  "search.clear": "\u041E\u0447\u0438\u0441\u0442\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A",
  "search.showHidden": "\u041F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u0442\u044C \u0441\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438",
  "search.results": "\u0420\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B: {count}",
  "search.contentResults": "{count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432 \xB7 {matches} \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0439",
  "search.toggleMatches": "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u044C \u0438\u043B\u0438 \u0441\u043A\u0440\u044B\u0442\u044C \u0441\u043E\u0432\u043F\u0430\u0434\u0430\u044E\u0449\u0438\u0435 \u0441\u0442\u0440\u043E\u043A\u0438",
  "find.open": "\u041F\u043E\u0438\u0441\u043A \u0432 \u0444\u0430\u0439\u043B\u0435",
  "find.placeholder": "\u041F\u043E\u0438\u0441\u043A \u0432 \u0444\u0430\u0439\u043B\u0435",
  "find.previous": "\u041F\u0440\u0435\u0434\u044B\u0434\u0443\u0449\u0435\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0435",
  "find.next": "\u0421\u043B\u0435\u0434\u0443\u044E\u0449\u0435\u0435 \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0435",
  "find.close": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C \u043F\u043E\u0438\u0441\u043A",
  "find.caseSensitive": "\u0423\u0447\u0438\u0442\u044B\u0432\u0430\u0442\u044C \u0440\u0435\u0433\u0438\u0441\u0442\u0440",
  "find.noResults": "\u041D\u0435\u0442 \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0439",
  "find.unsupported": "\u041F\u043E\u0438\u0441\u043A \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u0435\u043D \u0432 \u044D\u0442\u043E\u043C \u043F\u0440\u0435\u0434\u043F\u0440\u043E\u0441\u043C\u043E\u0442\u0440\u0435",
  "search.empty": "\u0421\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0439 \u043D\u0435\u0442",
  "search.emptyHint.hidden": "\u0421\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.excluded": "\u0418\u0441\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.both": "\u0421\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438, \u0430 \u0442\u0430\u043A\u0436\u0435 \u0438\u0441\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438 \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.ignored": "\u0424\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438, \u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0435\u043C\u044B\u0435 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0439 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, .gitignore), \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.hiddenIgnored": "\u0421\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438, \u0430 \u0442\u0430\u043A\u0436\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438, \u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0435\u043C\u044B\u0435 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0439 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, .gitignore), \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.excludedIgnored": "\u0418\u0441\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438, \u0430 \u0442\u0430\u043A\u0436\u0435 \u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0435\u043C\u044B\u0435 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0439 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, .gitignore), \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.all": "\u0421\u043A\u0440\u044B\u0442\u044B\u0435 \u0437\u0430\u043F\u0438\u0441\u0438, \u0438\u0441\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438, \u0430 \u0442\u0430\u043A\u0436\u0435 \u0438\u0433\u043D\u043E\u0440\u0438\u0440\u0443\u0435\u043C\u044B\u0435 \u0444\u0430\u0439\u043B\u0430\u043C\u0438 \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0439 (\u043D\u0430\u043F\u0440\u0438\u043C\u0435\u0440, .gitignore), \u043D\u0435 \u043F\u043E\u043A\u0430\u0437\u044B\u0432\u0430\u044E\u0442\u0441\u044F.",
  "search.emptyHint.label": "\u041F\u043E\u0447\u0435\u043C\u0443 \u043D\u0435\u0442 \u0441\u043E\u0432\u043F\u0430\u0434\u0435\u043D\u0438\u0439",
  "search.truncated": "\u041F\u043E\u043A\u0430\u0437\u0430\u043D\u044B \u0442\u043E\u043B\u044C\u043A\u043E \u043F\u0435\u0440\u0432\u044B\u0435 {count} \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u043E\u0432. \u0423\u0442\u043E\u0447\u043D\u0438\u0442\u0435 \u0437\u0430\u043F\u0440\u043E\u0441, \u0447\u0442\u043E\u0431\u044B \u0443\u0432\u0438\u0434\u0435\u0442\u044C \u043E\u0441\u0442\u0430\u043B\u044C\u043D\u044B\u0435.",
  "search.incomplete": "\u041F\u043E\u0438\u0441\u043A \u043F\u0440\u0435\u0432\u044B\u0441\u0438\u043B \u043B\u0438\u043C\u0438\u0442 \u0444\u0430\u0439\u043B\u043E\u0432 \u0438\u043B\u0438 \u0447\u0430\u0441\u0442\u044C \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u043E\u0432 \u043D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u044C, \u043F\u043E\u044D\u0442\u043E\u043C\u0443 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043C\u043E\u0433\u0443\u0442 \u0431\u044B\u0442\u044C \u043D\u0435\u043F\u043E\u043B\u043D\u044B\u043C\u0438.",
  "search.failed": "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0432\u044B\u043F\u043E\u043B\u043D\u0438\u0442\u044C \u043F\u043E\u0438\u0441\u043A: {message}",
  "search.retry": "\u041F\u043E\u0432\u0442\u043E\u0440\u0438\u0442\u044C",
  "settings.title": "\u0418\u0441\u043A\u043B\u044E\u0447\u0451\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0438",
  "settings.description": "\u0412\u043B\u0438\u044F\u0435\u0442 \u0442\u043E\u043B\u044C\u043A\u043E \u043D\u0430 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u044B \u043F\u043E\u0438\u0441\u043A\u0430, \u043D\u0435 \u043D\u0430 \u0434\u0435\u0440\u0435\u0432\u043E \u0444\u0430\u0439\u043B\u043E\u0432.",
  "settings.respectGitignore": "\u0423\u0447\u0438\u0442\u044B\u0432\u0430\u0442\u044C \u0444\u0430\u0439\u043B\u044B \u0438\u0441\u043A\u043B\u044E\u0447\u0435\u043D\u0438\u0439 (.gitignore \u0438 \u0434\u0440.)",
  "settings.add": "\u0414\u043E\u0431\u0430\u0432\u0438\u0442\u044C \u0444\u0430\u0439\u043B \u0438\u043B\u0438 \u043A\u0430\u0442\u0430\u043B\u043E\u0433",
  "settings.close": "\u0417\u0430\u043A\u0440\u044B\u0442\u044C",
  "settings.restore": "\u0412\u043E\u0441\u0441\u0442\u0430\u043D\u043E\u0432\u0438\u0442\u044C \u0441\u043F\u0438\u0441\u043E\u043A \u043F\u043E \u0443\u043C\u043E\u043B\u0447\u0430\u043D\u0438\u044E",
  "settings.remove": "\u0423\u0434\u0430\u043B\u0438\u0442\u044C {path}",
  "settings.toggle": "\u0418\u0441\u043A\u043B\u044E\u0447\u0438\u0442\u044C {path}",
  "settings.invalid.empty": "\u0412\u0432\u0435\u0434\u0438\u0442\u0435 \u0438\u043C\u044F \u0438\u043B\u0438 \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u044B\u0439 \u043F\u0443\u0442\u044C.",
  "settings.invalid.nul": "\u041F\u0443\u0442\u044C \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0441\u0438\u043C\u0432\u043E\u043B NUL.",
  "settings.invalid.absolute": "\u0423\u043A\u0430\u0436\u0438\u0442\u0435 \u043F\u0443\u0442\u044C \u043E\u0442\u043D\u043E\u0441\u0438\u0442\u0435\u043B\u044C\u043D\u043E \u0440\u0430\u0431\u043E\u0447\u0435\u0439 \u043E\u0431\u043B\u0430\u0441\u0442\u0438.",
  "settings.invalid.parent": "\u041F\u0443\u0442\u044C \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u0441\u0435\u0433\u043C\u0435\u043D\u0442\u044B \xAB.\xBB \u0438\u043B\u0438 \xAB..\xBB.",
  "settings.invalid.glob": "\u041F\u0443\u0442\u044C \u043D\u0435 \u043C\u043E\u0436\u0435\u0442 \u0441\u043E\u0434\u0435\u0440\u0436\u0430\u0442\u044C \u043F\u043E\u0434\u0441\u0442\u0430\u043D\u043E\u0432\u043E\u0447\u043D\u044B\u0435 \u0437\u043D\u0430\u043A\u0438 * ? [ ] { } !."
};
var pt = {
  "shortcut.noSession": "Selecione uma sess\xE3o primeiro",
  "type.label": "Arquivos",
  "guide.title": "Arquivos do espa\xE7o de trabalho",
  "guide.description": "Procure arquivos no espa\xE7o de trabalho desta sess\xE3o",
  loading: "Lendo\u2026",
  empty: "Diret\xF3rio vazio",
  emptyHidden: "Entradas ocultas n\xE3o s\xE3o mostradas",
  truncated: "Muitas entradas, mostrando apenas algumas delas.",
  noWorkspace: "Esta sess\xE3o n\xE3o possui diret\xF3rio de espa\xE7o de trabalho.",
  reload: "Recarregar",
  autoRefresh: "Atualiza\xE7\xE3o autom\xE1tica",
  "autoRefresh.enable": "Ativar atualiza\xE7\xE3o autom\xE1tica",
  "autoRefresh.disable": "Desativar atualiza\xE7\xE3o autom\xE1tica",
  "entry.other": "N\xE3o \xE9 um arquivo ou diret\xF3rio, portanto n\xE3o pode ser aberto.",
  "entry.noViewer": "Nenhum visualizador pode abrir este arquivo.",
  "navigator.show": "Mostrar \xE1rvore de arquivos",
  "navigator.hide": "Ocultar \xE1rvore de arquivos",
  "navigator.resize": "Redimensionar \xE1rvore de arquivos",
  "error.notFound": "Esse diret\xF3rio desapareceu. Pode ter sido movido ou exclu\xEDdo.",
  "error.outsideWorkspace": "Esse diret\xF3rio est\xE1 fora da \xE1rea de trabalho, portanto a barra lateral n\xE3o o ler\xE1.",
  "error.notDirectory": "Isso n\xE3o \xE9 um diret\xF3rio.",
  "error.unavailable": "Falha na leitura: {message}",
  "search.placeholder": "Pesquisar arquivos",
  "search.settings": "Configura\xE7\xF5es de pesquisa",
  "search.clear": "Limpar pesquisa",
  "search.showHidden": "Mostrar entradas ocultas",
  "search.results": "Resultados: {count}",
  "search.contentResults": "{count} resultados \xB7 {matches} correspond\xEAncias",
  "search.toggleMatches": "Mostrar ou ocultar linhas correspondentes",
  "find.open": "Pesquisar no arquivo",
  "find.placeholder": "Pesquisar no arquivo",
  "find.previous": "Correspond\xEAncia anterior",
  "find.next": "Pr\xF3xima correspond\xEAncia",
  "find.close": "Fechar pesquisa",
  "find.caseSensitive": "Diferenciar mai\xFAsculas",
  "find.noResults": "Nenhuma correspond\xEAncia",
  "find.unsupported": "A pesquisa n\xE3o est\xE1 dispon\xEDvel nesta visualiza\xE7\xE3o",
  "search.empty": "Nenhuma correspond\xEAncia",
  "search.emptyHint.hidden": "Entradas ocultas n\xE3o s\xE3o mostradas.",
  "search.emptyHint.excluded": "Arquivos e diret\xF3rios exclu\xEDdos n\xE3o s\xE3o mostrados.",
  "search.emptyHint.both": "Entradas ocultas e arquivos e diret\xF3rios exclu\xEDdos n\xE3o s\xE3o mostrados.",
  "search.emptyHint.ignored": "Arquivos e diret\xF3rios ignorados por arquivos de exclus\xE3o como .gitignore n\xE3o s\xE3o mostrados.",
  "search.emptyHint.hiddenIgnored": "Entradas ocultas e arquivos e diret\xF3rios ignorados por arquivos de exclus\xE3o como .gitignore n\xE3o s\xE3o mostrados.",
  "search.emptyHint.excludedIgnored": "Arquivos e diret\xF3rios exclu\xEDdos ou ignorados por arquivos de exclus\xE3o como .gitignore n\xE3o s\xE3o mostrados.",
  "search.emptyHint.all": "Entradas ocultas, arquivos e diret\xF3rios exclu\xEDdos e os ignorados por arquivos de exclus\xE3o como .gitignore n\xE3o s\xE3o mostrados.",
  "search.emptyHint.label": "Por que n\xE3o h\xE1 correspond\xEAncias",
  "search.truncated": "Mostrando apenas os primeiros {count} resultados. Refine a pesquisa para ver o restante.",
  "search.incomplete": "A pesquisa ultrapassou seu limite de arquivos ou alguns diret\xF3rios n\xE3o puderam ser lidos, ent\xE3o os resultados podem estar incompletos.",
  "search.failed": "Falha na pesquisa: {message}",
  "search.retry": "Tentar novamente",
  "settings.title": "Arquivos e diret\xF3rios exclu\xEDdos",
  "settings.description": "Afeta apenas os resultados da pesquisa, n\xE3o a \xE1rvore de arquivos.",
  "settings.respectGitignore": "Respeitar arquivos de exclus\xE3o (.gitignore etc.)",
  "settings.add": "Adicionar arquivo ou diret\xF3rio",
  "settings.close": "Fechar",
  "settings.restore": "Restaurar a lista padr\xE3o",
  "settings.remove": "Remover {path}",
  "settings.toggle": "Excluir {path}",
  "settings.invalid.empty": "Digite um nome ou um caminho relativo.",
  "settings.invalid.nul": "O caminho n\xE3o pode conter o caractere NUL.",
  "settings.invalid.absolute": "Use um caminho relativo ao espa\xE7o de trabalho.",
  "settings.invalid.parent": "O caminho n\xE3o pode conter segmentos \u201C.\u201D ou \u201C..\u201D.",
  "settings.invalid.glob": "O caminho n\xE3o pode conter curingas * ? [ ] { } !."
};

// src/client/NavigatorToggle.tsx
var import_react6 = require("react");
var import_dsh_client_ui_primitives8 = require("@deepseek-ai/dsh-client-ui-primitives");
var import_jsx_runtime8 = require("react/jsx-runtime");
function NavigatorToggle({ useTabInfo, sessionId, useSessions, useStore, actions, toggleDrawn, t }) {
  const { panel } = useTabInfo();
  const cwd = useSessions((sessions) => sessions.byId[sessionId]?.cwd);
  const open = useStore((store) => store.byPane[panel.id]?.open) === true;
  const toggleRef = (0, import_react6.useCallback)((button) => {
    toggleDrawn(panel.id, button);
  }, [toggleDrawn, panel.id]);
  if (cwd === void 0) return null;
  const label = t(open ? "navigator.hide" : "navigator.show");
  return /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives8.Tooltip, { label, side: "bottom", delayMs: 500, children: /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(
    "button",
    {
      ref: toggleRef,
      type: "button",
      className: FilesBody_default.tool,
      "aria-label": label,
      "aria-expanded": open,
      "data-files-navigator-toggle": true,
      onClick: () => {
        actions.shown(panel.id, !open);
      },
      children: open ? /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives8.IconFolderOpenRegular, {}) : /* @__PURE__ */ (0, import_jsx_runtime8.jsx)(import_dsh_client_ui_primitives8.IconFolderCloseRegular, {})
    }
  ) });
}

// src/client/search-preferences.ts
var SEARCH_PREFERENCES_KEY = "dsh.sidebar-files.workspace-search.v1";
function workspaceKey(cwd) {
  const trimmed = cwd.replace(/[/\\]+$/, "");
  if (trimmed === "") return cwd.slice(0, 1);
  if (/^[A-Za-z]:$/.test(trimmed) && cwd.length > trimmed.length) return cwd.slice(0, 3);
  return trimmed;
}
function storedEntry(stored, key) {
  if (typeof stored !== "object" || stored === null || Array.isArray(stored) || !Object.hasOwn(stored, key)) return void 0;
  return Object.getOwnPropertyDescriptor(stored, key)?.value;
}
function createSearchPreferenceBook(store) {
  const sources = /* @__PURE__ */ new Map();
  const source = (cwd) => {
    const key = workspaceKey(cwd);
    const known = sources.get(key);
    if (known !== void 0) return known;
    let seen;
    const created = {
      getSnapshot: () => {
        const raw = storedEntry(store.getSnapshot(), key);
        if (seen === void 0 || seen.raw !== raw) {
          seen = { raw, preferences: raw === void 0 ? defaultSearchPreferences() : readSearchPreferences(raw) };
        }
        return seen.preferences;
      },
      subscribe: (listener) => store.subscribe(listener)
    };
    sources.set(key, created);
    return created;
  };
  return {
    source,
    update(cwd, patch) {
      const preferences = { ...source(cwd).getSnapshot(), ...patch };
      const key = workspaceKey(cwd);
      const stored = store.getSnapshot();
      const entries = typeof stored === "object" && stored !== null && !Array.isArray(stored) ? Object.entries(stored).filter(([name]) => name !== key) : [];
      const changed = changedSearchPreferences(preferences);
      if (changed !== void 0) entries.push([key, changed]);
      store.set(Object.fromEntries(entries));
    }
  };
}

// src/client/index.ts
var NS = "sidebarFiles";
var inject = ["slots", "locale", "sidebarRightTabs", "sidebarRight", "remote", "remote.workspaceFiles"];
function apply(ctx) {
  const t = ctx.locale.bind(NS);
  const handle = createFilesStore();
  const preferences = createSearchPreferenceBook((0, import_dsh_client_store3.createSnapshotStore)({}, { persist: { name: SEARCH_PREFERENCES_KEY } }));
  const face = filesFace(createList(ctx.remote), createWatch(ctx.remote), canOpenOf(ctx.sidebarRightTabs), (sessionId, tabId) => {
    const source = ctx.sidebarRight.tabDomain.occurrence(sessionId, { id: tabId }).navigation;
    return {
      getSnapshot: () => source.getSnapshot(),
      subscribe: (listener) => ctx.effect(() => {
        let active = true;
        const unsubscribe = source.subscribe(() => {
          queueMicrotask(() => {
            if (active) listener();
          });
        });
        return () => {
          active = false;
          unsubscribe();
        };
      }, "ui-sidebar-files: tab navigation")
    };
  }, createSearch(ctx.remote), preferences);
  const faces = /* @__PURE__ */ new WeakMap();
  const beside = /* @__PURE__ */ new Map();
  const place = (sessionId) => (tabId, bound) => {
    const tabs = beside.get(sessionId) ?? /* @__PURE__ */ new Map();
    beside.set(sessionId, tabs);
    const held = tabs.get(tabId);
    const entry = held?.face === bound ? held : { face: bound, placed: 0 };
    entry.placed += 1;
    tabs.set(tabId, entry);
    let placed = true;
    return () => {
      if (!placed) return;
      placed = false;
      entry.placed -= 1;
      if (entry.placed > 0 || tabs.get(tabId) !== entry) return;
      tabs.delete(tabId);
      if (tabs.size === 0) beside.delete(sessionId);
    };
  };
  const store = {
    ...handle,
    create: (scopeKey) => {
      const instance = handle.create(scopeKey);
      if (scopeKey === void 0) return instance;
      const sessionId = scopeKey;
      faces.set(instance.actions, face(sessionId, instance, place(sessionId)));
      return instance;
    }
  };
  const injectFace = (sessionId, actions) => {
    const bound = faces.get(actions);
    if (bound === void 0) throw new Error(`ui-sidebar-files: Session "${sessionId}" has no files store instance`);
    return bound;
  };
  ctx.inject(["shortcuts"], (ctx2) => {
    ctx2.effect(() => ctx2.shortcuts.register({
      id: "workspace.files",
      label: () => t("guide.title"),
      aliases: ["workspace files", "files"],
      defaults: {
        "desktop:macos": { code: "KeyP", modifiers: ["primary"] },
        "desktop:windows": { code: "KeyP", modifiers: ["primary"] },
        "desktop:linux": { code: "KeyP", modifiers: ["primary"] },
        "web:macos": { code: "KeyP", modifiers: ["primary", "alt"] },
        "web:windows": { code: "KeyP", modifiers: ["primary", "alt"] }
      },
      // Each tab plugin owns its command's availability, localized refusal, and tab kind.
      /* jscpd:ignore-start */
      regions: ["page", "editable", "terminal"],
      modals: [],
      resolve: ({ target: element }) => {
        const target = ctx2.sidebarRight.commandTarget(element);
        if (target === void 0) return { status: "blocked", reason: t("shortcut.noSession") };
        return { status: "handled", run: () => {
          const placed = target.tabId === void 0 ? void 0 : beside.get(target.sessionId)?.get(target.tabId);
          if (target.host === "dock" && placed !== void 0) {
            if (!ctx2.sidebarRight.isExpanded()) ctx2.sidebarRight.toggleExpanded();
            placed.face.focus(target.paneId);
            return;
          }
          ctx2.sidebarRight.openTabFromTarget(FILES_KIND, target);
        } };
      }
    }), "ui-sidebar-files: shortcut");
  });
  ctx.effect(() => ctx.sidebarRightTabs.register(filesDefinition(t)), "ui-sidebar-files: files type");
  ctx.effect(() => ctx.locale.register(NS, { zh, en, ja, es, fr, de, ru, pt }), "ui-sidebar-files: dictionaries");
  ctx.effect(() => ctx.slots.registerFactory({
    name: "sidebar.files.tree",
    scope: "root",
    locale: NS,
    slots: { accessory: { scope: "root" } }
  }, FileTree), "ui-sidebar-files: tree factory");
  ctx.effect(() => ctx.slots.registerFactory({
    name: "sidebar.files.navigator",
    scope: "session",
    locale: NS,
    store,
    inject: injectFace
  }, FileNavigator), "ui-sidebar-files: navigator factory");
  ctx.effect(() => ctx.slots.registerFactory({
    name: "sidebar.files.navigator.toggle",
    scope: "session",
    locale: NS,
    store,
    inject: injectFace
  }, NavigatorToggle), "ui-sidebar-files: navigator toggle factory");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab", () => ctx.slots.register(
    {
      name: "sidebar.right.pane.tab",
      key: FILES_ID,
      locale: NS,
      store,
      inject: injectFace,
      children: { "sidebar.right.tab.files.actions": { kind: "list", scope: "session" } }
    },
    FilesBody
  )), "ui-sidebar-files: files tab body");
  ctx.effect(() => ctx.slots.inject("sidebar.right.pane.tab.title", () => ctx.slots.register(
    { name: "sidebar.right.pane.tab.title", key: FILES_ID },
    FilesTitle
  )), "ui-sidebar-files: files tab title");
  ctx.effect(() => ctx.slots.inject("sidebar.right.tab.document.actions", () => ctx.slots.register({
    name: "sidebar.right.tab.document.actions",
    id: "dsh-files-content-search.find",
    locale: NS
  }, FindInFileAction)), "dsh-files-content-search: find in file action");
}

    return module.exports;
  }
});
