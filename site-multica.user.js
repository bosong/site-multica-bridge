// ==UserScript==
// @name         Site 接入 Multica
// @namespace    local.site.multica
// @version      3.1.7
// @description  多站点信息捕获与 Multica 智能体任务桥接
// @updateURL    https://raw.githubusercontent.com/bosong/site-multica-bridge/main/site-multica.user.js
// @downloadURL  https://raw.githubusercontent.com/bosong/site-multica-bridge/main/site-multica.user.js
// @match        https://*/*
// @run-at       document-start
// @fastlane-network
// @fastlane-storage
// @noframes
// @grant        unsafeWindow
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_registerMenuCommand
// @grant        GM_unregisterMenuCommand
// @grant        GM_setValue
// @connect      api.multica.ai
// @connect      static.multica.ai
// @connect      img.bugdone.cn
// @connect      localhost
// @connect      127.0.0.1
// @connect      *
// ==/UserScript==
// ## Marked
//
// Copyright (c) 2018+, MarkedJS (https://github.com/markedjs/)
// Copyright (c) 2011-2018, Christopher Jeffrey (https://github.com/chjj/)
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
//
// ## Markdown
//
// Copyright © 2004, John Gruber
// http://daringfireball.net/
// All rights reserved.
//
// Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:
//
// * Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.
// * Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.
// * Neither the name “Markdown” nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.
//
// This software is provided by the copyright holders and contributors “as is” and any express or implied warranties, including, but not limited to, the implied warranties of merchantability and fitness for a particular purpose are disclaimed. In no event shall the copyright owner or contributors be liable for any direct, indirect, incidental, special, exemplary, or consequential damages (including, but not limited to, procurement of substitute goods or services; loss of use, data, or profits; or business interruption) however caused and on any theory of liability, whether in contract, strict liability, or tort (including negligence or otherwise) arising in any way out of the use of this software, even if advised of the possibility of such damage.

(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/config/constants.js
  var UI_DELAY_MS = 300;
  var VERSION = 1;
  var UUID = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
  var BUGID = /^[a-f\d]{32}$/i;
  var PROFILE_PATH = /^\$(?:\.[A-Za-z_][A-Za-z\d_]*)*$/;
  var DEFAULT_SHORTCUT = "Ctrl+Shift+M";

  // src/sites/builtins.js
  var BUGDONE_PROFILE = {
    schemaVersion: 2,
    id: "bugdone",
    version: 2,
    enabled: true,
    metadata: { name: "BugDone" },
    adapter: "bugdone",
    defaultLabel: { mode: "inherit" },
    presentation: { recordLabel: "选择问题", hideSelectors: ["#openIntelligentTracking"], drawerSelectors: ["#asideProblem"] },
    links: { shareTemplate: "https://www.bugdone.cn/cn/bugPreview/{{scopeId}}/{{recordId}}" },
    allowedOrigins: ["https://www.bugdone.cn", "https://bugdone.cn"],
    pages: [
      { kind: "list", path: "/cn/bugManagement_*" },
      { kind: "list", path: "/cn/bugManagement/:view/:projectId/:productId" },
      { kind: "detail", path: "/cn/bugPreview/:projectId/:bugId" }
    ],
    captures: [{
      id: "bug-api",
      method: "POST",
      origin: "https://www.bugdone.cn",
      path: "/Service/BugDone/BugAPI.ashx",
      maxResponseBytes: 4e6,
      success: { path: "$.Result", equals: 1 },
      variants: [
        { kind: "list", path: "$.ReturnObj.ItemList", type: "array" },
        { kind: "detail", path: "$.ReturnObj", type: "object" }
      ]
    }],
    record: {
      scopeId: "$.ProjectId",
      recordId: "$.BugId",
      title: "$.BugTitle",
      number: "$.BugCode",
      descriptionHtml: "$.Description",
      fields: {
        projectName: "$.ProjectName",
        productName: "$.ProductName",
        moduleName: "$.ModuleName",
        priority: "$.StrPriority",
        state: "$.StrBugStatus",
        environment: "$.Environment"
      }
    },
    draft: {
      titleTemplate: "[BugDone] #{{number}} {{title}} [BugDone:{{recordId}}]",
      descriptionTemplate: "[BugDone:{{recordId}}]\n\n来源：{{sourceUrl}}\n只读分享：{{shareUrl}}\nBug ID：{{recordId}}\n编号：{{number}}\n项目：{{projectName}}\n产品：{{productName}}\n模块：{{moduleName}}\n优先级：{{priority}}\nBugDone 状态：{{state}}\n环境：{{environment}}\n\n任务要求：\n{{title}}\n\n详细描述：\n{{description}}\n\n截图与附件：\n{{attachmentLinks}}\n\n请分析问题并修复，在交付时说明根因、修改和验证结果；遇到信息不足时先在任务中说明。"
    },
    dedup: { keyTemplate: "bugdone:{{scopeId}}:{{recordId}}" },
    attachments: [{
      id: "screenshots",
      kind: "image-url",
      path: "$.BugAccessoryList",
      items: { url: "$.FullFileUrl", name: "$.FileName", extension: "$.ext", filter: { path: "$.ActiveFlg", notEquals: false } },
      filenameTemplate: "bug-{{recordId}}.png",
      allowedOrigins: ["https://img.bugdone.cn"],
      transform: { preset: "image", maxDimension: 2200, quality: 0.9 }
    }],
    postActions: [{ adapter: "bugdone.start-processing", enabled: true }]
  };
  var UMENG_PROFILE = {
    schemaVersion: 2,
    id: "umeng-apm-crash",
    version: 2,
    enabled: false,
    metadata: { name: "友盟 APM" },
    adapter: "umeng",
    defaultLabel: { mode: "inherit" },
    presentation: { recordLabel: "选择崩溃记录", drawerPaddingSelectors: ["#root"] },
    processors: { stack: { maxStacks: 2, maxLines: 40, maxChars: 4e3 } },
    allowedOrigins: ["https://apm.umeng.com"],
    pages: [
      { kind: "list", path: "/platform/:appId/error_analysis/crash" },
      { kind: "detail", path: "/platform/:appId/error_analysis/crash/detail/:errorId" }
    ],
    captures: [
      {
        id: "umeng-error-list",
        method: "POST",
        origin: "https://apm.umeng.com",
        path: "/hsf/analysis/errorList",
        maxResponseBytes: 4e6,
        requestKeys: ["dataSourceId"],
        success: { path: "$.code", equals: 200 },
        variants: [{ kind: "list", path: "$.data.list", type: "array" }]
      },
      {
        id: "umeng-error-detail",
        method: "POST",
        origin: "https://apm.umeng.com",
        path: "/hsf/analysis/errorDetail",
        maxResponseBytes: 4e6,
        requestKeys: ["dataSourceId", "errorId"],
        success: { path: "$.code", equals: 200 },
        variants: [{ kind: "detail", path: "$.data", type: "object" }]
      },
      {
        id: "umeng-log-list",
        method: "POST",
        origin: "https://apm.umeng.com",
        path: "/hsf/analysis/errorlogList",
        maxResponseBytes: 4e6,
        requestKeys: ["dataSourceId", "errorId"],
        success: { path: "$.code", equals: 200 },
        variants: [{ kind: "list", path: "$.data.list", type: "array" }]
      },
      {
        id: "umeng-log-detail",
        method: "POST",
        origin: "https://apm.umeng.com",
        path: "/hsf/analysis/errorlogDetail",
        maxResponseBytes: 4e6,
        requestKeys: ["dataSourceId", "errorId", "logId"],
        success: { path: "$.code", equals: 200 },
        variants: [{ kind: "detail", path: "$.data", type: "object" }]
      },
      {
        id: "umeng-error-stack",
        method: "POST",
        origin: "https://apm.umeng.com",
        path: "/hsf/analysis/errorStack",
        maxResponseBytes: 4e6,
        requestKeys: ["key"],
        success: { path: "$.code", equals: 200 },
        variants: [{ kind: "detail", path: "$.data", type: "object" }]
      }
    ],
    record: { scopeId: "$.__scopeId", recordId: "$.id", title: "$.summary", number: "$.id" },
    draft: { titleTemplate: "[友盟崩溃] #{{recordId}} {{title}}" },
    dedup: { keyTemplate: "umeng-apm-crash:{{scopeId}}:{{recordId}}" },
    attachments: [],
    postActions: []
  };
  var GITHUB_PROFILE = {
    schemaVersion: 2,
    id: "github-issues",
    version: 2,
    enabled: true,
    metadata: { name: "GitHub Issues" },
    defaultLabel: { mode: "inherit" },
    presentation: { recordLabel: "选择 Issue" },
    identity: {
      scopeTemplate: "{{owner}}/{{repo}}",
      recordParam: "number",
      recordFormat: "positive-integer",
      sourceTemplate: "https://github.com/{{owner}}/{{repo}}/issues/{{recordId}}"
    },
    allowedOrigins: ["https://github.com"],
    pages: [
      { kind: "list", path: "/:owner/:repo/issues" },
      { kind: "detail", path: "/:owner/:repo/issues/:number" }
    ],
    captures: [
      {
        id: "github-issue-list",
        method: "GET",
        origin: "https://github.com",
        path: "/:owner/:repo/issues",
        maxResponseBytes: 4e6,
        requestOnPage: true,
        variants: [{ kind: "list", path: "$.payload.issuesIndexContentRoute.results", type: "array", itemPath: "$.issue" }]
      },
      {
        id: "github-issue-detail",
        method: "GET",
        origin: "https://github.com",
        path: "/:owner/:repo/issues/:number",
        maxResponseBytes: 4e6,
        requestOnPage: true,
        variants: [{ kind: "detail", path: "$.payload.issueViewerRoute.data.repository.issue", type: "object" }]
      }
    ],
    record: {
      scopeId: ["$.repoNameWithOwner", "$.repository.nameWithOwner"],
      recordId: "$.number",
      title: "$.title",
      number: "$.number",
      descriptionText: "$.body",
      sourceUrl: ["$.permalink", "$.url"]
    },
    draft: { titleTemplate: "[GitHub Issues] #{{number}} {{title}}" },
    dedup: { keyTemplate: "github-issues:{{scopeId}}:{{recordId}}" },
    attachments: [],
    postActions: []
  };
  BUGDONE_PROFILE.captures.push({ ...BUGDONE_PROFILE.captures[0], id: "bug-api-alias", origin: "https://bugdone.cn" });
  var BUILTIN_PROFILES = [GITHUB_PROFILE, BUGDONE_PROFILE, UMENG_PROFILE];
  var PROFILE_TEMPLATE = {
    schemaVersion: 2,
    metadata: { name: "示例问题站点" },
    defaultLabel: { mode: "inherit" },
    id: "example-issues",
    version: 1,
    enabled: false,
    allowedOrigins: ["https://issues.example.test"],
    pages: [{ kind: "list", path: "/issues" }, { kind: "detail", path: "/issues/:id" }],
    captures: [{
      id: "issues",
      method: "POST",
      origin: "https://issues.example.test",
      path: "/api/issues",
      maxResponseBytes: 1e6,
      success: { path: "$.ok", equals: true },
      variants: [
        { kind: "list", path: "$.data.items", type: "array" },
        { kind: "detail", path: "$.data.issue", type: "object" }
      ]
    }],
    record: { scopeId: "$.projectId", recordId: "$.id", title: "$.title", number: "$.number", descriptionHtml: "$.description" },
    draft: { titleTemplate: "[Example] #{{number}} {{title}}" },
    dedup: { keyTemplate: "example-issues:{{scopeId}}:{{recordId}}" },
    attachments: [
      {
        id: "stack",
        kind: "text",
        path: "$.stack",
        filenameTemplate: "issue-{{recordId}}-stack.txt",
        maxChars: 2e5
      },
      {
        id: "screen",
        kind: "image-url",
        path: "$.screenshot",
        filenameTemplate: "issue-{{recordId}}.png"
      }
    ],
    postActions: []
  };
  var PAGE_TEXT_TEMPLATE = {
    schemaVersion: 2,
    id: "example-text-page",
    version: 1,
    enabled: false,
    captureMode: "text",
    metadata: { name: "文本捕获示例" },
    allowedOrigins: ["https://docs.example.test"],
    pages: [{ kind: "manual", path: "/**" }],
    draft: { titleTemplate: "{{pageTitle}}", descriptionTemplate: "来源：{{pageUrl}}\n\n选取内容：\n{{selectedText}}" }
  };
  var PAGE_BLANK_TEMPLATE = {
    ...PAGE_TEXT_TEMPLATE,
    id: "example-blank-page",
    captureMode: "blank",
    metadata: { name: "空白填写示例" },
    draft: { titleTemplate: "", descriptionTemplate: "" }
  };

  // src/multica/config.js
  function validateConfig(c) {
    const u = new URL(c.api);
    if (u.username || u.password || u.search || u.hash || u.pathname !== "/") throw Error("API 地址请填写服务根地址，例如 https://api.multica.ai");
    const loopback = ["localhost", "127.0.0.1"].includes(u.hostname);
    if (u.protocol !== "https:" && !(u.protocol === "http:" && loopback)) throw Error("远程 API 必须使用 HTTPS");
    if (!c.token?.trim() || !UUID.test(c.workspace)) throw Error("请填写 Token 和工作区完整 UUID");
    if (c.project && !UUID.test(c.project)) throw Error("Multica 项目 ID 必须是完整 UUID");
    return { ...c, api: u.origin, token: c.token.trim() };
  }
  __name(validateConfig, "validateConfig");
  function validateConnection(c) {
    const u = new URL(c.api);
    if (u.username || u.password || u.search || u.hash || u.pathname !== "/") throw Error("API 地址请填写服务根地址");
    if (u.protocol !== "https:" && !(u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname))) throw Error("远程 API 必须使用 HTTPS");
    if (!c.token?.trim()) throw Error("请填写访问令牌");
    return { ...c, api: u.origin, token: c.token.trim() };
  }
  __name(validateConnection, "validateConnection");
  function validateStoredConfig(c) {
    const api2 = c.api?.trim() ? validateConnection({ ...c, token: "validate-root-only" }).api : "";
    if (c.workspace && !UUID.test(c.workspace)) throw Error("工作区 ID 必须是完整 UUID，或留空");
    if (c.project && !UUID.test(c.project)) throw Error("项目 ID 必须是完整 UUID，或留空");
    return { ...c, api: api2, token: String(c.token || "").trim() };
  }
  __name(validateStoredConfig, "validateStoredConfig");
  function agentCacheKey(c) {
    return `agents:${VERSION}:${c.api}:${c.workspace}`;
  }
  __name(agentCacheKey, "agentCacheKey");
  function agentChoices(c, list) {
    const agents = [], seen = /* @__PURE__ */ new Set();
    for (const item of Array.isArray(list) ? list : []) {
      if (!item || typeof item.id !== "string" || !item.id || item.is_archived === true || seen.has(item.id)) continue;
      seen.add(item.id);
      agents.push({
        id: item.id,
        name: typeof item.name === "string" && item.name ? item.name : item.id,
        ...typeof item.avatar_url === "string" && item.avatar_url ? { avatar_url: item.avatar_url } : {}
      });
    }
    for (const id2 of [c.agent, c.defaultAgent]) {
      if (typeof id2 === "string" && id2 && !seen.has(id2)) {
        seen.add(id2);
        agents.push({ id: id2, name: `已保存的智能体 · ${id2}` });
      }
    }
    return { agents, selectedAgent: c.agent || c.defaultAgent || "", selectedDefault: c.defaultAgent || "" };
  }
  __name(agentChoices, "agentChoices");
  function listItems(data, key) {
    if (Array.isArray(data)) return data;
    for (const value of [data?.[key], data?.items, data?.data]) if (Array.isArray(value)) return value;
    throw Error(`读取 ${key} 列表失败：响应结构不受支持`);
  }
  __name(listItems, "listItems");
  function connectionCacheTag(api2, token) {
    let hash = 2166136261;
    for (const char of `${api2}
${token}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16);
  }
  __name(connectionCacheTag, "connectionCacheTag");
  function needsCatalogRefresh(c, savedTag, workspaces, catalog) {
    return !c.api || !c.token || !c.workspace || savedTag !== connectionCacheTag(c.api, c.token) || !Array.isArray(workspaces) || !workspaces.some((item) => item.id === c.workspace) || !catalog || !["projects", "agents", "labels"].every((key) => Array.isArray(catalog[key]));
  }
  __name(needsCatalogRefresh, "needsCatalogRefresh");
  function connectionBadge(c, phase) {
    if (!c.api || c.api === "__add__" || !c.token?.trim()) return { text: "未配置", color: "#94a3b8" };
    if (phase === "connecting") return { text: "连接中", color: "#3b82f6" };
    if (phase === "connected") return { text: "已连接", color: "#22c55e" };
    if (phase === "error") return { text: "连接失败", color: "#ef4444" };
    return { text: "待连接", color: "#eab308" };
  }
  __name(connectionBadge, "connectionBadge");
  async function verifyConnection(api2) {
    const response = await api2("GET", "/api/me");
    if (response.status !== 200) throw Error(`连接验证失败（HTTP ${response.status}），请检查地址和令牌`);
  }
  __name(verifyConnection, "verifyConnection");
  async function refreshAgentAvatars(catalog, api2, now = Date.now()) {
    const age = now - catalog?.avatarsCheckedAt;
    if (!catalog?.agents?.length || age >= 0 && age < 6e4) return catalog;
    const { status, data } = await api2("GET", "/api/agents");
    if (status !== 200) return catalog;
    const images = /* @__PURE__ */ new Map();
    for (const row of listItems(data, "agents")) {
      if (row?.id && (row.avatar_url === null || typeof row.avatar_url === "string")) {
        images.set(row.id, row.avatar_url);
      }
    }
    if (!images.size) return catalog;
    const agents = catalog.agents.map((agent) => {
      if (!images.has(agent?.id)) return agent;
      const next = { ...agent };
      const image = images.get(agent.id);
      if (image) next.avatar_url = image;
      else delete next.avatar_url;
      return next;
    });
    return { ...catalog, agents, avatarsCheckedAt: now };
  }
  __name(refreshAgentAvatars, "refreshAgentAvatars");

  // src/capture/profiles.js
  function profileValue(data, path) {
    if (Array.isArray(path)) {
      for (const option of path) {
        const value = profileValue(data, option);
        if (value !== void 0 && value !== null && value !== "") return value;
      }
      return void 0;
    }
    if (typeof path !== "string" || !PROFILE_PATH.test(path)) return void 0;
    return path === "$" ? data : path.slice(2).split(".").reduce((value, key) => value && typeof value === "object" && Object.hasOwn(value, key) ? value[key] : void 0, data);
  }
  __name(profileValue, "profileValue");
  function validRoutePattern(path) {
    return typeof path === "string" && path.startsWith("/") && path.length <= 500 && !path.includes("//") && path.split("/").slice(1).every((part) => !part || /^:[A-Za-z][A-Za-z0-9]*$/.test(part) || /^[A-Za-z0-9_.*-]+$/.test(part));
  }
  __name(validRoutePattern, "validRoutePattern");
  function validateSiteProfile(profile2) {
    if (profile2 && typeof profile2 === "object" && !Array.isArray(profile2))
      profile2 = { ...profile2, attachments: profile2.attachments ?? [], postActions: profile2.postActions ?? [] };
    const fields = /* @__PURE__ */ __name((value, allowed, context) => {
      if (!value || typeof value !== "object" || Array.isArray(value)) throw Error(`${context} 必须是对象`);
      for (const key of Object.keys(value)) if (!allowed.includes(key)) throw Error(`不支持的配置字段：${context}.${key}`);
    }, "fields");
    fields(profile2, ["schemaVersion", "id", "version", "enabled", "allowedOrigins", "pages", "captures", "record", "draft", "dedup", "attachments", "postActions", "metadata", "priority", "adapter", "identity", "links", "presentation", "defaultLabel", "processors", "captureMode"], "profile");
    if (![1, 2].includes(profile2.schemaVersion) || !/^[a-z][a-z0-9-]{1,63}$/.test(profile2.id || "") || !Number.isInteger(profile2.version) || profile2.version < 1 || typeof profile2.enabled !== "boolean") throw Error("站点配置版本或标识无效");
    if (!Array.isArray(profile2.allowedOrigins) || !profile2.allowedOrigins.length || profile2.allowedOrigins.length > 8) throw Error("允许的站点不能为空");
    for (const origin of profile2.allowedOrigins) {
      const url = new URL(origin);
      if (url.protocol !== "https:" || url.origin !== origin || url.username || url.password) throw Error("允许的站点必须是 HTTPS 根地址");
    }
    const mode = profile2.captureMode ?? "api";
    if (!["api", "text", "blank"].includes(mode)) throw Error("捕获方式无效");
    if (!Array.isArray(profile2.pages) || !profile2.pages.length || profile2.pages.length > 20) throw Error("页面规则不能为空或超过 20 条");
    for (const page of profile2.pages) {
      fields(page, ["kind", "path"], "pages");
      if (!(mode === "api" ? ["list", "detail"] : ["manual", "list", "detail"]).includes(page.kind) || !validRoutePattern(page.path)) throw Error("页面路径规则无效");
    }
    if (mode !== "api") {
      if (profile2.captures !== void 0 && (!Array.isArray(profile2.captures) || profile2.captures.length) || !Array.isArray(profile2.attachments) || profile2.attachments.length || !Array.isArray(profile2.postActions) || profile2.postActions.length || ["adapter", "identity", "record", "dedup", "links", "processors"].some((key) => profile2[key] !== void 0))
        throw Error("文本或空白配置不能包含接口、业务身份、自动附件或源站动作");
      const defaults = mode === "text" ? PAGE_TEXT_TEMPLATE.draft : PAGE_BLANK_TEMPLATE.draft;
      profile2 = { ...profile2, captures: [], draft: { ...defaults, ...profile2.draft } };
      fields(profile2.draft, ["titleTemplate", "descriptionTemplate"], "draft");
      for (const value of Object.values(profile2.draft)) {
        if (typeof value !== "string" || value.length > 1e4 || [...value.matchAll(/{{([^}]*)}}/g)].some((m2) => !["pageTitle", "pageUrl", "selectedText"].includes(m2[1])) || /[{}]/.test(value.replace(/{{(?:pageTitle|pageUrl|selectedText)}}/g, ""))) throw Error("文本模板字段或格式无效");
      }
      validateProfileExtensions(profile2, fields);
      return profile2;
    }
    if (!Array.isArray(profile2.captures) || !profile2.captures.length || profile2.captures.length > 20) throw Error("网络捕获规则不能为空或超过 20 条");
    for (const rule of profile2.captures) {
      fields(rule, ["id", "method", "origin", "path", "maxResponseBytes", "requestKeys", "success", "variants", "requestOnPage"], "captures");
      if (!/^[a-z][a-z0-9-]{1,63}$/.test(rule.id || "") || !["GET", "POST"].includes(rule.method) || !profile2.allowedOrigins.includes(rule.origin) || !validRoutePattern(rule.path) || !Number.isInteger(rule.maxResponseBytes) || rule.maxResponseBytes < 1 || rule.maxResponseBytes > 4e6) throw Error("捕获规则超出允许的站点或范围");
      if (rule.requestOnPage !== void 0 && (typeof rule.requestOnPage !== "boolean" || rule.requestOnPage && (rule.method !== "GET" || !profile2.pages.some((page) => page.path === rule.path)))) throw Error("主动请求仅支持已声明页面的 GET 接口");
      if (rule.requestKeys && (!Array.isArray(rule.requestKeys) || rule.requestKeys.length > 8 || rule.requestKeys.some((key) => !/^[A-Za-z][A-Za-z\d_]*$/.test(key)))) throw Error("请求身份字段无效");
      if (rule.success) {
        fields(rule.success, ["path", "equals"], "success");
        if (!PROFILE_PATH.test(rule.success.path || "") || !["string", "number", "boolean"].includes(typeof rule.success.equals)) throw Error("成功条件无效");
      }
      if (!Array.isArray(rule.variants) || !rule.variants.length) throw Error("响应变体不能为空");
      for (const variant of rule.variants) {
        fields(variant, ["kind", "path", "type", "itemPath"], "variants");
        if (!["list", "detail"].includes(variant.kind) || !PROFILE_PATH.test(variant.path || "") || !["array", "object"].includes(variant.type) || variant.itemPath && !PROFILE_PATH.test(variant.itemPath)) throw Error("响应变体无效");
      }
    }
    fields(profile2.record, ["scopeId", "recordId", "title", "number", "descriptionHtml", "descriptionText", "sourceUrl", "fields"], "record");
    const validPaths = /* @__PURE__ */ __name((value) => typeof value === "string" ? PROFILE_PATH.test(value) : Array.isArray(value) && value.length > 0 && value.length <= 4 && value.every((path) => typeof path === "string" && PROFILE_PATH.test(path)), "validPaths");
    for (const key of ["scopeId", "recordId", "title"]) if (!validPaths(profile2.record[key])) throw Error(`字段路径无效：${key}`);
    for (const key of ["number", "descriptionHtml", "descriptionText", "sourceUrl"]) if (profile2.record[key] && !validPaths(profile2.record[key])) throw Error(`字段路径无效：${key}`);
    if (profile2.record.fields) {
      const extra = profile2.record.fields;
      if (typeof extra !== "object" || Array.isArray(extra) || Object.keys(extra).length > 20 || Object.entries(extra).some(([name, path]) => !/^[a-z][A-Za-z0-9]{0,39}$/.test(name) || ["siteId", "scopeId", "recordId", "number", "title", "description", "sourceUrl", "shareUrl", "attachmentLinks", "constructor", "prototype"].includes(name) || !validPaths(path)))
        throw Error("扩展字段名称或路径无效，最多 20 个且不能覆盖来源身份");
    }
    fields(profile2.draft, ["titleTemplate", "descriptionTemplate"], "draft");
    fields(profile2.dedup, ["keyTemplate"], "dedup");
    if (typeof profile2.draft.titleTemplate !== "string" || typeof profile2.dedup.keyTemplate !== "string" || profile2.draft.titleTemplate.length > 500 || profile2.dedup.keyTemplate.length > 500 || !Array.isArray(profile2.attachments) || !Array.isArray(profile2.postActions)) throw Error("任务草稿或附件配置无效");
    const allowedTemplateKeys = /* @__PURE__ */ new Set(["siteId", "scopeId", "recordId", "number", "title"]);
    for (const template of [profile2.draft.titleTemplate, profile2.dedup.keyTemplate]) {
      for (const placeholder of template.matchAll(/{{([^}]*)}}/g))
        if (!allowedTemplateKeys.has(placeholder[1])) throw Error(`不支持的模板字段：${placeholder[1]}`);
    }
    if (!profile2.dedup.keyTemplate.includes("{{scopeId}}") || !profile2.dedup.keyTemplate.includes("{{recordId}}"))
      throw Error("来源键必须包含 scopeId 和 recordId");
    if (profile2.attachments.length > 8 || profile2.postActions.length > 2) throw Error("附件规则最多 8 条，动作最多 2 条");
    for (const [name, rules, key] of [["captures", profile2.captures, "id"], ["attachments", profile2.attachments, "id"], ["postActions", profile2.postActions, "adapter"]]) {
      if (new Set(rules.map((rule) => rule?.[key])).size !== rules.length) throw Error(`${name} 中的规则标识重复`);
    }
    validateProfileExtensions(profile2, fields);
    for (const rule of profile2.attachments) {
      fields(rule, ["id", "kind", "path", "filenameTemplate", "maxChars", "items", "allowedOrigins", "transform"], "attachments");
      if (!/^[a-z][a-z0-9-]{1,63}$/.test(rule.id || "") || !["text", "image-url"].includes(rule.kind) || !PROFILE_PATH.test(rule.path || "") || typeof rule.filenameTemplate !== "string" || !rule.filenameTemplate || rule.filenameTemplate.length > 180 || /[\\/\r\n]/.test(rule.filenameTemplate) || (rule.kind === "text" ? !Number.isInteger(rule.maxChars) || rule.maxChars < 1 || rule.maxChars > 2e5 : rule.maxChars !== void 0) || [...rule.filenameTemplate.matchAll(/{{([^}]*)}}/g)].some((match) => !allowedTemplateKeys.has(match[1])) || /[{}]/.test(rule.filenameTemplate.replace(/{{[A-Za-z][A-Za-z\d]*}}/g, "")))
        throw Error(`附件规则无效：${rule.id || "未命名"}`);
    }
    return profile2;
  }
  __name(validateSiteProfile, "validateSiteProfile");
  function validateProfileExtensions(profile2, fields) {
    const origins = /* @__PURE__ */ __name((list) => {
      if (!Array.isArray(list) || !list.length || list.length > 8 || list.some((value) => {
        const u = locationOf(value);
        return !u || u.protocol !== "https:" || u.origin !== value || u.username || u.password;
      })) throw Error("下载域必须是 HTTPS 根地址，最多 8 个");
    }, "origins");
    const template = /* @__PURE__ */ __name((value, keys) => {
      if (typeof value !== "string" || value.length > 1e4 || [...value.matchAll(/{{([^}]*)}}/g)].some((m2) => !keys.includes(m2[1]))) throw Error("模板字段或长度无效");
    }, "template");
    if (profile2.metadata) {
      fields(profile2.metadata, ["name"], "metadata");
      if (profile2.metadata.name != null && (typeof profile2.metadata.name !== "string" || profile2.metadata.name.length > 80)) throw Error("站点名称无效");
    }
    if (profile2.priority !== void 0 && (!Number.isInteger(profile2.priority) || Math.abs(profile2.priority) > 100)) throw Error("站点优先级须为 -100 至 100");
    if (profile2.adapter && !["bugdone", "umeng"].includes(profile2.adapter)) throw Error("未知的可信捕获适配器");
    if (profile2.adapter === "bugdone" && (profile2.id !== "bugdone" || profile2.allowedOrigins.some((x2) => !["https://bugdone.cn", "https://www.bugdone.cn"].includes(x2)))) throw Error("BugDone 适配器仅用于 BugDone");
    if (profile2.adapter === "umeng" && (profile2.id !== "umeng-apm-crash" || profile2.allowedOrigins.some((x2) => x2 !== "https://apm.umeng.com"))) throw Error("友盟适配器仅用于友盟");
    if (profile2.adapter === "bugdone") {
      const title = profile2.draft.titleTemplate.trim(), mark = "[BugDone:{{recordId}}]";
      if (!title.startsWith(mark + " ") && !title.endsWith(" " + mark))
        throw Error("BugDone 标题必须在开头或末尾保留兼容查重标记 [BugDone:{{recordId}}]，并用空格分隔");
    }
    if (profile2.defaultLabel) {
      const x2 = profile2.defaultLabel;
      fields(x2, ["mode", "id", "api", "workspace"], "defaultLabel");
      if (!["inherit", "none", "fixed"].includes(x2.mode)) throw Error("标签模式无效");
      if (x2.mode === "fixed" && (!UUID.test(x2.id || "") || !UUID.test(x2.workspace || "") || !locationOf(x2.api) || validateConnection({ api: x2.api, token: "validation" }).api !== x2.api)) throw Error("指定标签必须绑定 API、工作区 UUID 和标签 UUID");
    }
    if (profile2.identity) {
      fields(profile2.identity, ["scopeTemplate", "recordParam", "recordFormat", "sourceTemplate"], "identity");
      const params = [...new Set(profile2.pages.flatMap((page) => [...page.path.matchAll(/:([A-Za-z][A-Za-z0-9]*)/g)].map((m2) => m2[1])))];
      for (const key of ["scopeTemplate", "sourceTemplate"]) if (profile2.identity[key]) template(profile2.identity[key], [...params, "scopeId", "recordId"]);
      if (profile2.identity.recordParam && !params.includes(profile2.identity.recordParam)) throw Error("身份字段必须来自页面参数");
      if (profile2.identity.recordFormat && !["positive-integer", "hex32"].includes(profile2.identity.recordFormat)) throw Error("身份格式无效");
    }
    if (profile2.links) {
      fields(profile2.links, ["shareTemplate"], "links");
      if (profile2.links.shareTemplate != null)
        template(profile2.links.shareTemplate, ["siteId", "scopeId", "recordId", "number"]);
    }
    if ((!profile2.captureMode || profile2.captureMode === "api") && profile2.draft.descriptionTemplate !== void 0) template(profile2.draft.descriptionTemplate, ["siteId", "scopeId", "recordId", "number", "title", "description", "sourceUrl", "shareUrl", "attachmentLinks", ...Object.keys(profile2.record.fields || {})]);
    if (profile2.presentation) {
      fields(profile2.presentation, ["recordLabel", "hideSelectors", "drawerSelectors", "drawerPaddingSelectors"], "presentation");
      if (profile2.presentation.recordLabel && (typeof profile2.presentation.recordLabel !== "string" || profile2.presentation.recordLabel.length > 80)) throw Error("记录名称无效");
      for (const key of ["hideSelectors", "drawerSelectors", "drawerPaddingSelectors"]) if (profile2.presentation[key] && (!Array.isArray(profile2.presentation[key]) || profile2.presentation[key].length > 8 || profile2.presentation[key].some((x2) => typeof x2 !== "string" || !/^[#.][A-Za-z][A-Za-z0-9_-]{0,80}$/.test(x2)))) throw Error("布局选择器只接受简单 ID 或 class");
    }
    if (profile2.processors) {
      fields(profile2.processors, ["stack"], "processors");
      if (profile2.processors.stack) {
        const x2 = profile2.processors.stack;
        fields(x2, ["maxStacks", "maxLines", "maxChars"], "processors.stack");
        for (const [key, max] of [["maxStacks", 10], ["maxLines", 200], ["maxChars", 2e4]]) if (!Number.isInteger(x2[key]) || x2[key] < 1 || x2[key] > max) throw Error("堆栈精简参数无效");
      }
    }
    for (const x2 of profile2.attachments) {
      if (x2.allowedOrigins) origins(x2.allowedOrigins);
      if (x2.items) {
        fields(x2.items, ["url", "name", "filter", "extension"], "attachments.items");
        if (x2.kind !== "image-url" || !PROFILE_PATH.test(x2.items.url || "") || x2.items.name && !PROFILE_PATH.test(x2.items.name)) throw Error("数组附件字段无效");
        if (x2.items.extension && !PROFILE_PATH.test(x2.items.extension)) throw Error("附件扩展名路径无效");
        if (x2.items.filter) {
          fields(x2.items.filter, ["path", "notEquals"], "attachments.items.filter");
          if (!PROFILE_PATH.test(x2.items.filter.path || "") || !["boolean", "number", "string"].includes(typeof x2.items.filter.notEquals)) throw Error("附件过滤器无效");
        }
      }
      if (x2.transform) {
        fields(x2.transform, ["preset", "maxDimension", "quality"], "attachments.transform");
        if (x2.kind !== "image-url" || x2.transform.preset !== "image" || !Number.isInteger(x2.transform.maxDimension) || x2.transform.maxDimension < 100 || x2.transform.maxDimension > 4096 || typeof x2.transform.quality !== "number" || x2.transform.quality < 0.3 || x2.transform.quality > 1) throw Error("压缩参数无效");
      }
    }
    for (const x2 of profile2.postActions) {
      fields(x2, ["adapter", "enabled"], "postActions");
      if (x2.adapter !== "bugdone.start-processing" || profile2.adapter !== "bugdone" || typeof x2.enabled !== "boolean") throw Error("不支持的源站回写动作");
    }
  }
  __name(validateProfileExtensions, "validateProfileExtensions");
  function resolveProfileLabel(profile2, config) {
    const label = profile2?.defaultLabel;
    if (!label || label.mode === "inherit") return { value: config.label || "", warning: "" };
    if (label.mode === "none") return { value: "", warning: "" };
    if (label.api !== config.api || label.workspace !== config.workspace) return { value: "", warning: "站点默认标签绑定了其他服务或工作区，请重新选择标签" };
    return { value: label.id, warning: "" };
  }
  __name(resolveProfileLabel, "resolveProfileLabel");
  async function runProfilePostActions(profile2, context, adapters) {
    if (!profile2?.enabled || context.existing || context.siteId !== profile2.id || !profile2.allowedOrigins.includes(locationOf(context.sourceUrl)?.origin)) return [];
    const results = [];
    for (const action of profile2.postActions || []) if (action.enabled && typeof adapters[action.adapter] === "function") {
      try {
        results.push(await adapters[action.adapter](context));
      } catch (error) {
        results.push({ kind: "error", message: error.message });
      }
    }
    return results;
  }
  __name(runProfilePostActions, "runProfilePostActions");
  function assertProfileIdentityUnchanged(previous, profile2) {
    if (!previous) return;
    const oldAPI = (previous.captureMode || "api") === "api", newAPI = (profile2.captureMode || "api") === "api";
    if (oldAPI !== newAPI || previous.adapter !== profile2.adapter || oldAPI && (JSON.stringify(profile2.record?.scopeId) !== JSON.stringify(previous.record?.scopeId) || JSON.stringify(profile2.record?.recordId) !== JSON.stringify(previous.record?.recordId) || profile2.dedup?.keyTemplate !== previous.dedup?.keyTemplate))
      throw Error("已有配置的来源身份、捕获类别、适配器和查重键不可更改；请新建配置以避免重复任务");
  }
  __name(assertProfileIdentityUnchanged, "assertProfileIdentityUnchanged");
  function profileObservationChanges(previous, next) {
    const added = /* @__PURE__ */ __name((oldItems, newItems, identity, label) => {
      const known = new Set((oldItems || []).map(identity));
      return (newItems || []).filter((item) => !known.has(identity(item))).map(label);
    }, "added");
    const changes = [
      ...added(previous?.allowedOrigins, next.allowedOrigins, (value) => value, (value) => `站点 ${value}`),
      ...added(
        previous?.pages,
        next.pages,
        (value) => `${value.kind} ${value.path}`,
        (value) => `页面 ${value.kind} ${value.path}`
      ),
      ...added(
        previous?.captures,
        next.captures,
        (value) => `${value.method} ${value.origin}${value.path}`,
        (value) => `接口 ${value.method} ${value.origin}${value.path}`
      )
    ];
    if (previous && !changes.length && JSON.stringify({
      captures: previous.captures,
      record: previous.record,
      draft: previous.draft,
      dedup: previous.dedup,
      attachments: previous.attachments
    }) !== JSON.stringify({
      captures: next.captures,
      record: next.record,
      draft: next.draft,
      dedup: next.dedup,
      attachments: next.attachments
    })) changes.push("接口响应上限或字段规则已改变");
    return changes;
  }
  __name(profileObservationChanges, "profileObservationChanges");

  // src/sites/bugdone.js
  function shareURL(b2) {
    if (!BUGID.test(b2.ProjectId || "") || !BUGID.test(b2.BugId || "")) return "";
    return `https://www.bugdone.cn/cn/bugPreview/${b2.ProjectId}/${b2.BugId}`;
  }
  __name(shareURL, "shareURL");
  var marker = /* @__PURE__ */ __name((id2) => `[BugDone:${id2.toLowerCase()}]`, "marker");
  function bugTaskTitle(b2) {
    return `[BugDone] #${b2.BugCode} ${b2.BugTitle} ${marker(b2.BugId)}`;
  }
  __name(bugTaskTitle, "bugTaskTitle");
  function parseResponse(value, profile2 = BUGDONE_PROFILE, context = {}) {
    return extractProfileItems(profile2.captures[0], value).filter(
      ({ item: b2 }) => b2 && BUGID.test(b2.BugId || "") && typeof b2.BugTitle === "string"
    ).map(({ item: b2, kind }) => {
      const record = normalizeCapturedRecord(profile2, b2, { ...context, kind });
      return {
        BugId: String(record?.recordId || b2.BugId).toLowerCase(),
        BugCode: record?.number ?? b2.BugCode,
        BugTitle: record?.title || b2.BugTitle,
        captureRecord: record,
        ProjectId: record?.scopeId || b2.ProjectId || "",
        ProjectName: b2.ProjectName || "",
        ProductName: b2.ProductName || "",
        ModuleName: b2.ModuleName || "",
        StrPriority: b2.StrPriority || "",
        StrBugStatus: b2.StrBugStatus || "",
        Description: typeof b2.Description === "string" ? b2.Description : "",
        Environment: b2.Environment || "",
        PicCount: b2.PicCount || 0,
        AttachmentCount: b2.AttachmentCount || 0,
        detail: kind === "detail",
        sourceUrl: record?.sourceUrl || "",
        attachments: [...normalizeProfileAttachments(profile2, b2, { siteId: profile2.id, scopeId: b2.ProjectId, recordId: b2.BugId, number: b2.BugCode, title: b2.BugTitle }).attachments.map((a) => ({ ...a, image: !!a.remoteImage })), ...(Array.isArray(b2.BugAccessoryList) ? b2.BugAccessoryList : []).filter((a) => a && a.ActiveFlg !== false && a.FullFileUrl && !/^(png|jpe?g|gif|webp|bmp)$/i.test(a.ext || "")).map((a) => ({ url: safeURL(a.FullFileUrl), name: String(a.FileName || a.AccessoryName || a.FileUrl || "附件"), image: /^(png|jpe?g|gif|webp|bmp)$/i.test(a.ext || "") })).filter((a) => a.url)]
      };
    });
  }
  __name(parseResponse, "parseResponse");
  function safeURL(value) {
    try {
      const u = new URL(value);
      return u.protocol === "https:" ? u.href : "";
    } catch {
      return "";
    }
  }
  __name(safeURL, "safeURL");
  function mergeBug(old, next) {
    if (old?.detail && !next.detail) return { ...next, ...old, BugTitle: next.BugTitle, StrBugStatus: next.StrBugStatus };
    return { ...old, ...next };
  }
  __name(mergeBug, "mergeBug");
  var owns = /* @__PURE__ */ __name((issue, id2) => typeof issue?.title === "string" && (issue.title.startsWith(marker(id2) + " ") || issue.title.endsWith(" " + marker(id2))), "owns");
  async function startBugDoneProcessing(bug, postForm) {
    const bugId = String(bug?.BugId || "").toLowerCase();
    if (!BUGID.test(bugId)) throw Error("BugDone Bug ID 无效");
    const read = /* @__PURE__ */ __name(async () => {
      const response = await postForm({ Method: "getBugInfo", bugId });
      if (response?.Result !== 1) throw Error(`BugDone 读取状态失败：${response?.Message || "未知错误"}`);
      const detail = response.ReturnObj;
      if (String(detail?.BugId || "").toLowerCase() !== bugId) throw Error("BugDone 返回的 Bug ID 不匹配");
      if (!detail.StrBugStatus) throw Error("BugDone 未返回当前状态");
      return detail.StrBugStatus;
    }, "read");
    const state = await read();
    if (state === "处理中") return { kind: "already-processing", state };
    if (state !== "待处理") return { kind: "skipped", state };
    const changed = await postForm({ Method: "addBugAssign", bugId, actionType: "toprocessing", reason: "" });
    if (changed?.Result !== 1) throw Error(`BugDone 开始处理失败：${changed?.Message || "未知错误"}`);
    const verified = await read();
    if (verified !== "处理中") throw Error(`BugDone 状态更新未确认：当前为${verified}`);
    return { kind: "started", state: verified };
  }
  __name(startBugDoneProcessing, "startBugDoneProcessing");

  // src/shared/html.js
  function captureHtmlText(html) {
    if (typeof html !== "string") return "";
    if (typeof DOMParser !== "undefined") return htmlText(html).slice(0, 2e4);
    return html.replace(/<(script|style|iframe|object)\b[^>]*>[\s\S]*?<\/\1>/gi, "").replace(/<br\s*\/?\s*>|<\/(?:p|div|li)>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/gi, " ").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&amp;/gi, "&").replace(/\n{3,}/g, "\n\n").trim().slice(0, 2e4);
  }
  __name(captureHtmlText, "captureHtmlText");
  function htmlText(html) {
    const doc = new DOMParser().parseFromString(String(html || ""), "text/html");
    doc.querySelectorAll("script,style,iframe,object").forEach((x2) => x2.remove());
    doc.querySelectorAll("img").forEach((x2) => {
      const url = safeURL(x2.getAttribute("src"));
      x2.replaceWith(doc.createTextNode(url ? `
[内嵌图片](${url})
` : ""));
    });
    doc.querySelectorAll("br").forEach((x2) => x2.replaceWith(doc.createTextNode("\n")));
    doc.querySelectorAll("p,div,li").forEach((x2) => x2.appendChild(doc.createTextNode("\n")));
    return doc.body.textContent.trim();
  }
  __name(htmlText, "htmlText");

  // src/capture/drafts.js
  function renderCaptureTemplate(template, values, optionalFields = []) {
    return template.replace(/{{([A-Za-z][A-Za-z\d]*)}}/g, (_2, field) => {
      const value = values[field];
      if (value === void 0 || value === null || value === "") {
        if (optionalFields.includes(field)) return "";
        throw Error(`生成任务草稿缺少字段 ${field}`);
      }
      return String(value);
    });
  }
  __name(renderCaptureTemplate, "renderCaptureTemplate");
  function sourceMarker(sourceKey) {
    return `[Source:${sourceKey}]`;
  }
  __name(sourceMarker, "sourceMarker");
  function profileShareUrl(profile2, values) {
    if (!profile2.links?.shareTemplate) return "";
    try {
      const link2 = locationOf(renderCaptureTemplate(profile2.links.shareTemplate, {
        ...values,
        scopeId: values.scopeId ? encodeURIComponent(values.scopeId) : "",
        recordId: values.recordId ? encodeURIComponent(values.recordId) : ""
      }));
      return link2?.protocol === "https:" && profile2.allowedOrigins.includes(link2.origin) ? link2.href : "";
    } catch {
      return "";
    }
  }
  __name(profileShareUrl, "profileShareUrl");
  function buildCapturedDraft(record, profile2, language = "zh") {
    const english = language === "en";
    const values = {
      siteId: record.siteId,
      scopeId: record.scopeId,
      recordId: record.recordId,
      number: record.number,
      title: record.title
    };
    const titleTemplate = values.number === void 0 || values.number === null || values.number === "" ? profile2.draft.titleTemplate.replace(/#\s*{{number}}\s*/g, "") : profile2.draft.titleTemplate;
    const title = renderCaptureTemplate(titleTemplate, values, ["number"]);
    const sourceKey = renderCaptureTemplate(profile2.dedup.keyTemplate, {
      ...values,
      scopeId: encodeURIComponent(record.scopeId),
      recordId: encodeURIComponent(record.recordId)
    });
    const source = locationOf(record.sourceUrl);
    const sourceUrl = source && profile2.allowedOrigins.includes(source.origin) && source.protocol === "https:" ? source.href : "";
    const blocks = (record.descriptionBlocks || []).filter((block) => typeof block?.text === "string" && block.text.trim()).map((block) => `${block.heading || (english ? "Content" : "内容")}${english ? ":" : "："}
${block.text.trim()}`);
    const detailText = record.descriptionText || captureHtmlText(record.descriptionHtml);
    const shareUrl = profileShareUrl(profile2, values);
    const attachmentLinks = (record.attachments || []).filter((item) => safeURL(item.url)).map((item) => `${item.remoteImage || item.image ? "!" : ""}[${String(item.name).replace(/[\[\]\\\r\n]/g, "_")}](${item.url.replace(/\(/g, "%28").replace(/\)/g, "%29")})`).join("\n");
    const customDescription = profile2.draft.descriptionTemplate?.replace(/{{([A-Za-z][A-Za-z\d]*)}}/g, (_2, key) => String({ ...record.fields, ...values, description: detailText, sourceUrl, shareUrl, attachmentLinks }[key] ?? ""));
    const description = [
      sourceMarker(sourceKey),
      customDescription ?? (sourceUrl ? `${english ? "Source: " : "来源："}${sourceUrl}` : ""),
      !customDescription && shareUrl ? `${english ? "Read-only link: " : "只读分享："}${shareUrl}` : "",
      !customDescription && detailText ? `${english ? "Details:" : "详细描述："}
${detailText}` : "",
      ...blocks,
      ...(record.attachmentWarnings || []).map((warning) => warning === "正文超过 20000 字符，任务中仅包含前 20000 字符；请打开来源查看完整正文" ? english ? "Description truncated: Only the first 20,000 characters are included. Open the source for the full text." : warning : `${english ? "Attachment omitted: " : "附件未包含："}${warning}`)
    ].filter(Boolean).join("\n\n");
    return {
      sourceKey,
      siteId: record.siteId,
      scopeId: record.scopeId,
      recordId: record.recordId,
      sourceUrl,
      title,
      description,
      detail: record.detail === true,
      attachments: [...record.attachments || []]
    };
  }
  __name(buildCapturedDraft, "buildCapturedDraft");
  function manualFingerprint(url, text2) {
    let hash = 2166136261;
    for (const char of `${url}
${text2}`) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }
  __name(manualFingerprint, "manualFingerprint");
  function buildManualDraft({ title, text: text2, url, language = "zh" }) {
    const source = locationOf(url);
    if (source?.protocol !== "https:" || !source.hostname) throw Error("手动捕获仅支持 HTTPS 网页");
    const selected = String(text2 || "").trim();
    if (!selected) throw Error("请先在网页选中要提交的可见内容");
    if (selected.length > 2e5) throw Error("选中内容过长，请缩小范围后重试");
    return {
      siteId: "manual",
      scopeId: source.origin,
      recordId: "",
      sourceKey: "",
      fingerprint: manualFingerprint(source.href, selected),
      sourceUrl: source.href,
      title: String(title || selected.split("\n")[0]).trim().slice(0, 180),
      description: `${language === "en" ? "Source: " : "来源："}${source.href}

${language === "en" ? "Selected text:" : "选取内容："}
${selected}`,
      attachments: []
    };
  }
  __name(buildManualDraft, "buildManualDraft");
  function buildPageCaptureDraft(profile2, { title, url, text: text2 = "" }) {
    if (!["text", "blank"].includes(profile2?.captureMode) || !matchProfilePage(profile2, url)) throw Error("当前页面不匹配文本或空白站点配置");
    const selected = String(text2).trim();
    if (selected.length > 2e5) throw Error("选中内容过长，请缩小范围后重试");
    const values = { pageTitle: String(title || ""), pageUrl: new URL(url).href, selectedText: selected };
    const defaults = profile2.captureMode === "text" ? PAGE_TEXT_TEMPLATE.draft : PAGE_BLANK_TEMPLATE.draft;
    const render = /* @__PURE__ */ __name((template) => template.replace(/{{(pageTitle|pageUrl|selectedText)}}/g, (_2, key) => values[key]), "render");
    const draftTitle = render(profile2.draft?.titleTemplate ?? defaults.titleTemplate).slice(0, 180);
    const description = render(profile2.draft?.descriptionTemplate ?? defaults.descriptionTemplate);
    if (description.length > 2e5) throw Error("模板生成内容过长，请缩小选区或模板");
    return {
      siteId: "manual",
      scopeId: new URL(url).origin,
      recordId: "",
      sourceKey: "",
      sourceUrl: values.pageUrl,
      title: draftTitle,
      description,
      fingerprint: manualFingerprint(values.pageUrl, selected || description),
      attachments: [],
      draftId: crypto.randomUUID(),
      captureProfile: structuredClone(profile2)
    };
  }
  __name(buildPageCaptureDraft, "buildPageCaptureDraft");
  function manualDraftContext(draft, profile2, url) {
    if (draft?.siteId === "manual" && draft.captureProfile && draft.sourceUrl)
      return { url: draft.sourceUrl, profile: draft.captureProfile };
    return { url, profile: profile2?.captureMode && profile2.captureMode !== "api" ? profile2 : null };
  }
  __name(manualDraftContext, "manualDraftContext");
  function buildTypedManualDraft({ title, description, url, previous, sourceDraft }) {
    if (!String(title || "").trim()) throw Error("请填写任务标题");
    if (!String(description || "").trim()) throw Error("请填写任务描述");
    const draft = buildManualDraft({ title, text: description, url });
    const unchanged = /* @__PURE__ */ __name((item) => item?.siteId === "manual" && item.sourceUrl === draft.sourceUrl && item.title === title && item.description === description, "unchanged");
    const fingerprint = [sourceDraft, previous].find((item) => unchanged(item) && item.fingerprint)?.fingerprint || draft.fingerprint;
    return { ...draft, title, description, fingerprint, draftId: unchanged(previous) ? previous.draftId : crypto.randomUUID() };
  }
  __name(buildTypedManualDraft, "buildTypedManualDraft");
  function selectedVisibleText(selection, panelRoot) {
    if (!selection?.rangeCount || selection.isCollapsed) throw Error("请先在网页选中要提交的可见内容");
    if (panelRoot?.contains(selection.anchorNode) || panelRoot?.contains(selection.focusNode))
      throw Error("请在原网页选取内容，不要选中工作台文字");
    const excluded = 'input,textarea,select,script,style,iframe,object,[hidden],[aria-hidden="true"]';
    for (const node2 of [selection.anchorNode, selection.focusNode]) {
      if (node2?.parentElement?.closest(excluded)) throw Error("选取范围包含表单或隐藏内容，请重新选取");
    }
    if (selection.getRangeAt(0).cloneContents().querySelector(excluded))
      throw Error("选取范围包含表单或隐藏内容，请重新选取");
    return selection.toString().trim();
  }
  __name(selectedVisibleText, "selectedVisibleText");
  function capturePreviewUpdate(currentKey, nextKey, titleGenerated, descriptionGenerated) {
    const changedRecord = currentKey !== nextKey;
    return { title: changedRecord || titleGenerated, description: changedRecord || descriptionGenerated };
  }
  __name(capturePreviewUpdate, "capturePreviewUpdate");
  function needsCapturedDetail(draft) {
    return draft?.siteId !== "manual";
  }
  __name(needsCapturedDetail, "needsCapturedDetail");
  function snapshotTaskDraft(draft, profile2 = null, bug = null) {
    return {
      ...structuredClone(draft),
      profile: profile2 ? structuredClone(profile2) : null,
      legacyBug: bug ? structuredClone(bug) : null
    };
  }
  __name(snapshotTaskDraft, "snapshotTaskDraft");
  function chooseCapturedRecord(records, { selected, preferred, manual }) {
    return [manual, preferred, selected].find((key) => records.has(key)) || records.keys().next().value || "";
  }
  __name(chooseCapturedRecord, "chooseCapturedRecord");

  // src/capture/records.js
  function normalizeProfileAttachments(profile2, raw, values) {
    const attachments = [], attachmentWarnings = [];
    for (const rule of profile2.attachments || []) {
      const content = profileValue(raw, rule.path);
      const items = rule.items ? Array.isArray(content) ? content.slice(0, 100) : [] : [content];
      for (const item of items) {
        if (rule.items?.extension && !/^(png|jpe?g|gif|webp|bmp)$/i.test(profileValue(item, rule.items.extension) || "")) continue;
        if (rule.items?.filter && profileValue(item, rule.items.filter.path) === rule.items.filter.notEquals) continue;
        const value = rule.items ? profileValue(item, rule.items.url) : item;
        if (typeof value !== "string" || !value.trim()) continue;
        try {
          const name = String(rule.items?.name && profileValue(item, rule.items.name) || rule.items && locationOf(value)?.pathname.split("/").pop() || renderCaptureTemplate(rule.filenameTemplate, values)).replace(/[\\/\r\n]/g, "_").slice(0, 180);
          if (rule.kind === "text") {
            if (value.length > rule.maxChars) {
              attachmentWarnings.push(`${rule.id} 超过 ${rule.maxChars} 字符上限`);
              continue;
            }
            attachments.push({ name, content: value, mimeType: "text/plain" });
          } else {
            const image = locationOf(value), allowedOrigins = rule.allowedOrigins || profile2.allowedOrigins;
            if (value.length > 2048 || image?.protocol !== "https:" || !allowedOrigins.includes(image.origin) || image.username || image.password || image.hash) {
              attachmentWarnings.push(`${rule.id} 图片地址不属于配置允许的 HTTPS 站点`);
              continue;
            }
            attachments.push({ name, url: image.href, remoteImage: true, allowedOrigins: [...allowedOrigins], sourceSite: profile2.id, transform: rule.transform });
          }
        } catch {
          attachmentWarnings.push(`${rule.id} 文件名缺少模板字段`);
        }
      }
    }
    return { attachments, attachmentWarnings };
  }
  __name(normalizeProfileAttachments, "normalizeProfileAttachments");
  function normalizeCapturedRecord(profile2, raw, context = {}) {
    const field = /* @__PURE__ */ __name((name) => profileValue(raw, profile2.record[name]), "field");
    let scopeId = field("scopeId"), recordId = field("recordId");
    const title = field("title");
    if (profile2.adapter === "bugdone") {
      if (!scopeId) {
        const page = locationOf(context.sourceUrl);
        if (page && profile2.allowedOrigins.includes(page.origin) && matchProfilePage(profile2, page.href)) {
          const candidate = profileRouteParams(profile2, page.href)?.projectId || page.pathname.match(/^\/cn\/bugManagement_([a-f\d]{32})\/?$/i)?.[1];
          if (BUGID.test(candidate || "")) scopeId = candidate;
        }
      }
      scopeId = typeof scopeId === "string" ? scopeId.toLowerCase() : scopeId;
      recordId = typeof recordId === "string" ? recordId.toLowerCase() : recordId;
    }
    if (!scopeId || !recordId || typeof title !== "string" || !title.trim()) return null;
    const values = {
      siteId: profile2.id,
      scopeId: String(scopeId),
      recordId: String(recordId),
      number: field("number") ?? "",
      title
    };
    const { attachments, attachmentWarnings } = normalizeProfileAttachments(profile2, raw, values);
    if (typeof field("descriptionText") === "string" && field("descriptionText").length > 2e4) attachmentWarnings.push("正文超过 20000 字符，任务中仅包含前 20000 字符；请打开来源查看完整正文");
    const source = locationOf(field("sourceUrl"));
    const sourceUrl = source && profile2.allowedOrigins.includes(source.origin) && !source.username && !source.password && matchProfilePage(profile2, source.href)?.kind === "detail" ? source.href : context.sourceUrl || "";
    return {
      siteId: profile2.id,
      scopeId: String(scopeId),
      recordId: String(recordId),
      pageKind: context.kind || "list",
      detail: context.kind === "detail",
      sourceUrl,
      title,
      number: field("number") ?? "",
      descriptionHtml: field("descriptionHtml") || "",
      descriptionText: typeof field("descriptionText") === "string" ? field("descriptionText").slice(0, 2e4) : "",
      fields: Object.fromEntries(Object.entries(profile2.record.fields || {}).map(([name, path]) => {
        const value = profileValue(raw, path);
        return [name, ["string", "number", "boolean"].includes(typeof value) ? String(value).slice(0, 2e4) : ""];
      })),
      descriptionBlocks: [],
      attachments,
      attachmentWarnings,
      logs: [],
      fieldSources: {},
      capturedAt: context.capturedAt || (/* @__PURE__ */ new Date()).toISOString(),
      completeness: context.kind === "detail" ? "detail" : "summary"
    };
  }
  __name(normalizeCapturedRecord, "normalizeCapturedRecord");
  function recordKey(record) {
    return [record.siteId, record.scopeId, record.recordId].map((value) => `${String(value).length}:${value}`).join("");
  }
  __name(recordKey, "recordKey");
  function mergeCapturedRecord(previous, next) {
    if (!previous) return next;
    if (recordKey(previous) !== recordKey(next)) throw Error("不能合并不同来源的记录");
    if (previous.detail && !next.detail) return previous;
    const merged = { ...previous, ...next, detail: previous.detail || next.detail };
    for (const [key, value] of Object.entries(next)) {
      if ((value === null || value === void 0 || value === "" || Array.isArray(value) && !value.length) && previous[key] !== void 0) merged[key] = previous[key];
    }
    return merged;
  }
  __name(mergeCapturedRecord, "mergeCapturedRecord");
  function collectStandardRecords(profile2, entries2, store, sourceUrl) {
    let count = 0;
    for (const { kind, item } of entries2) {
      if (!profileIdentityMatches(profile2, item, sourceUrl)) continue;
      const record = normalizeCapturedRecord(profile2, item, { kind, sourceUrl });
      if (!record) continue;
      const key = recordKey(record);
      store.set(key, mergeCapturedRecord(store.get(key), record));
      count++;
    }
    return count;
  }
  __name(collectStandardRecords, "collectStandardRecords");

  // src/capture/matching.js
  function siteModeForUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:") return "unsupported";
      if (["www.bugdone.cn", "bugdone.cn"].includes(url.hostname)) return "bugdone";
      if (url.hostname === "apm.umeng.com") return "umeng";
      if (url.hostname === "github.com") return "github";
      return "manual";
    } catch {
      return "unsupported";
    }
  }
  __name(siteModeForUrl, "siteModeForUrl");
  function entryShouldShow(mode, profile2) {
    return mode === "all" || mode !== "shortcut" && !!profile2?.enabled;
  }
  __name(entryShouldShow, "entryShouldShow");
  function selectSiteProfile(profiles, url) {
    return profiles.filter((p) => matchProfilePage(p, url)).sort((a, b2) => (b2.priority || 0) - (a.priority || 0) || a.id.localeCompare(b2.id))[0] || null;
  }
  __name(selectSiteProfile, "selectSiteProfile");
  function profileRouteParams(profile2, url) {
    const page = matchProfilePage(profile2, url), parsed = locationOf(url);
    if (!page || !parsed) return null;
    const parts = parsed.pathname.replace(/\/$/, "").split("/"), params = {};
    page.path.replace(/\/$/, "").split("/").forEach((part, i) => {
      if (part.startsWith(":")) params[part.slice(1)] = parts[i];
    });
    return params;
  }
  __name(profileRouteParams, "profileRouteParams");
  function profileIdentityMatches(profile2, raw, url) {
    const identity = profile2.identity;
    if (!identity) return true;
    const params = profileRouteParams(profile2, url);
    if (!params) return false;
    const scopeId = String(profileValue(raw, profile2.record.scopeId) || ""), recordId = String(profileValue(raw, profile2.record.recordId) || "");
    if (identity.recordFormat === "positive-integer" && !/^[1-9]\d*$/.test(recordId) || identity.recordFormat === "hex32" && !/^[a-f\d]{32}$/i.test(recordId)) return false;
    try {
      if (identity.scopeTemplate && renderCaptureTemplate(identity.scopeTemplate, params).toLowerCase() !== scopeId.toLowerCase()) return false;
      if (identity.recordParam && params[identity.recordParam] && params[identity.recordParam] !== recordId) return false;
      if (identity.sourceTemplate) {
        const expected = renderCaptureTemplate(identity.sourceTemplate, { ...params, scopeId, recordId });
        const actual = profileValue(raw, profile2.record.sourceUrl);
        if (typeof actual !== "string" || actual.toLowerCase() !== expected.toLowerCase()) return false;
      }
    } catch {
      return false;
    }
    return true;
  }
  __name(profileIdentityMatches, "profileIdentityMatches");
  function matchSiteCapture(profile2, { url, method, bytes = 0, contentType = "" }) {
    if (!profile2?.enabled) return null;
    const parsed = locationOf(url, profile2.allowedOrigins[0]);
    if (!profile2.allowedOrigins.includes(parsed?.origin)) return null;
    if (!parsed || contentType && !/\bjson\b|\+json\b/i.test(contentType)) return null;
    return (profile2.captures || []).find((rule) => rule.method === String(method).toUpperCase() && rule.origin === parsed.origin && pathMatches(rule.path, parsed.pathname) && bytes <= rule.maxResponseBytes) || null;
  }
  __name(matchSiteCapture, "matchSiteCapture");
  function pathMatches(pattern, pathname) {
    const source = pattern.split("/").map((part) => part.startsWith(":") ? "[^/]+" : part.split("*").map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^/]*")).join("/");
    return new RegExp(`^${source}/?$`, "i").test(pathname);
  }
  __name(pathMatches, "pathMatches");
  function matchProfilePage(profile2, value) {
    if (!profile2?.enabled) return null;
    const url = locationOf(value);
    if (!url || url.protocol !== "https:" || !profile2.allowedOrigins.includes(url.origin)) return null;
    return profile2.pages.find((page) => profile2.captureMode && profile2.captureMode !== "api" && page.path === "/**" || pathMatches(page.path, url.pathname)) || null;
  }
  __name(matchProfilePage, "matchProfilePage");
  function locationOf(url, base) {
    try {
      return new URL(String(url), base);
    } catch {
      return null;
    }
  }
  __name(locationOf, "locationOf");
  function extractProfileItems(rule, value) {
    let data = value;
    for (let i = 0; i < 2 && typeof data === "string"; i++) {
      try {
        data = JSON.parse(data);
      } catch {
        return [];
      }
    }
    if (!data || rule.success && profileValue(data, rule.success.path) !== rule.success.equals) return [];
    for (const variant of rule.variants) {
      const result = profileValue(data, variant.path);
      if (variant.type === "array" && Array.isArray(result)) return result.map((item) => variant.itemPath ? profileValue(item, variant.itemPath) : item).filter((item) => item && typeof item === "object" && !Array.isArray(item)).map((item) => ({ kind: variant.kind, item }));
      if (variant.type === "object" && result && typeof result === "object" && !Array.isArray(result)) return [{ kind: variant.kind, item: result }];
    }
    return [];
  }
  __name(extractProfileItems, "extractProfileItems");
  function testProfileSample(profile2, sample) {
    validateSiteProfile(profile2);
    if (profile2.captureMode && profile2.captureMode !== "api") throw Error("文本或空白模式不使用接口响应试运行");
    const choices = profile2.captures.map((rule) => ({ rule, entries: extractProfileItems(rule, sample) }));
    const selected = choices.find((choice) => choice.entries.length) || choices[0];
    const valid = selected.entries.filter(({ item, kind }) => normalizeCapturedRecord(profile2, item, { kind }));
    return {
      ruleId: selected.rule.id,
      matched: selected.entries.length,
      valid: valid.length,
      detail: valid.filter((entry) => entry.kind === "detail").length,
      missingIdentity: selected.entries.length - valid.length
    };
  }
  __name(testProfileSample, "testProfileSample");

  // src/multica/avatar.js
  var api = "https://api.multica.ai";
  var staticHost = "https://static.multica.ai";
  var maxBytes = 2 * 1024 * 1024;
  function imageData(response, source) {
    if (response.status !== 200) return null;
    const url = new URL(response.finalUrl || source);
    if (url.username || url.password || url.origin !== staticHost && url.origin !== api) return null;
    const mime = /^content-type:[ \t]*([^;\s]+)/im.exec(response.responseHeaders)?.[1].toLowerCase();
    if (!/^image\/(?:webp|png|jpeg|gif|avif|bmp|x-icon|vnd\.microsoft\.icon)$/.test(mime)) return null;
    const buffer = response.response;
    if (!buffer?.byteLength || buffer.byteLength > maxBytes) return null;
    const bytes = new Uint8Array(buffer);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 16384) binary += String.fromCharCode(...bytes.subarray(i, i + 16384));
    return "data:" + mime + ";base64," + btoa(binary);
  }
  __name(imageData, "imageData");
  function createAvatarLoader(gm) {
    const pending = /* @__PURE__ */ new Map(), cache = /* @__PURE__ */ new Map();
    let size = 0;
    return /* @__PURE__ */ __name(function load(source) {
      if (typeof gm !== "function" || !source.startsWith(api + "/api/avatars/")) return null;
      const url = new URL(source);
      if (!/^\/api\/avatars\/[\w-]+\/.+/.test(url.pathname)) return null;
      if (pending.has(source)) return pending.get(source);
      const hit = cache.get(source);
      if (hit) return Promise.resolve(hit);
      const job = new Promise((resolve) => {
        const fail = /* @__PURE__ */ __name(() => resolve(null), "fail");
        gm({
          method: "GET",
          url: source,
          anonymous: true,
          redirect: "follow",
          responseType: "arraybuffer",
          timeout: 1e4,
          onload: /* @__PURE__ */ __name((response) => {
            try {
              resolve(imageData(response, source));
            } catch {
              fail();
            }
          }, "onload"),
          onerror: fail,
          ontimeout: fail,
          onabort: fail
        });
      }).catch(() => null).then((data) => {
        pending.delete(source);
        if (data) {
          cache.set(source, data);
          size += data.length;
          while (cache.size > 64 || size > 8 * 1024 * 1024) {
            const oldest = cache.keys().next().value;
            size -= cache.get(oldest).length;
            cache.delete(oldest);
          }
        }
        return data;
      });
      pending.set(source, job);
      return job;
    }, "load");
  }
  __name(createAvatarLoader, "createAvatarLoader");

  // src/ui/agent-picker.js
  var loadAvatar = createAvatarLoader(typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : null);
  function avatarSource(value, api2) {
    if (typeof value !== "string") return "";
    const raw = value.trim();
    if (raw.startsWith("emoji:")) {
      const emoji = raw.slice(6).trim();
      return emoji && emoji.length <= 48 ? "emoji:" + emoji : "";
    }
    if (!/^(?:https?:\/\/|\/(?!\/))/i.test(raw) || /[\\\x00-\x1f]/.test(raw)) return "";
    try {
      const url = new URL(raw, api2);
      const local = url.protocol === "http:" && url.origin === api2 && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
      return (url.protocol === "https:" || local) && !url.username && !url.password ? url.href : "";
    } catch {
      return "";
    }
  }
  __name(avatarSource, "avatarSource");
  function agentAvatar(name, source = "", doc = document) {
    const face = doc.createElement("span");
    face.className = "agent-avatar";
    face.setAttribute("aria-hidden", "true");
    const emoji = source.startsWith("emoji:");
    face.textContent = emoji ? source.slice(6) : Array.from(String(name || "").replace(/^@/, "").trim())[0]?.toUpperCase() || "A";
    if (emoji) face.className += " agent-emoji";
    else if (source) {
      const image = doc.createElement("img");
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      image.loading = "lazy";
      const direct = /* @__PURE__ */ __name(() => {
        image.onerror = () => image.remove();
        image.src = source;
      }, "direct");
      face.append(image);
      const download = loadAvatar(source);
      if (download) {
        download.then((data) => {
          if (!data) return direct();
          image.onerror = direct;
          image.src = data;
        });
      } else direct();
    }
    return face;
  }
  __name(agentAvatar, "agentAvatar");
  function paint(button2, option) {
    const label = document.createElement("span");
    label.className = "agent-label";
    label.textContent = option?.textContent || "";
    button2.replaceChildren();
    if (option?.value) button2.append(agentAvatar(label.textContent, option.dataset.avatar));
    button2.append(label);
  }
  __name(paint, "paint");
  var sequence = 0;
  var closeOpenMenu;
  function bindAgentPicker(select) {
    if (!select.parentElement) return () => {
    };
    const trigger = document.createElement("button");
    trigger.type = "button";
    trigger.className = "agent-picker";
    trigger.id = "agent-picker-" + ++sequence;
    trigger.dataset.i18nIgnore = "";
    trigger.setAttribute("aria-haspopup", "listbox");
    trigger.setAttribute("aria-expanded", "false");
    const label = select.labels?.[0];
    if (label) label.htmlFor = trigger.id;
    select.hidden = true;
    select.after(trigger);
    let previous = "", previousOption, close;
    function sync() {
      const option = select.selectedOptions[0];
      const name = select.getAttribute("aria-label") || label?.textContent || "";
      const key = JSON.stringify([option?.value, option?.textContent, option?.dataset.avatar, name]);
      trigger.disabled = select.disabled;
      const title = select.title || option?.textContent || name;
      if (trigger.title !== title) trigger.title = title;
      if (key !== previous || select.disabled) close?.();
      if (key === previous && previousOption === option) return;
      previous = key;
      previousOption = option;
      trigger.setAttribute("aria-label", [name, option?.textContent].filter(Boolean).join(" · "));
      paint(trigger, option);
    }
    __name(sync, "sync");
    function open() {
      if (close || select.disabled || !select.options.length) return;
      closeOpenMenu?.();
      const root = select.getRootNode(), menu = document.createElement("div");
      const events = new AbortController(), { signal } = events;
      menu.className = "agent-menu";
      menu.id = trigger.id + "-menu";
      menu.dataset.i18nIgnore = "";
      menu.setAttribute("role", "listbox");
      menu.setAttribute("aria-label", trigger.getAttribute("aria-label"));
      const rows = [];
      close = /* @__PURE__ */ __name(() => {
        events.abort();
        menu.remove();
        trigger.setAttribute("aria-expanded", "false");
        trigger.removeAttribute("aria-controls");
        close = closeOpenMenu = null;
      }, "close");
      closeOpenMenu = close;
      for (const option of select.options) {
        const row = document.createElement("button");
        row.type = "button";
        row.tabIndex = -1;
        row.disabled = option.disabled;
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", String(option.selected));
        paint(row, option);
        row.onclick = () => {
          close();
          trigger.focus({ preventScroll: true });
          if (select.disabled || option.disabled || !select.contains(option) || option.selected) return;
          select.value = option.value;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          sync();
        };
        if (!row.disabled) rows.push(row);
        menu.append(row);
      }
      const rect = trigger.getBoundingClientRect(), above = rect.top, below = innerHeight - rect.bottom;
      const width = Math.min(innerWidth - 16, Math.max(240, rect.width));
      const up = below < 290 && above > below;
      menu.style.width = width + "px";
      menu.style.left = Math.max(8, Math.min(rect.left, innerWidth - width - 8)) + "px";
      menu.style.maxHeight = Math.min(310, Math.max(80, (up ? above : below) - 16)) + "px";
      menu.style[up ? "bottom" : "top"] = (up ? innerHeight - rect.top + 5 : rect.bottom + 5) + "px";
      root.append(menu);
      trigger.setAttribute("aria-expanded", "true");
      trigger.setAttribute("aria-controls", menu.id);
      function focus(row) {
        if (!row) return;
        row.focus({ preventScroll: true });
        row.scrollIntoView({ block: "nearest" });
      }
      __name(focus, "focus");
      let prefix = "", lastKey = 0;
      menu.onkeydown = (e) => {
        const at = rows.indexOf(e.target);
        let next;
        if (e.key === "Escape" || e.key === "Tab") {
          if (e.key === "Escape") e.preventDefault();
          e.stopPropagation();
          close();
          trigger.focus({ preventScroll: true });
          return;
        }
        if (e.key === "ArrowDown") next = rows[(at + 1) % rows.length];
        else if (e.key === "ArrowUp") next = rows[(at + rows.length - 1) % rows.length];
        else if (e.key === "Home") next = rows[0];
        else if (e.key === "End") next = rows.at(-1);
        else if (e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey) {
          prefix = (Date.now() - lastKey > 700 ? "" : prefix) + e.key.toLowerCase();
          lastKey = Date.now();
          next = rows.find((row) => row.querySelector(".agent-label").textContent.replace(/^@/, "").toLowerCase().startsWith(prefix));
        } else return;
        e.preventDefault();
        e.stopPropagation();
        focus(next);
      };
      root.addEventListener("pointerdown", (e) => {
        if (!menu.contains(e.target) && !trigger.contains(e.target)) close();
      }, { capture: true, signal });
      document.addEventListener("pointerdown", (e) => {
        if (e.target !== root.host) close();
      }, { capture: true, signal });
      root.addEventListener("scroll", (e) => {
        if (e.target.contains(trigger)) close();
      }, { capture: true, signal });
      window.addEventListener("resize", close, { signal });
      window.addEventListener("blur", close, { signal });
      focus(rows.find((row) => row.getAttribute("aria-selected") === "true") || rows[0]);
    }
    __name(open, "open");
    trigger.onclick = () => close ? close() : open();
    trigger.onkeydown = (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        open();
      }
    };
    select.addEventListener("change", sync);
    const observer = new MutationObserver((records) => {
      if (close && records.some((r) => r.target !== select || r.type === "childList")) {
        close();
        trigger.focus({ preventScroll: true });
      }
      sync();
    });
    observer.observe(select, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["disabled", "aria-label", "data-avatar", "value"]
    });
    if (label) observer.observe(label, { childList: true, subtree: true, characterData: true });
    sync();
    return sync;
  }
  __name(bindAgentPicker, "bindAgentPicker");
  function closeAgentMenu() {
    closeOpenMenu?.();
  }
  __name(closeAgentMenu, "closeAgentMenu");

  // src/multica/tasks.js
  function buildIssueBody({ title, description, agent, project, status, priority, label, startDate, dueDate }) {
    if (!title?.trim() || !description?.trim()) throw Error("标题和描述不能为空");
    if (!UUID.test(agent || "")) throw Error("请选择处理智能体");
    if (startDate && dueDate && startDate > dueDate) throw Error("截止日期不能早于开始日期");
    const body = {
      title,
      description,
      status: status || "todo",
      priority: priority || "none",
      assignee_type: "agent",
      assignee_id: agent,
      allow_duplicate: false
    };
    if (project) body.project_id = project;
    if (label) body.label_ids = [label];
    if (startDate) body.start_date = startDate;
    if (dueDate) body.due_date = dueDate;
    return body;
  }
  __name(buildIssueBody, "buildIssueBody");
  function issueLabelState(issue, label) {
    if (!label) return "none";
    if (!Array.isArray(issue?.labels)) return "unknown";
    return issue.labels.some((item) => item?.id === label) ? "applied" : "missing";
  }
  __name(issueLabelState, "issueLabelState");
  function cacheKey(c, id2) {
    return `task:${VERSION}:${c.api}:${c.workspace}:${id2}`;
  }
  __name(cacheKey, "cacheKey");
  async function findExisting(api2, id2) {
    for (let offset = 0; offset < 5e3; offset += 50) {
      const r = await api2("GET", `/api/issues/search?q=${encodeURIComponent(marker(id2))}&include_closed=true&limit=50&offset=${offset}`);
      if (r.status !== 200 || !Array.isArray(r.data?.issues)) throw Error("查询已有任务失败；已停止创建以防重复");
      const hit = r.data.issues.find((x2) => x2.id && owns(x2, id2));
      if (hit) return hit;
      if (r.data.issues.length < 50) return null;
    }
    throw Error("搜索结果过多，无法确认是否重复；请人工核对");
  }
  __name(findExisting, "findExisting");
  async function lookupSubmittedIssue(api2, item) {
    if (item.issueId) {
      const r = await api2("GET", `/api/issues/${encodeURIComponent(item.issueId)}`);
      if (r.status === 200) {
        if (!r.data?.id || r.data.id !== item.issueId) throw Error("任务响应 ID 不匹配");
        if (item.api || owns(r.data, item.bugId)) return r.data;
      } else if (r.status !== 404) throw Error(`任务状态查询失败（HTTP ${r.status}）`);
    }
    return item.bugId ? findExisting(api2, item.bugId) : null;
  }
  __name(lookupSubmittedIssue, "lookupSubmittedIssue");
  function issueStatusLabel(status) {
    const labels = { backlog: "待整理", todo: "待办", in_progress: "进行中", in_review: "待审核", done: "已完成", blocked: "已阻塞" };
    const value = typeof status === "string" ? status : status?.name;
    return labels[value] || value || "未知";
  }
  __name(issueStatusLabel, "issueStatusLabel");
  async function loadSubmittedStatuses(items, c, api2, report, current = () => true) {
    let next = 0;
    const worker = /* @__PURE__ */ __name(async () => {
      while (next < items.length && current()) {
        const item = items[next++];
        if (item.workspace !== c.workspace || item.api && item.api !== c.api) {
          report(item, { kind: "unavailable" });
          continue;
        }
        try {
          const issue = await lookupSubmittedIssue(api2, item);
          if (current()) await report(item, issue ? { kind: "ready", status: issue.status, issue } : { kind: "missing" });
        } catch (error) {
          if (current()) report(item, { kind: "error", error });
        }
      }
    }, "worker");
    await Promise.all(Array.from({ length: Math.min(4, items.length) }, worker));
  }
  __name(loadSubmittedStatuses, "loadSubmittedStatuses");
  async function submitOnce({ c, bug, body, api: api2, get, set, prepareBody }) {
    const key = cacheKey(c, bug.BugId);
    const record = get(key, null);
    if (record?.id) {
      const r2 = await api2("GET", `/api/issues/${encodeURIComponent(record.id)}`);
      if (r2.status === 200 && owns(r2.data, bug.BugId)) return { issue: r2.data, existing: true };
      throw Error("已有本地关联，但任务暂时无法核验；请检查权限、归档或标题修改，已停止重复创建");
    }
    const hit = await findExisting(api2, bug.BugId);
    if (hit) {
      set(key, { id: hit.id });
      return { issue: hit, existing: true };
    }
    if (record?.pending) throw Error("上次提交结果未确认，当前搜索仍未找到任务。请在 Multica 人工核对；脚本不会自动再次创建。");
    if (prepareBody) body = await prepareBody(body);
    set(key, { pending: true, time: (/* @__PURE__ */ new Date()).toISOString() });
    const r = await api2("POST", "/api/issues", body);
    let issue;
    if (r.status === 201 && owns(r.data, bug.BugId) && r.data.id) issue = r.data;
    else if (r.status === 409 && r.data?.code === "active_duplicate_issue" && r.data.issue?.id && owns(r.data.issue, bug.BugId)) issue = r.data.issue;
    else {
      if ([400, 401, 403, 404, 422, 429].includes(r.status)) set(key, null);
      throw Error(`创建未确认（HTTP ${r.status}）：${String(r.data?.error || "请在 Multica 核对后处理").slice(0, 250)}`);
    }
    set(key, { id: issue.id });
    return { issue, existing: r.status === 409 };
  }
  __name(submitOnce, "submitOnce");
  function issueHasSource(issue, mark) {
    return typeof issue?.title === "string" && (issue.title.includes(mark) || typeof issue.description === "string" && issue.description.includes(mark));
  }
  __name(issueHasSource, "issueHasSource");
  async function submitDraftOnce({ c, draft, body, api: api2, get, set, prepareBody }) {
    if (!draft?.sourceKey) throw Error("缺少稳定来源键，不能执行自动查重创建");
    const mark = sourceMarker(draft.sourceKey);
    if (!issueHasSource(body, mark)) throw Error("标题或描述缺少来源标记，无法可靠查重；请在信息捕获中重新生成");
    const key = `task-source:${VERSION}:${c.api}:${c.workspace}:${draft.sourceKey}`;
    const saved = get(key, null);
    if (saved?.id) {
      const response2 = await api2("GET", `/api/issues/${encodeURIComponent(saved.id)}`);
      if (response2.status === 200 && issueHasSource(response2.data, mark)) return { issue: response2.data, existing: true };
      throw Error("本地关联任务无法核验；已停止重复创建");
    }
    for (let offset = 0; offset < 5e3; offset += 50) {
      const path = `/api/issues/search?q=${encodeURIComponent(mark)}&include_closed=true&limit=50&offset=${offset}`;
      const response2 = await api2("GET", path);
      if (response2.status !== 200 || !Array.isArray(response2.data?.issues)) throw Error("查询已有任务失败；已停止创建以防重复");
      const found = response2.data.issues.find((issue2) => issue2.id && issueHasSource(issue2, mark));
      if (found) {
        set(key, { id: found.id });
        return { issue: found, existing: true };
      }
      if (response2.data.issues.length < 50) break;
      if (offset === 4950) throw Error("搜索结果过多，无法确认是否重复；请人工核对");
    }
    if (saved?.pending) throw Error("上次提交结果未确认；请先在 Multica 核对，脚本不会自动重发");
    const prepared = prepareBody ? await prepareBody(body) : body;
    set(key, { pending: true, time: (/* @__PURE__ */ new Date()).toISOString() });
    const response = await api2("POST", "/api/issues", prepared);
    let issue;
    if (response.status === 201 && response.data?.id && issueHasSource(response.data, mark)) issue = response.data;
    else if (response.status === 409 && response.data?.code === "active_duplicate_issue" && response.data.issue?.id && issueHasSource(response.data.issue, mark)) issue = response.data.issue;
    else {
      if ([400, 401, 403, 404, 422, 429].includes(response.status)) set(key, null);
      throw Error(`创建未确认（HTTP ${response.status}）：${String(response.data?.error || "请在 Multica 核对后处理").slice(0, 250)}`);
    }
    set(key, { id: issue.id });
    return { issue, existing: response.status === 409 };
  }
  __name(submitDraftOnce, "submitDraftOnce");
  async function submitManualOnce({ c, draft, body, api: api2, get, set, prepareBody }) {
    if (!draft?.draftId || draft.sourceKey) throw Error("手动草稿缺少本次捕获标识");
    const key = `task-manual:${VERSION}:${c.api}:${c.workspace}:${draft.draftId}`;
    const saved = get(key, null);
    if (saved?.id) {
      const response2 = await api2("GET", `/api/issues/${encodeURIComponent(saved.id)}`);
      if (response2.status === 200 && response2.data?.id === saved.id) return { issue: response2.data, existing: true };
      throw Error("本次手动草稿的已提交任务暂时无法核验；已停止重复创建");
    }
    if (saved?.pending) throw Error("本次手动草稿的提交结果未确认；请先在 Multica 核对");
    const prepared = prepareBody ? await prepareBody(body) : body;
    set(key, { pending: true, time: (/* @__PURE__ */ new Date()).toISOString() });
    const response = await api2("POST", "/api/issues", prepared);
    if (response.status !== 201 || !response.data?.id) {
      if ([400, 401, 403, 404, 422, 429].includes(response.status)) set(key, null);
      throw Error(`创建未确认（HTTP ${response.status}）；请在 Multica 核对后再操作`);
    }
    set(key, { id: response.data.id });
    return { issue: response.data, existing: false };
  }
  __name(submitManualOnce, "submitManualOnce");
  function submitTaskOnce(options2) {
    if (options2.draft.legacyBug) {
      if (!owns(options2.body, options2.draft.legacyBug.BugId)) throw Error("任务标题缺少 BugDone 查重标记，请在信息捕获中重新生成");
      return submitOnce({ ...options2, bug: options2.draft.legacyBug });
    }
    return options2.draft.sourceKey ? submitDraftOnce(options2) : submitManualOnce(options2);
  }
  __name(submitTaskOnce, "submitTaskOnce");

  // src/multica/feedback.js
  async function readRows(api2, path, label, valid) {
    const { status, data } = await api2("GET", path);
    if (status !== 200) throw Error(`${label}读取失败（HTTP ${status}）`);
    if (!Array.isArray(data) || !data.every(valid)) throw Error(`${label}响应格式异常`);
    return data;
  }
  __name(readRows, "readRows");
  function pathId(id2) {
    if (typeof id2 !== "string" || !id2.trim() || id2 === "." || id2 === "..") throw Error("无效的任务或运行 ID");
    return encodeURIComponent(id2);
  }
  __name(pathId, "pathId");
  function issueRow(issueId) {
    return (row) => typeof row?.id === "string" && row.id.trim() !== "" && (row.issue_id == null || row.issue_id === issueId);
  }
  __name(issueRow, "issueRow");
  async function loadRuns(api2, issueId) {
    return readRows(api2, `/api/issues/${pathId(issueId)}/task-runs`, "运行记录", issueRow(issueId));
  }
  __name(loadRuns, "loadRuns");
  async function loadComments(api2, issueId, summary = false) {
    return readRows(api2, `/api/issues/${pathId(issueId)}/comments` + (summary ? "?summary=true&limit=10" : ""), "评论", issueRow(issueId));
  }
  __name(loadComments, "loadComments");
  async function loadRunMessages(api2, runId, since = 0) {
    if (!Number.isInteger(since) || since < 0 || since > 2147483647) throw Error("无效的消息序号");
    const query = since ? `?since=${since}` : "";
    return readRows(
      api2,
      `/api/tasks/${pathId(runId)}/messages${query}`,
      "运行消息",
      (row) => Number.isInteger(row?.seq) && row.seq >= 0 && typeof row.type === "string" && (row.task_id == null || row.task_id === runId)
    );
  }
  __name(loadRunMessages, "loadRunMessages");
  function runState(run) {
    switch (run?.status) {
      case "deferred":
      case "queued":
      case "dispatched":
      case "waiting_local_directory":
        return "queued";
      case "running":
      case "completed":
      case "failed":
      case "cancelled":
        return run.status;
      default:
        return "unknown";
    }
  }
  __name(runState, "runState");
  function pickRun(runs) {
    let best = null, bestRank = -1, bestTime = 0;
    for (const run of runs) {
      const state = runState(run);
      const rank = state === "running" ? 2 : state === "queued" ? 1 : 0;
      const time = Date.parse(run.created_at || run.started_at || run.completed_at) || 0;
      if (rank > bestRank || rank === bestRank && time > bestTime) {
        best = run;
        bestRank = rank;
        bestTime = time;
      }
    }
    return best;
  }
  __name(pickRun, "pickRun");
  function plainMessage(message) {
    if (!message || message.hidden || message.role && message.role !== "assistant") return "";
    if (message.visibility && message.visibility !== "public") return "";
    if (message.type === "tool_use") {
      const name = message.tool;
      return typeof name === "string" && /^[\w.-]{1,128}$/.test(name) ? name : "";
    }
    if (message.type !== "text" || typeof message.content !== "string") return "";
    if (/<\/?(?:think(?:ing)?|reasoning|analysis|system|developer|tool_call)\b/i.test(message.content)) return "";
    const text2 = message.content.replace(/\bBearer\s+\S+|(?:token|password|api[_-]?key|secret)\s*[:=]\s*\S+|\b(?:sk-|ghp_)[\w-]{20,}/gi, "[已隐藏]").replace(/\s+/g, " ").trim();
    return text2.length > 240 ? text2.slice(0, 239).replace(/[\uD800-\uDBFF]$/, "") + "…" : text2;
  }
  __name(plainMessage, "plainMessage");
  async function loadTimeline(api2, issueId, workspace) {
    const { status, data } = await api2("GET", "/api/issues/" + pathId(issueId) + "/timeline");
    const rows = Array.isArray(data) ? data : data?.entries;
    if (status !== 200 || !Array.isArray(rows) || !rows.every((row) => issueRow(issueId)(row) && (!row.workspace_id || row.workspace_id === workspace))) throw Error("任务动态不可用");
    return rows.filter((r) => !r.deleted_at && !r.quick_action_id && !r.hidden && (r.type === "activity" || r.type === "comment"));
  }
  __name(loadTimeline, "loadTimeline");

  // src/multica/steps.js
  var sensitive = /password|passwd|secret|authorization|cookie|token|api[_-]?key|private[_-]?key/i;
  function display(value) {
    if (value == null) return "";
    let raw;
    try {
      raw = typeof value === "string" ? value : JSON.stringify(value, (k2, v2) => sensitive.test(k2) ? "[已隐藏]" : v2, 2);
    } catch {
      return "";
    }
    if (!raw || /<\/?(?:think(?:ing)?|reasoning|analysis|system|developer|tool_call)\b/i.test(raw)) return "";
    return raw.replace(/-----BEGIN [^-]*PRIVATE KEY-----[\s\S]*?(?:-----END [^-]*PRIVATE KEY-----|$)/g, "[已隐藏]").replace(/(?:authorization|(?:set-)?cookie)\s*:[^\r\n]*/gi, "[已隐藏]").replace(/\b(?:bearer|basic)\s+\S+|(?:token|password|passwd|api[_-]?key|secret)["']?\s*(?:[:=]\s*|\s+)(?:"[^"]*"|'[^']*'|\S+)|\b(?:sk-|gh[pousr]_|github_pat_)[\w-]{12,}/gi, "[已隐藏]").replace(/(https?:\/\/)[^/\s@]+@/gi, "$1[已隐藏]@").replace(/[A-Za-z0-9+/]{512,}={0,2}/g, "[长数据已隐藏]");
  }
  __name(display, "display");
  function pairing(row) {
    if (typeof row.call_id === "string" && row.call_id) return "id:" + row.call_id;
    return typeof row.tool === "string" && /^[\w.-]{1,128}$/.test(row.tool) ? "tool:" + row.tool : "";
  }
  __name(pairing, "pairing");
  function mergeSteps(previous, rows) {
    const steps = [...previous?.steps || []];
    let since = previous?.since ?? -1;
    const open = /* @__PURE__ */ new Map();
    function queue(step, index) {
      if (!step.pair || step.finished) return;
      if (!open.has(step.pair)) open.set(step.pair, []);
      open.get(step.pair).push(index);
    }
    __name(queue, "queue");
    steps.forEach(queue);
    for (const row of [...rows].sort((a, b2) => a.seq - b2.seq)) {
      if (row.seq <= since) continue;
      since = row.seq;
      if (row.hidden || row.redacted || row.restricted || row.visibility && row.visibility !== "public" || row.role && row.role !== "assistant" && !(row.type === "tool_result" && row.role === "tool")) continue;
      if (row.type === "tool_result") {
        const index = open.get(pairing(row))?.shift();
        if (index == null) continue;
        const output = row.tool_details_restricted || steps[index].restricted ? "" : display(row.output ?? row.content);
        steps[index] = {
          ...steps[index],
          finished: true,
          output: output.slice(0, 16e3),
          truncated: !!row.output_truncated || output.length > 16e3
        };
        continue;
      }
      const text2 = plainMessage(row);
      if (!text2) continue;
      const step = { seq: since, time: row.created_at, tool: row.type === "tool_use", text: text2 };
      if (step.tool) {
        step.pair = pairing(row);
        if (row.tool_details_restricted) {
          step.restricted = true;
          queue(step, steps.length);
          steps.push(step);
          continue;
        }
        const args = row.input;
        const command = args && typeof args === "object" && Object.keys(args).length === 1 && (args.command || args.cmd);
        const input = display(typeof command === "string" ? command : args);
        step.input = input.slice(0, 8e3);
        step.inputTruncated = input.length > 8e3;
        if (row.output != null) {
          const output = display(row.output);
          step.output = output.slice(0, 16e3);
          step.truncated = !!row.output_truncated || output.length > 16e3;
        }
        queue(step, steps.length);
      } else {
        const detail = display(row.content);
        step.text = plainMessage({ ...row, content: detail });
        step.detail = detail.slice(0, 16e3);
        step.truncated = detail.length > 16e3;
      }
      steps.push(step);
    }
    return { steps, since };
  }
  __name(mergeSteps, "mergeSteps");

  // src/history/board.js
  function summarize(data = {}, seen = 0) {
    const run = pickRun(data.runs || []), state = runState(run);
    const status = data.issue?.status?.name || data.issue?.status;
    const comments = (data.comments || []).filter((c) => !c.deleted_at && !c.quick_action_id);
    const agent = comments.filter((c) => c.author_type === "agent").at(-1);
    const stamp = Date.parse(agent?.created_at) || 0;
    const question = comments.findLast((c) => c.question_open && !c.question_answered_at && !c.question_dismissed);
    const active = state === "running" || state === "queued";
    let bucket = "attention";
    if (!question && active) bucket = "running";
    else if (!question && !["blocked", "in_review"].includes(status) && (state === "completed" || state === "unknown" && status === "done")) bucket = "done";
    if (data.kind && !data.issue) bucket = "unknown";
    return { run, state, status, bucket, active, comments, question, agent, stamp, unread: stamp > seen };
  }
  __name(summarize, "summarize");
  function refreshItems(items, config, api2, current, report, detail = false) {
    return loadSubmittedStatuses(items, config, api2, async (item, result) => {
      if (result.issue) {
        if (result.issue.workspace_id && result.issue.workspace_id !== config.workspace)
          return report(item, { kind: "unavailable" });
        const id2 = result.issue.id;
        const [runs, comments] = await Promise.allSettled([loadRuns(api2, id2), loadComments(api2, id2, !detail)]);
        if (!current()) return;
        result.runs = runs.value;
        result.comments = comments.value;
        result.partial = !runs.value || !comments.value;
        result.detail = detail;
      }
      report(item, result);
    }, current);
  }
  __name(refreshItems, "refreshItems");
  function dueItems(items, snapshot, now = Date.now()) {
    const active = [], rest = [];
    for (const item of items) {
      const data = snapshot(item);
      const interval = data.active ? 9500 : data.bucket === "done" ? 3e5 : 29500;
      if (!data.checked || now - data.checked >= interval)
        (data.active ? active : rest).push({ item, time: data.checked || 0 });
    }
    const oldest = /* @__PURE__ */ __name((a, b2) => a.time - b2.time, "oldest");
    active.sort(oldest);
    rest.sort(oldest);
    return [...active.slice(0, 8), ...rest, ...active.slice(8)].slice(0, 12).map(({ item }) => item);
  }
  __name(dueItems, "dueItems");
  function reconcileHistory(current, saved) {
    if (!Array.isArray(saved)) return current;
    const known = new Map(current.map((item) => [JSON.stringify(item), item]));
    return saved.filter((item) => item && typeof item === "object").slice(0, 100).map((item) => known.get(JSON.stringify(item)) || item);
  }
  __name(reconcileHistory, "reconcileHistory");

  // src/history/sites.js
  function submittedSourceUrl(item) {
    const safe = /* @__PURE__ */ __name((value) => {
      const url = locationOf(value);
      return url?.protocol === "https:" && !url.username && !url.password ? url.href : "";
    }, "safe");
    for (const value of [item?.detailUrl, item?.sourceUrl]) {
      const url = safe(value);
      if (url) return url;
    }
    const key = String(item?.sourceKey || "");
    let match = key.match(/^bugdone:([a-f\d]{32}):([a-f\d]{32})$/i);
    if (match) return shareURL({ ProjectId: match[1], BugId: match[2] });
    match = key.match(/^umeng-apm-crash:([a-f\d]{24}):(\d{5,25})$/i);
    if (match) return `https://apm.umeng.com/platform/${match[1]}/error_analysis/crash/detail/${match[2]}`;
    match = key.match(/^github-issues:([^:]+):([1-9]\d*)$/);
    if (match) {
      try {
        const parts = decodeURIComponent(match[1]).split("/");
        if (parts.length === 2 && parts.every((part) => /^[A-Za-z0-9_.-]+$/.test(part) && part !== "." && part !== ".."))
          return `https://github.com/${parts.map(encodeURIComponent).join("/")}/issues/${match[2]}`;
      } catch (_2) {
      }
    }
    return "";
  }
  __name(submittedSourceUrl, "submittedSourceUrl");
  function isCurrentSourceDetail(target, current) {
    const normalize = /* @__PURE__ */ __name((value) => {
      const url = locationOf(value);
      if (!url || url.protocol !== "https:" || url.username || url.password) return "";
      url.hash = "";
      url.pathname = url.pathname.replace(/\/+$/, "") || "/";
      return url.href;
    }, "normalize");
    const targetUrl = normalize(target), currentUrl = normalize(current);
    return !!targetUrl && targetUrl === currentUrl;
  }
  __name(isCurrentSourceDetail, "isCurrentSourceDetail");
  var PANEL_HANDOFF_NAME = "site-multica-bridge:panel-handoff:v1:processing";
  function panelHandoffState(value) {
    return value === PANEL_HANDOFF_NAME ? { open: true, tab: "processing" } : null;
  }
  __name(panelHandoffState, "panelHandoffState");
  function openSourceDetailWindow(value, openWindow) {
    const url = locationOf(value);
    if (!url || url.protocol !== "https:" || url.username || url.password || typeof openWindow !== "function") return false;
    const target = openWindow("about:blank", "_blank");
    if (!target) return false;
    try {
      target.name = PANEL_HANDOFF_NAME;
      target.opener = null;
      target.location.replace(url.href);
      return true;
    } catch (_2) {
      return false;
    }
  }
  __name(openSourceDetailWindow, "openSourceDetailWindow");
  function resolvePanelLaunchState(saved, handoff) {
    const tabs = /* @__PURE__ */ new Set(["bug", "multica", "processing", "settings", "profiles"]);
    const state = {
      open: typeof saved?.open === "boolean" ? saved.open : false,
      tab: tabs.has(saved?.tab) ? saved.tab : "bug"
    };
    return handoff?.open === true && handoff?.tab === "processing" ? { open: true, tab: "processing" } : state;
  }
  __name(resolvePanelLaunchState, "resolvePanelLaunchState");
  function multicaIssueWebUrl(config, item) {
    const identifier = String(item?.identifier || "").trim();
    const workspace = String(config?.workspaceAlias || "").trim().toLowerCase();
    if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(identifier) || !workspace) return "";
    const api2 = locationOf(config?.api);
    if (!api2 || !["https:", "http:"].includes(api2.protocol) || api2.username || api2.password || api2.search || api2.hash) return "";
    const itemApi = item?.api ? locationOf(item.api) : null;
    if (item?.api && (!itemApi || itemApi.origin !== api2.origin)) return "";
    if (item?.workspace && item.workspace !== config?.workspace) return "";
    if (api2.origin === "https://api.multica.ai") api2.hostname = "multica.ai";
    api2.pathname = `/${encodeURIComponent(workspace)}/issues/${encodeURIComponent(identifier)}`;
    return api2.href;
  }
  __name(multicaIssueWebUrl, "multicaIssueWebUrl");
  function multicaIssueOpenUrl(webUrl) {
    const url = locationOf(webUrl);
    const local = url?.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
    if (!url || url.protocol !== "https:" && !local || url.username || url.password) return "";
    return `multica://open/issue?url=${encodeURIComponent(url.href)}`;
  }
  __name(multicaIssueOpenUrl, "multicaIssueOpenUrl");
  function processingPageSite(url, profiles) {
    const parsed = locationOf(url);
    if (!parsed || parsed.protocol !== "https:") return { key: "unknown", label: "未识别来源" };
    const candidates = profiles.map((p) => ({ ...p, enabled: true }));
    const profile2 = selectSiteProfile(profiles, url) || selectSiteProfile(candidates, url) || profiles.find((p) => p.enabled && p.allowedOrigins.includes(parsed.origin)) || candidates.find((p) => p.allowedOrigins.includes(parsed.origin));
    return profile2 ? { key: `profile:${profile2.id}`, label: profile2.metadata?.name || profile2.id } : { key: `origin:${parsed.origin}`, label: parsed.hostname };
  }
  __name(processingPageSite, "processingPageSite");
  function processingItemSite(item, profiles) {
    const id2 = item.captureSiteId || (item.siteId && item.siteId !== "manual" ? item.siteId : "") || (item.bugId ? "bugdone" : profiles.find((p) => item.sourceKey?.startsWith(p.id + ":"))?.id);
    if (id2) return { key: `profile:${id2}`, label: profiles.find((p) => p.id === id2)?.metadata?.name || item.captureSiteName || id2 };
    return processingPageSite(submittedSourceUrl(item), profiles);
  }
  __name(processingItemSite, "processingItemSite");
  function processingSiteView(items, profiles, url, selection, previousPageKey) {
    const page = processingPageSite(url, profiles), options2 = /* @__PURE__ */ new Map([["all", { key: "all", label: "全部站点", count: items.length }]]);
    for (const profile2 of profiles) options2.set(`profile:${profile2.id}`, { key: `profile:${profile2.id}`, label: profile2.metadata?.name || profile2.id, count: 0 });
    if (!options2.has(page.key)) options2.set(page.key, { ...page, count: 0 });
    const grouped = items.map((item) => ({ item, site: processingItemSite(item, profiles) }));
    for (const { site } of grouped) {
      if (!options2.has(site.key)) options2.set(site.key, { ...site, count: 0 });
      options2.get(site.key).count++;
    }
    const selected = previousPageKey === page.key && options2.has(selection) ? selection : page.key;
    return { pageKey: page.key, selected, options: [...options2.values()], items: grouped.filter((x2) => selected === "all" || x2.site.key === selected).map((x2) => x2.item) };
  }
  __name(processingSiteView, "processingSiteView");
  function draftSourceDetailUrl(draft) {
    const profile2 = draft.profile || BUILTIN_PROFILES.find((p) => p.id === draft.siteId);
    const detailUrl = profile2 ? profileShareUrl(profile2, {
      siteId: draft.siteId,
      scopeId: draft.scopeId,
      recordId: draft.recordId,
      number: draft.number
    }) : "";
    return submittedSourceUrl({ detailUrl, sourceUrl: draft.sourceUrl, sourceKey: draft.sourceKey });
  }
  __name(draftSourceDetailUrl, "draftSourceDetailUrl");

  // src/multica/members.js
  var text = /* @__PURE__ */ __name((value) => typeof value === "string" ? value.trim() : "", "text");
  function profile(row) {
    return { userId: text(row.user_id || row.id), name: text(row.name), avatar: text(row.avatar_url) };
  }
  __name(profile, "profile");
  function createMemberDirectory() {
    let me2, members = /* @__PURE__ */ new Map(), nextCheck = 0, revision = 0;
    function refresh(api2, workspace, updated, force = false) {
      if (!force && Date.now() < nextCheck) return;
      const current = ++revision;
      nextCheck = Date.now() + 6e4;
      async function read(path, apply) {
        try {
          const { status, data } = await api2("GET", path);
          if (current !== revision || status !== 200) return;
          apply(data);
        } catch {
          return;
        }
        updated();
      }
      __name(read, "read");
      void read("/api/me", (data) => {
        if (text(data?.id)) me2 = profile(data);
      });
      void read("/api/workspaces/" + encodeURIComponent(workspace) + "/members", (data) => {
        const next = /* @__PURE__ */ new Map();
        for (const row of listItems(data, "members")) {
          if (!row || row.workspace_id && row.workspace_id !== workspace) continue;
          const member = profile(row);
          if (member.userId) next.set(member.userId, member);
          if (text(row.id)) next.set(row.id, member);
        }
        members = next;
      });
    }
    __name(refresh, "refresh");
    function resolve(comment) {
      const id2 = text(comment.author_id), member = members.get(id2);
      const self = !!me2 && (id2 === me2.userId || member?.userId === me2.userId);
      return {
        self,
        name: self && me2.name || member?.name || text(comment.author_name),
        avatar: self && me2.avatar || member?.avatar || text(comment.author_avatar_url)
      };
    }
    __name(resolve, "resolve");
    return { refresh, resolve };
  }
  __name(createMemberDirectory, "createMemberDirectory");

  // node_modules/marked/lib/marked.esm.js
  function L() {
    return { async: false, breaks: false, extensions: null, gfm: true, hooks: null, pedantic: false, renderer: null, silent: false, tokenizer: null, walkTokens: null };
  }
  __name(L, "L");
  var T = L();
  function Z(u) {
    T = u;
  }
  __name(Z, "Z");
  var C = { exec: /* @__PURE__ */ __name(() => null, "exec") };
  function k(u, e = "") {
    let t = typeof u == "string" ? u : u.source, n = { replace: /* @__PURE__ */ __name((r, i) => {
      let s = typeof i == "string" ? i : i.source;
      return s = s.replace(m.caret, "$1"), t = t.replace(r, s), n;
    }, "replace"), getRegex: /* @__PURE__ */ __name(() => new RegExp(t, e), "getRegex") };
    return n;
  }
  __name(k, "k");
  var me = (() => {
    try {
      return !!new RegExp("(?<=1)(?<!1)");
    } catch {
      return false;
    }
  })();
  var m = { codeRemoveIndent: /^(?: {1,4}| {0,3}\t)/gm, outputLinkReplace: /\\([\[\]])/g, indentCodeCompensation: /^(\s+)(?:```)/, beginningSpace: /^\s+/, endingHash: /#$/, startingSpaceChar: /^ /, endingSpaceChar: / $/, nonSpaceChar: /[^ ]/, newLineCharGlobal: /\n/g, tabCharGlobal: /\t/g, multipleSpaceGlobal: /\s+/g, blankLine: /^[ \t]*$/, doubleBlankLine: /\n[ \t]*\n[ \t]*$/, blockquoteStart: /^ {0,3}>/, blockquoteSetextReplace: /\n {0,3}((?:=+|-+) *)(?=\n|$)/g, blockquoteSetextReplace2: /^ {0,3}>[ \t]?/gm, listReplaceTabs: /^\t+/, listReplaceNesting: /^ {1,4}(?=( {4})*[^ ])/g, listIsTask: /^\[[ xX]\] +\S/, listReplaceTask: /^\[[ xX]\] +/, listTaskCheckbox: /\[[ xX]\]/, anyLine: /\n.*\n/, hrefBrackets: /^<(.*)>$/, tableDelimiter: /[:|]/, tableAlignChars: /^\||\| *$/g, tableRowBlankLine: /\n[ \t]*$/, tableAlignRight: /^ *-+: *$/, tableAlignCenter: /^ *:-+: *$/, tableAlignLeft: /^ *:-+ *$/, startATag: /^<a /i, endATag: /^<\/a>/i, startPreScriptTag: /^<(pre|code|kbd|script)(\s|>)/i, endPreScriptTag: /^<\/(pre|code|kbd|script)(\s|>)/i, startAngleBracket: /^</, endAngleBracket: />$/, pedanticHrefTitle: /^([^'"]*[^\s])\s+(['"])(.*)\2/, unicodeAlphaNumeric: /[\p{L}\p{N}]/u, escapeTest: /[&<>"']/, escapeReplace: /[&<>"']/g, escapeTestNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/, escapeReplaceNoEncode: /[<>"']|&(?!(#\d{1,7}|#[Xx][a-fA-F0-9]{1,6}|\w+);)/g, unescapeTest: /&(#(?:\d+)|(?:#x[0-9A-Fa-f]+)|(?:\w+));?/ig, caret: /(^|[^\[])\^/g, percentDecode: /%25/g, findPipe: /\|/g, splitPipe: / \|/, slashPipe: /\\\|/g, carriageReturn: /\r\n|\r/g, spaceLine: /^ +$/gm, notSpaceStart: /^\S*/, endingNewline: /\n$/, listItemRegex: /* @__PURE__ */ __name((u) => new RegExp(`^( {0,3}${u})((?:[	 ][^\\n]*)?(?:\\n|$))`), "listItemRegex"), nextBulletRegex: /* @__PURE__ */ __name((u) => new RegExp(`^ {0,${Math.min(3, u - 1)}}(?:[*+-]|\\d{1,9}[.)])((?:[ 	][^\\n]*)?(?:\\n|$))`), "nextBulletRegex"), hrRegex: /* @__PURE__ */ __name((u) => new RegExp(`^ {0,${Math.min(3, u - 1)}}((?:- *){3,}|(?:_ *){3,}|(?:\\* *){3,})(?:\\n+|$)`), "hrRegex"), fencesBeginRegex: /* @__PURE__ */ __name((u) => new RegExp(`^ {0,${Math.min(3, u - 1)}}(?:\`\`\`|~~~)`), "fencesBeginRegex"), headingBeginRegex: /* @__PURE__ */ __name((u) => new RegExp(`^ {0,${Math.min(3, u - 1)}}#`), "headingBeginRegex"), htmlBeginRegex: /* @__PURE__ */ __name((u) => new RegExp(`^ {0,${Math.min(3, u - 1)}}<(?:[a-z].*>|!--)`, "i"), "htmlBeginRegex") };
  var xe = /^(?:[ \t]*(?:\n|$))+/;
  var be = /^((?: {4}| {0,3}\t)[^\n]+(?:\n(?:[ \t]*(?:\n|$))*)?)+/;
  var Re = /^ {0,3}(`{3,}(?=[^`\n]*(?:\n|$))|~{3,})([^\n]*)(?:\n|$)(?:|([\s\S]*?)(?:\n|$))(?: {0,3}\1[~`]* *(?=\n|$)|$)/;
  var I = /^ {0,3}((?:-[\t ]*){3,}|(?:_[ \t]*){3,}|(?:\*[ \t]*){3,})(?:\n+|$)/;
  var Te = /^ {0,3}(#{1,6})(?=\s|$)(.*)(?:\n+|$)/;
  var N = /(?:[*+-]|\d{1,9}[.)])/;
  var re = /^(?!bull |blockCode|fences|blockquote|heading|html|table)((?:.|\n(?!\s*?\n|bull |blockCode|fences|blockquote|heading|html|table))+?)\n {0,3}(=+|-+) *(?:\n+|$)/;
  var se = k(re).replace(/bull/g, N).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/\|table/g, "").getRegex();
  var Oe = k(re).replace(/bull/g, N).replace(/blockCode/g, /(?: {4}| {0,3}\t)/).replace(/fences/g, / {0,3}(?:`{3,}|~{3,})/).replace(/blockquote/g, / {0,3}>/).replace(/heading/g, / {0,3}#{1,6}/).replace(/html/g, / {0,3}<[^\n>]+>\n/).replace(/table/g, / {0,3}\|?(?:[:\- ]*\|)+[\:\- ]*\n/).getRegex();
  var Q = /^([^\n]+(?:\n(?!hr|heading|lheading|blockquote|fences|list|html|table| +\n)[^\n]+)*)/;
  var we = /^[^\n]+/;
  var F = /(?!\s*\])(?:\\[\s\S]|[^\[\]\\])+/;
  var ye = k(/^ {0,3}\[(label)\]: *(?:\n[ \t]*)?([^<\s][^\s]*|<.*?>)(?:(?: +(?:\n[ \t]*)?| *\n[ \t]*)(title))? *(?:\n+|$)/).replace("label", F).replace("title", /(?:"(?:\\"?|[^"\\])*"|'[^'\n]*(?:\n[^'\n]+)*\n?'|\([^()]*\))/).getRegex();
  var Pe = k(/^( {0,3}bull)([ \t][^\n]+?)?(?:\n|$)/).replace(/bull/g, N).getRegex();
  var v = "address|article|aside|base|basefont|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|search|section|summary|table|tbody|td|tfoot|th|thead|title|tr|track|ul";
  var j = /<!--(?:-?>|[\s\S]*?(?:-->|$))/;
  var Se = k("^ {0,3}(?:<(script|pre|style|textarea)[\\s>][\\s\\S]*?(?:</\\1>[^\\n]*\\n+|$)|comment[^\\n]*(\\n+|$)|<\\?[\\s\\S]*?(?:\\?>\\n*|$)|<![A-Z][\\s\\S]*?(?:>\\n*|$)|<!\\[CDATA\\[[\\s\\S]*?(?:\\]\\]>\\n*|$)|</?(tag)(?: +|\\n|/?>)[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|<(?!script|pre|style|textarea)([a-z][\\w-]*)(?:attribute)*? */?>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$)|</(?!script|pre|style|textarea)[a-z][\\w-]*\\s*>(?=[ \\t]*(?:\\n|$))[\\s\\S]*?(?:(?:\\n[ 	]*)+\\n|$))", "i").replace("comment", j).replace("tag", v).replace("attribute", / +[a-zA-Z:_][\w.:-]*(?: *= *"[^"\n]*"| *= *'[^'\n]*'| *= *[^\s"'=<>`]+)?/).getRegex();
  var ie = k(Q).replace("hr", I).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("|table", "").replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", v).getRegex();
  var $e = k(/^( {0,3}> ?(paragraph|[^\n]*)(?:\n|$))+/).replace("paragraph", ie).getRegex();
  var U = { blockquote: $e, code: be, def: ye, fences: Re, heading: Te, hr: I, html: Se, lheading: se, list: Pe, newline: xe, paragraph: ie, table: C, text: we };
  var te = k("^ *([^\\n ].*)\\n {0,3}((?:\\| *)?:?-+:? *(?:\\| *:?-+:? *)*(?:\\| *)?)(?:\\n((?:(?! *\\n|hr|heading|blockquote|code|fences|list|html).*(?:\\n|$))*)\\n*|$)").replace("hr", I).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("blockquote", " {0,3}>").replace("code", "(?: {4}| {0,3}	)[^\\n]").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", v).getRegex();
  var _e = { ...U, lheading: Oe, table: te, paragraph: k(Q).replace("hr", I).replace("heading", " {0,3}#{1,6}(?:\\s|$)").replace("|lheading", "").replace("table", te).replace("blockquote", " {0,3}>").replace("fences", " {0,3}(?:`{3,}(?=[^`\\n]*\\n)|~{3,})[^\\n]*\\n").replace("list", " {0,3}(?:[*+-]|1[.)]) ").replace("html", "</?(?:tag)(?: +|\\n|/?>)|<(?:script|pre|style|textarea|!--)").replace("tag", v).getRegex() };
  var Le = { ...U, html: k(`^ *(?:comment *(?:\\n|\\s*$)|<(tag)[\\s\\S]+?</\\1> *(?:\\n{2,}|\\s*$)|<tag(?:"[^"]*"|'[^']*'|\\s[^'"/>\\s]*)*?/?> *(?:\\n{2,}|\\s*$))`).replace("comment", j).replace(/tag/g, "(?!(?:a|em|strong|small|s|cite|q|dfn|abbr|data|time|code|var|samp|kbd|sub|sup|i|b|u|mark|ruby|rt|rp|bdi|bdo|span|br|wbr|ins|del|img)\\b)\\w+(?!:|[^\\w\\s@]*@)\\b").getRegex(), def: /^ *\[([^\]]+)\]: *<?([^\s>]+)>?(?: +(["(][^\n]+[")]))? *(?:\n+|$)/, heading: /^(#{1,6})(.*)(?:\n+|$)/, fences: C, lheading: /^(.+?)\n {0,3}(=+|-+) *(?:\n+|$)/, paragraph: k(Q).replace("hr", I).replace("heading", ` *#{1,6} *[^
]`).replace("lheading", se).replace("|table", "").replace("blockquote", " {0,3}>").replace("|fences", "").replace("|list", "").replace("|html", "").replace("|tag", "").getRegex() };
  var Me = /^\\([!"#$%&'()*+,\-./:;<=>?@\[\]\\^_`{|}~])/;
  var ze = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/;
  var oe = /^( {2,}|\\)\n(?!\s*$)/;
  var Ae = /^(`+|[^`])(?:(?= {2,}\n)|[\s\S]*?(?:(?=[\\<!\[`*_]|\b_|$)|[^ ](?= {2,}\n)))/;
  var D = /[\p{P}\p{S}]/u;
  var K = /[\s\p{P}\p{S}]/u;
  var ae = /[^\s\p{P}\p{S}]/u;
  var Ce = k(/^((?![*_])punctSpace)/, "u").replace(/punctSpace/g, K).getRegex();
  var le = /(?!~)[\p{P}\p{S}]/u;
  var Ie = /(?!~)[\s\p{P}\p{S}]/u;
  var Ee = /(?:[^\s\p{P}\p{S}]|~)/u;
  var Be = k(/link|precode-code|html/, "g").replace("link", /\[(?:[^\[\]`]|(?<a>`+)[^`]+\k<a>(?!`))*?\]\((?:\\[\s\S]|[^\\\(\)]|\((?:\\[\s\S]|[^\\\(\)])*\))*\)/).replace("precode-", me ? "(?<!`)()" : "(^^|[^`])").replace("code", /(?<b>`+)[^`]+\k<b>(?!`)/).replace("html", /<(?! )[^<>]*?>/).getRegex();
  var ue = /^(?:\*+(?:((?!\*)punct)|[^\s*]))|^_+(?:((?!_)punct)|([^\s_]))/;
  var qe = k(ue, "u").replace(/punct/g, D).getRegex();
  var ve = k(ue, "u").replace(/punct/g, le).getRegex();
  var pe = "^[^_*]*?__[^_*]*?\\*[^_*]*?(?=__)|[^*]+(?=[^*])|(?!\\*)punct(\\*+)(?=[\\s]|$)|notPunctSpace(\\*+)(?!\\*)(?=punctSpace|$)|(?!\\*)punctSpace(\\*+)(?=notPunctSpace)|[\\s](\\*+)(?!\\*)(?=punct)|(?!\\*)punct(\\*+)(?!\\*)(?=punct)|notPunctSpace(\\*+)(?=notPunctSpace)";
  var De = k(pe, "gu").replace(/notPunctSpace/g, ae).replace(/punctSpace/g, K).replace(/punct/g, D).getRegex();
  var He = k(pe, "gu").replace(/notPunctSpace/g, Ee).replace(/punctSpace/g, Ie).replace(/punct/g, le).getRegex();
  var Ze = k("^[^_*]*?\\*\\*[^_*]*?_[^_*]*?(?=\\*\\*)|[^_]+(?=[^_])|(?!_)punct(_+)(?=[\\s]|$)|notPunctSpace(_+)(?!_)(?=punctSpace|$)|(?!_)punctSpace(_+)(?=notPunctSpace)|[\\s](_+)(?!_)(?=punct)|(?!_)punct(_+)(?!_)(?=punct)", "gu").replace(/notPunctSpace/g, ae).replace(/punctSpace/g, K).replace(/punct/g, D).getRegex();
  var Ge = k(/\\(punct)/, "gu").replace(/punct/g, D).getRegex();
  var Ne = k(/^<(scheme:[^\s\x00-\x1f<>]*|email)>/).replace("scheme", /[a-zA-Z][a-zA-Z0-9+.-]{1,31}/).replace("email", /[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+(@)[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+(?![-_])/).getRegex();
  var Qe = k(j).replace("(?:-->|$)", "-->").getRegex();
  var Fe = k("^comment|^</[a-zA-Z][\\w:-]*\\s*>|^<[a-zA-Z][\\w-]*(?:attribute)*?\\s*/?>|^<\\?[\\s\\S]*?\\?>|^<![a-zA-Z]+\\s[\\s\\S]*?>|^<!\\[CDATA\\[[\\s\\S]*?\\]\\]>").replace("comment", Qe).replace("attribute", /\s+[a-zA-Z:_][\w.:-]*(?:\s*=\s*"[^"]*"|\s*=\s*'[^']*'|\s*=\s*[^\s"'=<>`]+)?/).getRegex();
  var q = /(?:\[(?:\\[\s\S]|[^\[\]\\])*\]|\\[\s\S]|`+[^`]*?`+(?!`)|[^\[\]\\`])*?/;
  var je = k(/^!?\[(label)\]\(\s*(href)(?:(?:[ \t]*(?:\n[ \t]*)?)(title))?\s*\)/).replace("label", q).replace("href", /<(?:\\.|[^\n<>\\])+>|[^ \t\n\x00-\x1f]*/).replace("title", /"(?:\\"?|[^"\\])*"|'(?:\\'?|[^'\\])*'|\((?:\\\)?|[^)\\])*\)/).getRegex();
  var ce = k(/^!?\[(label)\]\[(ref)\]/).replace("label", q).replace("ref", F).getRegex();
  var he = k(/^!?\[(ref)\](?:\[\])?/).replace("ref", F).getRegex();
  var Ue = k("reflink|nolink(?!\\()", "g").replace("reflink", ce).replace("nolink", he).getRegex();
  var ne = /[hH][tT][tT][pP][sS]?|[fF][tT][pP]/;
  var W = { _backpedal: C, anyPunctuation: Ge, autolink: Ne, blockSkip: Be, br: oe, code: ze, del: C, emStrongLDelim: qe, emStrongRDelimAst: De, emStrongRDelimUnd: Ze, escape: Me, link: je, nolink: he, punctuation: Ce, reflink: ce, reflinkSearch: Ue, tag: Fe, text: Ae, url: C };
  var Ke = { ...W, link: k(/^!?\[(label)\]\((.*?)\)/).replace("label", q).getRegex(), reflink: k(/^!?\[(label)\]\s*\[([^\]]*)\]/).replace("label", q).getRegex() };
  var G = { ...W, emStrongRDelimAst: He, emStrongLDelim: ve, url: k(/^((?:protocol):\/\/|www\.)(?:[a-zA-Z0-9\-]+\.?)+[^\s<]*|^email/).replace("protocol", ne).replace("email", /[A-Za-z0-9._+-]+(@)[a-zA-Z0-9-_]+(?:\.[a-zA-Z0-9-_]*[a-zA-Z0-9])+(?![-_])/).getRegex(), _backpedal: /(?:[^?!.,:;*_'"~()&]+|\([^)]*\)|&(?![a-zA-Z0-9]+;$)|[?!.,:;*_'"~)]+(?!$))+/, del: /^(~~?)(?=[^\s~])((?:\\[\s\S]|[^\\])*?(?:\\[\s\S]|[^\s~\\]))\1(?=[^~]|$)/, text: k(/^([`~]+|[^`~])(?:(?= {2,}\n)|(?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)|[\s\S]*?(?:(?=[\\<!\[`*~_]|\b_|protocol:\/\/|www\.|$)|[^ ](?= {2,}\n)|[^a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-](?=[a-zA-Z0-9.!#$%&'*+\/=?_`{\|}~-]+@)))/).replace("protocol", ne).getRegex() };
  var We = { ...G, br: k(oe).replace("{2,}", "*").getRegex(), text: k(G.text).replace("\\b_", "\\b_| {2,}\\n").replace(/\{2,\}/g, "*").getRegex() };
  var E = { normal: U, gfm: _e, pedantic: Le };
  var M = { normal: W, gfm: G, breaks: We, pedantic: Ke };
  var Xe = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  var ke = /* @__PURE__ */ __name((u) => Xe[u], "ke");
  function w(u, e) {
    if (e) {
      if (m.escapeTest.test(u)) return u.replace(m.escapeReplace, ke);
    } else if (m.escapeTestNoEncode.test(u)) return u.replace(m.escapeReplaceNoEncode, ke);
    return u;
  }
  __name(w, "w");
  function X(u) {
    try {
      u = encodeURI(u).replace(m.percentDecode, "%");
    } catch {
      return null;
    }
    return u;
  }
  __name(X, "X");
  function J(u, e) {
    let t = u.replace(m.findPipe, (i, s, a) => {
      let o = false, l = s;
      for (; --l >= 0 && a[l] === "\\"; ) o = !o;
      return o ? "|" : " |";
    }), n = t.split(m.splitPipe), r = 0;
    if (n[0].trim() || n.shift(), n.length > 0 && !n.at(-1)?.trim() && n.pop(), e) if (n.length > e) n.splice(e);
    else for (; n.length < e; ) n.push("");
    for (; r < n.length; r++) n[r] = n[r].trim().replace(m.slashPipe, "|");
    return n;
  }
  __name(J, "J");
  function z(u, e, t) {
    let n = u.length;
    if (n === 0) return "";
    let r = 0;
    for (; r < n; ) {
      let i = u.charAt(n - r - 1);
      if (i === e && !t) r++;
      else if (i !== e && t) r++;
      else break;
    }
    return u.slice(0, n - r);
  }
  __name(z, "z");
  function de(u, e) {
    if (u.indexOf(e[1]) === -1) return -1;
    let t = 0;
    for (let n = 0; n < u.length; n++) if (u[n] === "\\") n++;
    else if (u[n] === e[0]) t++;
    else if (u[n] === e[1] && (t--, t < 0)) return n;
    return t > 0 ? -2 : -1;
  }
  __name(de, "de");
  function ge(u, e, t, n, r) {
    let i = e.href, s = e.title || null, a = u[1].replace(r.other.outputLinkReplace, "$1");
    n.state.inLink = true;
    let o = { type: u[0].charAt(0) === "!" ? "image" : "link", raw: t, href: i, title: s, text: a, tokens: n.inlineTokens(a) };
    return n.state.inLink = false, o;
  }
  __name(ge, "ge");
  function Je(u, e, t) {
    let n = u.match(t.other.indentCodeCompensation);
    if (n === null) return e;
    let r = n[1];
    return e.split(`
`).map((i) => {
      let s = i.match(t.other.beginningSpace);
      if (s === null) return i;
      let [a] = s;
      return a.length >= r.length ? i.slice(r.length) : i;
    }).join(`
`);
  }
  __name(Je, "Je");
  var _a;
  var y = (_a = class {
    constructor(e) {
      __publicField(this, "options");
      __publicField(this, "rules");
      __publicField(this, "lexer");
      this.options = e || T;
    }
    space(e) {
      let t = this.rules.block.newline.exec(e);
      if (t && t[0].length > 0) return { type: "space", raw: t[0] };
    }
    code(e) {
      let t = this.rules.block.code.exec(e);
      if (t) {
        let n = t[0].replace(this.rules.other.codeRemoveIndent, "");
        return { type: "code", raw: t[0], codeBlockStyle: "indented", text: this.options.pedantic ? n : z(n, `
`) };
      }
    }
    fences(e) {
      let t = this.rules.block.fences.exec(e);
      if (t) {
        let n = t[0], r = Je(n, t[3] || "", this.rules);
        return { type: "code", raw: n, lang: t[2] ? t[2].trim().replace(this.rules.inline.anyPunctuation, "$1") : t[2], text: r };
      }
    }
    heading(e) {
      let t = this.rules.block.heading.exec(e);
      if (t) {
        let n = t[2].trim();
        if (this.rules.other.endingHash.test(n)) {
          let r = z(n, "#");
          (this.options.pedantic || !r || this.rules.other.endingSpaceChar.test(r)) && (n = r.trim());
        }
        return { type: "heading", raw: t[0], depth: t[1].length, text: n, tokens: this.lexer.inline(n) };
      }
    }
    hr(e) {
      let t = this.rules.block.hr.exec(e);
      if (t) return { type: "hr", raw: z(t[0], `
`) };
    }
    blockquote(e) {
      let t = this.rules.block.blockquote.exec(e);
      if (t) {
        let n = z(t[0], `
`).split(`
`), r = "", i = "", s = [];
        for (; n.length > 0; ) {
          let a = false, o = [], l;
          for (l = 0; l < n.length; l++) if (this.rules.other.blockquoteStart.test(n[l])) o.push(n[l]), a = true;
          else if (!a) o.push(n[l]);
          else break;
          n = n.slice(l);
          let p = o.join(`
`), c = p.replace(this.rules.other.blockquoteSetextReplace, `
    $1`).replace(this.rules.other.blockquoteSetextReplace2, "");
          r = r ? `${r}
${p}` : p, i = i ? `${i}
${c}` : c;
          let g = this.lexer.state.top;
          if (this.lexer.state.top = true, this.lexer.blockTokens(c, s, true), this.lexer.state.top = g, n.length === 0) break;
          let h = s.at(-1);
          if (h?.type === "code") break;
          if (h?.type === "blockquote") {
            let R = h, f = R.raw + `
` + n.join(`
`), O = this.blockquote(f);
            s[s.length - 1] = O, r = r.substring(0, r.length - R.raw.length) + O.raw, i = i.substring(0, i.length - R.text.length) + O.text;
            break;
          } else if (h?.type === "list") {
            let R = h, f = R.raw + `
` + n.join(`
`), O = this.list(f);
            s[s.length - 1] = O, r = r.substring(0, r.length - h.raw.length) + O.raw, i = i.substring(0, i.length - R.raw.length) + O.raw, n = f.substring(s.at(-1).raw.length).split(`
`);
            continue;
          }
        }
        return { type: "blockquote", raw: r, tokens: s, text: i };
      }
    }
    list(e) {
      let t = this.rules.block.list.exec(e);
      if (t) {
        let n = t[1].trim(), r = n.length > 1, i = { type: "list", raw: "", ordered: r, start: r ? +n.slice(0, -1) : "", loose: false, items: [] };
        n = r ? `\\d{1,9}\\${n.slice(-1)}` : `\\${n}`, this.options.pedantic && (n = r ? n : "[*+-]");
        let s = this.rules.other.listItemRegex(n), a = false;
        for (; e; ) {
          let l = false, p = "", c = "";
          if (!(t = s.exec(e)) || this.rules.block.hr.test(e)) break;
          p = t[0], e = e.substring(p.length);
          let g = t[2].split(`
`, 1)[0].replace(this.rules.other.listReplaceTabs, (O) => " ".repeat(3 * O.length)), h = e.split(`
`, 1)[0], R = !g.trim(), f = 0;
          if (this.options.pedantic ? (f = 2, c = g.trimStart()) : R ? f = t[1].length + 1 : (f = t[2].search(this.rules.other.nonSpaceChar), f = f > 4 ? 1 : f, c = g.slice(f), f += t[1].length), R && this.rules.other.blankLine.test(h) && (p += h + `
`, e = e.substring(h.length + 1), l = true), !l) {
            let O = this.rules.other.nextBulletRegex(f), V = this.rules.other.hrRegex(f), Y = this.rules.other.fencesBeginRegex(f), ee = this.rules.other.headingBeginRegex(f), fe = this.rules.other.htmlBeginRegex(f);
            for (; e; ) {
              let H = e.split(`
`, 1)[0], A;
              if (h = H, this.options.pedantic ? (h = h.replace(this.rules.other.listReplaceNesting, "  "), A = h) : A = h.replace(this.rules.other.tabCharGlobal, "    "), Y.test(h) || ee.test(h) || fe.test(h) || O.test(h) || V.test(h)) break;
              if (A.search(this.rules.other.nonSpaceChar) >= f || !h.trim()) c += `
` + A.slice(f);
              else {
                if (R || g.replace(this.rules.other.tabCharGlobal, "    ").search(this.rules.other.nonSpaceChar) >= 4 || Y.test(g) || ee.test(g) || V.test(g)) break;
                c += `
` + h;
              }
              !R && !h.trim() && (R = true), p += H + `
`, e = e.substring(H.length + 1), g = A.slice(f);
            }
          }
          i.loose || (a ? i.loose = true : this.rules.other.doubleBlankLine.test(p) && (a = true)), i.items.push({ type: "list_item", raw: p, task: !!this.options.gfm && this.rules.other.listIsTask.test(c), loose: false, text: c, tokens: [] }), i.raw += p;
        }
        let o = i.items.at(-1);
        if (o) o.raw = o.raw.trimEnd(), o.text = o.text.trimEnd();
        else return;
        i.raw = i.raw.trimEnd();
        for (let l of i.items) {
          if (this.lexer.state.top = false, l.tokens = this.lexer.blockTokens(l.text, []), l.task) {
            if (l.text = l.text.replace(this.rules.other.listReplaceTask, ""), l.tokens[0]?.type === "text" || l.tokens[0]?.type === "paragraph") {
              l.tokens[0].raw = l.tokens[0].raw.replace(this.rules.other.listReplaceTask, ""), l.tokens[0].text = l.tokens[0].text.replace(this.rules.other.listReplaceTask, "");
              for (let c = this.lexer.inlineQueue.length - 1; c >= 0; c--) if (this.rules.other.listIsTask.test(this.lexer.inlineQueue[c].src)) {
                this.lexer.inlineQueue[c].src = this.lexer.inlineQueue[c].src.replace(this.rules.other.listReplaceTask, "");
                break;
              }
            }
            let p = this.rules.other.listTaskCheckbox.exec(l.raw);
            if (p) {
              let c = { type: "checkbox", raw: p[0] + " ", checked: p[0] !== "[ ]" };
              l.checked = c.checked, i.loose ? l.tokens[0] && ["paragraph", "text"].includes(l.tokens[0].type) && "tokens" in l.tokens[0] && l.tokens[0].tokens ? (l.tokens[0].raw = c.raw + l.tokens[0].raw, l.tokens[0].text = c.raw + l.tokens[0].text, l.tokens[0].tokens.unshift(c)) : l.tokens.unshift({ type: "paragraph", raw: c.raw, text: c.raw, tokens: [c] }) : l.tokens.unshift(c);
            }
          }
          if (!i.loose) {
            let p = l.tokens.filter((g) => g.type === "space"), c = p.length > 0 && p.some((g) => this.rules.other.anyLine.test(g.raw));
            i.loose = c;
          }
        }
        if (i.loose) for (let l of i.items) {
          l.loose = true;
          for (let p of l.tokens) p.type === "text" && (p.type = "paragraph");
        }
        return i;
      }
    }
    html(e) {
      let t = this.rules.block.html.exec(e);
      if (t) return { type: "html", block: true, raw: t[0], pre: t[1] === "pre" || t[1] === "script" || t[1] === "style", text: t[0] };
    }
    def(e) {
      let t = this.rules.block.def.exec(e);
      if (t) {
        let n = t[1].toLowerCase().replace(this.rules.other.multipleSpaceGlobal, " "), r = t[2] ? t[2].replace(this.rules.other.hrefBrackets, "$1").replace(this.rules.inline.anyPunctuation, "$1") : "", i = t[3] ? t[3].substring(1, t[3].length - 1).replace(this.rules.inline.anyPunctuation, "$1") : t[3];
        return { type: "def", tag: n, raw: t[0], href: r, title: i };
      }
    }
    table(e) {
      let t = this.rules.block.table.exec(e);
      if (!t || !this.rules.other.tableDelimiter.test(t[2])) return;
      let n = J(t[1]), r = t[2].replace(this.rules.other.tableAlignChars, "").split("|"), i = t[3]?.trim() ? t[3].replace(this.rules.other.tableRowBlankLine, "").split(`
`) : [], s = { type: "table", raw: t[0], header: [], align: [], rows: [] };
      if (n.length === r.length) {
        for (let a of r) this.rules.other.tableAlignRight.test(a) ? s.align.push("right") : this.rules.other.tableAlignCenter.test(a) ? s.align.push("center") : this.rules.other.tableAlignLeft.test(a) ? s.align.push("left") : s.align.push(null);
        for (let a = 0; a < n.length; a++) s.header.push({ text: n[a], tokens: this.lexer.inline(n[a]), header: true, align: s.align[a] });
        for (let a of i) s.rows.push(J(a, s.header.length).map((o, l) => ({ text: o, tokens: this.lexer.inline(o), header: false, align: s.align[l] })));
        return s;
      }
    }
    lheading(e) {
      let t = this.rules.block.lheading.exec(e);
      if (t) return { type: "heading", raw: t[0], depth: t[2].charAt(0) === "=" ? 1 : 2, text: t[1], tokens: this.lexer.inline(t[1]) };
    }
    paragraph(e) {
      let t = this.rules.block.paragraph.exec(e);
      if (t) {
        let n = t[1].charAt(t[1].length - 1) === `
` ? t[1].slice(0, -1) : t[1];
        return { type: "paragraph", raw: t[0], text: n, tokens: this.lexer.inline(n) };
      }
    }
    text(e) {
      let t = this.rules.block.text.exec(e);
      if (t) return { type: "text", raw: t[0], text: t[0], tokens: this.lexer.inline(t[0]) };
    }
    escape(e) {
      let t = this.rules.inline.escape.exec(e);
      if (t) return { type: "escape", raw: t[0], text: t[1] };
    }
    tag(e) {
      let t = this.rules.inline.tag.exec(e);
      if (t) return !this.lexer.state.inLink && this.rules.other.startATag.test(t[0]) ? this.lexer.state.inLink = true : this.lexer.state.inLink && this.rules.other.endATag.test(t[0]) && (this.lexer.state.inLink = false), !this.lexer.state.inRawBlock && this.rules.other.startPreScriptTag.test(t[0]) ? this.lexer.state.inRawBlock = true : this.lexer.state.inRawBlock && this.rules.other.endPreScriptTag.test(t[0]) && (this.lexer.state.inRawBlock = false), { type: "html", raw: t[0], inLink: this.lexer.state.inLink, inRawBlock: this.lexer.state.inRawBlock, block: false, text: t[0] };
    }
    link(e) {
      let t = this.rules.inline.link.exec(e);
      if (t) {
        let n = t[2].trim();
        if (!this.options.pedantic && this.rules.other.startAngleBracket.test(n)) {
          if (!this.rules.other.endAngleBracket.test(n)) return;
          let s = z(n.slice(0, -1), "\\");
          if ((n.length - s.length) % 2 === 0) return;
        } else {
          let s = de(t[2], "()");
          if (s === -2) return;
          if (s > -1) {
            let o = (t[0].indexOf("!") === 0 ? 5 : 4) + t[1].length + s;
            t[2] = t[2].substring(0, s), t[0] = t[0].substring(0, o).trim(), t[3] = "";
          }
        }
        let r = t[2], i = "";
        if (this.options.pedantic) {
          let s = this.rules.other.pedanticHrefTitle.exec(r);
          s && (r = s[1], i = s[3]);
        } else i = t[3] ? t[3].slice(1, -1) : "";
        return r = r.trim(), this.rules.other.startAngleBracket.test(r) && (this.options.pedantic && !this.rules.other.endAngleBracket.test(n) ? r = r.slice(1) : r = r.slice(1, -1)), ge(t, { href: r && r.replace(this.rules.inline.anyPunctuation, "$1"), title: i && i.replace(this.rules.inline.anyPunctuation, "$1") }, t[0], this.lexer, this.rules);
      }
    }
    reflink(e, t) {
      let n;
      if ((n = this.rules.inline.reflink.exec(e)) || (n = this.rules.inline.nolink.exec(e))) {
        let r = (n[2] || n[1]).replace(this.rules.other.multipleSpaceGlobal, " "), i = t[r.toLowerCase()];
        if (!i) {
          let s = n[0].charAt(0);
          return { type: "text", raw: s, text: s };
        }
        return ge(n, i, n[0], this.lexer, this.rules);
      }
    }
    emStrong(e, t, n = "") {
      let r = this.rules.inline.emStrongLDelim.exec(e);
      if (!r || r[3] && n.match(this.rules.other.unicodeAlphaNumeric)) return;
      if (!(r[1] || r[2] || "") || !n || this.rules.inline.punctuation.exec(n)) {
        let s = [...r[0]].length - 1, a, o, l = s, p = 0, c = r[0][0] === "*" ? this.rules.inline.emStrongRDelimAst : this.rules.inline.emStrongRDelimUnd;
        for (c.lastIndex = 0, t = t.slice(-1 * e.length + s); (r = c.exec(t)) != null; ) {
          if (a = r[1] || r[2] || r[3] || r[4] || r[5] || r[6], !a) continue;
          if (o = [...a].length, r[3] || r[4]) {
            l += o;
            continue;
          } else if ((r[5] || r[6]) && s % 3 && !((s + o) % 3)) {
            p += o;
            continue;
          }
          if (l -= o, l > 0) continue;
          o = Math.min(o, o + l + p);
          let g = [...r[0]][0].length, h = e.slice(0, s + r.index + g + o);
          if (Math.min(s, o) % 2) {
            let f = h.slice(1, -1);
            return { type: "em", raw: h, text: f, tokens: this.lexer.inlineTokens(f) };
          }
          let R = h.slice(2, -2);
          return { type: "strong", raw: h, text: R, tokens: this.lexer.inlineTokens(R) };
        }
      }
    }
    codespan(e) {
      let t = this.rules.inline.code.exec(e);
      if (t) {
        let n = t[2].replace(this.rules.other.newLineCharGlobal, " "), r = this.rules.other.nonSpaceChar.test(n), i = this.rules.other.startingSpaceChar.test(n) && this.rules.other.endingSpaceChar.test(n);
        return r && i && (n = n.substring(1, n.length - 1)), { type: "codespan", raw: t[0], text: n };
      }
    }
    br(e) {
      let t = this.rules.inline.br.exec(e);
      if (t) return { type: "br", raw: t[0] };
    }
    del(e) {
      let t = this.rules.inline.del.exec(e);
      if (t) return { type: "del", raw: t[0], text: t[2], tokens: this.lexer.inlineTokens(t[2]) };
    }
    autolink(e) {
      let t = this.rules.inline.autolink.exec(e);
      if (t) {
        let n, r;
        return t[2] === "@" ? (n = t[1], r = "mailto:" + n) : (n = t[1], r = n), { type: "link", raw: t[0], text: n, href: r, tokens: [{ type: "text", raw: n, text: n }] };
      }
    }
    url(e) {
      let t;
      if (t = this.rules.inline.url.exec(e)) {
        let n, r;
        if (t[2] === "@") n = t[0], r = "mailto:" + n;
        else {
          let i;
          do
            i = t[0], t[0] = this.rules.inline._backpedal.exec(t[0])?.[0] ?? "";
          while (i !== t[0]);
          n = t[0], t[1] === "www." ? r = "http://" + t[0] : r = t[0];
        }
        return { type: "link", raw: t[0], text: n, href: r, tokens: [{ type: "text", raw: n, text: n }] };
      }
    }
    inlineText(e) {
      let t = this.rules.inline.text.exec(e);
      if (t) {
        let n = this.lexer.state.inRawBlock;
        return { type: "text", raw: t[0], text: t[0], escaped: n };
      }
    }
  }, __name(_a, "y"), _a);
  var _a2;
  var x = (_a2 = class {
    constructor(e) {
      __publicField(this, "tokens");
      __publicField(this, "options");
      __publicField(this, "state");
      __publicField(this, "inlineQueue");
      __publicField(this, "tokenizer");
      this.tokens = [], this.tokens.links = /* @__PURE__ */ Object.create(null), this.options = e || T, this.options.tokenizer = this.options.tokenizer || new y(), this.tokenizer = this.options.tokenizer, this.tokenizer.options = this.options, this.tokenizer.lexer = this, this.inlineQueue = [], this.state = { inLink: false, inRawBlock: false, top: true };
      let t = { other: m, block: E.normal, inline: M.normal };
      this.options.pedantic ? (t.block = E.pedantic, t.inline = M.pedantic) : this.options.gfm && (t.block = E.gfm, this.options.breaks ? t.inline = M.breaks : t.inline = M.gfm), this.tokenizer.rules = t;
    }
    static get rules() {
      return { block: E, inline: M };
    }
    static lex(e, t) {
      return new _a2(t).lex(e);
    }
    static lexInline(e, t) {
      return new _a2(t).inlineTokens(e);
    }
    lex(e) {
      e = e.replace(m.carriageReturn, `
`), this.blockTokens(e, this.tokens);
      for (let t = 0; t < this.inlineQueue.length; t++) {
        let n = this.inlineQueue[t];
        this.inlineTokens(n.src, n.tokens);
      }
      return this.inlineQueue = [], this.tokens;
    }
    blockTokens(e, t = [], n = false) {
      for (this.options.pedantic && (e = e.replace(m.tabCharGlobal, "    ").replace(m.spaceLine, "")); e; ) {
        let r;
        if (this.options.extensions?.block?.some((s) => (r = s.call({ lexer: this }, e, t)) ? (e = e.substring(r.raw.length), t.push(r), true) : false)) continue;
        if (r = this.tokenizer.space(e)) {
          e = e.substring(r.raw.length);
          let s = t.at(-1);
          r.raw.length === 1 && s !== void 0 ? s.raw += `
` : t.push(r);
          continue;
        }
        if (r = this.tokenizer.code(e)) {
          e = e.substring(r.raw.length);
          let s = t.at(-1);
          s?.type === "paragraph" || s?.type === "text" ? (s.raw += (s.raw.endsWith(`
`) ? "" : `
`) + r.raw, s.text += `
` + r.text, this.inlineQueue.at(-1).src = s.text) : t.push(r);
          continue;
        }
        if (r = this.tokenizer.fences(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.heading(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.hr(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.blockquote(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.list(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.html(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.def(e)) {
          e = e.substring(r.raw.length);
          let s = t.at(-1);
          s?.type === "paragraph" || s?.type === "text" ? (s.raw += (s.raw.endsWith(`
`) ? "" : `
`) + r.raw, s.text += `
` + r.raw, this.inlineQueue.at(-1).src = s.text) : this.tokens.links[r.tag] || (this.tokens.links[r.tag] = { href: r.href, title: r.title }, t.push(r));
          continue;
        }
        if (r = this.tokenizer.table(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        if (r = this.tokenizer.lheading(e)) {
          e = e.substring(r.raw.length), t.push(r);
          continue;
        }
        let i = e;
        if (this.options.extensions?.startBlock) {
          let s = 1 / 0, a = e.slice(1), o;
          this.options.extensions.startBlock.forEach((l) => {
            o = l.call({ lexer: this }, a), typeof o == "number" && o >= 0 && (s = Math.min(s, o));
          }), s < 1 / 0 && s >= 0 && (i = e.substring(0, s + 1));
        }
        if (this.state.top && (r = this.tokenizer.paragraph(i))) {
          let s = t.at(-1);
          n && s?.type === "paragraph" ? (s.raw += (s.raw.endsWith(`
`) ? "" : `
`) + r.raw, s.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = s.text) : t.push(r), n = i.length !== e.length, e = e.substring(r.raw.length);
          continue;
        }
        if (r = this.tokenizer.text(e)) {
          e = e.substring(r.raw.length);
          let s = t.at(-1);
          s?.type === "text" ? (s.raw += (s.raw.endsWith(`
`) ? "" : `
`) + r.raw, s.text += `
` + r.text, this.inlineQueue.pop(), this.inlineQueue.at(-1).src = s.text) : t.push(r);
          continue;
        }
        if (e) {
          let s = "Infinite loop on byte: " + e.charCodeAt(0);
          if (this.options.silent) {
            console.error(s);
            break;
          } else throw new Error(s);
        }
      }
      return this.state.top = true, t;
    }
    inline(e, t = []) {
      return this.inlineQueue.push({ src: e, tokens: t }), t;
    }
    inlineTokens(e, t = []) {
      let n = e, r = null;
      if (this.tokens.links) {
        let o = Object.keys(this.tokens.links);
        if (o.length > 0) for (; (r = this.tokenizer.rules.inline.reflinkSearch.exec(n)) != null; ) o.includes(r[0].slice(r[0].lastIndexOf("[") + 1, -1)) && (n = n.slice(0, r.index) + "[" + "a".repeat(r[0].length - 2) + "]" + n.slice(this.tokenizer.rules.inline.reflinkSearch.lastIndex));
      }
      for (; (r = this.tokenizer.rules.inline.anyPunctuation.exec(n)) != null; ) n = n.slice(0, r.index) + "++" + n.slice(this.tokenizer.rules.inline.anyPunctuation.lastIndex);
      let i;
      for (; (r = this.tokenizer.rules.inline.blockSkip.exec(n)) != null; ) i = r[2] ? r[2].length : 0, n = n.slice(0, r.index + i) + "[" + "a".repeat(r[0].length - i - 2) + "]" + n.slice(this.tokenizer.rules.inline.blockSkip.lastIndex);
      n = this.options.hooks?.emStrongMask?.call({ lexer: this }, n) ?? n;
      let s = false, a = "";
      for (; e; ) {
        s || (a = ""), s = false;
        let o;
        if (this.options.extensions?.inline?.some((p) => (o = p.call({ lexer: this }, e, t)) ? (e = e.substring(o.raw.length), t.push(o), true) : false)) continue;
        if (o = this.tokenizer.escape(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.tag(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.link(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.reflink(e, this.tokens.links)) {
          e = e.substring(o.raw.length);
          let p = t.at(-1);
          o.type === "text" && p?.type === "text" ? (p.raw += o.raw, p.text += o.text) : t.push(o);
          continue;
        }
        if (o = this.tokenizer.emStrong(e, n, a)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.codespan(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.br(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.del(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (o = this.tokenizer.autolink(e)) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        if (!this.state.inLink && (o = this.tokenizer.url(e))) {
          e = e.substring(o.raw.length), t.push(o);
          continue;
        }
        let l = e;
        if (this.options.extensions?.startInline) {
          let p = 1 / 0, c = e.slice(1), g;
          this.options.extensions.startInline.forEach((h) => {
            g = h.call({ lexer: this }, c), typeof g == "number" && g >= 0 && (p = Math.min(p, g));
          }), p < 1 / 0 && p >= 0 && (l = e.substring(0, p + 1));
        }
        if (o = this.tokenizer.inlineText(l)) {
          e = e.substring(o.raw.length), o.raw.slice(-1) !== "_" && (a = o.raw.slice(-1)), s = true;
          let p = t.at(-1);
          p?.type === "text" ? (p.raw += o.raw, p.text += o.text) : t.push(o);
          continue;
        }
        if (e) {
          let p = "Infinite loop on byte: " + e.charCodeAt(0);
          if (this.options.silent) {
            console.error(p);
            break;
          } else throw new Error(p);
        }
      }
      return t;
    }
  }, __name(_a2, "u"), _a2);
  var _a3;
  var P = (_a3 = class {
    constructor(e) {
      __publicField(this, "options");
      __publicField(this, "parser");
      this.options = e || T;
    }
    space(e) {
      return "";
    }
    code({ text: e, lang: t, escaped: n }) {
      let r = (t || "").match(m.notSpaceStart)?.[0], i = e.replace(m.endingNewline, "") + `
`;
      return r ? '<pre><code class="language-' + w(r) + '">' + (n ? i : w(i, true)) + `</code></pre>
` : "<pre><code>" + (n ? i : w(i, true)) + `</code></pre>
`;
    }
    blockquote({ tokens: e }) {
      return `<blockquote>
${this.parser.parse(e)}</blockquote>
`;
    }
    html({ text: e }) {
      return e;
    }
    def(e) {
      return "";
    }
    heading({ tokens: e, depth: t }) {
      return `<h${t}>${this.parser.parseInline(e)}</h${t}>
`;
    }
    hr(e) {
      return `<hr>
`;
    }
    list(e) {
      let t = e.ordered, n = e.start, r = "";
      for (let a = 0; a < e.items.length; a++) {
        let o = e.items[a];
        r += this.listitem(o);
      }
      let i = t ? "ol" : "ul", s = t && n !== 1 ? ' start="' + n + '"' : "";
      return "<" + i + s + `>
` + r + "</" + i + `>
`;
    }
    listitem(e) {
      return `<li>${this.parser.parse(e.tokens)}</li>
`;
    }
    checkbox({ checked: e }) {
      return "<input " + (e ? 'checked="" ' : "") + 'disabled="" type="checkbox"> ';
    }
    paragraph({ tokens: e }) {
      return `<p>${this.parser.parseInline(e)}</p>
`;
    }
    table(e) {
      let t = "", n = "";
      for (let i = 0; i < e.header.length; i++) n += this.tablecell(e.header[i]);
      t += this.tablerow({ text: n });
      let r = "";
      for (let i = 0; i < e.rows.length; i++) {
        let s = e.rows[i];
        n = "";
        for (let a = 0; a < s.length; a++) n += this.tablecell(s[a]);
        r += this.tablerow({ text: n });
      }
      return r && (r = `<tbody>${r}</tbody>`), `<table>
<thead>
` + t + `</thead>
` + r + `</table>
`;
    }
    tablerow({ text: e }) {
      return `<tr>
${e}</tr>
`;
    }
    tablecell(e) {
      let t = this.parser.parseInline(e.tokens), n = e.header ? "th" : "td";
      return (e.align ? `<${n} align="${e.align}">` : `<${n}>`) + t + `</${n}>
`;
    }
    strong({ tokens: e }) {
      return `<strong>${this.parser.parseInline(e)}</strong>`;
    }
    em({ tokens: e }) {
      return `<em>${this.parser.parseInline(e)}</em>`;
    }
    codespan({ text: e }) {
      return `<code>${w(e, true)}</code>`;
    }
    br(e) {
      return "<br>";
    }
    del({ tokens: e }) {
      return `<del>${this.parser.parseInline(e)}</del>`;
    }
    link({ href: e, title: t, tokens: n }) {
      let r = this.parser.parseInline(n), i = X(e);
      if (i === null) return r;
      e = i;
      let s = '<a href="' + e + '"';
      return t && (s += ' title="' + w(t) + '"'), s += ">" + r + "</a>", s;
    }
    image({ href: e, title: t, text: n, tokens: r }) {
      r && (n = this.parser.parseInline(r, this.parser.textRenderer));
      let i = X(e);
      if (i === null) return w(n);
      e = i;
      let s = `<img src="${e}" alt="${n}"`;
      return t && (s += ` title="${w(t)}"`), s += ">", s;
    }
    text(e) {
      return "tokens" in e && e.tokens ? this.parser.parseInline(e.tokens) : "escaped" in e && e.escaped ? e.text : w(e.text);
    }
  }, __name(_a3, "P"), _a3);
  var _a4;
  var $ = (_a4 = class {
    strong({ text: e }) {
      return e;
    }
    em({ text: e }) {
      return e;
    }
    codespan({ text: e }) {
      return e;
    }
    del({ text: e }) {
      return e;
    }
    html({ text: e }) {
      return e;
    }
    text({ text: e }) {
      return e;
    }
    link({ text: e }) {
      return "" + e;
    }
    image({ text: e }) {
      return "" + e;
    }
    br() {
      return "";
    }
    checkbox({ raw: e }) {
      return e;
    }
  }, __name(_a4, "$"), _a4);
  var _a5;
  var b = (_a5 = class {
    constructor(e) {
      __publicField(this, "options");
      __publicField(this, "renderer");
      __publicField(this, "textRenderer");
      this.options = e || T, this.options.renderer = this.options.renderer || new P(), this.renderer = this.options.renderer, this.renderer.options = this.options, this.renderer.parser = this, this.textRenderer = new $();
    }
    static parse(e, t) {
      return new _a5(t).parse(e);
    }
    static parseInline(e, t) {
      return new _a5(t).parseInline(e);
    }
    parse(e) {
      let t = "";
      for (let n = 0; n < e.length; n++) {
        let r = e[n];
        if (this.options.extensions?.renderers?.[r.type]) {
          let s = r, a = this.options.extensions.renderers[s.type].call({ parser: this }, s);
          if (a !== false || !["space", "hr", "heading", "code", "table", "blockquote", "list", "html", "def", "paragraph", "text"].includes(s.type)) {
            t += a || "";
            continue;
          }
        }
        let i = r;
        switch (i.type) {
          case "space": {
            t += this.renderer.space(i);
            break;
          }
          case "hr": {
            t += this.renderer.hr(i);
            break;
          }
          case "heading": {
            t += this.renderer.heading(i);
            break;
          }
          case "code": {
            t += this.renderer.code(i);
            break;
          }
          case "table": {
            t += this.renderer.table(i);
            break;
          }
          case "blockquote": {
            t += this.renderer.blockquote(i);
            break;
          }
          case "list": {
            t += this.renderer.list(i);
            break;
          }
          case "checkbox": {
            t += this.renderer.checkbox(i);
            break;
          }
          case "html": {
            t += this.renderer.html(i);
            break;
          }
          case "def": {
            t += this.renderer.def(i);
            break;
          }
          case "paragraph": {
            t += this.renderer.paragraph(i);
            break;
          }
          case "text": {
            t += this.renderer.text(i);
            break;
          }
          default: {
            let s = 'Token with "' + i.type + '" type was not found.';
            if (this.options.silent) return console.error(s), "";
            throw new Error(s);
          }
        }
      }
      return t;
    }
    parseInline(e, t = this.renderer) {
      let n = "";
      for (let r = 0; r < e.length; r++) {
        let i = e[r];
        if (this.options.extensions?.renderers?.[i.type]) {
          let a = this.options.extensions.renderers[i.type].call({ parser: this }, i);
          if (a !== false || !["escape", "html", "link", "image", "strong", "em", "codespan", "br", "del", "text"].includes(i.type)) {
            n += a || "";
            continue;
          }
        }
        let s = i;
        switch (s.type) {
          case "escape": {
            n += t.text(s);
            break;
          }
          case "html": {
            n += t.html(s);
            break;
          }
          case "link": {
            n += t.link(s);
            break;
          }
          case "image": {
            n += t.image(s);
            break;
          }
          case "checkbox": {
            n += t.checkbox(s);
            break;
          }
          case "strong": {
            n += t.strong(s);
            break;
          }
          case "em": {
            n += t.em(s);
            break;
          }
          case "codespan": {
            n += t.codespan(s);
            break;
          }
          case "br": {
            n += t.br(s);
            break;
          }
          case "del": {
            n += t.del(s);
            break;
          }
          case "text": {
            n += t.text(s);
            break;
          }
          default: {
            let a = 'Token with "' + s.type + '" type was not found.';
            if (this.options.silent) return console.error(a), "";
            throw new Error(a);
          }
        }
      }
      return n;
    }
  }, __name(_a5, "u"), _a5);
  var _a6;
  var S = (_a6 = class {
    constructor(e) {
      __publicField(this, "options");
      __publicField(this, "block");
      this.options = e || T;
    }
    preprocess(e) {
      return e;
    }
    postprocess(e) {
      return e;
    }
    processAllTokens(e) {
      return e;
    }
    emStrongMask(e) {
      return e;
    }
    provideLexer() {
      return this.block ? x.lex : x.lexInline;
    }
    provideParser() {
      return this.block ? b.parse : b.parseInline;
    }
  }, __name(_a6, "S"), __publicField(_a6, "passThroughHooks", /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens", "emStrongMask"])), __publicField(_a6, "passThroughHooksRespectAsync", /* @__PURE__ */ new Set(["preprocess", "postprocess", "processAllTokens"])), _a6);
  var _a7;
  var B = (_a7 = class {
    constructor(...e) {
      __publicField(this, "defaults", L());
      __publicField(this, "options", this.setOptions);
      __publicField(this, "parse", this.parseMarkdown(true));
      __publicField(this, "parseInline", this.parseMarkdown(false));
      __publicField(this, "Parser", b);
      __publicField(this, "Renderer", P);
      __publicField(this, "TextRenderer", $);
      __publicField(this, "Lexer", x);
      __publicField(this, "Tokenizer", y);
      __publicField(this, "Hooks", S);
      this.use(...e);
    }
    walkTokens(e, t) {
      let n = [];
      for (let r of e) switch (n = n.concat(t.call(this, r)), r.type) {
        case "table": {
          let i = r;
          for (let s of i.header) n = n.concat(this.walkTokens(s.tokens, t));
          for (let s of i.rows) for (let a of s) n = n.concat(this.walkTokens(a.tokens, t));
          break;
        }
        case "list": {
          let i = r;
          n = n.concat(this.walkTokens(i.items, t));
          break;
        }
        default: {
          let i = r;
          this.defaults.extensions?.childTokens?.[i.type] ? this.defaults.extensions.childTokens[i.type].forEach((s) => {
            let a = i[s].flat(1 / 0);
            n = n.concat(this.walkTokens(a, t));
          }) : i.tokens && (n = n.concat(this.walkTokens(i.tokens, t)));
        }
      }
      return n;
    }
    use(...e) {
      let t = this.defaults.extensions || { renderers: {}, childTokens: {} };
      return e.forEach((n) => {
        let r = { ...n };
        if (r.async = this.defaults.async || r.async || false, n.extensions && (n.extensions.forEach((i) => {
          if (!i.name) throw new Error("extension name required");
          if ("renderer" in i) {
            let s = t.renderers[i.name];
            s ? t.renderers[i.name] = function(...a) {
              let o = i.renderer.apply(this, a);
              return o === false && (o = s.apply(this, a)), o;
            } : t.renderers[i.name] = i.renderer;
          }
          if ("tokenizer" in i) {
            if (!i.level || i.level !== "block" && i.level !== "inline") throw new Error("extension level must be 'block' or 'inline'");
            let s = t[i.level];
            s ? s.unshift(i.tokenizer) : t[i.level] = [i.tokenizer], i.start && (i.level === "block" ? t.startBlock ? t.startBlock.push(i.start) : t.startBlock = [i.start] : i.level === "inline" && (t.startInline ? t.startInline.push(i.start) : t.startInline = [i.start]));
          }
          "childTokens" in i && i.childTokens && (t.childTokens[i.name] = i.childTokens);
        }), r.extensions = t), n.renderer) {
          let i = this.defaults.renderer || new P(this.defaults);
          for (let s in n.renderer) {
            if (!(s in i)) throw new Error(`renderer '${s}' does not exist`);
            if (["options", "parser"].includes(s)) continue;
            let a = s, o = n.renderer[a], l = i[a];
            i[a] = (...p) => {
              let c = o.apply(i, p);
              return c === false && (c = l.apply(i, p)), c || "";
            };
          }
          r.renderer = i;
        }
        if (n.tokenizer) {
          let i = this.defaults.tokenizer || new y(this.defaults);
          for (let s in n.tokenizer) {
            if (!(s in i)) throw new Error(`tokenizer '${s}' does not exist`);
            if (["options", "rules", "lexer"].includes(s)) continue;
            let a = s, o = n.tokenizer[a], l = i[a];
            i[a] = (...p) => {
              let c = o.apply(i, p);
              return c === false && (c = l.apply(i, p)), c;
            };
          }
          r.tokenizer = i;
        }
        if (n.hooks) {
          let i = this.defaults.hooks || new S();
          for (let s in n.hooks) {
            if (!(s in i)) throw new Error(`hook '${s}' does not exist`);
            if (["options", "block"].includes(s)) continue;
            let a = s, o = n.hooks[a], l = i[a];
            S.passThroughHooks.has(s) ? i[a] = (p) => {
              if (this.defaults.async && S.passThroughHooksRespectAsync.has(s)) return (async () => {
                let g = await o.call(i, p);
                return l.call(i, g);
              })();
              let c = o.call(i, p);
              return l.call(i, c);
            } : i[a] = (...p) => {
              if (this.defaults.async) return (async () => {
                let g = await o.apply(i, p);
                return g === false && (g = await l.apply(i, p)), g;
              })();
              let c = o.apply(i, p);
              return c === false && (c = l.apply(i, p)), c;
            };
          }
          r.hooks = i;
        }
        if (n.walkTokens) {
          let i = this.defaults.walkTokens, s = n.walkTokens;
          r.walkTokens = function(a) {
            let o = [];
            return o.push(s.call(this, a)), i && (o = o.concat(i.call(this, a))), o;
          };
        }
        this.defaults = { ...this.defaults, ...r };
      }), this;
    }
    setOptions(e) {
      return this.defaults = { ...this.defaults, ...e }, this;
    }
    lexer(e, t) {
      return x.lex(e, t ?? this.defaults);
    }
    parser(e, t) {
      return b.parse(e, t ?? this.defaults);
    }
    parseMarkdown(e) {
      return (n, r) => {
        let i = { ...r }, s = { ...this.defaults, ...i }, a = this.onError(!!s.silent, !!s.async);
        if (this.defaults.async === true && i.async === false) return a(new Error("marked(): The async option was set to true by an extension. Remove async: false from the parse options object to return a Promise."));
        if (typeof n > "u" || n === null) return a(new Error("marked(): input parameter is undefined or null"));
        if (typeof n != "string") return a(new Error("marked(): input parameter is of type " + Object.prototype.toString.call(n) + ", string expected"));
        if (s.hooks && (s.hooks.options = s, s.hooks.block = e), s.async) return (async () => {
          let o = s.hooks ? await s.hooks.preprocess(n) : n, p = await (s.hooks ? await s.hooks.provideLexer() : e ? x.lex : x.lexInline)(o, s), c = s.hooks ? await s.hooks.processAllTokens(p) : p;
          s.walkTokens && await Promise.all(this.walkTokens(c, s.walkTokens));
          let h = await (s.hooks ? await s.hooks.provideParser() : e ? b.parse : b.parseInline)(c, s);
          return s.hooks ? await s.hooks.postprocess(h) : h;
        })().catch(a);
        try {
          s.hooks && (n = s.hooks.preprocess(n));
          let l = (s.hooks ? s.hooks.provideLexer() : e ? x.lex : x.lexInline)(n, s);
          s.hooks && (l = s.hooks.processAllTokens(l)), s.walkTokens && this.walkTokens(l, s.walkTokens);
          let c = (s.hooks ? s.hooks.provideParser() : e ? b.parse : b.parseInline)(l, s);
          return s.hooks && (c = s.hooks.postprocess(c)), c;
        } catch (o) {
          return a(o);
        }
      };
    }
    onError(e, t) {
      return (n) => {
        if (n.message += `
Please report this to https://github.com/markedjs/marked.`, e) {
          let r = "<p>An error occurred:</p><pre>" + w(n.message + "", true) + "</pre>";
          return t ? Promise.resolve(r) : r;
        }
        if (t) return Promise.reject(n);
        throw n;
      };
    }
  }, __name(_a7, "B"), _a7);
  var _ = new B();
  function d(u, e) {
    return _.parse(u, e);
  }
  __name(d, "d");
  d.options = d.setOptions = function(u) {
    return _.setOptions(u), d.defaults = _.defaults, Z(d.defaults), d;
  };
  d.getDefaults = L;
  d.defaults = T;
  d.use = function(...u) {
    return _.use(...u), d.defaults = _.defaults, Z(d.defaults), d;
  };
  d.walkTokens = function(u, e) {
    return _.walkTokens(u, e);
  };
  d.parseInline = _.parseInline;
  d.Parser = b;
  d.parser = b.parse;
  d.Renderer = P;
  d.TextRenderer = $;
  d.Lexer = x;
  d.lexer = x.lex;
  d.Tokenizer = y;
  d.Hooks = S;
  d.parse = d;
  var Dt = d.options;
  var Ht = d.setOptions;
  var Zt = d.use;
  var Gt = d.walkTokens;
  var Nt = d.parseInline;
  var Ft = b.parse;
  var jt = x.lex;

  // src/ui/markdown.js
  var options = { gfm: true, breaks: true };
  var tags = /* @__PURE__ */ new Map([
    ["paragraph", "p"],
    ["blockquote", "blockquote"],
    ["list_item", "li"],
    ["strong", "strong"],
    ["em", "em"],
    ["del", "del"],
    ["codespan", "code"],
    ["hr", "hr"],
    ["br", "br"]
  ]);
  function linkUrl(href) {
    try {
      const url = new URL(href);
      if (["https:", "http:"].includes(url.protocol) && !url.username && !url.password) return url.href;
    } catch {
    }
    return "";
  }
  __name(linkUrl, "linkUrl");
  function tableRows(token) {
    return [token.header, ...token.rows];
  }
  __name(tableRows, "tableRows");
  function renderMarkdown(content, doc = document) {
    const source = String(content ?? "");
    const element = /* @__PURE__ */ __name((tag) => doc.createElement(tag), "element");
    const root = element("div");
    root.className = "board-body board-markdown";
    function append(parent, tokens) {
      for (const token of tokens) {
        if (token.type === "space") continue;
        if (token.type === "checkbox") {
          parent.append(token.checked ? "☑ " : "☐ ");
          continue;
        }
        if (token.type === "table") {
          const wrap = element("div"), table = element("table");
          wrap.className = "markdown-table";
          for (const [i, cells] of tableRows(token).entries()) {
            const row = element("tr");
            for (const cell of cells) {
              const td = element(i ? "td" : "th");
              if (cell.align) td.style.textAlign = cell.align;
              append(td, cell.tokens);
              row.append(td);
            }
            table.append(row);
          }
          wrap.append(table);
          parent.append(wrap);
          continue;
        }
        if (token.type === "code") {
          const pre = element("pre"), code = element("code");
          code.textContent = token.text;
          pre.append(code);
          parent.append(pre);
          continue;
        }
        let tag = tags.get(token.type);
        if (token.type === "heading") tag = "h" + token.depth;
        if (token.type === "list") tag = token.ordered ? "ol" : "ul";
        const image = token.type === "image";
        const href = (image || token.type === "link") && linkUrl(token.href);
        if (href) tag = "a";
        const el = tag ? element(tag) : parent;
        if (href) {
          el.href = href;
          el.target = "_blank";
          el.rel = "noopener noreferrer";
          el.title = href;
        }
        if (image) el.append("↗ " + (token.text || href || "Image"));
        else if (token.type === "list") {
          if (token.ordered) el.start = token.start;
          append(el, token.items);
        } else if (token.tokens) append(el, token.tokens);
        else if (token.text) el.append(token.text);
        if (token.type === "list_item" && token.task) el.className = "markdown-task";
        if (tag) parent.append(el);
      }
    }
    __name(append, "append");
    try {
      append(root, x.lex(source, options));
    } catch {
      root.className = "board-body";
      root.textContent = source;
    }
    return root;
  }
  __name(renderMarkdown, "renderMarkdown");
  function markdownSummary(content) {
    const source = String(content ?? "").slice(0, 1e3);
    function plain(tokens) {
      return tokens.map((token) => {
        if (token.type === "space" || token.type === "br") return " ";
        if (token.type === "list") return token.items.map((item) => plain(item.tokens)).join(" ") + " ";
        if (token.type === "table") return tableRows(token).flatMap((row) => row.map((cell) => plain(cell.tokens))).join(" ") + " ";
        const text2 = token.tokens ? plain(token.tokens) : token.text || "";
        return ["heading", "paragraph", "blockquote", "code"].includes(token.type) ? text2 + " " : text2;
      }).join("");
    }
    __name(plain, "plain");
    try {
      return plain(x.lex(source, options)).replace(/\s+/g, " ").trim();
    } catch {
      return source;
    }
  }
  __name(markdownSummary, "markdownSummary");

  // src/ui/activity.js
  function activityRows(ctx, data, api2, all) {
    const { t, agentName, agentImage } = ctx;
    function actor(type, id2, name, avatar) {
      if (type === "member") {
        const member = ctx.member({ author_id: id2, author_name: name, author_avatar_url: avatar });
        return { name: member.name || t("成员", "Member") + (id2 ? " · " + String(id2).slice(0, 6) : ""), image: avatarSource(member.avatar, api2) };
      }
      if (type === "agent") return { name: name || agentName(id2) || "Agent", image: agentImage(id2) || avatarSource(avatar, api2) };
      return { name: name || (type === "squad" ? t("团队", "Squad") : t("系统", "System")) };
    }
    __name(actor, "actor");
    function status(key) {
      return data.statusNames?.get(key) || key === data.status && data.issue?.status_name || t(issueStatusLabel(key), String(key || "?").replaceAll("_", " "));
    }
    __name(status, "status");
    const entries2 = /* @__PURE__ */ new Map();
    for (const entry of data.activity?.rows || []) entries2.set(entry.type + entry.id, entry);
    if (all && data.detail) for (const c of data.comments) {
      const key = "comment" + c.id, old = entries2.get(key);
      entries2.set(key, {
        ...old,
        id: c.id,
        type: "comment",
        actor_type: c.author_type,
        actor_id: c.author_id,
        actor_name: c.author_name || old?.actor_name,
        actor_avatar_url: c.author_avatar_url || old?.actor_avatar_url,
        content: c.content,
        parent_id: c.parent_id,
        created_at: c.created_at
      });
    }
    const rows = [];
    for (const e of entries2.values()) {
      const important = e.type === "activity" && ["assignee_changed", "status_changed"].includes(e.action);
      if (!all && !important) continue;
      const d2 = e.details || {};
      const row = {
        id: e.id,
        time: e.created_at,
        who: actor(e.actor_type, e.actor_id, e.actor_name, e.actor_avatar_url),
        comment: e.type === "comment",
        important
      };
      if (row.comment) {
        row.text = (e.parent_id ? t("回复了", "replied") : t("评论了", "commented")) + " · " + markdownSummary(e.content).slice(0, 160);
      } else if (e.action === "status_changed") {
        row.text = t("状态从 " + status(d2.from) + " 改为 " + status(d2.to), "changed status from " + status(d2.from) + " to " + status(d2.to));
        if (d2.handoff_to_id) {
          row.to = actor(d2.handoff_to_type, d2.handoff_to_id, d2.handoff_to_name);
          row.note = typeof d2.handoff_note === "string" ? d2.handoff_note : "";
          row.outcome = d2.handoff_to_type === "member" ? t("（成员，不启动运行）", " (member, no run)") : String(d2.handoff_run) === "true" ? t("并开始运行", "and started a run") : "";
        }
      } else if (e.action === "assignee_changed") {
        row.text = d2.to_id ? t("分配给", "assigned to") + " " + actor(d2.to_type, d2.to_id, d2.to_name).name : t("取消了指派", "removed the assignee");
      } else {
        row.text = {
          created: t("创建了任务", "created the issue"),
          priority_changed: t("修改了优先级", "changed priority") + " · " + [d2.from, d2.to].join(" → "),
          title_changed: t("修改了标题", "edited the title"),
          description_updated: t("更新了描述", "updated the description"),
          task_cancelled: t("取消了运行", "cancelled a run"),
          task_rerun: t("重新运行了任务", "restarted the task"),
          label_added: t("添加标签", "added label") + " " + (d2.label_name || ""),
          label_removed: t("移除标签", "removed label") + " " + (d2.label_name || ""),
          project_changed: t("更改了项目", "changed the project"),
          due_date_changed: t("修改了截止日期", "changed the due date")
        }[e.action] || String(e.action || t("更新了任务", "updated the issue")).replaceAll("_", " ");
      }
      rows.push(row);
    }
    return rows.sort((a, b2) => Date.parse(a.time) - Date.parse(b2.time));
  }
  __name(activityRows, "activityRows");
  function activityLine(row, { node: node2, t, timestamp, fold }) {
    const line = node2("div", "activity-line");
    const body = node2("div", "activity-body");
    body.append(node2("strong", "", row.who.name), node2("span", "", " " + row.text));
    if (row.to) {
      const handoff = node2("div", "activity-handoff");
      handoff.append(
        node2("span", "", t("↳ 已交给", "↳ Handed to")),
        agentAvatar(row.to.name, row.to.image),
        node2("strong", "", row.to.name),
        node2("span", "", row.outcome)
      );
      body.append(handoff);
      if (row.note) {
        const note = fold("handoff:" + row.id, t("查看交接说明", "Handoff notes"));
        note.append(node2("div", "board-body", row.note));
        body.append(note);
      }
    }
    line.append(agentAvatar(row.who.name, row.who.image), body, node2("time", "", timestamp(row.time)));
    return line;
  }
  __name(activityLine, "activityLine");

  // src/ui/board-view.js
  function node(tag, cls = "", text2 = "") {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    el.textContent = text2;
    return el;
  }
  __name(node, "node");
  function button(label, action, cls = "text-button") {
    const el = node("button", cls, label);
    el.type = "button";
    el.onclick = action;
    return el;
  }
  __name(button, "button");
  function link(label, url) {
    const el = node("a", "board-link", label);
    el.href = url;
    el.rel = "noopener noreferrer";
    el.target = "_blank";
    return el;
  }
  __name(link, "link");
  function files(el, attachments, api2) {
    if (!Array.isArray(attachments)) return;
    for (const file of attachments) {
      const name = "↳ " + (file.filename || file.name || "Attachment");
      const path = file.attachment_download_url || file.download_url || file.markdown_url || file.url;
      try {
        const url = new URL(path || "about:blank", api2);
        if (!url.username && !url.password && (url.protocol === "https:" || url.origin === api2)) {
          el.append(link(name, url.href));
          continue;
        }
      } catch {
      }
      el.append(node("div", "board-note", name));
    }
  }
  __name(files, "files");
  function createBoardView(ctx) {
    const { $: $2, t, agentName, reply } = ctx;
    let signature = "", expanded = /* @__PURE__ */ new Set(), initial = true;
    let activityOpen = false, activityFilter = "all", conversationTop = 0;
    function reset() {
      signature = "";
      expanded.clear();
      initial = true;
      activityOpen = false;
      activityFilter = "all";
      conversationTop = 0;
      $2("board-reply").hidden = false;
      $2("board-timeline").replaceChildren();
    }
    __name(reset, "reset");
    function timestamp(time) {
      const d2 = new Date(time);
      if (!time || !Number.isFinite(d2.getTime())) return "";
      return d2.toLocaleString(t("zh-CN", "en-US"), { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
    }
    __name(timestamp, "timestamp");
    function siteName(site) {
      if (site.key === "all") return t("全部站点", "All sites");
      if (site.label === "友盟 APM") return t(site.label, "Umeng APM");
      if (site.key === "unknown") return t(site.label, "Unknown source");
      return site.label;
    }
    __name(siteName, "siteName");
    function source(item, profiles) {
      const label = siteName(processingItemSite(item, profiles));
      const url = submittedSourceUrl(item);
      if (!url) return node("span", "", label);
      const el = link(label + " ↗", url);
      el.title = t("打开来源页面", "Open source page");
      el.onclick = (e) => {
        if (isCurrentSourceDetail(url, location.href)) {
          e.preventDefault();
          ctx.showToast(t("当前网页就是对应的 Issue 详情。", "You are on this issue page."), { kind: "info", title: t("提示", "Notice"), mark: "i", duration: 3e3 });
        } else if (openSourceDetailWindow(url, (...args) => window.open(...args))) e.preventDefault();
      };
      return el;
    }
    __name(source, "source");
    function problem(data) {
      return {
        config: t("请先配置服务和工作区", "Configure a server and workspace"),
        missing: t("未找到原任务", "Issue not found"),
        unavailable: t("请切换到原服务和工作区", "Switch to the original server and workspace"),
        loading: t("正在同步…", "Syncing…"),
        error: t("同步失败，请刷新重试", "Sync failed. Refresh to retry.")
      }[data.kind] || (data.partial ? t("部分执行信息暂不可用", "Some feedback is unavailable") : "");
    }
    __name(problem, "problem");
    function stateName(state) {
      return {
        running: t("执行中", "Running"),
        queued: t("排队中", "Queued"),
        failed: t("执行失败", "Failed"),
        completed: t("执行完成", "Completed"),
        cancelled: t("已取消", "Cancelled"),
        unknown: t("状态未知", "Unknown")
      }[state];
    }
    __name(stateName, "stateName");
    function issueName(status) {
      return t(issueStatusLabel(status), String(status || "Unknown").replaceAll("_", " "));
    }
    __name(issueName, "issueName");
    function chip(data) {
      const label = data.question ? t("待回复", "Needs reply") : data.status === "in_review" && !data.active ? t("待审核", "Review") : data.status === "blocked" && !data.active ? t("已阻塞", "Blocked") : data.state !== "unknown" ? stateName(data.state) : data.status ? issueName(data.status) : t("待同步", "Pending");
      const running = data.state === "running" && !data.question;
      return node("span", "board-chip " + data.bucket + (running ? " board-running" : ""), label);
    }
    __name(chip, "chip");
    function identity(item, data) {
      return data.issue?.identifier || item.identifier || item.issueId || "Multica";
    }
    __name(identity, "identity");
    function title(item, data) {
      return item.title || data.issue?.title || item.issueTitle || item.sourceKey || t("未命名任务", "Untitled");
    }
    __name(title, "title");
    function agentId(item, data) {
      return data.run?.agent_id || data.issue?.assignee_type === "agent" && data.issue.assignee_id || item.agentId;
    }
    __name(agentId, "agentId");
    function agent(item, data) {
      return agentName(agentId(item, data)) || data.run?.agent_name || t("未指派", "Unassigned");
    }
    __name(agent, "agent");
    function agentBadge(item, data) {
      const id2 = agentId(item, data), name = agent(item, data);
      const badge = node("span", "board-name");
      if (id2 && data.kind !== "unavailable") badge.append(agentAvatar(name, ctx.agentImage(id2)));
      badge.append(node("span", "agent-label", name));
      return badge;
    }
    __name(agentBadge, "agentBadge");
    function elapsed(run) {
      const end = run?.completed_at || (run?.status === "running" ? Date.now() : null);
      const seconds = Math.floor((new Date(end) - new Date(run?.started_at)) / 1e3);
      if (!run?.started_at || !end || !(seconds >= 0)) return "";
      return (seconds >= 3600 ? Math.floor(seconds / 3600) + "h " : "") + (seconds >= 60 ? Math.floor(seconds / 60) % 60 + "m " : "") + seconds % 60 + "s";
    }
    __name(elapsed, "elapsed");
    function card({ item, data }, profiles) {
      const el = node("article", "board-card");
      const open = button("", () => ctx.go(item), "board-open");
      const top = node("span", "board-line");
      top.append(node("span", "board-id", identity(item, data)), chip(data));
      if (data.unread) top.append(node("span", "board-unread", t("新回复", "New")));
      const summary = problem(data) || data.question?.content || data.state === "failed" && data.run?.error || (data.active && data.run?.id !== data.agent?.source_task_id ? "" : data.agent?.content) || (data.state === "running" ? t("正在执行，等待下一条反馈", "Running, awaiting feedback") : data.state === "queued" ? t("等待 Agent 领取", "Waiting for an agent") : t("暂无执行反馈", "No feedback yet"));
      open.append(top, node("span", "board-title", title(item, data)), node("span", "board-summary", markdownSummary(summary)));
      const bottom = node("div", "board-line board-meta");
      bottom.append(
        source(item, profiles),
        agentBadge(item, data),
        node("time", "", elapsed(data.run) || timestamp(data.agent?.created_at || data.run?.completed_at || item.submittedAt))
      );
      const more = node("details", "board-more");
      const menu = node("summary", "", "•••");
      menu.title = t("更多操作", "More actions");
      menu.setAttribute("aria-label", menu.title);
      more.append(menu, button(t("移除本地记录", "Remove local record"), () => {
        more.open = false;
        if (window.confirm(t("确定移除这条本地记录吗？Multica 中的任务将保留。", "Remove this local record? The Multica issue will remain."))) ctx.removeItem(item);
      }, "board-remove"));
      el.append(open, bottom, more);
      el.onclick = (e) => {
        if (!e.target.closest("a,button,details")) ctx.go(item);
      };
      return el;
    }
    __name(card, "card");
    function list(page, rows, filter, busy, config) {
      const select = $2("processing-site");
      select.setAttribute("aria-label", t("按站点筛选任务", "Filter tasks by site"));
      select.replaceChildren(...page.options.map((o) => {
        const option = node("option", "", siteName(o) + " (" + o.count + ")");
        option.value = o.key;
        return option;
      }));
      select.value = page.selected;
      $2("processing-count").textContent = t("插件提交 · ", "From plugin · ") + ctx.items().length + "/100";
      $2("refresh-processing").textContent = busy ? t("刷新中…", "Refreshing…") : t("刷新", "Refresh");
      $2("refresh-processing").disabled = busy || !rows.length || !config;
      const filters = { all: t("全部", "All"), running: t("执行中", "Running"), attention: t("待处理", "Pending"), done: t("已完成", "Done") };
      $2("board-filters").replaceChildren(...Object.entries(filters).map(([value, label]) => {
        const count = rows.filter((r) => value === "all" || r.data.bucket === value).length;
        const tab = button(label + " " + count, () => ctx.setFilter(value), "board-filter");
        if (value === "running" && rows.some((r) => r.data.bucket === "running" && r.data.state === "running")) tab.className += " board-running";
        tab.setAttribute("aria-pressed", String(filter === value));
        return tab;
      }));
      const priority = /* @__PURE__ */ __name((d2) => d2.question ? 0 : d2.state === "failed" || d2.status === "blocked" ? 1 : d2.unread ? 2 : d2.active ? 3 : 4, "priority");
      const filtered = rows.filter((r) => filter === "all" || r.data.bucket === filter).sort((a, b2) => priority(a.data) - priority(b2.data));
      const profiles = ctx.profileRegistry();
      const empty = rows.length ? t("当前状态下没有任务", "No tasks with this status") : t("这里还没有插件提交的任务，可切换至全部站点。", "No plugin tasks here yet. Try All sites.");
      const list2 = $2("processing-list"), menu = list2.querySelector(".board-more[open]");
      const opened = menu?.closest("article")?.dataset.key;
      list2.replaceChildren(...filtered.length ? filtered.map((row) => {
        const el = card(row, profiles);
        el.dataset.key = String(ctx.items().indexOf(row.item));
        if (el.dataset.key === opened) el.querySelector(".board-more").open = true;
        return el;
      }) : [node("p", "empty", empty)]);
    }
    __name(list, "list");
    function fold(key, label) {
      const el = node("details", "board-fold");
      el.append(node("summary", "", label));
      el.open = expanded.has(key);
      el.ontoggle = () => {
        if (el.isConnected) el.open ? expanded.add(key) : expanded.delete(key);
      };
      return el;
    }
    __name(fold, "fold");
    function duration(run) {
      const raw = elapsed(run);
      if (!raw) return "";
      return t("用时 " + raw.replace("h", "小时").replace("m", "分钟").replace("s", "秒"), "Worked for " + raw);
    }
    __name(duration, "duration");
    function runBlock(run, log, index, embedded = false) {
      const box = node("section", embedded ? "board-work" : "board-event run");
      const state = runState(run), steps = log?.steps || [];
      const detail = fold("run:" + run.id, "");
      const summary = detail.querySelector("summary");
      summary.className = "work-summary";
      const clock = node("span", "board-clock", duration(run));
      clock.dataset.run = run.id;
      if (!embedded && run.agent_id) summary.append(agentAvatar(agentName(run.agent_id), ctx.agentImage(run.agent_id)));
      if (!embedded) summary.append(node("strong", "", [t("第 " + index + " 轮", "Run " + index), agentName(run.agent_id)].filter(Boolean).join(" · ")));
      if (!embedded || state !== "completed") summary.append(node("span", state === "running" ? "board-running" : "", stateName(state)));
      summary.append(clock, node("span", "work-count", t("步骤", "Steps") + (log?.steps ? " " + steps.length : "")));
      if (log?.error) detail.append(button(t("读取失败，重试", "Retry loading steps"), () => ctx.loadSteps(run)));
      else if (!steps.length) detail.append(node("p", "board-note", !log || log.pending ? t("正在读取…", "Loading…") : t("暂无公开步骤", "No public steps")));
      for (const step of steps) {
        let section = function(label, text2, truncated) {
          if (label) line.append(node("strong", "step-label", label));
          line.append(node("pre", "step-code", text2 || t("未提供可显示的内容", "No content available")));
          if (truncated) line.append(node("div", "board-note", t("内容已截断", "Content truncated")));
        };
        __name(section, "section");
        const line = fold("step:" + run.id + ":" + step.seq, "");
        line.className = "board-step";
        const title2 = step.tool ? t("调用工具 · ", "Tool · ") + step.text : step.text;
        line.querySelector("summary").append(node("span", "step-title", title2), node("time", "", timestamp(step.time)));
        if (step.restricted) line.append(node("p", "board-note", t("此调用的详情受限", "Tool details restricted")));
        else if (step.tool) {
          section(t("输入", "Input"), step.input, step.inputTruncated);
          section(t("结果", "Result"), step.output ?? (state === "running" && !step.finished ? t("等待结果…", "Awaiting result…") : ""), step.truncated);
        } else section("", step.detail || step.text, step.truncated);
        detail.append(line);
      }
      detail.addEventListener("toggle", () => {
        if (detail.isConnected && detail.open && !log) void ctx.loadSteps(run);
      });
      box.append(detail);
      const last = steps.at(-1);
      if (state === "running" && last) box.append(node("div", "board-latest", (last.tool ? t("调用工具 · ", "Tool · ") : "") + last.text));
      if (run.error) box.append(node("div", "board-error", String(run.error).slice(0, 800)));
      return box;
    }
    __name(runBlock, "runBlock");
    function commentBlock(comment, comments, config, member, work) {
      const ai = comment.author_type === "agent";
      const box = node("section", "board-event " + (ai ? "ai" : "human"));
      const who = member ? member.name || (member.self ? t("我", "Me") : t("成员", "Member") + (comment.author_id ? " · " + String(comment.author_id).slice(0, 6) : "")) : comment.author_name || (ai ? agentName(comment.author_id) || "Agent" : t("未知作者", "Unknown author"));
      const label = member?.self && member.name ? who + t("（我）", " (you)") : who;
      const head = node("div", "board-line");
      if (ai) head.append(agentAvatar(who, ctx.agentImage(comment.author_id)));
      if (member) head.append(agentAvatar(who, avatarSource(member.avatar, config.api)));
      head.append(
        node("strong", "", label),
        node("time", "", timestamp(comment.created_at)),
        button(t("回复", "Reply"), () => reply.target(comment, who))
      );
      box.append(head);
      if (work) box.append(work);
      const parent = comments.get(comment.parent_id);
      if (parent) box.append(node("blockquote", "", markdownSummary(parent.content).slice(0, 140)));
      if (comment.question_open) box.append(node("span", "board-unread", t("待回复", "Needs reply")));
      box.append(renderMarkdown(comment.content));
      files(box, comment.attachments, config.api);
      if (comment.supplement_status) box.append(node("div", "board-note", t("本轮补充 · ", "Supplement · ") + comment.supplement_status));
      return box;
    }
    __name(commentBlock, "commentBlock");
    function timeline(item, data, config, logs, busy, english) {
      $2("board-number").textContent = identity(item, data);
      $2("board-back").textContent = t("‹ 返回看板", "‹ Back");
      $2("board-refresh").textContent = t("刷新", "Refresh");
      $2("board-refresh").disabled = busy || !config;
      const toggle = $2("board-activity");
      toggle.textContent = activityOpen ? t("返回对话", "Conversation") : t("动态", "Activity");
      toggle.setAttribute("aria-pressed", String(activityOpen));
      const area = $2("board-timeline");
      function switchMode() {
        signature = "";
        timeline(item, data, config, logs, busy, english);
        area.scrollTop = activityOpen ? 0 : conversationTop;
      }
      __name(switchMode, "switchMode");
      toggle.onclick = () => {
        if (!activityOpen) conversationTop = area.scrollTop;
        activityOpen = !activityOpen;
        $2("board-reply").hidden = activityOpen;
        switchMode();
      };
      const events = data.detail ? data.comments : [];
      const rows = activityRows(ctx, data, config?.api, activityOpen);
      const runs = [...data.runs || []].sort((a, b2) => Date.parse(a.created_at) - Date.parse(b2.created_at));
      const ids = /* @__PURE__ */ new Set([agentId(item, data), ...runs.map((run) => run.agent_id)]);
      for (const event of events) if (event.author_type === "agent") ids.add(event.author_id);
      const agents = [...ids].filter(Boolean).map((id2) => [id2, agentName(id2), ctx.agentImage(id2)]);
      const members = /* @__PURE__ */ new Map();
      for (const event of events) if (event.author_type === "member") members.set(event.id, ctx.member(event));
      const next = JSON.stringify([
        english,
        data.kind,
        data.issue,
        data.partial,
        events,
        agents,
        [...members.values()],
        rows,
        data.activity?.error,
        data.activity?.pending,
        data.statusNames?.get(data.status),
        runs.map((run) => [run, logs.get(run.id)?.since, logs.get(run.id)?.error])
      ]);
      if (signature === next) {
        for (const clock of $2("board-timeline").querySelectorAll(".board-clock")) {
          const run = clock.dataset.run ? runs.find((r) => r.id === clock.dataset.run) : data.run;
          const value = clock.dataset.run ? duration(run) : elapsed(run);
          if (clock.textContent !== value) clock.textContent = value;
        }
        return;
      }
      signature = next;
      const top = area.scrollTop;
      const follow = !initial && area.scrollHeight - area.clientHeight - top < 48;
      const heading = node("section", "board-heading");
      heading.append(node("h3", "", title(item, data)));
      const meta = node("div", "board-line");
      meta.append(chip(data), agentBadge(item, data), node("span", "", "Issue · " + (data.issue?.status_name || data.statusNames?.get(data.status) || issueName(data.status || item.status))), node("span", "board-clock", elapsed(data.run)));
      const links = node("div", "board-line");
      links.append(source(item, ctx.profileRegistry()));
      const url = config && multicaIssueWebUrl(config, { ...item, identifier: data.issue?.identifier || item.identifier });
      if (url) links.append(button(t("在 Multica 打开 ↗", "Open in Multica ↗"), () => window.location.assign(multicaIssueOpenUrl(url))));
      heading.append(meta, links);
      if (data.issue && !activityOpen) {
        const original = fold("original", t("原始任务与附件", "Original issue & attachments"));
        original.append(node("div", "board-body", data.issue.description || data.issue.title));
        files(original, data.issue.attachments, config.api);
        heading.append(original);
      }
      const nodes = [heading];
      if (problem(data)) nodes.push(node("div", "board-note", problem(data)));
      const line = /* @__PURE__ */ __name((row) => activityLine(row, { node, t, timestamp, fold }), "line");
      const stream = [];
      if (activityOpen) {
        const bar = node("div", "activity-filters");
        const count = rows.filter((row) => row.comment).length;
        for (const [key, label] of [["all", t("全部", "All")], ["comments", t("仅评论", "Comments") + " " + count], ["events", t("动态", "Events") + " " + (rows.length - count)]]) {
          const tab = button(label, () => {
            activityFilter = key;
            switchMode();
          }, "activity-" + key);
          tab.setAttribute("aria-pressed", String(activityFilter === key));
          bar.append(tab);
        }
        nodes.push(bar);
        if (data.activity?.error) nodes.push(node("p", "board-note", t("动态读取失败，点击刷新重试。", "Activity unavailable. Refresh to retry.")));
        else if (data.activity?.pending) nodes.push(node("p", "board-note", t("正在同步…", "Syncing…")));
        for (const row of rows) if (activityFilter === "all" || row.comment === (activityFilter === "comments"))
          stream.push({ time: row.time, el: line(row) });
        if (!stream.length && !problem(data) && !data.activity?.error && !data.activity?.pending) nodes.push(node("p", "empty", t("暂无动态", "No activity yet")));
      } else {
        nodes.push(node("strong", "board-caption", t("执行反馈与对话", "Activity & replies")));
        const comments = new Map(events.map((c) => [c.id, c]));
        const replies = /* @__PURE__ */ new Map();
        for (const c of events) if (c.author_type === "agent" && c.source_task_id) replies.set(c.source_task_id, c);
        const work = /* @__PURE__ */ new Map();
        runs.forEach((run, i) => {
          const c = replies.get(run.id);
          const linked = c && (!run.agent_id || c.author_id === run.agent_id);
          const block = runBlock(run, logs.get(run.id), i + 1, !!linked);
          if (linked) work.set(c.id, block);
          else stream.push({ time: run.started_at || run.created_at, el: block });
        });
        for (const c of events) stream.push({ time: c.created_at, el: commentBlock(c, comments, config, members.get(c.id), work.get(c.id)) });
        for (const row of rows) if (row.important) stream.push({ time: row.time, el: line(row) });
        if (events.length >= 200) nodes.push(node("div", "board-note", t("这里展示最近的对话，更早记录可在 Multica 查看。", "Recent replies shown. Open Multica for older history.")));
        if (!stream.length && !problem(data)) nodes.push(node("p", "empty", t("暂无执行反馈，可以在下方继续对话。", "No updates yet. Send a reply below.")));
      }
      area.replaceChildren(...nodes, ...stream.sort((a, b2) => Date.parse(a.time) - Date.parse(b2.time)).map((x2) => x2.el));
      area.scrollTop = follow || initial && data.detail && events.length > 2 && !activityOpen ? area.scrollHeight : top;
      if (data.detail) initial = false;
    }
    __name(timeline, "timeline");
    return { list, timeline, reset };
  }
  __name(createBoardView, "createBoardView");

  // src/multica/replies.js
  var sending = /* @__PURE__ */ new Set();
  function id(value, label) {
    if (typeof value !== "string" || !UUID.test(value)) throw Error(`${label} ID 无效`);
    return value.toLowerCase();
  }
  __name(id, "id");
  function prepare(issueId, options2) {
    const issue = id(issueId, "任务");
    const agentId = options2.agentId ? id(options2.agentId, "智能体") : "";
    const runId = options2.runId ? id(options2.runId, "运行") : "";
    const parentId = options2.parentId ? id(options2.parentId, "父评论") : "";
    const attachments = options2.attachmentIds ?? [];
    if (!Array.isArray(attachments)) throw Error("附件列表无效");
    const attachmentIds = [...new Set(attachments.map((value) => id(value, "附件")))];
    let content = typeof options2.content === "string" ? options2.content.replaceAll("\0", "").trim() : "";
    if (!content) throw Error("请输入回复内容");
    if (agentId) {
      if (/^\/note(?:\s|$)/i.test(content)) throw Error("/note 不会触发智能体，请删除该前缀");
      const mention = `mention://agent/${agentId}`;
      if (!content.toLowerCase().includes(`](${mention})`)) {
        const name = String(options2.agentName || "").replace(/[\[\]\\\r\n]/g, "").trim() || "Agent";
        const prefix = "@" + name;
        const tagged = `[${prefix}](${mention})`;
        const rest = content.slice(prefix.length);
        content = content.startsWith(prefix) && /^(?:\s|[，,:：]|$)/.test(rest) ? tagged + rest : tagged + " " + content;
      }
    }
    const body = { content };
    if (parentId) body.parent_id = parentId;
    return { issue, base: `/api/issues/${issue}`, agentId, runId, body, attachmentIds };
  }
  __name(prepare, "prepare");
  async function recipients(api2, reply) {
    const { status, data } = await api2("POST", reply.base + "/comments/trigger-preview", { ...reply.body });
    if (status !== 200 || !Array.isArray(data?.agents) || data.blocked != null && !Array.isArray(data.blocked)) {
      throw Error(`无法预览回复目标（HTTP ${status}）`);
    }
    const { agents } = data;
    const blocked = data.blocked ?? [];
    const matched = agents.length === 1 && agents[0]?.id === reply.agentId && !blocked.length;
    return { agents, blocked, matched };
  }
  __name(recipients, "recipients");
  async function checkRun(api2, reply) {
    const { status, data } = await api2("GET", reply.base + "/task-runs?active=true");
    if (status !== 200 || !Array.isArray(data)) return "";
    const matches = data.filter((run2) => run2?.issue_id === reply.issue && run2.agent_id === reply.agentId && run2.status === "running" && UUID.test(run2.id) && (!reply.runId || run2.id === reply.runId));
    if (matches.length !== 1) return "";
    const [run] = matches;
    return run.can_supplement === true && run.supplement_capability === "task-supplement-v1" ? run.id : "";
  }
  __name(checkRun, "checkRun");
  function unconfirmed(detail) {
    return Object.assign(Error(`回复结果未确认（${detail}），请先刷新核对，避免重复发送`), { uncertain: true });
  }
  __name(unconfirmed, "unconfirmed");
  async function send(api2, reply, path, body) {
    let response;
    try {
      response = await api2("POST", reply.base + path, body);
    } catch (error) {
      throw unconfirmed(error.message || "网络错误");
    }
    const { status, data } = response ?? {};
    if (status >= 400 && status < 500 && status !== 408) {
      throw Error(`发送失败（HTTP ${status}）${String(data?.error || data?.code || "").slice(0, 200)}`);
    }
    if (![200, 201].includes(status) || !data?.id || data.issue_id !== reply.issue) {
      throw unconfirmed(`HTTP ${status}`);
    }
    return data;
  }
  __name(send, "send");
  function summarize2(comment, reply, steer) {
    const warnings = [];
    if (steer) {
      const receipts = Array.isArray(comment.supplements) ? comment.supplements : [];
      const status = receipts.length ? receipts.find((item) => item?.task_id === reply.runId && (!item.agent_id || item.agent_id === reply.agentId))?.status : comment.supplement_task_id === reply.runId && comment.supplement_status;
      if (!["pending", "delivering", "delivered"].includes(status)) {
        warnings.push(status === "failed" ? "插话投递失败" : "未确认插话送达本次运行");
      }
    } else {
      const outcomes = Array.isArray(comment.trigger_outcomes) ? comment.trigger_outcomes : [];
      const target = outcomes.find((item) => item?.target_type === "agent" && item.target_id === reply.agentId);
      if (outcomes.some((item) => item?.status === "blocked")) warnings.push("智能体触发被拒绝");
      else if (comment.no_agent_route) warnings.push("未触发智能体");
      else if (reply.agentId && !["queued", "coalesced", "deferred"].includes(target?.status)) {
        warnings.push("未确认目标智能体已触发");
      }
      if (reply.body.parent_id && comment.parent_id !== reply.body.parent_id) warnings.push("未确认关联父评论");
      const attachments = Array.isArray(comment.attachments) ? comment.attachments : [];
      if (reply.attachmentIds.some((id2) => !attachments.some((file) => file?.id === id2))) warnings.push("未确认关联全部附件");
    }
    const warning = warnings.length ? "评论已保存，" + warnings.join("，") : "";
    return { comment, warning, steered: steer && !warning };
  }
  __name(summarize2, "summarize");
  async function postReply(api2, issueId, options2) {
    const reply = prepare(issueId, options2);
    const { issue, agentId, runId, body, attachmentIds } = reply;
    if (options2.steer !== void 0 && typeof options2.steer !== "boolean") throw Error("插话选项无效");
    const steer = options2.steer === true;
    if (steer && (!agentId || !runId || body.parent_id || attachmentIds.length)) {
      throw Error("插话需指定智能体和运行，仅支持不带附件和父评论的文字");
    }
    if (sending.has(issue)) throw Error("该任务正在发送回复");
    sending.add(issue);
    try {
      if (agentId && !(await recipients(api2, reply)).matched) throw Error("无法确认唯一目标智能体，已停止发送");
      let path = "/comments";
      if (steer) {
        if (!await checkRun(api2, reply)) throw Error("指定运行已结束或不支持插话");
        path = `/tasks/${runId}/supplements`;
        body.client_request_id = id(options2.clientRequestId ?? crypto.randomUUID(), "请求");
      } else if (attachmentIds.length) {
        body.attachment_ids = attachmentIds;
      }
      const comment = await send(api2, reply, path, body);
      return summarize2(comment, reply, steer);
    } finally {
      sending.delete(issue);
    }
  }
  __name(postReply, "postReply");

  // src/ui/board-reply.js
  function screenshotHint(platform, t) {
    if (/CrOS/i.test(platform)) return t("按 Ctrl + Shift + 显示窗口 框选截图，再按 Ctrl + V 粘贴。", "Press Ctrl + Shift + Show windows, select an area, then paste with Ctrl + V.");
    if (/Windows|Win32|Win64/i.test(platform)) return t("按 Win + Shift + S 框选截图，再按 Ctrl + V 粘贴。", "Press Win + Shift + S, select an area, then paste with Ctrl + V.");
    if (/Mac/i.test(platform) && !/iPhone|iPad|Mobile/.test(platform)) return t("按 ⌃⇧⌘4 框选截图，再按 ⌘V 粘贴。", "Press ⌃⇧⌘4, select an area, then paste with ⌘V.");
    if (/Linux/i.test(platform) && !/Android/i.test(platform)) return t("按 PrtSc 截图并复制到剪贴板，再按 Ctrl + V 粘贴。", "Use PrtSc, copy the screenshot and paste with Ctrl + V.");
    return t("使用系统截图，复制后粘贴到回复框，或从附件选择图片。", "Use your system screenshot tool. Paste the image here or attach the file.");
  }
  __name(screenshotHint, "screenshotHint");
  function createReplyBox(ctx) {
    const { $: $2, t, root, agentName } = ctx;
    const container = $2("board-reply");
    const drafts = /* @__PURE__ */ new Map();
    let active, language, update, input, selection = "";
    function reset() {
      drafts.clear();
      active = null;
      selection = "";
      container.replaceChildren();
    }
    __name(reset, "reset");
    function target(comment, name) {
      if (!active || active.busy) return;
      active.parent = {
        id: comment.id,
        name,
        memberId: comment.author_type === "member" ? comment.author_id : "",
        agentId: comment.author_type === "agent" ? comment.author_id : ""
      };
      update();
      input.focus();
    }
    __name(target, "target");
    function show(item, data, config, english) {
      if (!drafts.has(item)) drafts.set(item, { text: "", files: [], notice: "" });
      const draft = drafts.get(item);
      draft.data = data;
      if (draft === active && language === english) {
        update();
        return;
      }
      active = draft;
      language = english;
      const box = node("textarea");
      input = box;
      box.value = draft.text;
      box.rows = 2;
      box.placeholder = t("继续对话，补充线索或提出修改…", "Add context or ask a follow-up…");
      box.setAttribute("aria-label", box.placeholder);
      const notice = node("div", "board-note");
      notice.setAttribute("role", "status");
      const chips = node("div", "board-files"), actions = node("div", "board-line");
      const fileInput = node("input");
      fileInput.type = "file";
      fileInput.multiple = true;
      fileInput.hidden = true;
      const attach = button(t("＋ 附件", "＋ File"), () => fileInput.click());
      const platform = [globalThis.navigator?.platform, globalThis.navigator?.userAgent].join(" ");
      const hint = screenshotHint(platform, t);
      const screenshot = button(t("截图", "Screenshot"), () => {
        tip.hidden = !tip.hidden;
        box.focus();
      });
      const tip = node("div", "board-note", hint);
      tip.hidden = true;
      screenshot.title = hint;
      const quote = node("select", "board-quote");
      const send2 = button(t("发送回复", "Reply"), () => submit(false), "board-send");
      const steer = button(t("补充到本轮", "Add to run"), () => submit(true), "board-steer");
      steer.title = t("仅适用于支持本轮补充的 Agent，发送前会核对当前轮次", "Requires a compatible agent. The active run is verified before sending.");
      const recipient = node("select", "board-recipient");
      recipient.setAttribute("aria-label", t("选择回复智能体", "Choose reply agent"));
      let menuKey = "";
      recipient.onchange = () => {
        if (draft.busy) return;
        draft.recipientId = recipient.value === destination().defaultId ? "" : recipient.value;
        redraw();
      };
      const placeholder = t("引用", "Quote");
      quote.setAttribute("aria-label", placeholder);
      function options2() {
        const { current, choices } = ctx.captureQuotes();
        const sources = [
          { label: t("当前页面链接", "Current page link"), text: /* @__PURE__ */ __name(() => [document.title, location.href].join("\n"), "text") },
          { label: t("网页选中文字", "Selected page text"), text: /* @__PURE__ */ __name(() => selection, "text") },
          { label: t("当前捕获内容", "Current capture"), text: /* @__PURE__ */ __name(() => current, "text") },
          ...choices
        ];
        quote.replaceChildren(node("option", "", placeholder), ...sources.map((o) => node("option", "", String(o.label).slice(0, 90))));
        quote.onchange = () => {
          const source = sources[quote.selectedIndex - 1];
          quote.selectedIndex = 0;
          if (!source || draft.busy) return;
          try {
            const text2 = source.text()?.trim();
            if (!text2) throw Error(t("请先选取网页文字或捕获内容", "Select page text or capture an issue first"));
            box.setRangeText((box.value ? "\n" : "") + text2.split("\n").map((s) => "> " + s).join("\n") + "\n", box.selectionStart, box.selectionEnd, "end");
            box.oninput();
            box.focus();
          } catch (error) {
            draft.notice = error.message;
            update();
          }
        };
      }
      __name(options2, "options");
      quote.onpointerdown = () => {
        try {
          selection = selectedVisibleText(window.getSelection(), root);
        } catch {
          selection = "";
        }
        options2();
      };
      options2();
      function addFiles(files2) {
        if (draft.busy) return;
        for (const file of files2) {
          if (!file.size || file.size > 20 * 1024 * 1024) {
            draft.notice = t("单个文件需为 1 字节至 20 MiB", "Each file must be 1 byte to 20 MiB");
            continue;
          }
          draft.files.push({ file, name: file.name });
        }
        update();
      }
      __name(addFiles, "addFiles");
      fileInput.onchange = () => {
        addFiles(fileInput.files);
        fileInput.value = "";
      };
      box.onpaste = (e) => {
        const data2 = e.clipboardData;
        const files2 = data2?.files?.length ? [...data2.files] : Array.from(data2?.items || []).filter((item2) => item2.kind === "file" && item2.type?.startsWith("image/")).map((item2) => item2.getAsFile()).filter(Boolean);
        if (!files2.length || draft.busy) return;
        e.preventDefault();
        tip.hidden = true;
        addFiles(files2);
      };
      actions.append(attach, screenshot, quote, recipient, steer, send2);
      container.replaceChildren(notice, tip, chips, box, fileInput, actions);
      const syncRecipient = bindAgentPicker(recipient);
      function destination() {
        const { issue, run, state } = draft.data;
        const currentId = state === "running" && run?.agent_id || issue?.assignee_type === "agent" && issue.assignee_id || run?.agent_id || item.agentId || "";
        const defaultId = draft.parent?.agentId || currentId;
        const agentId = draft.recipientId || defaultId;
        const runId = state === "running" && agentId && run?.agent_id === agentId ? run.id : "";
        return { currentId, defaultId, agentId, agentName: agentName(agentId), runId };
      }
      __name(destination, "destination");
      function updateRecipient({ currentId, defaultId, agentId, agentName: name }, enabled) {
        const agents = /* @__PURE__ */ new Map();
        for (const id2 of [currentId, defaultId]) if (id2) agents.set(id2, agentName(id2));
        for (const option of $2("agent").options) {
          if (option.value && !option.disabled) agents.set(option.value, option.textContent);
        }
        if (agentId && !agents.has(agentId)) agents.set(agentId, name);
        const choices = [...agents].map(([id2, label]) => [id2, "@" + label + (id2 === currentId ? t(" · 当前", " · Current") : "")]);
        if (!defaultId) choices.unshift(["", t("普通评论", "Comment")]);
        const avatars = choices.map(([id2]) => ctx.agentImage?.(id2));
        const key = JSON.stringify([choices, avatars]);
        if (menuKey !== key) {
          menuKey = key;
          recipient.replaceChildren(...choices.map(([id2, label], index) => {
            const option = node("option", "", label);
            option.value = id2;
            if (avatars[index]) option.dataset.avatar = avatars[index];
            return option;
          }));
        }
        if (recipient.value !== agentId) recipient.value = agentId;
        recipient.title = agentId ? t("回复给 @", "Reply to @") + name : t("普通评论", "Comment");
        recipient.disabled = !!draft.busy || !enabled || choices.length < 2;
        syncRecipient();
      }
      __name(updateRecipient, "updateRecipient");
      function redraw() {
        const target2 = destination();
        const { agentId, runId } = target2;
        const enabled = draft.data.kind === "ready" && !!draft.data.issue?.id && !!config;
        updateRecipient(target2, enabled);
        notice.textContent = typeof draft.notice === "function" ? draft.notice() : draft.notice;
        notice.hidden = !notice.textContent;
        chips.replaceChildren();
        if (draft.parent) {
          const { memberId, name } = draft.parent;
          const nickname = memberId && ctx.member?.({ author_id: memberId }).name;
          chips.append(button(t("回复 ", "Reply to ") + (nickname || name) + " ×", () => {
            draft.parent = null;
            redraw();
          }));
        }
        for (const file of draft.files) {
          const group = node("span", "board-file");
          const open = button(file.name, () => ctx.openAttachmentPreview(file), "board-file-preview");
          const remove = button("×", () => {
            draft.files = draft.files.filter((f) => f !== file);
            redraw();
          }, "board-file-remove");
          open.title = t("预览附件", "Preview attachment");
          remove.setAttribute("aria-label", t("移除 ", "Remove ") + file.name);
          open.disabled = !!draft.busy || !ctx.openAttachmentPreview;
          remove.disabled = !!draft.busy;
          group.append(open, remove);
          chips.append(group);
        }
        chips.hidden = !chips.childElementCount;
        for (const el of [attach, screenshot, quote, box, ...chips.children]) el.disabled = !!draft.busy;
        steer.hidden = !runId || !agentId || !!draft.parent || !!draft.files.length || draft.data.run?.can_supplement === false;
        send2.disabled = steer.disabled = !!draft.busy || !enabled || !draft.text.trim();
      }
      __name(redraw, "redraw");
      update = redraw;
      box.oninput = () => {
        draft.text = box.value;
        draft.notice = "";
        redraw();
      };
      box.onkeydown = (e) => {
        if (!e.isComposing && e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          send2.click();
        }
      };
      async function submit(steer2) {
        if (draft.busy || !ctx.enabled() || send2.disabled) return;
        if (draft.uncertain && !window.confirm(t("上次回复结果未知。已刷新并确认需要再次发送吗？", "Delivery is uncertain. Checked the thread and want to send again?"))) return;
        const issueId = draft.data.issue.id;
        const { agentId, agentName: agentName2, runId } = destination();
        const options3 = { agentId, agentName: agentName2, runId, content: draft.text, parentId: draft.parent?.id, steer: steer2 };
        draft.busy = true;
        draft.notice = t("正在发送…", "Sending…");
        redraw();
        try {
          for (const file of draft.files) {
            if (!file.id) file.id = await ctx.uploadLocalAttachment(config, file);
          }
          options3.attachmentIds = draft.files.map((f) => f.id);
          const result = await postReply(ctx.request(config), issueId, options3);
          draft.text = "";
          draft.parent = null;
          draft.recipientId = "";
          draft.files = [];
          draft.uncertain = false;
          const posted = result.steered ? t("已提交本轮补充", "Supplement submitted") : t("回复已发布", "Reply posted");
          const { author_type, author_id, author_name } = result.comment;
          const message = result.warning || posted;
          draft.notice = () => {
            const by = author_type === "member" ? ctx.member?.({ author_id, author_name }).name : author_type === "agent" ? t("智能体", "Agent") : "";
            return [message, by].filter(Boolean).join(" · ");
          };
          if (active === draft) {
            input.value = "";
            const area = $2("board-timeline");
            area.scrollTop = area.scrollHeight;
            ctx.reload(author_type);
          }
        } catch (error) {
          draft.uncertain || (draft.uncertain = !!error.uncertain);
          draft.notice = error.message || t("发送失败，请重试", "Send failed. Try again.");
        } finally {
          draft.busy = false;
          if (active === draft) update();
        }
      }
      __name(submit, "submit");
      redraw();
    }
    __name(show, "show");
    function leave() {
      active = null;
      container.replaceChildren();
    }
    __name(leave, "leave");
    return { show, target, reset, leave, forget: /* @__PURE__ */ __name((item) => drafts.delete(item), "forget") };
  }
  __name(createReplyBox, "createReplyBox");

  // src/ui/board.js
  function createBoard(ctx) {
    const { $: $2, readValue, writeValue, settings, request } = ctx;
    let page, selected, filter = "all", detail, scroll = 0, config, scope = "", seen = {}, english;
    let generation = 0, busy = false, timer, cache = /* @__PURE__ */ new Map(), logs = /* @__PURE__ */ new Map();
    let members = createMemberDirectory(), activity = {}, statusNames = /* @__PURE__ */ new Map(), statusesChecked = 0;
    const t = /* @__PURE__ */ __name((zh, en) => english ? en : zh, "t");
    const visible = /* @__PURE__ */ __name(() => !document.hidden && !$2("view-processing").hidden && $2("launch").getAttribute("aria-expanded") === "true", "visible");
    const context = /* @__PURE__ */ __name((c) => c ? [c.api, c.workspace, connectionCacheTag(c.api, c.token)].join(":") : "", "context");
    function connection() {
      try {
        return settings();
      } catch {
        return null;
      }
    }
    __name(connection, "connection");
    const agentOption = /* @__PURE__ */ __name((id2) => id2 ? Array.from($2("agent").options).find((o) => o.value === id2) : void 0, "agentOption");
    const agentImage = /* @__PURE__ */ __name((id2) => agentOption(id2)?.dataset.avatar || "", "agentImage");
    function agentName(id2) {
      const option = agentOption(id2);
      return option?.textContent || (id2 ? "Agent · " + id2.slice(0, 6) : "");
    }
    __name(agentName, "agentName");
    function snapshot(item) {
      const data = cache.get(item) || { kind: config ? "loading" : "config" };
      const id2 = data.issue?.id || item.issueId;
      return { ...data, ...summarize(data, seen[id2] || Date.parse(item.submittedAt) || 0) };
    }
    __name(snapshot, "snapshot");
    function pause() {
      generation++;
      clearTimeout(timer);
      busy = false;
    }
    __name(pause, "pause");
    function go(item) {
      if (item) scroll = $2("board-list").scrollTop;
      else reply.leave();
      pause();
      detail = item;
      activity = {};
      logs.clear();
      view.reset();
      render();
      if (item) $2("board-back").focus({ preventScroll: true });
      else $2("board-list").scrollTop = scroll;
      void refresh();
    }
    __name(go, "go");
    function markRead(data) {
      const id2 = data.issue?.id;
      if (!visible() || !id2 || !data.detail || !data.unread) return;
      const key = "board-read:" + scope;
      seen = { ...readValue(key, {}), [id2]: data.stamp };
      const ids = new Set(ctx.items().map((item) => item.issueId).concat(id2));
      seen = Object.fromEntries(Object.entries(seen).filter(([k2]) => ids.has(k2)));
      try {
        writeValue(key, seen);
      } catch {
      }
    }
    __name(markRead, "markRead");
    function refreshMembers(force = false) {
      const directory = members;
      directory.refresh(request(config), config.workspace, () => {
        if (directory === members && detail && shared.enabled()) draw();
      }, force);
    }
    __name(refreshMembers, "refreshMembers");
    const shared = {
      ...ctx,
      t,
      agentName,
      agentImage,
      member: /* @__PURE__ */ __name((comment) => members.resolve(comment), "member"),
      enabled: /* @__PURE__ */ __name(() => visible() && !!config && context(connection()) === scope, "enabled"),
      reload: /* @__PURE__ */ __name((authorType) => {
        pause();
        if (authorType === "member" && shared.enabled()) refreshMembers();
        void refresh();
      }, "reload")
    };
    const reply = createReplyBox(shared);
    const view = createBoardView({
      ...shared,
      go,
      loadSteps,
      reply,
      removeItem: /* @__PURE__ */ __name((item) => {
        ctx.remove(item);
        cache.delete(item);
        reply.forget(item);
        render();
        void refresh();
      }, "removeItem"),
      setFilter: /* @__PURE__ */ __name((value) => {
        filter = value;
        draw();
        $2("board-list").scrollTop = 0;
      }, "setFilter")
    });
    function draw() {
      $2("board-list").hidden = !!detail;
      $2("board-detail").hidden = !detail;
      if (detail) {
        const data = snapshot(detail);
        markRead(data);
        reply.show(detail, data, config, english);
        view.timeline(detail, { ...data, activity, statusNames }, config, logs, busy, english);
      } else {
        const rows = page.items.map((item) => ({ item, data: snapshot(item) }));
        view.list(page, rows, filter, busy, config);
      }
      const count = ctx.items().filter((item) => snapshot(item).unread).length;
      const badge = $2("board-badge");
      badge.hidden = !count;
      badge.textContent = String(count);
      badge.title = t("有新回复的任务", "Tasks with new replies");
    }
    __name(draw, "draw");
    function render() {
      english = readValue("language", "en") !== "zh";
      config = connection();
      const next = context(config);
      if (next !== scope) {
        pause();
        scope = next;
        members = createMemberDirectory();
        activity = {};
        statusNames = /* @__PURE__ */ new Map();
        statusesChecked = 0;
        seen = {};
        cache.clear();
        logs.clear();
        reply.reset();
        view.reset();
        detail = null;
      }
      ctx.syncHistory();
      const saved = new Set(ctx.items());
      for (const item of cache.keys()) if (!saved.has(item)) {
        cache.delete(item);
        reply.forget(item);
      }
      if (scope) seen = readValue("board-read:" + scope, seen) || seen;
      const nextPage = processingSiteView(ctx.items(), ctx.profileRegistry(), location.href, selected, page?.pageKey);
      if (page?.selected !== nextPage.selected || detail && !nextPage.items.includes(detail)) {
        pause();
        detail = null;
        activity = {};
        logs.clear();
        view.reset();
        $2("board-list").scrollTop = 0;
      }
      page = nextPage;
      selected = page.selected;
      draw();
    }
    __name(render, "render");
    function refreshActivity(data, force) {
      const issue = data.issue;
      const key = JSON.stringify([issue.id, issue.status, issue.assignee_id, issue.last_activity_at, issue.updated_at]);
      const now = Date.now();
      if (!force && key === activity.key && now - activity.checked < 3e4) return;
      const api2 = request(config), workspace = config.workspace;
      const next = { key, checked: now, rows: activity.rows, pending: true };
      activity = next;
      const valid = /* @__PURE__ */ __name(() => next === activity && detail && shared.enabled(), "valid");
      void loadTimeline(api2, issue.id, workspace).then((rows) => {
        if (!valid()) return;
        next.rows = rows;
        if (!data.comments.some((c) => c.author_type === "member") && rows.some((e) => e.actor_type === "member" || e.details?.to_type === "member" || e.details?.handoff_to_type === "member")) refreshMembers(force);
      }).catch(() => {
        next.error = true;
      }).finally(() => {
        next.pending = false;
        if (valid()) draw();
        else next.checked = 0;
      });
      if (force || now - statusesChecked > 3e5) {
        statusesChecked = now;
        const directory = members;
        void api2("GET", "/api/issue-statuses").then(({ status, data: data2 }) => {
          const rows = Array.isArray(data2) ? data2 : data2?.statuses;
          if (directory !== members || status !== 200 || !Array.isArray(rows)) return;
          statusNames = new Map(rows.filter((r) => r?.key && r.name && !r.is_system && (!r.workspace_id || r.workspace_id === workspace)).map((r) => [r.key, r.name]));
          if (detail && shared.enabled()) draw();
        }).catch(() => {
        });
      }
    }
    __name(refreshActivity, "refreshActivity");
    async function loadSteps(run, auto = false) {
      const previous = logs.get(run.id);
      if (!detail || !shared.enabled() || previous?.pending || previous?.finished && !previous.error) return;
      const token = generation, item = detail, log = { ...previous, pending: true };
      logs.set(run.id, log);
      try {
        const rows = await loadRunMessages(request(config), run.id, Math.max(0, log.since || 0));
        Object.assign(log, mergeSteps(log, rows), { error: false, finished: ["completed", "failed", "cancelled"].includes(runState(run)) });
      } catch {
        log.error = true;
      } finally {
        log.pending = false;
        if (!auto && token === generation && item === detail && shared.enabled()) draw();
      }
    }
    __name(loadSteps, "loadSteps");
    function schedule() {
      clearTimeout(timer);
      if (!visible() || !config) return;
      const more = page.items.some((item) => !cache.has(item));
      const data = detail && snapshot(detail);
      const delay = detail ? data.active && data.kind === "ready" ? 3e3 : 3e4 : more ? 3e3 : 1e4;
      timer = setTimeout(() => void refresh(), delay);
    }
    __name(schedule, "schedule");
    async function refresh(force = false) {
      if (!visible()) return;
      if (force || context(connection()) !== scope) render();
      if (busy || !config) return;
      clearTimeout(timer);
      const token = generation;
      const current = /* @__PURE__ */ __name(() => generation === token && visible() && context(connection()) === scope, "current");
      const items = detail ? [detail] : force ? page.items : dueItems(page.items, snapshot);
      if (!items.length) {
        schedule();
        return;
      }
      busy = true;
      $2("board-refresh").disabled = $2("refresh-processing").disabled = true;
      if (!detail) $2("refresh-processing").textContent = t("刷新中…", "Refreshing…");
      try {
        await refreshItems(items, config, request(config), current, (item, result) => {
          const previous = cache.get(item);
          if (detail && !result.issue && result.kind !== "error") {
            activity = {};
            logs.clear();
          }
          if (result.kind === "error" && previous?.issue) result = { ...previous, kind: "error" };
          if (result.partial) {
            result.comments || (result.comments = previous?.comments);
            result.runs || (result.runs = previous?.runs);
          }
          cache.set(item, { ...result, checked: Date.now() });
          if (detail) draw();
        }, !!detail);
        if (detail && current()) {
          const data = snapshot(detail);
          if (data.kind === "ready") {
            if (data.comments.some((c) => c.author_type === "member")) refreshMembers(force);
            refreshActivity(data, force);
            const tracked = (data.runs || []).filter((run) => {
              const log = logs.get(run.id);
              return run === data.run || runState(run) === "running" || log && !log.finished && !log.error;
            });
            await Promise.all(tracked.map((run) => loadSteps(run, true)));
          }
        }
      } finally {
        if (generation === token) {
          busy = false;
          if (current()) draw();
          schedule();
        }
      }
    }
    __name(refresh, "refresh");
    $2("processing-site").onchange = () => {
      selected = $2("processing-site").value;
      render();
      void refresh();
    };
    $2("board-back").onclick = () => go(null);
    $2("refresh-processing").onclick = $2("board-refresh").onclick = () => void refresh(true);
    document.addEventListener("visibilitychange", () => {
      if (!visible()) pause();
      else {
        render();
        void refresh();
      }
    });
    return { render, refresh, pause };
  }
  __name(createBoard, "createBoard");

  // src/ui/drawer-handle.js
  function createDrawerHandle(button2) {
    let currentPage = "", seen = false;
    return { sync({ mode, allowed, page, open, enabled = true }) {
      if (page !== currentPage) {
        currentPage = page;
        seen = false;
      }
      if (mode === "sidebar" && open) seen = true;
      button2.hidden = !enabled || mode !== "sidebar" || !allowed || !seen;
      button2.dataset.open = String(open);
      button2.setAttribute("aria-expanded", String(open));
      button2.title = open ? "收起工作台" : "展开工作台";
      button2.setAttribute("aria-label", button2.title);
    } };
  }
  __name(createDrawerHandle, "createDrawerHandle");
  function drawerBackgroundTheme(document2, window2, button2) {
    if (button2.dataset.open === "true") return "light";
    const host = button2.getRootNode().host;
    const rect = button2.getBoundingClientRect();
    const x2 = Math.max(0, Math.min(window2.innerWidth - 1, rect.left - 16));
    const y2 = Math.max(0, Math.min(window2.innerHeight - 1, rect.top + rect.height / 2));
    const elements = document2.elementsFromPoint(x2, y2).filter((el) => el !== host && !host?.contains(el));
    for (const start of [...elements, document2.body, document2.documentElement]) {
      for (let el = start; el; el = el.parentElement) {
        const value = window2.getComputedStyle(el).backgroundColor;
        const match = value.match(/^rgba?\(([^)]+)\)$/);
        if (!match) continue;
        const parts = match[1].split(/[\s,/]+/).map(Number);
        if (parts.length > 3 && parts[3] < 0.8) continue;
        const [r, g, b2] = parts;
        return 0.2126 * r + 0.7152 * g + 0.0722 * b2 < 128 ? "dark" : "light";
      }
    }
    return window2.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  __name(drawerBackgroundTheme, "drawerBackgroundTheme");

  // src/ui/page-layout.js
  var DRAWER_DURATION = 320;
  var DRAWER_EASING = "cubic-bezier(0.22, 0.61, 0.36, 1)";
  function resolveDrawerPresentation(profile2, builtins = []) {
    const presentation = profile2?.presentation || {};
    const defaults = builtins.find((item) => item.id === profile2?.id)?.presentation;
    return { ...presentation, drawerPaddingSelectors: presentation.drawerPaddingSelectors ?? defaults?.drawerPaddingSelectors ?? [] };
  }
  __name(resolveDrawerPresentation, "resolveDrawerPresentation");
  function createPageLayout({
    document: document2,
    window: window2,
    getPresentation = /* @__PURE__ */ __name(() => ({}), "getPresentation"),
    setTimeout: setTimeout2 = globalThis.setTimeout,
    clearTimeout: clearTimeout2 = globalThis.clearTimeout
  }) {
    let html = null;
    const properties = ["width", "transition", "--bugdone-multica-drawer-width", "--bugdone-multica-drawer-duration"];
    let snapshot = null, timer = 0, lastRequest = "";
    const padding = /* @__PURE__ */ new Map();
    const read = /* @__PURE__ */ __name((style, key) => [style.getPropertyValue(key), style.getPropertyPriority(key)], "read");
    const restore = /* @__PURE__ */ __name((style, key, [value, priority]) => value ? style.setProperty(key, value, priority) : style.removeProperty(key), "restore");
    const usedWidth = /* @__PURE__ */ __name(() => {
      const width = parseFloat(window2.getComputedStyle(html).width);
      return Number.isFinite(width) ? width : html.getBoundingClientRect().width;
    }, "usedWidth");
    const duration = /* @__PURE__ */ __name(() => window2.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 0 : DRAWER_DURATION, "duration");
    function updateStyle() {
      const style = document2.getElementById("bugdone-multica-page-shift");
      if (!style) return;
      const text2 = (getPresentation().drawerSelectors || []).map((selector) => `html[data-bugdone-multica-drawer-open="true"] ${selector}{right:var(--bugdone-multica-drawer-width)!important;max-width:calc(100vw - var(--bugdone-multica-drawer-width))!important;transition:right var(--bugdone-multica-drawer-duration,320ms) ${DRAWER_EASING},max-width var(--bugdone-multica-drawer-duration,320ms) ${DRAWER_EASING}!important}`).join("\n");
      if (style.textContent !== text2) style.textContent = text2;
    }
    __name(updateStyle, "updateStyle");
    function restorePadding() {
      for (const [element, original] of padding) restore(element.style, "padding-left", original);
      padding.clear();
    }
    __name(restorePadding, "restorePadding");
    function finish() {
      if (!snapshot) return;
      html.style.setProperty("transition", "none", "important");
      restore(html.style, "width", snapshot.styles.width);
      restorePadding();
      if (snapshot.marker === void 0) delete html.dataset.bugdoneMulticaDrawerOpen;
      else html.dataset.bugdoneMulticaDrawerOpen = snapshot.marker;
      for (const key of properties.filter((key2) => key2 !== "width" && key2 !== "transition")) restore(html.style, key, snapshot.styles[key]);
      html.getBoundingClientRect();
      restore(html.style, "transition", snapshot.styles.transition);
      snapshot = null;
      lastRequest = "";
    }
    __name(finish, "finish");
    function sync(open, mode = "sidebar") {
      html || (html = document2.documentElement);
      if (!html) return;
      const shift = open && mode === "sidebar" && window2.innerWidth > 760 ? Math.min(520, window2.innerWidth - 320) : 0;
      const selectors = getPresentation().drawerPaddingSelectors || [];
      const targets = [...new Set(selectors.flatMap((selector) => [...document2.querySelectorAll(selector)]))];
      const request = JSON.stringify([!!shift, shift, window2.innerWidth, selectors, duration()]);
      updateStyle();
      if (request === lastRequest && targets.length === padding.size && targets.every((target) => padding.has(target))) return;
      if (!shift && !snapshot) return;
      clearTimeout2(timer);
      lastRequest = request;
      const currentWidth = usedWidth();
      if (!snapshot) snapshot = { styles: Object.fromEntries(properties.map((key) => [key, read(html.style, key)])), marker: html.dataset.bugdoneMulticaDrawerOpen };
      html.style.setProperty("transition", "none", "important");
      restore(html.style, "width", snapshot.styles.width);
      restorePadding();
      const naturalWidth = usedWidth();
      const boxExtra = html.getBoundingClientRect().width - naturalWidth;
      const targetWidth = shift ? Math.max(0, Math.min(naturalWidth, (html.clientWidth || window2.innerWidth) - shift - boxExtra)) : naturalWidth;
      for (const target of targets) {
        const original = read(target.style, "padding-left");
        const normalPadding = window2.getComputedStyle(target).paddingLeft;
        padding.set(target, original);
        target.style.setProperty("padding-left", normalPadding, "important");
      }
      html.style.setProperty("width", `${currentWidth}px`, "important");
      html.getBoundingClientRect();
      const ms = duration();
      const originalTransition = snapshot.styles.transition[0];
      html.style.setProperty("transition", `${originalTransition && originalTransition !== "none" ? originalTransition + ", " : ""}width ${ms}ms ${DRAWER_EASING}`, "important");
      html.dataset.bugdoneMulticaDrawerOpen = "true";
      html.style.setProperty("--bugdone-multica-drawer-duration", `${ms}ms`);
      html.style.setProperty("--bugdone-multica-drawer-width", `${shift}px`);
      html.style.setProperty("width", `${targetWidth}px`, "important");
      if (!shift) {
        if (ms) timer = setTimeout2(finish, ms + 20);
        else finish();
      }
    }
    __name(sync, "sync");
    return { sync, updateStyle, duration };
  }
  __name(createPageLayout, "createPageLayout");

  // src/sites/umeng.js
  function buildUmengDraft(record, stackMode = "summary", profile2 = UMENG_PROFILE, language = "zh") {
    const localizedRecord = language === "en" ? { ...record, descriptionBlocks: record.descriptionBlocks?.map((block) => ({
      ...block,
      heading: { "应用版本": "App version", "最近发生时间": "Last seen" }[block.heading] || block.heading
    })) } : record;
    const draft = buildCapturedDraft(localizedRecord, profile2, language);
    const policy = profile2.processors?.stack || { maxStacks: 2, maxLines: 40, maxChars: 4e3 };
    const behavior = (record.logs || []).filter((log) => log.kind === "behavior" && log.text);
    const stacks = (record.logs || []).filter((log) => log.kind === "stack" && log.text);
    const logText = behavior.map((log) => `${language === "en" ? "Behavior log" : "行为日志"} (${log.id})${language === "en" ? ":" : "："}
${log.text}`).join("\n\n");
    draft.description = [draft.description, logText].filter(Boolean).join("\n\n");
    if (stackMode === "full") {
      draft.attachments = stacks.map((log, index) => ({
        name: `umeng-stack-${record.recordId}-${index + 1}-full.txt`,
        content: log.text,
        mimeType: "text/plain"
      }));
    } else if (stacks.length) {
      const excerpts = stacks.slice(0, policy.maxStacks).map((log, index) => {
        const embeddedSymbolicated = log.text.match(/(?:^|\n\n)符号化堆栈：\n([\s\S]*)$/);
        const source = String(log.afterStack || embeddedSymbolicated?.[1] || log.originStack || log.text).trim();
        const lines = source.split(/\r?\n/);
        const excerpt = lines.slice(0, policy.maxLines).join("\n").slice(0, policy.maxChars);
        const omitted = lines.length > policy.maxLines || source.length > excerpt.length ? language === "en" ? "\n(Remaining stack frames omitted; switch to Full)" : "\n（其余堆栈帧已省略；可切换完整版）" : "";
        const kind = log.afterStack || embeddedSymbolicated ? language === "en" ? "Symbolicated" : "符号化" : language === "en" ? "Original" : "原始";
        return `${language === "en" ? "Stack" : "堆栈"} ${index + 1} · ${log.id} · ${kind}
${excerpt}${omitted}`;
      });
      if (stacks.length > policy.maxStacks) excerpts.push(language === "en" ? `${stacks.length - policy.maxStacks} more stacks omitted; switch to Full.` : `另有 ${stacks.length - policy.maxStacks} 种堆栈未包含；可切换完整版。`);
      draft.attachments = [{
        name: `umeng-stack-${record.recordId}-summary.txt`,
        content: excerpts.join("\n\n"),
        mimeType: "text/plain"
      }];
    } else draft.attachments = [];
    return draft;
  }
  __name(buildUmengDraft, "buildUmengDraft");
  function createUmengCaptureState() {
    return { records: /* @__PURE__ */ new Map(), pendingLogs: /* @__PURE__ */ new Map(), pendingStacks: /* @__PURE__ */ new Map(), stackOwners: /* @__PURE__ */ new Map(), logCounts: /* @__PURE__ */ new Map(), loadedLogIds: /* @__PURE__ */ new Map() };
  }
  __name(createUmengCaptureState, "createUmengCaptureState");
  function umengRoute(sourceUrl) {
    const url = locationOf(sourceUrl);
    if (url?.origin !== "https://apm.umeng.com") return null;
    const match = url.pathname.match(/^\/platform\/([a-f\d]{24})\/error_analysis\/crash(?:\/detail\/(\d{5,25}))?\/?$/i);
    return match ? { appId: match[1], errorId: match[2] || "" } : null;
  }
  __name(umengRoute, "umengRoute");
  function addCapturedLog(state, key, log) {
    const record = state.records.get(key);
    if (!record || !log.text) return;
    const logs = record.logs.filter((item) => !(item.kind === log.kind && item.id === log.id));
    logs.push(log);
    state.records.set(key, { ...record, logs });
  }
  __name(addCapturedLog, "addCapturedLog");
  function attachUmengLogDetail(state, key, data) {
    if (data.logId) {
      const ids = state.loadedLogIds.get(key) || /* @__PURE__ */ new Set();
      ids.add(String(data.logId));
      state.loadedLogIds.set(key, ids);
      const record = state.records.get(key);
      if (record) state.records.set(key, { ...record, logDetailCoverage: {
        captured: ids.size,
        total: state.logCounts.get(key)?.total || 0
      } });
    }
    if (typeof data.pagesBehavior === "string" && data.pagesBehavior.trim())
      addCapturedLog(state, key, { kind: "behavior", id: String(data.logId), text: data.pagesBehavior });
    if (typeof data.stackMd5 !== "string" || !data.stackMd5) return;
    const owners = state.stackOwners.get(data.stackMd5) || /* @__PURE__ */ new Set();
    owners.add(key);
    state.stackOwners.set(data.stackMd5, owners);
    const pending = state.pendingStacks.get(data.stackMd5) || [];
    for (const stack of pending.filter((item) => item.ownerKey === key)) addCapturedLog(state, key, stack.log);
    const remaining = pending.filter((item) => item.ownerKey !== key);
    if (remaining.length) state.pendingStacks.set(data.stackMd5, remaining);
    else state.pendingStacks.delete(data.stackMd5);
  }
  __name(attachUmengLogDetail, "attachUmengLogDetail");
  function applyUmengCapture(state, response, meta, profile2 = UMENG_PROFILE) {
    if (typeof response === "string") {
      try {
        response = JSON.parse(response);
      } catch {
        return null;
      }
    }
    const rule = profile2.captures.find((item) => item.id === meta?.ruleId);
    const route = umengRoute(meta?.sourceUrl);
    if (!rule || !route) return null;
    const entries2 = extractProfileItems(rule, response);
    if (!entries2.length) return null;
    const request = meta.request || {};
    const scopeId = String(request.dataSourceId || route.appId);
    if (scopeId !== route.appId) return null;
    const routeKey = route.errorId ? recordKey({ siteId: profile2.id, scopeId, recordId: route.errorId }) : "";
    if (rule.id === "umeng-error-stack") {
      const data = entries2[0].item, key = String(request.key || "");
      if (!routeKey || !key || data.key !== key) return null;
      const text2 = [data.originStack && `原始堆栈：
${data.originStack}`, data.afterStack && `符号化堆栈：
${data.afterStack}`].filter(Boolean).join("\n\n");
      if (!text2) return null;
      const log = { kind: "stack", id: key, text: text2, originStack: data.originStack || "", afterStack: data.afterStack || "" };
      if (state.stackOwners.get(key)?.has(routeKey)) addCapturedLog(state, routeKey, log);
      else {
        const pending = state.pendingStacks.get(key) || [];
        pending.push({ ownerKey: routeKey, log });
        state.pendingStacks.set(key, pending.slice(-10));
      }
      return state.records.get(routeKey) || null;
    }
    if (rule.id === "umeng-log-list") {
      if (!routeKey || String(request.errorId) !== route.errorId) return null;
      state.logCounts.set(routeKey, { captured: entries2.length, total: Number(response?.data?.total || entries2.length) });
      const record = state.records.get(routeKey);
      if (record) state.records.set(routeKey, {
        ...record,
        logCoverage: state.logCounts.get(routeKey),
        logDetailCoverage: { captured: state.loadedLogIds.get(routeKey)?.size || 0, total: state.logCounts.get(routeKey).total }
      });
      return record || null;
    }
    if (rule.id === "umeng-log-detail") {
      if (!routeKey || String(request.errorId) !== route.errorId || String(request.logId || "") !== String(entries2[0].item.logId || "")) return null;
      const data = entries2[0].item;
      if (state.records.has(routeKey)) attachUmengLogDetail(state, routeKey, data);
      else {
        const pending = state.pendingLogs.get(routeKey) || [];
        pending.push(data);
        state.pendingLogs.set(routeKey, pending.slice(-10));
      }
      return state.records.get(routeKey) || null;
    }
    let latest = null;
    for (const { kind, item } of entries2) {
      const id2 = String(item.id || "");
      if (!/^\d{5,25}$/.test(id2) || rule.id === "umeng-error-detail" && (id2 !== route.errorId || String(request.errorId) !== id2)) continue;
      const sourceUrl = `https://apm.umeng.com/platform/${scopeId}/error_analysis/crash/detail/${id2}`;
      const record = normalizeCapturedRecord(profile2, { ...item, __scopeId: scopeId }, { kind, sourceUrl });
      if (!record) continue;
      record.descriptionBlocks = [
        item.appVersion && { heading: "应用版本", text: String(item.appVersion) },
        item.lastHappenTime && { heading: "最近发生时间", text: String(item.lastHappenTime) }
      ].filter(Boolean);
      const key = recordKey(record);
      state.records.set(key, mergeCapturedRecord(state.records.get(key), record));
      const coverage = state.logCounts.get(key);
      if (coverage) state.records.set(key, {
        ...state.records.get(key),
        logCoverage: coverage,
        logDetailCoverage: { captured: state.loadedLogIds.get(key)?.size || 0, total: coverage.total }
      });
      for (const pending of state.pendingLogs.get(key) || []) attachUmengLogDetail(state, key, pending);
      state.pendingLogs.delete(key);
      latest = state.records.get(key);
    }
    return latest;
  }
  __name(applyUmengCapture, "applyUmengCapture");

  // src/ui/geometry.js
  function fitLaunchPosition(position, size, viewport) {
    const axis = /* @__PURE__ */ __name((value, start, extent, length) => {
      const margin = Math.min(8, Math.max(0, (extent - length) / 2));
      const minimum = start + margin, maximum = Math.max(minimum, start + extent - length - margin);
      return Math.min(maximum, Math.max(minimum, Number.isFinite(Number(value)) ? Number(value) : minimum));
    }, "axis");
    return {
      left: axis(position.left, viewport.left || 0, viewport.width, size.width),
      top: axis(position.top, viewport.top || 0, viewport.height, size.height)
    };
  }
  __name(fitLaunchPosition, "fitLaunchPosition");

  // src/platform/hooks.js
  function installRouteHooks(page, changed) {
    const restores = [];
    const notify = /* @__PURE__ */ __name(() => {
      try {
        changed();
      } catch (_2) {
      }
    }, "notify");
    for (const method of ["pushState", "replaceState"]) {
      const original = page.history?.[method];
      if (typeof original !== "function") continue;
      const wrapped = /* @__PURE__ */ __name(function(...args) {
        const before = page.location.href;
        const result = original.apply(this, args);
        if (page.location.href !== before) notify();
        return result;
      }, "wrapped");
      page.history[method] = wrapped;
      restores.push(() => {
        if (page.history[method] === wrapped) page.history[method] = original;
      });
    }
    page.addEventListener("popstate", notify);
    page.addEventListener("hashchange", notify);
    return () => {
      restores.reverse().forEach((restore) => restore());
      page.removeEventListener("popstate", notify);
      page.removeEventListener("hashchange", notify);
    };
  }
  __name(installRouteHooks, "installRouteHooks");
  function installCaptureHooks(page, collectResponse, matches) {
    let stopped = false;
    const restores = [];
    const requests = /* @__PURE__ */ new WeakMap();
    const absoluteURL = /* @__PURE__ */ __name((value) => {
      try {
        return new URL(String(value), page.location?.href).href;
      } catch {
        return String(value);
      }
    }, "absoluteURL");
    const selectRequest = /* @__PURE__ */ __name((body, rule) => {
      if (!rule?.requestKeys?.length || typeof body !== "string" || body.length > 1e5) return {};
      let parsed;
      try {
        parsed = JSON.parse(body);
      } catch {
        return {};
      }
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
      return Object.fromEntries(rule.requestKeys.filter((key) => Object.hasOwn(parsed, key) && ["string", "number"].includes(typeof parsed[key])).map((key) => [key, parsed[key]]));
    }, "selectRequest");
    const deliver = /* @__PURE__ */ __name((value, rule, request, sourceUrl) => {
      const text2 = typeof value === "string" ? value : JSON.stringify(value);
      if (stopped || typeof text2 !== "string" || new TextEncoder().encode(text2).byteLength > (rule?.maxResponseBytes || 4e6)) return;
      collectResponse(value, { ruleId: rule?.id || "", request, sourceUrl });
    }, "deliver");
    const prototype = page.XMLHttpRequest?.prototype;
    if (prototype) {
      const originalOpen = prototype.open, originalSend = prototype.send;
      prototype.open = function(method, url, ...args) {
        requests.set(this, { method: String(method).toUpperCase(), url: String(url) });
        return originalOpen.call(this, method, url, ...args);
      };
      prototype.send = function(...args) {
        const request = requests.get(this);
        const rule = !stopped && request && matches(absoluteURL(request.url), request.method);
        const selected = selectRequest(args[0], rule);
        const sourceUrl = page.location?.href || "";
        if (rule) this.addEventListener("load", function() {
          if (this.status !== 200) return;
          try {
            deliver(this.responseType === "json" ? this.response : this.responseText, rule, selected, sourceUrl);
          } catch (_2) {
          }
        }, { once: true });
        return originalSend.apply(this, args);
      };
      const wrappedOpen = prototype.open, wrappedSend = prototype.send;
      restores.push(() => {
        if (prototype.open === wrappedOpen) prototype.open = originalOpen;
        if (prototype.send === wrappedSend) prototype.send = originalSend;
      });
    }
    if (typeof page.fetch === "function") {
      const originalFetch = page.fetch;
      page.fetch = function(...args) {
        const result = originalFetch.apply(this, args);
        const input = args[0];
        const url = typeof input === "string" || input instanceof URL ? String(input) : input?.url;
        const method = String(args[1]?.method || input?.method || "GET").toUpperCase();
        const rule = !stopped && matches(absoluteURL(url), method), selected = selectRequest(args[1]?.body, rule);
        const sourceUrl = page.location?.href || "";
        if (rule) Promise.resolve(result).then(async (response) => {
          if (response.ok) deliver(await response.clone().text(), rule, selected, sourceUrl);
        }).catch(() => {
        });
        return result;
      };
      const wrappedFetch = page.fetch;
      restores.push(() => {
        if (page.fetch === wrappedFetch) page.fetch = originalFetch;
      });
    }
    return { xhr: !!prototype, fetch: typeof page.fetch === "function", stop() {
      stopped = true;
      restores.reverse().forEach((restore) => restore());
    } };
  }
  __name(installCaptureHooks, "installCaptureHooks");

  // src/config/preferences.js
  function shortcutFromEvent(event) {
    const key = String(event.key || "").toUpperCase();
    if (!/^[A-Z0-9]$/.test(key) || !(event.altKey || event.ctrlKey || event.metaKey)) return "";
    return [event.ctrlKey && "Ctrl", event.altKey && "Alt", event.metaKey && "Meta", event.shiftKey && "Shift", key].filter(Boolean).join("+");
  }
  __name(shortcutFromEvent, "shortcutFromEvent");
  function shortcutMatches(event, shortcut) {
    return !!shortcut && shortcutFromEvent(event) === shortcut;
  }
  __name(shortcutMatches, "shortcutMatches");
  function capturePreferences(value = {}) {
    return {
      captureEnabled: value.captureEnabled !== false,
      defaultImageMode: value.defaultImageMode === "original" ? "original" : "compressed",
      defaultLogMode: value.defaultLogMode === "full" ? "full" : "summary",
      autoCaptureAttachments: value.autoCaptureAttachments !== false
    };
  }
  __name(capturePreferences, "capturePreferences");
  function nextDraftAttachments(current, candidates, { previousKey, key, include }) {
    return previousKey === key ? [...current] : include ? [...candidates] : [];
  }
  __name(nextDraftAttachments, "nextDraftAttachments");
  function restorePreferenceDefaults(saved, workspaces = [], catalog = {}) {
    const first = /* @__PURE__ */ __name((list) => (Array.isArray(list) ? list : []).find((item) => item?.id && item.is_archived !== true), "first");
    const workspace = first(workspaces), project = workspace && first(catalog.projects), agent = workspace && first(catalog.agents);
    return {
      ...capturePreferences({ captureEnabled: saved.captureEnabled }),
      api: saved.api,
      token: saved.token,
      umengCaptureEnabled: saved.umengCaptureEnabled ?? true,
      workspace: workspace?.id || "",
      workspaceAlias: workspace?.name || "",
      project: project?.id || "",
      projectAlias: project?.name || "",
      defaultAgent: agent?.id || "",
      agent: agent?.id || "",
      label: "",
      hideNativeAI: true,
      showDrawerHandle: true,
      displayMode: "floating",
      entryVisibility: "configured",
      shortcut: DEFAULT_SHORTCUT,
      shortcutCustomized: false,
      projectCustomized: false,
      defaultAgentCustomized: false
    };
  }
  __name(restorePreferenceDefaults, "restorePreferenceDefaults");
  function normalizeShortcutConfig(saved) {
    return saved.shortcut === "Alt+Shift+M" && saved.shortcutCustomized !== true ? { ...saved, shortcut: DEFAULT_SHORTCUT } : saved;
  }
  __name(normalizeShortcutConfig, "normalizeShortcutConfig");

  // src/ui/agent-picker.css
  var agent_picker_default = '.agent-avatar{position:relative;display:inline-flex;align-items:center;justify-content:center;flex:none;overflow:hidden;vertical-align:middle;width:22px;height:22px;border-radius:50%;background:#e6edfc;color:#2d579e;font:600 11px/1 system-ui,sans-serif;white-space:nowrap}\n.agent-avatar.agent-emoji{background:#edf1f7;font-size:15px}\n.agent-avatar img{position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:cover;background:white}\n.agent-label{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}\n.agent-picker,.agent-menu button{display:flex;align-items:center;gap:9px;min-width:0;text-align:left;font-weight:500;color:#273449;background:#fff;width:100%}\n.agent-picker{border:1px solid #dce1ec;padding:9px 12px;border-radius:9px}\n.agent-picker::after{content:"";flex:none;width:7px;height:7px;border:solid #657994;border-width:0 1.5px 1.5px 0;transform:rotate(45deg);margin:-3px 3px 0 auto}\n.agent-picker:disabled{opacity:.8;cursor:default}\n.agent-picker:hover,.agent-picker[aria-expanded=true]{background:#f8faff;border-color:#a3b9db}\n.quick-assignee label{margin:0;flex:none;font-size:13px}\n.quick-assignee .agent-picker{max-width:280px;padding:6px 10px;font-size:13px}\n.agent-menu{position:fixed;z-index:2147483647;box-sizing:border-box;padding:5px;background:#fff;border:1px solid #dbe3ed;border-radius:13px;box-shadow:0 10px 32px #13294426,0 2px 6px #1329440d;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain}\n.agent-menu button{padding:8px 10px;min-height:38px;font-size:13px;border:none;border-radius:8px}\n.agent-menu button[aria-selected=true]{background:#edf4ff;color:#1b54b7}\n.agent-menu button[aria-selected=true]::after{content:"✓";margin-left:auto;font-weight:600}\n.agent-menu button:hover,.agent-menu button:focus-visible{background:#e9f1fc;outline-offset:-2px;outline-width:2px}\n.board-name{display:inline-flex;align-items:center;gap:5px;max-width:100%}\n.board-name .agent-avatar,.board-event.run>.agent-avatar{width:18px;height:18px;font-size:10px}\n.board-name .agent-emoji,.board-event.run>.agent-emoji{font-size:12px}\n.board-event.run>.agent-avatar{margin-right:6px}\n.board-event .board-line{gap:7px}\n.board-event .board-line strong{overflow-wrap:anywhere}\n.board-event .board-line time{flex:none}\n#panel #board-reply .board-recipient+.agent-picker{flex:1 1 110px;min-width:105px;max-width:240px;padding:5px 8px;font-size:12px;gap:6px;color:#234f88;border-color:#d9e3f3;background-color:#f5f8fe;border-radius:8px}\n#board-reply .agent-avatar{width:20px;height:20px}\n@media(max-width:480px){\n #panel #board-reply .board-recipient+.agent-picker{order:-1;flex-basis:100%;max-width:none}\n}\n';

  // src/ui/board.css
  var board_default = '#panel:has(#view-processing:not([hidden]))>.content{overflow:hidden;padding:0}\n#panel:has(#view-processing:not([hidden]))>footer{display:none}\n#view-processing,#board-detail,#board-list{height:100%;min-height:0}\n#view-processing{font-size:13px;overflow-wrap:anywhere}\n#board-list,#board-timeline{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:18px 22px}\n#board-badge,.board-unread{border-radius:12px;background:#2563eb;color:white;padding:1px 6px;font-size:11px;font-weight:600}\n.board-bar,.board-line,#board-filters,.board-files{display:flex;align-items:center;gap:10px;min-width:0}\n.board-bar{justify-content:space-between;color:#66758b;font-size:12px}\n#processing-site{max-width:50%;width:auto;min-width:0;font-size:13px;font-weight:600;padding-block:8px;text-overflow:ellipsis}\n#processing-count{margin-left:auto}\n#view-processing .text-button{font-size:12px;line-height:1.6;padding:2px 0;white-space:nowrap}\n#board-filters{margin:16px 0 14px;gap:4px;flex-wrap:wrap}\n.board-filter{background:transparent;color:#64748b;padding:6px 10px;border-radius:8px;font-size:12px;font-weight:500}\n.board-filter:hover{background:#edf1f8}\n.board-filter[aria-pressed=true]{background:#e2ebff;color:#184fc4;font-weight:650}\n#processing-list,#board-timeline{display:flex;flex-direction:column;gap:12px}\n.board-card,.board-event,.board-heading{flex:none;min-width:0;position:relative;background:white;border:1px solid #e1e7f0;border-radius:13px;padding:14px 16px;box-shadow:0 2px 3px #20345504}\n.board-card{padding:0;cursor:pointer}\n.board-card:hover{border-color:#b1c8ef;box-shadow:0 3px 12px #20345509}\n.board-open,.board-open:hover{display:block;width:100%;text-align:left;background:transparent;padding:14px 16px 8px;color:#21314a;border:none;font-weight:400}\n.board-open .board-line{padding-right:28px}\n.board-id,#board-number{font-size:12px;color:#485d78;font-weight:650;letter-spacing:.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.board-chip{line-height:1.6;white-space:nowrap;border-radius:6px;padding:1px 7px;font-size:11px;font-weight:600;color:#93500a;background:#fff3df}\n.board-chip.running{color:#2358c9;background:#eaf1ff}\n@keyframes board-spin{to{transform:rotate(360deg)}}\n.board-running{white-space:nowrap}\n.board-running::before{content:"";display:inline-block;vertical-align:-.08em;width:.94em;height:.94em;margin-right:5px;border:1.6px solid currentColor;border-right-color:transparent;border-radius:50%;animation:board-spin .85s linear infinite}\n@media(prefers-reduced-motion:reduce){.board-running::before{animation:none}}\n.board-chip.done{color:#087357;background:#e5f7ef}\n.board-title{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;margin:8px 0 4px;font-size:14px;font-weight:650}\n.board-summary,.board-name,.board-meta>*{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.board-summary{display:block;color:#596a81;font-size:12px}\n.board-meta{padding:0 16px 13px;font-size:11px;color:#74839a;gap:12px}\n.board-meta time{margin-left:auto;flex:none}\n.board-link{color:#3564ac;display:block;text-decoration:none}\n.board-link:hover{text-decoration:underline}\n.board-more{position:absolute;right:10px;top:10px}\n.board-more summary{list-style:none;padding:4px 7px;cursor:pointer;color:#718096}\n.board-more summary::-webkit-details-marker{display:none}\n.board-remove{position:absolute;right:0;white-space:nowrap;color:#b91c1c;background:white;box-shadow:0 4px 18px #0f172a22;border-color:#e2e8f0;font-size:12px;z-index:1}\n.board-remove:hover{background:#fff1f2}\n#board-detail{display:flex;flex-direction:column}\n#board-detail>.board-bar{padding:12px 22px;background:white;border-bottom:1px solid #e4eaf2}\n#board-timeline{flex:1;min-height:0}\n.board-heading h3{font-size:16px;color:#172940;line-height:1.5;margin:0 0 10px}\n.board-heading .board-line{font-size:12px;color:#62728b;flex-wrap:wrap;margin-top:7px;gap:7px 12px}\n.board-heading .board-fold{border-top:1px solid #eef1f6;padding-top:10px}\n.board-caption{font-size:12px;color:#5e6c83}\n.board-event.run{background:#f0f5ff;border-color:#dbe7fc;font-size:12px;color:#385481}\n.board-event.human{margin-left:8%;background:#f0f9f7;border-color:#d8ece7}\n.board-event.ai{margin-right:8%}\n.board-event time,.board-note{color:#64748b;font-size:11px}\n.board-event>time,.board-event>.board-clock:not(:empty){margin-left:10px}\n.board-event>time{white-space:nowrap}\n.board-event.run:has(details[open]) .board-latest{display:none}\n.board-event .board-line button{margin-left:auto}\n.board-event blockquote{border-left:2px solid #bac7dd;color:#64748b;padding-left:10px;margin:8px 0;font-size:12px}\n.board-body,.board-error,.board-latest{white-space:pre-wrap;line-height:1.7;margin-top:7px}\n.board-error{color:#b91c1c}\n.board-fold{margin-top:10px}\n.board-fold summary{cursor:pointer;font-size:12px;color:#3e5c8d;font-weight:500}\n.board-step{margin-top:8px;padding-left:10px;border-left:2px solid #c1d4f5}\n.board-work{font-size:12px;color:#59708b;margin:8px 0}\n.board-work>.board-fold,.run>.board-fold{margin:0}\n.board-work:has(details[open]) .board-latest{display:none}\n.board-fold .work-summary,.board-step>summary{cursor:pointer;display:flex;align-items:center;gap:6px;line-height:1.6;list-style:none}\n.board-fold .work-summary{flex-wrap:wrap;color:#586d88;font-weight:500}\n.work-summary::-webkit-details-marker,.board-step>summary::-webkit-details-marker{display:none}\n.work-summary::after,.board-step>summary::before{content:"";display:inline-block;flex:none;width:6px;height:6px;transform:rotate(-45deg);border:solid currentColor;border-width:0 1.5px 1.5px 0;margin:0 3px}\ndetails[open]>.work-summary::after,.board-step[open]>summary::before{transform:rotate(45deg)}\n.work-count{color:#3860a4}\n.work-summary .board-clock:empty{display:none}\n.board-step>summary{color:#365485}\n.board-step .step-title{min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}\n.board-step time{white-space:nowrap;margin-left:auto}\n.step-label{display:block;margin:7px 0 3px;color:#546982;font-weight:500}\n.step-code{margin:4px 0 8px;padding:9px 11px;background:#19273b;color:#e6effc;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;overscroll-behavior:contain;font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace}\n#board-activity{font-weight:600}\n.activity-filters{display:flex;gap:3px;width:fit-content;padding:3px;background:#e9eef6;border-radius:9px;position:sticky;top:0;z-index:1}\n.activity-filters button{font-size:12px;border:none;background:transparent;color:#546982;padding:5px 10px;white-space:nowrap;border-radius:7px}\n.activity-filters button[aria-pressed=true]{background:white;color:#194bad;box-shadow:0 1px 3px #21314a16}\n.activity-line{display:flex;align-items:flex-start;gap:7px;padding:2px 5px;color:#526580;font-size:12px;line-height:1.7}\n.activity-line strong{font-weight:600;color:#304763}\n.activity-line time{flex:none;white-space:nowrap;color:#6d7e94;font-size:11px;margin-left:auto}\n.activity-line .agent-avatar{width:19px;height:19px;font-size:11px}\n.activity-body{min-width:0}\n.activity-handoff{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:4px}\n.activity-body .board-fold{margin-top:3px}\n.activity-body .board-body{background:white;padding:8px 12px;border-radius:8px}\n#board-reply{flex:none;background:white;border-top:1px solid #dfe6ef;padding:12px 18px 14px;max-height:45%;overflow:auto}\n#board-reply textarea{display:block;min-height:58px;max-height:22vh;padding:8px 12px;line-height:1.55;margin:0 0 10px}\n#board-reply .board-note,.board-files{margin-bottom:8px}\n.board-files{flex-wrap:wrap;gap:4px}\n.board-file{display:inline-flex;align-items:center;max-width:100%;background:#edf3ff;border-radius:8px}\n.board-file-preview{min-width:0;overflow-wrap:anywhere;color:#2358c9}\n.board-file-remove{flex:none;color:#506683}\n.board-files button{white-space:normal;text-align:left;overflow-wrap:anywhere;background:#edf3ff!important;padding:3px 8px!important;max-width:100%}\n#board-reply .board-line{gap:8px;flex-wrap:wrap}\n#board-reply .board-send{margin-left:auto}\n#panel #board-reply select.board-quote{width:46px;padding:5px 0;font-size:12px;border:none;color:#2563eb;cursor:pointer;background:white;appearance:none;-webkit-appearance:none;text-align:center}\n.board-send,.board-steer{font-size:12px;padding:7px 11px;border-radius:8px;white-space:nowrap}\n.board-steer{background:#eaf1ff;color:#2358c9}\n.board-steer:hover{background:#dbe7ff}\n#view-processing button:disabled{cursor:default}\n@media(max-width:480px){\n #board-list,#board-timeline,#board-reply,#board-detail>.board-bar{padding:12px}\n .board-filter{padding:5px 6px}\n #processing-count{font-size:10px}\n .board-meta time{flex:0 1 auto}\n #board-reply .board-send{margin-left:0}\n #board-reply .board-steer[hidden]+.board-send{margin-left:auto}\n #board-reply .board-line{gap:5px}\n .board-steer{margin-left:auto}\n .board-send,.board-steer{padding:6px 8px}\n}\n.board-markdown{white-space:normal;line-height:1.7;color:#25374e;overflow-wrap:anywhere}\n.board-markdown :is(h1,h2,h3,h4,h5,h6){font-size:14px;line-height:1.5;color:#182e49;font-weight:650;margin:14px 0 6px}\n.board-markdown h1{font-size:17px}\n.board-markdown h2{font-size:15px}\n.board-markdown :is(p,ul,ol,blockquote,pre,.markdown-table){margin:8px 0}\n.board-markdown :is(ul,ol){padding-left:1.55em}\n.board-markdown li+li{margin-top:3px}\n.board-markdown li :is(ul,ol){margin:3px 0}\n.board-markdown .markdown-task{list-style:none;margin-left:-1.4em}\n.board-markdown a{color:#1d5fc4;text-decoration:underline;text-underline-offset:2px}\n.board-markdown blockquote{border-left:3px solid #9cbaeb;padding:6px 10px;background:#f5f8fe;color:#485d78;font-size:inherit}\n.board-markdown hr{margin:12px 0;border:0;border-top:1px solid #dfe6f1}\n.board-markdown code{font:12px/1.6 ui-monospace,SFMono-Regular,Consolas,monospace;padding:2px 4px;border-radius:4px;background:#eaf0f8;color:#234f88}\n.board-markdown pre,.board-markdown .markdown-table{overflow-x:auto;max-width:100%;scrollbar-width:thin}\n.board-markdown pre{background:#19273b;color:#e6effc;padding:11px 13px;border-radius:8px;white-space:pre;tab-size:2}\n.board-markdown pre code{color:inherit;background:none;padding:0}\n.board-markdown table{width:100%;border-collapse:collapse;font-size:12px}\n.board-markdown :is(th,td){min-width:5em;border:1px solid #dbe3ee;padding:5px 8px;text-align:left}\n.board-markdown th{background:#eff4fb;font-weight:600}\n.board-markdown :is(td,th) code{white-space:nowrap}\n.board-markdown>:first-child,.board-markdown blockquote>:first-child{margin-top:0}\n.board-markdown>:last-child,.board-markdown blockquote>:last-child{margin-bottom:0}\n';

  // src/ui/styles.css
  var styles_default = `:host{all:initial;font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;color:#243247;font-size:14px;line-height:1.5;color-scheme:light}
*,*::before,*::after{box-sizing:border-box} [hidden]{display:none!important}
button,input,select,textarea{font:inherit} button{cursor:pointer;border:1px solid transparent;border-radius:10px;background:#2563eb;color:#fff;padding:10px 16px;font-weight:600;transition:background .15s,box-shadow .15s}
button:hover{background:#1d4ed8} button:disabled{opacity:.5;cursor:wait} button:focus-visible,a:focus-visible{outline:3px solid #93c5fd;outline-offset:3px}
#launch{position:fixed;right:24px;bottom:28px;z-index:2147483646;display:flex;align-items:center;gap:7px;padding:11px 17px;background:linear-gradient(to right,#fff,#F5F7FA,#EEF2F6,#E6EBF2);box-shadow:0 0 5px #00000024;color:#475569;font-size:14px;border:1px solid #e2e8f0;border-radius:10px;touch-action:none;user-select:none}
#launch{width:max-content;max-width:calc(100vw - 16px)}#launch:hover{background:linear-gradient(to right,#fff,#F5F7FA,#EEF2F6);box-shadow:0 4px 18px #47556926} #launch img{width:22px;height:22px;object-fit:contain} .status-dot{width:6px;height:6px;border-radius:50%;background:#22c55e}
#panel{position:fixed;right:24px;top:24px;bottom:88px;width:min(680px,calc(100vw - 48px));z-index:2147483647;display:flex;flex-direction:column;background:#f7f8fc;border:1px solid #e1e5ee;border-radius:20px;box-shadow:0 20px 70px #1e293b35;overflow:hidden}
header{display:flex;justify-content:space-between;align-items:center;padding:23px 24px 18px;background:#fff;gap:12px}.brand{display:flex;align-items:center;gap:12px}.brand-icon{width:42px;height:42px;padding:9px;border:1px solid #dbeafe;border-radius:13px;background:#eff6ff}.brand h2{font-size:19px;line-height:1.3;margin:0;letter-spacing:-.4px}.brand small{font-size:12px;color:#8993a3}.icon-button{background:#f4f5f8;color:#677489;font-size:22px;line-height:1;padding:8px 12px}.icon-button:hover{background:#e8eaf0}
.tabs{display:flex;padding:0 24px;gap:20px;background:#fff;border-bottom:1px solid #e7eaf1;overflow-x:auto;scrollbar-width:thin}.tabs button{flex:none;border:0;border-bottom:3px solid transparent;border-radius:0;padding:13px 2px;color:#7c8697;background:transparent;white-space:nowrap}.tabs button[aria-selected=true]{color:#2563eb;border-bottom-color:#3b82f6}.tabs button:hover{color:#2563eb}
.content{overflow-y:auto;min-height:0;flex:1;overscroll-behavior:contain;padding:22px 24px}.section-intro{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px}.eyebrow{font-size:11px;letter-spacing:1.6px;color:#9399aa;font-weight:700}.section-intro h3{margin:3px 0 0;font-size:17px;color:#273449}.badge{font-size:12px;padding:4px 9px;border-radius:20px;color:#2563eb;background:#eff6ff;white-space:nowrap}.empty{padding:30px 8px;text-align:center;color:#94a3b8}.success{position:fixed;left:50%;top:18%;transform:translate(-50%,-50%);z-index:2147483648;display:flex;align-items:center;gap:12px;min-width:290px;max-width:calc(100vw - 40px);padding:15px 18px;background:#fff;border:1px solid #bbf7d0;border-radius:14px;box-shadow:0 18px 55px #14532d30}.success-mark{display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#22c55e;color:#fff;font-size:21px;font-weight:800}.success strong{display:block;color:#166534}.success-copy{display:block;margin-top:3px;color:#64748b;font-size:12px;white-space:pre-line}.success-pop{animation:success-pop .35s ease-out}@keyframes success-pop{0%{opacity:0;transform:translate(-50%,-65%) scale(.9)}100%{opacity:1;transform:translate(-50%,-50%) scale(1)}}
.card{padding:18px;border:1px solid #e5e8f0;background:#fff;border-radius:14px;margin-bottom:16px}.card-title{font-weight:650;margin:0 0 12px}.field{margin-top:16px}.field:first-child{margin-top:0}label{display:block;font-size:13px;font-weight:600;color:#46536a;margin:0 0 7px}input,select,textarea{width:100%;padding:10px 12px;border:1px solid #dce1ec;border-radius:9px;background:#fff;color:#273449;outline:none}input:focus,select:focus,textarea:focus{border-color:#60a5fa;box-shadow:0 0 0 3px #3b82f612}textarea{resize:vertical;line-height:1.7;font-size:13px}input[readonly]{background:#f8f9fc;color:#64748b;font-size:12px}.hint,small{font-size:12px;line-height:1.7;color:#8791a3}.hint{margin:7px 0 0}.row{display:flex;gap:10px;margin-top:16px;align-items:center;flex-wrap:wrap}.row.end{justify-content:flex-end}.secondary{background:#fff;border-color:#dfe3ed;color:#526075}.secondary:hover{background:#f1f3f9}.text-button{padding:4px 0;background:transparent;color:#3b82f6;font-size:12px}.text-button:hover{background:transparent;color:#1d4ed8}.label-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:7px}.label-row label{margin:0}
.header-actions{display:flex;align-items:center;gap:8px}.header-actions .text-button{white-space:nowrap}.header-actions .icon-button{font-size:17px}.task-title{font-size:20px;font-weight:650;border:0;padding:8px 0}.task-description{min-height:250px;border:0;padding:8px 0;resize:vertical}.task-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.task-grid .field{margin:0}.settings-category{box-shadow:0 1px 3px #0f172a08}.settings-group{border-top:1px solid #edf0f5;padding-top:18px;margin-top:18px}.settings-group:first-child{border-top:0;padding-top:0;margin-top:0}.settings-group h4{margin:0 0 12px;font-size:14px}.inline-control{display:flex;gap:8px}.inline-control>*:first-child{flex:1;min-width:0}.inline-control button{white-space:nowrap}.link-note{padding:10px 12px;border:1px solid #e5e8f0;border-radius:9px;background:#f8f9fc;font-size:12px;color:#64748b;overflow-wrap:anywhere}@media(max-width:520px){.task-grid{grid-template-columns:1fr}.header-actions .text-button{font-size:11px}}
.quick-card{padding:0;overflow:hidden}.quick-head,.quick-foot{display:flex;align-items:center;justify-content:space-between;padding:16px 18px;border-bottom:1px solid #e5e8f0}.quick-head strong{font-size:16px;color:#536078}.quick-head small{color:#9ca3af}.quick-body{padding:18px}.quick-body .task-title{font-size:23px;width:100%;border:0;border-bottom:1px solid #dce1ec;border-radius:0;box-shadow:none;padding-bottom:16px;margin-bottom:8px}.quick-body .task-title:focus{border-bottom-color:#60a5fa}.quick-body .task-description{min-height:205px;width:100%;border:0;box-shadow:none}.quick-source{display:flex;justify-content:space-between;gap:10px;padding:12px;border:1px solid #e5e8f0;background:#f6f7f9;border-radius:9px;font-size:12px;color:#667085}.quick-source strong{color:#344054}.quick-assignee{display:flex;align-items:center;gap:10px;margin:14px 0;color:#667085}.quick-options{display:flex;flex-wrap:wrap;gap:8px}.quick-options select,.quick-options .more-button{width:auto;max-width:230px;border-radius:24px;padding:9px 12px;font-size:12px}.quick-dates{margin-top:14px;border-top:1px solid #edf0f5;padding-top:12px}.quick-dates summary{font-size:12px;color:#667085;cursor:pointer}.quick-foot{border-top:1px solid #e5e8f0;border-bottom:0;gap:8px;flex-wrap:wrap}.quick-foot label{display:flex;align-items:center;gap:6px;margin:0;font-weight:400;font-size:12px}.quick-foot input{width:17px;height:17px;accent-color:#2563eb}.quick-foot .submit{width:auto;margin:0}.quick-foot .text-button{font-size:20px}.custom-server-panel{margin-top:10px;padding:12px;border:1px solid #e5e8f0;border-radius:9px;background:#f8f9fc}
header .brand{min-width:0;flex:1}header .header-actions{flex:none;gap:4px}header .header-actions .icon-button{font-size:16px;padding:7px 9px}header .header-actions .text-button{padding:4px 6px}
#view-multica{height:100%;min-height:max-content;display:flex;flex-direction:column}#view-multica .quick-card{flex:1 0 auto;display:flex;flex-direction:column;margin-bottom:0}#view-multica .quick-body{flex:1 0 auto;display:flex;flex-direction:column}#view-multica .task-description{flex:1 0 260px;height:auto;min-height:260px}
#panel[data-display="sidebar"]{position:fixed;top:0;right:0;bottom:0;left:auto;width:min(520px,calc(100vw - 320px));height:100dvh;border-radius:0;border-top:0;border-right:0;border-bottom:0;border-left:1px solid #dce3ec;background:#f3f6fa;box-shadow:none;transform:none;clip-path:inset(0 0 0 100%);transition:clip-path var(--bugdone-multica-drawer-duration,320ms) cubic-bezier(0.22,0.61,0.36,1)}
#panel[data-display="sidebar"][data-open="true"]{clip-path:inset(0)}
/* The seam stays inside the tool drawer; it never casts a shadow over the page. */
#panel[data-display="sidebar"]::before{content:"";position:absolute;inset:0 auto 0 0;width:9px;background:linear-gradient(90deg,#3341550d,transparent);pointer-events:none;z-index:20}
#panel[data-display="sidebar"]>header,#panel[data-display="sidebar"]>.tabs{background:#f8fafc}
#panel[data-display="sidebar"]>header,#panel[data-display="sidebar"]>.tabs,#panel[data-display="sidebar"]>.content,#panel[data-display="sidebar"]>.bug-action-bar,#panel[data-display="sidebar"]>footer{opacity:0;transition:opacity 100ms ease-out}
#panel[data-display="sidebar"][data-open="true"]>header,#panel[data-display="sidebar"][data-open="true"]>.tabs,#panel[data-display="sidebar"][data-open="true"]>.content,#panel[data-display="sidebar"][data-open="true"]>.bug-action-bar,#panel[data-display="sidebar"][data-open="true"]>footer{opacity:1;transition:opacity 180ms ease-out 80ms}
.settings-heading{flex-wrap:wrap}.settings-heading button{white-space:nowrap}.settings-heading small{display:block;margin-top:5px}.settings-heading [data-kind=success]{color:#15803d}.settings-heading [data-kind=error]{color:#b91c1c}.settings-heading [data-kind=warning]{color:#b45309}.settings-reset-dialog{width:min(440px,calc(100vw - 40px));border:1px solid #dce1ec;border-radius:16px;padding:22px;color:#334155;box-shadow:0 24px 80px #0f172a40}.settings-reset-dialog::backdrop{background:#0f172a66}.settings-reset-dialog h3{margin:0 0 14px}.settings-reset-dialog p{font-size:13px;line-height:1.8}.shortcut-control{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex-wrap:wrap}.shortcut-control input{width:126px;font-size:12px;text-align:center}.shortcut-control button{padding:8px 9px;font-size:11px}
.setting-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px 0;border-bottom:1px solid #e5e8f0}.setting-row:last-child{border-bottom:0}.setting-copy{min-width:0}.setting-copy strong{display:block;font-size:13px;color:#273449}.setting-copy small{display:block;margin-top:4px}.setting-control{flex:none}.switch{position:relative;display:inline-flex;align-items:center;width:44px;height:26px;margin:0;cursor:pointer}.switch input{position:absolute;opacity:0;width:100%;height:100%;margin:0;cursor:pointer}.switch-track{width:44px;height:26px;border-radius:20px;background:#cbd5e1;transition:background .15s}.switch-track::after{content:"";display:block;width:20px;height:20px;margin:3px;border-radius:50%;background:#fff;box-shadow:0 1px 3px #1e293b33;transition:transform .15s}.switch input:checked+.switch-track{background:#2563eb}.switch input:checked+.switch-track::after{transform:translateX(18px)}.switch input:focus-visible+.switch-track{outline:3px solid #93c5fd;outline-offset:2px}.segmented{display:flex;padding:3px;border:1px solid #dce1ec;border-radius:9px;background:#f1f3f6}.segmented button{padding:8px 12px;border:0;background:transparent;color:#64748b;font-size:12px;white-space:nowrap}.segmented button:hover{background:#e5eaf2}.segmented button[aria-pressed="true"]{background:#fff;color:#1e293b;box-shadow:0 1px 4px #1e293b1c}.settings-group>.hint{margin:0 0 4px}.settings-group .field>.hint{margin:4px 0 0}.profile-intro{margin:0 0 16px}.profile-json-heading{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:7px}.profile-json-heading label{margin:0}.profile-template-actions{display:flex;justify-content:flex-end;align-items:center;gap:8px;flex-wrap:wrap;margin-left:auto}.profile-template-actions select{width:auto;max-width:180px;padding:7px 10px;font-size:12px}.profile-template-actions button{padding:8px 11px;font-size:12px}.profile-template-actions :disabled{opacity:.45;cursor:not-allowed}.profile-guide{display:grid;grid-template-columns:minmax(100px,1fr) minmax(0,3fr);gap:9px 12px;margin:12px 0 0;font-size:12px}.profile-guide dt{font-weight:700;color:#334155;overflow-wrap:anywhere}.profile-guide dd{margin:0;color:#64748b;overflow-wrap:anywhere}.profile-guide dt:not(:first-child),.profile-guide dd:not(:nth-child(2)){padding-top:8px;border-top:1px solid #edf0f5}
.setting-control select#language{width:132px;max-width:100%}.setting-row{min-width:0}.setting-copy small{line-height:1.55;overflow-wrap:anywhere}.tabs{gap:16px}.tabs button{font-size:12px}.header-actions{min-width:0}
.builtin-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.capture-sites-heading{margin-top:18px;font-size:13px}.builtin-card{position:relative;min-width:0;padding:12px;border-radius:12px;background:#f8fbff;border:1px solid #dbeafe;color:#273449}.builtin-open{display:grid;gap:4px;width:100%;padding:0 52px 0 0;text-align:left;border:0;background:transparent;color:inherit;border-radius:4px}.builtin-open:hover{background:transparent}.builtin-switch{position:absolute;right:12px;top:12px}.builtin-card:hover{background:#eff6ff}.builtin-card strong{font-size:13px}.builtin-card small{font-size:11px;color:#71839a}.builtin-open span{font-size:11px;color:#2563eb}@media(max-width:560px){.builtin-grid{grid-template-columns:1fr}}
#task-extras>summary{display:none}.quick-foot #submit{margin-left:auto}.quick-source #task-source{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:50%}.quick-options select:hover{border-color:#b7becb}.quick-body .task-description:focus,.quick-body .task-title:focus{box-shadow:none}
#count{margin:0 0 14px;font-size:12px;color:#8290a5}#warning{margin:10px 0 0;font-size:12px;line-height:1.7;color:#896a31}#handoff-title{margin:0;color:#334155;font-weight:600;overflow-wrap:anywhere}#handoff-meta{margin:8px 0 0}.target{display:grid;gap:4px;overflow-wrap:anywhere}.target small{font-size:11px;text-transform:uppercase;letter-spacing:.8px}.target strong{font-weight:500;font-size:13px}.divider{height:1px;background:#edf0f5;margin:14px 0}.check{display:flex;align-items:flex-start;gap:9px;font-weight:400;line-height:1.7;margin-top:17px}.check input{width:16px;height:16px;flex:none;margin:3px 0;accent-color:#3b82f6}.check span{font-size:12px;color:#66758b}.submit{width:100%;margin-top:16px}
.bug-action-bar{flex:none;display:flex;justify-content:flex-end;align-items:center;padding:12px 24px;background:#fff;border-top:1px solid #e7eaf1;box-shadow:0 -8px 20px #1e293b0a;z-index:1}
footer{flex:none;padding:12px 24px;background:#fff;border-top:1px solid #e7eaf1}#message{white-space:pre-wrap;margin:0;font-size:12px;color:#64748b;overflow-wrap:anywhere;max-height:110px;overflow:auto;display:flex;align-items:flex-start;gap:8px}#message::before{content:"";width:9px;height:9px;flex:none;margin-top:4px;border-radius:50%;background:#94a3b8}.status-success::before{background:#22c55e!important}.status-warning::before{background:#eab308!important}.status-error::before{background:#ef4444!important}details summary{cursor:pointer;font-size:13px;font-weight:600;color:#536078}details textarea{margin-top:12px}.version{font-size:11px;color:#9aa3b2;text-align:center;margin:18px 0 0}
#success{right:auto;bottom:auto;margin:0;z-index:2147483647}
.attachment-list{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}.attachment-item{display:flex;align-items:center;gap:4px;padding:4px 6px;border:1px solid #dbeafe;background:#eff6ff;border-radius:8px;color:#315a9b;font-size:12px;max-width:100%}.attachment-item button{padding:2px 5px;border:0;background:transparent;color:#64748b;font-size:16px;line-height:1}.attachment-item button:hover{background:transparent;color:#b91c1c}.attachment-item .attachment-open{max-width:310px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#1d4ed8;font-size:12px;text-align:left}.attachment-item .attachment-open:hover{color:#1e40af;text-decoration:underline}
.attachment-mode{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}.attachment-mode strong{font-size:13px;color:#46536a}.attachment-mode .segmented button{font-size:12px}#task-attachment-mode{margin:5px 0 0}
.capture-attachments{margin-top:14px}.capture-attachments strong{font-size:13px;color:#46536a}.attachment-preview{position:absolute;inset:0;z-index:12;display:flex;align-items:center;justify-content:center;padding:18px;background:#0f172a99}.attachment-preview-card{display:flex;flex-direction:column;width:min(100%,640px);max-height:100%;padding:16px;background:#fff;border-radius:14px;box-shadow:0 16px 50px #0f172a55}.attachment-preview-head{display:flex;align-items:center;gap:12px}.attachment-preview-head strong{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.attachment-preview-body{display:flex;align-items:center;justify-content:center;min-height:120px;overflow:auto;margin-top:12px;background:#f8fafc;border-radius:9px}.attachment-preview-body img{max-width:100%;max-height:65vh;object-fit:contain}.attachment-preview-body pre{width:100%;max-height:65vh;overflow:auto;margin:0;padding:14px;white-space:pre-wrap;overflow-wrap:anywhere;color:#334155;font-size:12px;line-height:1.6}.attachment-preview-link{align-self:flex-end;margin-top:12px;color:#2563eb;font-size:12px}
@media(max-width:760px){#panel[data-display="sidebar"]{width:min(520px,100vw)}}@media(max-width:520px){#panel{right:8px;top:8px;bottom:76px;width:calc(100vw - 16px);border-radius:15px}#panel[data-display="sidebar"]{top:0;right:0;bottom:0;width:100vw;height:100dvh;border-radius:0}header{padding:16px}.tabs{padding:0 16px;gap:22px;overflow-x:auto}.content{padding:16px}footer{padding:12px 16px}.card{padding:14px}.setting-row{align-items:flex-start}.setting-control{align-self:center}#launch{right:12px;bottom:16px}}

@media(prefers-reduced-motion:reduce){#panel[data-display="sidebar"],#panel[data-display="sidebar"]>*{transition-duration:0ms!important;transition-delay:0ms!important}}

/* Separate from the clipped panel so the edge control remains reachable. */
#drawer-handle{position:fixed;right:0;top:50%;transform:translateY(-50%);width:32px;height:166.67px;padding:16.67px 0 16.67px 12px;border:0;border-radius:16px 0 0 16px;background:transparent;color:#64748b;z-index:2147483647;touch-action:manipulation;transition:color .15s}
.drawer-handle-surface{position:relative;display:grid;place-items:center;width:20px;height:133.33px;overflow:hidden;border:0;border-radius:0;clip-path:path("M20 0 C20 25 0 16.667 0 50 L0 83.333 C0 116.667 20 108.333 20 133.333 Z");background-color:#e9eef5;transition:background-color .2s,color .2s}
#drawer-handle[data-theme="dark"]{color:#aab6c7}
#drawer-handle[data-theme="dark"] .drawer-handle-surface{background-color:#303844}
.drawer-handle-surface::after{content:"";position:absolute;inset:-100% 0;background:linear-gradient(165deg,transparent 40%,#ffffff00 44%,#ffffffb3 50%,#ffffff00 56%,transparent 60%);transform:translateY(-65%);animation:drawer-handle-light 7s ease-in-out infinite;pointer-events:none}
#drawer-handle svg{width:10px;height:18px;position:relative;z-index:1;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
#drawer-handle[data-open="false"] svg{transform:rotate(180deg)}
#drawer-handle:hover{background:transparent;color:#2563eb}#drawer-handle:hover .drawer-handle-surface{background-color:#dbeafe}
#drawer-handle[data-theme="dark"]:hover{color:#93c5fd}#drawer-handle[data-theme="dark"]:hover .drawer-handle-surface{background-color:#3c4b60}
#drawer-handle[data-theme="dark"] .drawer-handle-surface::after{filter:brightness(.55)}
#drawer-handle:active .drawer-handle-surface{background-color:#c5dbf7;color:#1d4ed8}
#drawer-handle[data-theme="dark"]:active .drawer-handle-surface{background-color:#455a76;color:#bfdbfe}
#drawer-handle:focus-visible{outline:2px solid #60a5fa;outline-offset:-2px}
@keyframes drawer-handle-light{0%,55%{transform:translateY(-65%);opacity:0}60%{opacity:.7}85%{transform:translateY(65%);opacity:.7}90%,100%{transform:translateY(65%);opacity:0}}
@media(prefers-reduced-motion:reduce){#drawer-handle,.drawer-handle-surface{transition:none} .drawer-handle-surface::after{animation:none;display:none}}

.version{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap}
.repository-link{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:8px;color:#64748b;text-decoration:none;transition:color .15s,background-color .15s}
.repository-link:hover{color:#2563eb;background:#e8effb}.repository-link svg{display:block;flex:none}

/* Keep native select interaction while giving the indicator consistent spacing. */
#panel select:not([multiple]){appearance:none;-webkit-appearance:none;padding-right:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='m2 4 4 4 4-4' fill='none' stroke='%2364748b' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:12px 12px}
@media(forced-colors:active){#panel select:not([multiple]){appearance:auto;-webkit-appearance:auto;background-image:none}}
@media(max-width:520px){.setting-row{flex-direction:column;align-items:stretch;gap:8px}.setting-control{align-self:stretch}.setting-control select,.setting-control select#language{width:100%}.setting-control.switch{align-self:flex-end}.setting-control.segmented{align-self:flex-start}.shortcut-control{justify-content:flex-start}}

.success[data-kind=info]{border-color:#bfdbfe;box-shadow:0 18px 55px #1d4ed825}.success[data-kind=info] .success-mark{background:#3b82f6}.success[data-kind=info] strong{color:#1d4ed8}
`;

  // src/ui/panel.html
  var panel_default = '<button id="launch" aria-expanded="false" aria-controls="panel"><img src="/Templates/Default/Images/ai.webp" alt=""><span class="launch-text">Multica-AI · 未配置</span><span id="board-badge" hidden data-i18n-ignore></span><span class="status-dot" aria-hidden="true"></span></button>\n      <section id="panel" role="dialog" aria-label="Issues处理工作台" hidden>\n        <header><div class="brand"><img class="brand-icon" src="/Templates/Default/Images/ai.webp" alt=""><div><h2>Multica-AI</h2><small>Issues处理工作台</small></div></div><div class="header-actions"><button id="open-multica" class="text-button">打开 Multica</button><button id="refresh-connection" data-action class="icon-button" title="刷新连接" aria-label="刷新连接">↻</button><button id="close" class="icon-button" aria-label="关闭面板">×</button></div></header>\n        <nav class="tabs" role="tablist" aria-label="工作台栏目">\n          <button id="tab-bug" role="tab" data-tab="bug" aria-selected="true" aria-controls="view-bug">信息捕获</button>\n          <button id="tab-multica" role="tab" data-tab="multica" aria-selected="false" aria-controls="view-multica" tabindex="-1">AI任务创建</button>\n          <button id="tab-processing" role="tab" data-tab="processing" aria-selected="false" aria-controls="view-processing" tabindex="-1">AI 任务看板</button>\n          <button id="tab-settings" role="tab" data-tab="settings" aria-selected="false" aria-controls="view-settings" tabindex="-1">设置</button>\n          <button id="tab-profiles" role="tab" data-tab="profiles" aria-selected="false" aria-controls="view-profiles" tabindex="-1">站点配置</button>\n        </nav>\n        <div class="content">\n          <section id="view-bug" role="tabpanel" aria-labelledby="tab-bug"><p id="capture-paused" class="hint" hidden>自动捕获已暂停，已有内容与草稿仍保留，可继续手动填写或在捕获设置中恢复。</p>\n            <div id="generic-capture" hidden>\n              <div class="section-intro"><div><div class="eyebrow">SOURCE CAPTURE</div><h3 id="capture-heading">信息捕获</h3></div><span id="capture-state" class="badge">待捕获</span></div>\n              <p id="capture-help" class="hint"></p>\n              <div id="umeng-selector" class="card" hidden><label for="capture-record">选择崩溃记录</label><select id="capture-record"></select><p id="capture-coverage" class="hint"></p></div>\n              <div id="umeng-stack-options" class="card" hidden><div class="attachment-mode"><strong>堆栈 TXT 版本</strong><div class="segmented" role="group" aria-label="堆栈 TXT 版本"><button id="umeng-stack-summary" type="button" aria-pressed="true" data-action>精简版</button><button id="umeng-stack-full" type="button" aria-pressed="false" data-action>完整版</button></div></div><p class="hint">精简版优先保留符号化堆栈，最多两种堆栈、每种前 40 行；完整版会上传捕获到的全部堆栈。</p></div>\n              <div id="manual-selector" class="card" hidden><p class="hint">先在网页中选中需要的可见文字，再点击捕获。仅在点击时读取选区，不监听接口或复制整页。</p><div class="row"><button id="capture-selection" type="button">捕获所选文字</button></div></div>\n              <div class="card"><div class="field"><div class="label-row"><label for="capture-title">任务标题草稿</label><button id="reset-page-capture" type="button" class="text-button" hidden>按当前页面重新生成</button></div><input id="capture-title" placeholder="可直接填写，也可选择记录或捕获网页文字"></div><div class="field"><label for="capture-description">任务描述草稿</label><textarea id="capture-description" rows="15" placeholder="可直接填写任务描述；没有关联问题也能进入下一步。"></textarea></div><div class="capture-attachments" hidden><strong>已捕获附件 · 点击查看</strong><div id="capture-attachments" class="attachment-list"></div></div></div>\n            </div>\n            <div id="bugdone-capture">\n            <div class="section-intro"><div><div class="eyebrow">BUG CONTEXT</div><h3>确认问题与上下文</h3></div><span id="bug-state" class="badge">等待详情</span></div>\n            <p id="count">等待捕获 · 请打开一个 Bug 的详情</p>\n            <div class="card"><label for="bug">选择 Bug</label><select id="bug" aria-describedby="warning"></select><p id="warning">打开 Bug 详情后，内容会自动同步到这里。</p></div>\n            <div class="card"><div class="attachment-mode"><strong>截图上传版本</strong><div class="segmented" role="group" aria-label="截图上传版本"><button id="bug-image-compressed" type="button" aria-pressed="true" data-action>压缩版</button><button id="bug-image-original" type="button" aria-pressed="false" data-action>原图</button></div></div><p class="hint">压缩版最长边不超过 2200 像素；点击下一步时生成并预览实际要上传的文件。无法压缩时请切换原图。</p></div>\n            <div class="card">\n              <div class="field"><label for="title">任务标题</label><input id="title" placeholder="可直接填写，或捕获 Bug 后自动填入"><p class="hint">已生成 [BugDone] #编号 和末尾查重标记；点击下一步后可编辑，提交时不会改写。</p></div>\n              <div class="field"><label for="share-url">只读分享链接</label><input id="share-url" readonly placeholder="捕获项目 ID 和 Bug ID 后生成"><p class="hint">采用 BugDone 原生分享地址规则，已同步到下方预览。</p></div>\n              <div class="field"><div class="label-row"><label for="description">提交内容预览（可编辑）</label><button id="restore" class="text-button">重新生成</button></div><textarea id="description" rows="13" placeholder="可直接填写任务内容；捕获详情后也会自动生成。"></textarea></div><div class="capture-attachments" hidden><strong>已捕获附件 · 点击查看</strong><div id="bug-attachments" class="attachment-list"></div></div>\n            </div>\n            <details class="card"><summary>手动导入 BugDone 响应</summary><p class="hint">自动捕获不可用时，可导入列表或详情接口的响应。</p><textarea id="json" rows="6" aria-label="BugDone 响应 JSON" placeholder="粘贴 Result / ReturnObj 格式 JSON，不要粘贴请求头或 Cookie"></textarea><div class="row"><button id="import" data-action class="secondary">导入响应</button></div></details>\n            </div>\n          </section>\n          <section id="view-multica" role="tabpanel" aria-labelledby="tab-multica" hidden>\n            <div class="card quick-card"><div class="quick-head"><strong>快速创建</strong><button id="new-blank-task" type="button" class="text-button">新建空白任务</button></div><div class="quick-body"><input id="task-title" class="task-title" aria-label="任务标题" placeholder="任务标题"><textarea id="task-description" class="task-description" rows="7" aria-label="任务描述" placeholder="添加描述..."></textarea><div class="quick-source"><strong>🔗 当前浏览页面</strong><span id="task-source">来源将随任务保存</span></div><p id="task-attachment-mode" class="hint" hidden></p><div id="selected-attachments" class="attachment-list" aria-live="polite"></div><details id="source-attachments" class="field" hidden><summary>来源附件 · 查看或手动添加</summary><div id="available-source-attachments" class="attachment-list"></div></details><div class="quick-assignee"><label for="agent">处理智能体</label><select id="agent" aria-label="处理智能体"><option value="">选择智能体</option></select></div><div class="quick-options"><select id="task-status" aria-label="任务状态"><option value="todo">◯ 待办</option><option value="backlog">待整理</option><option value="in_progress">进行中</option><option value="in_review">待审核</option><option value="done">已完成</option><option value="blocked">已阻塞</option></select><select id="task-priority" aria-label="优先级"><option value="none">－ 无优先级</option><option value="low">低</option><option value="medium">中</option><option value="high">高</option><option value="urgent">紧急</option></select><select id="task-project" aria-label="项目"><option value="">无项目</option></select><button id="task-more" class="secondary more-button" type="button" aria-label="更多选项">•••</button></div><details id="task-extras" class="quick-dates"><summary>更多选项</summary><div class="task-grid"><div class="field"><label for="task-label">标签</label><select id="task-label"><option value="">无标签</option></select></div><div class="field"><label for="task-start">开始日期</label><input id="task-start" type="date"></div><div class="field"><label for="task-due">截止日期</label><input id="task-due" type="date"></div></div></details></div><div class="quick-foot"><button id="task-attachments" class="text-button" type="button" title="添加本地附件" aria-label="添加本地附件">📎</button><input id="attachment-picker" type="file" multiple hidden><label><input id="agent-task" type="checkbox" checked>智能体任务</label><label><input id="continue-create" type="checkbox">继续创建</label><button id="submit" data-action class="submit">创建任务 ↵</button></div></div>\n          </section>\n          <section id="view-settings" role="tabpanel" aria-labelledby="tab-settings" hidden>\n            <div class="section-intro settings-heading"><div><div class="eyebrow">PREFERENCES</div><h3>设置</h3><small id="settings-save-state" role="status" aria-live="polite">更改会自动保存</small></div><button id="reset-preferences" class="secondary" type="button" data-action>恢复偏好默认值</button></div>\n            <div class="card settings-category"><div class="settings-group"><h4>基础配置</h4><div class="field"><label for="api">API 服务根地址</label><select id="api"></select><p class="hint">选择官方服务，或添加你自己的 Multica 服务。</p><div id="custom-server-panel" class="custom-server-panel" hidden><label for="custom-api">添加自建服务器</label><div class="inline-control"><input id="custom-api" type="url" placeholder="https://your-multica.example"><button id="add-api" class="secondary">添加</button></div></div></div><div class="field"><label for="token">访问令牌（API Token）</label><input id="token" type="password" autocomplete="off"><p class="hint">用于连接 Multica，自动保存到脚本存储；修改后点击手动连接验证。</p></div><div class="row"><button id="connect" data-action>手动连接 / 刷新</button></div><p class="hint">自建服务器还需允许油猴或 Mac App 网络桥访问。</p></div>\n              </div><div class="card settings-category"><div class="settings-group"><h4>任务默认配置</h4><div class="field"><label for="workspace">默认工作区</label><select id="workspace"><option value="">请先连接</option></select><p class="hint">新任务使用这个工作区，可随时切换。</p></div><div class="field"><label for="default-project">默认项目</label><select id="default-project"><option value="">请先连接</option></select><p class="hint">预先填入任务创建页，提交前仍可修改。</p></div><div class="field"><label for="default-agent">默认处理智能体</label><select id="default-agent"><option value="">请先连接</option></select><p class="hint">新任务默认指派给这位智能体。</p></div><div class="field"><label for="default-label">默认标签</label><select id="default-label"><option value="">不指定标签</option></select><p class="hint">新任务默认使用的标签，可留空。</p></div></div>\n              </div><div class="card settings-category"><div class="settings-group"><h4>捕获设置</h4>\n<div class="setting-row"><div class="setting-copy"><strong>启用信息捕获</strong><small>暂停自动捕获，保留已有内容与草稿；不改变各站点的启停状态。</small></div><label class="switch setting-control" aria-label="启用信息捕获"><input id="capture-enabled" type="checkbox"><span class="switch-track" aria-hidden="true"></span></label></div>\n<div class="capture-sites-heading"><strong>站点捕获</strong><p class="hint">与站点配置中的开关共用状态；关闭总开关时，下面的站点不会自动捕获。</p></div><div id="capture-sites"></div>\n<div class="setting-row"><div class="setting-copy"><strong>图片默认版本</strong><small>后续捕获默认使用的图片版本，单次任务仍可切换。</small></div><div class="setting-control segmented" role="group" aria-label="图片默认版本"><button id="capture-image-compressed" type="button">压缩图</button><button id="capture-image-original" type="button">原图</button></div></div>\n<div class="setting-row"><div class="setting-copy"><strong>日志默认版本</strong><small>后续捕获默认使用的日志版本；仅对支持日志精简的来源生效。</small></div><div class="setting-control segmented" role="group" aria-label="日志默认版本"><button id="capture-log-summary" type="button">精简版</button><button id="capture-log-full" type="button">完整版</button></div></div>\n<div class="setting-row"><div class="setting-copy"><strong>自动带入捕获附件</strong><small>新草稿自动关联捕获的附件；关闭后仍可在任务页预览并手动添加，已有任务草稿不变。</small></div><label class="switch setting-control" aria-label="自动带入捕获附件"><input id="capture-auto-attachments" type="checkbox"><span class="switch-track" aria-hidden="true"></span></label></div>\n</div></div><div class="card settings-category"><div class="settings-group"><h4>UI 设置</h4><div class="setting-row"><div class="setting-copy"><strong>语言/Language</strong><small>选择工作台界面语言，立即生效。</small></div><div class="setting-control"><select id="language" aria-label="语言/Language"><option value="en">English</option><option value="zh">中文</option></select></div></div><div class="setting-row"><div class="setting-copy"><strong>入口显示范围</strong><small>隐藏入口时，仍可用快捷键或油猴菜单打开工作台。</small></div><div class="setting-control"><select id="entry-visibility" aria-label="入口显示范围"><option value="configured">仅匹配配置的页面（默认）</option><option value="all">所有 HTTPS 网页</option><option value="shortcut">仅快捷键或菜单打开</option></select></div></div><div class="setting-row"><div class="setting-copy"><strong>打开／关闭任务面板快捷键</strong><small id="shortcut-description">在当前网页按快捷键打开或关闭面板</small></div><div class="setting-control shortcut-control"><input id="shortcut" type="text" readonly aria-label="当前任务面板快捷键"><button id="edit-shortcut" class="secondary" type="button">修改</button><button id="reset-shortcut" class="secondary" type="button">恢复默认</button></div></div><div class="setting-row"><div class="setting-copy"><strong>主面板显示样式</strong><small>选择工作台以侧边栏或浮窗方式显示</small></div><div class="setting-control segmented" role="group" aria-label="主面板显示样式"><button id="mode-sidebar" type="button" aria-pressed="false">侧边栏</button><button id="mode-floating" type="button" aria-pressed="true">浮窗</button></div></div><div class="setting-row"><div class="setting-copy"><strong>显示抽屉把手</strong><small>仅侧边栏模式生效。打开面板后显示边缘把手，点击可收起或展开。</small></div><label class="switch setting-control" aria-label="显示抽屉把手"><input type="checkbox" id="show-drawer-handle"><span class="switch-track" aria-hidden="true"></span></label></div><div class="setting-row"><div class="setting-copy"><strong>隐藏 BugDone 原有 AI 按钮</strong><small>隐藏页面内置的 AI 入口（openIntelligentTracking）</small></div><label class="switch setting-control" aria-label="隐藏 BugDone 原有 AI 按钮"><input type="checkbox" id="hide-native-ai"><span class="switch-track" aria-hidden="true"></span></label></div></div></div>\n            <p class="version"><span>Issues → Multica · v${SCRIPT_VERSION}</span><a class="repository-link" href="https://github.com/bosong/site-multica-bridge" target="_blank" rel="noopener noreferrer" title="在 GitHub 查看项目" aria-label="在 GitHub 查看 Site Multica Bridge 仓库"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M12 .75a11.25 11.25 0 0 0-3.558 21.923c.563.104.768-.244.768-.542 0-.267-.01-.974-.015-1.913-3.13.68-3.79-1.51-3.79-1.51-.512-1.3-1.25-1.646-1.25-1.646-1.022-.699.078-.685.078-.685 1.13.08 1.725 1.16 1.725 1.16 1.005 1.723 2.637 1.225 3.28.937.102-.728.394-1.225.715-1.507-2.498-.284-5.124-1.25-5.124-5.564 0-1.229.44-2.234 1.159-3.021-.116-.285-.502-1.43.11-2.98 0 0 .944-.302 3.094 1.154A10.79 10.79 0 0 1 12 6.177c.956.005 1.918.13 2.817.38 2.15-1.457 3.092-1.154 3.092-1.154.614 1.55.228 2.695.112 2.98.721.787 1.158 1.792 1.158 3.021 0 4.326-2.63 5.277-5.137 5.556.404.35.765 1.043.765 2.1 0 1.516-.014 2.74-.014 3.112 0 .3.203.65.774.54A11.25 11.25 0 0 0 12 .75Z"/></svg></a></p>\n          </section>\n          <section id="view-profiles" role="tabpanel" aria-labelledby="tab-profiles" hidden>\n            <div class="section-intro"><div><div class="eyebrow">SOURCE CONFIGURATION</div><h3>站点配置</h3></div></div>\n            <p class="hint profile-intro">用于定义目标网站、适用页面和信息捕获规则，将捕获结果整理为 AI 任务的标题、内容和附件。内置配置可直接使用或调整；新增网站请先选择“新建配置”，再使用模板。</p>\n            <div class="card"><div class="settings-group"><h4>内置站点配置</h4><div class="builtin-grid"><div class="builtin-card"><button id="open-github-profile" type="button" class="builtin-open"><strong>GitHub Issues</strong><small>github.com</small><span>内置 · 已启用 · 查看规则</span></button><label class="switch builtin-switch" aria-label="启用GitHub Issues站点"><input type="checkbox" id="builtin-enable-github"><span class="switch-track" aria-hidden="true"></span></label></div><div class="builtin-card"><button id="open-bugdone-profile" type="button" class="builtin-open"><strong>BugDone</strong><small>www.bugdone.cn</small><span>内置 · 已启用 · 查看规则</span></button><label class="switch builtin-switch" aria-label="启用BugDone站点"><input type="checkbox" id="builtin-enable-bugdone"><span class="switch-track" aria-hidden="true"></span></label></div><div class="builtin-card"><button id="open-umeng-profile" type="button" class="builtin-open"><strong>友盟 APM</strong><small>apm.umeng.com</small><span id="umeng-profile-state">内置 · 已启用 · 查看规则</span></button><label class="switch builtin-switch" aria-label="启用友盟 APM站点"><input type="checkbox" id="builtin-enable-umeng"><span class="switch-track" aria-hidden="true"></span></label></div></div><p class="hint">导入声明式 JSON 配置，可为 HTTPS 网站指定列表页、详情页、接口和字段映射。配置不会执行网页脚本；保存后当前页面立即应用；其他已打开页面需刷新。</p><div class="field"><label for="profile-list">站点配置</label><select id="profile-list"></select><p class="hint">内置配置也可调整；删除内置覆盖会恢复默认。来源身份与查重键保持稳定，自定义配置保存后手动启用。</p></div><div class="field"><label for="profile-label-mode">此站点的默认标签</label><select id="profile-label-mode"><option value="inherit">继承全局默认标签</option><option value="none">不指定标签</option><option value="fixed">指定标签（绑定当前服务和工作区）</option></select><select id="profile-label-value" hidden aria-label="站点指定标签"></select><p class="hint">进入任务创建页时应用；用户最后的选择优先。指定标签不会跨工作区使用。修改后点击校验并保存。</p></div><div class="field"><div class="profile-json-heading"><label for="profile-json">配置 JSON</label><div class="profile-template-actions"><select id="profile-template-mode" disabled aria-label="新建配置模板类型"><option value="api">接口捕获模板</option><option value="text">文本捕获模板</option><option value="blank">空白填写模板</option></select><button id="use-profile-template" disabled type="button" class="secondary">使用合成模板新建</button></div></div><textarea id="profile-json" rows="8" placeholder="粘贴符合 schemaVersion: 2 的站点配置，不要包含 Token、Cookie 或私密日志"></textarea></div><div class="row"><button id="save-profile" type="button" class="secondary">校验并保存</button><button id="toggle-profile" type="button" class="secondary">启用 / 停用</button><button id="export-profile" type="button" class="secondary">导出配置</button><button id="rollback-profile" type="button" class="secondary">回滚上一版</button><button id="delete-profile" type="button" class="secondary">删除所选配置</button></div><details id="profile-response-test" class="field"><summary>用合成响应试运行字段映射</summary><textarea id="profile-sample" rows="4" placeholder="粘贴不含私密信息的合成响应 JSON；内容不会保存"></textarea><div class="row"><button id="test-profile" type="button" class="secondary">试运行</button></div></details><p id="profile-feedback" class="hint"></p><details id="profile-field-guide" class="field"><summary>配置字段说明与填写规则</summary><dl class="profile-guide">\n<dt>captureMode</dt><dd>api（缺省）接口捕获；text 只在主动捕获时把 pageTitle/pageUrl/selectedText 填入 draft 模板；blank 空白填写。text/blank 可省略 captures、record、dedup，不能声明自动附件或源站动作。</dd><dt>schemaVersion</dt><dd>配置格式版本；支持 1 和 2，新配置使用 2。</dd>\n<dt>id</dt><dd>站点配置唯一标识，使用小写字母、数字和连字符；不能与内置配置重复。</dd>\n<dt>version</dt><dd>此配置的修订号，修改映射时建议递增。</dd>\n<dt>enabled</dt><dd>是否自动捕获；新导入默认停用，核对后在此页启用。</dd>\n<dt>allowedOrigins</dt><dd>允许读取的 HTTPS 站点根地址；不是页面路径，也不包含请求密钥。</dd>\n<dt>pages</dt><dd>浏览器地址规则：kind 为 list 或 detail，path 支持单段 :参数 与 *。页面地址不等于接口地址。</dd>\n<dt>captures</dt><dd>接口规则：id、GET/POST method、同站点 origin、path（可含 :参数）、maxResponseBytes；requestOnPage 可在当前匹配页面主动 GET JSON，可选 requestKeys 用于核对请求身份。</dd>\n<dt>success</dt><dd>可选接口响应成功条件：有限的 JSON path 与 equals 值；若响应没有成功标志可省略。</dd>\n<dt>variants</dt><dd>从响应中提取列表或详情：kind、JSON path、array/object type；列表包装项可用 itemPath 指向实际记录。</dd>\n<dt>record</dt><dd>记录字段路径：scopeId、recordId、title 必填；number、descriptionHtml、descriptionText、sourceUrl 可选。路径支持 $.field.subfield，或按顺序取非空值的路径数组。</dd>\n<dt>draft</dt><dd>任务标题模板 titleTemplate、可选正文模板 descriptionTemplate（支持 description/sourceUrl/shareUrl）；可插入 {{siteId}}、{{scopeId}}、{{recordId}}、{{number}}、{{title}}。</dd>\n<dt>defaultLabel</dt><dd>mode: inherit 继承全局、none 不带标签、fixed 指定标签；fixed 必须同时配置 id、api、workspace。用户在任务创建页可覆盖。</dd><dt>identity</dt><dd>scopeTemplate 校验页面与记录范围，recordParam 校验详情编号，recordFormat 限制编号格式，sourceTemplate 核对规范来源链接。</dd><dt>metadata / presentation</dt><dd>name 显示来源名称；recordLabel 记录选择标题；hideSelectors / drawerSelectors 为简单 ID 或 class 选择器；drawerPaddingSelectors 在抽屉期间保持目标左内边距的正常值，关闭后恢复，用于兼容滚动条补偿。旧内置覆盖会继承此项默认值，显式 [] 可关闭。</dd><dt>links / processors</dt><dd>shareTemplate 生成只读分享链接；stack 中的 maxStacks、maxLines、maxChars 控制精简堆栈。</dd><dt>dedup</dt><dd>来源键模板 keyTemplate，必须包含 {{scopeId}} 和 {{recordId}}，用于跨浏览器查重。</dd>\n<dt>attachments</dt><dd>最多 8 条：kind: text 读取响应文本，需 maxChars（最多 200000）；kind: image-url 读取配置允许的 HTTPS 图片地址。两者均需 id、path、filenameTemplate；items 配置数组内 url/name/filter，allowedOrigins 单独限定下载域，transform 配置图片压缩；提交前可移除。</dd>\n<dt>postActions</dt><dd>可信动作列表。BugDone 支持 bugdone.start-processing，可用 enabled 关闭；仅新建成功执行，复用任务不写回。禁止任意脚本或 POST。</dd>\n</dl></details></div></div>\n          </section>\n          <section id="view-processing" role="tabpanel" aria-labelledby="tab-processing" hidden data-i18n-ignore>\n            <div id="board-list">\n              <div class="board-bar"><select id="processing-site"></select><span id="processing-count"></span><button id="refresh-processing" class="text-button" type="button"></button></div>\n              <div id="board-filters"></div>\n              <div id="processing-list"></div>\n            </div>\n            <div id="board-detail" hidden>\n              <div class="board-bar"><button id="board-back" class="text-button" type="button"></button><strong id="board-number"></strong><span class="board-line"><button id="board-activity" class="text-button" type="button"></button><button id="board-refresh" class="text-button" type="button"></button></span></div>\n              <div id="board-timeline" tabindex="0"></div>\n              <div id="board-reply"></div>\n            </div>\n          </section>\n        </div>\n        <div id="bug-action-bar" class="bug-action-bar"><button id="next" data-action>下一步：AI任务创建 →</button></div>\n        <footer><p id="message" role="status" aria-live="polite">尚未提交 · 请先核对 Bug 详情。</p></footer>\n        <dialog id="reset-preferences-dialog" class="settings-reset-dialog" aria-labelledby="reset-preferences-title"><h3 id="reset-preferences-title">恢复偏好默认值？</h3><p>任务默认配置、图片和日志版本、附件默认关联、界面样式、入口位置和快捷键将恢复默认。</p><p>保留服务器、访问令牌、自建服务器列表、处理列表、站点配置和启停状态、捕获总开关、附件及当前任务草稿。未缓存的默认选项将在下次连接时选择首项。</p><div class="row end"><button id="cancel-reset-preferences" class="secondary" type="button">取消</button><button id="confirm-reset-preferences" type="button" data-action>恢复默认</button></div></dialog>\n        <div id="attachment-preview" class="attachment-preview" hidden role="dialog" aria-modal="true" aria-labelledby="attachment-preview-title"><div class="attachment-preview-card"><div class="attachment-preview-head"><strong id="attachment-preview-title">附件预览</strong><button id="attachment-preview-close" class="icon-button" type="button" aria-label="关闭附件预览">×</button></div><div class="attachment-preview-body"><img id="attachment-preview-image" alt="附件图片" hidden><pre id="attachment-preview-text" hidden></pre></div><a id="attachment-preview-link" class="attachment-preview-link" target="_blank" rel="noopener noreferrer" hidden>打开原始附件 ↗</a></div></div>\n      </section>\n      <div id="success" class="success" popover="manual" hidden role="status" aria-live="polite"><span class="success-mark">✓</span><div><strong>创建成功</strong><span class="success-copy"></span></div></div>\n<button id="drawer-handle" type="button" aria-label="展开工作台" aria-controls="panel" aria-expanded="false" data-open="false" hidden><span class="drawer-handle-surface" aria-hidden="true"><svg viewBox="0 0 16 24" fill="none"><path d="m10 6-6 6 6 6"/></svg></span></button>\n';

  // src/ui/template.js
  function createPanelMarkup(version) {
    return "<style>" + styles_default + board_default + agent_picker_default + "</style>" + panel_default.replaceAll("${SCRIPT_VERSION}", version);
  }
  __name(createPanelMarkup, "createPanelMarkup");

  // src/ui/i18n.js
  var entries = `
Multica-AI · 未配置|Multica-AI · Not configured
Issues处理工作台|Issues workspace
打开 Multica|Open Multica
刷新连接|Refresh connection
关闭面板|Close panel
工作台栏目|Workspace tabs
信息捕获|Capture
AI任务创建|Create task
AI 任务看板|AI tasks
设置|Settings
站点配置|Site profiles
自动捕获已暂停，已有内容与草稿仍保留，可继续手动填写或在捕获设置中恢复。|Automatic capture is paused. Existing content and drafts are kept. You can enter details manually or resume capture in Settings.
待捕获|Ready to capture
选择崩溃记录|Select crash report
堆栈 TXT 版本|Stack trace TXT
精简版|Summary
完整版|Full
精简版优先保留符号化堆栈，最多两种堆栈、每种前 40 行；完整版会上传捕获到的全部堆栈。|Summary keeps up to 40 lines from each of two symbolicated stacks. Full uploads every captured stack.
先在网页中选中需要的可见文字，再点击捕获。仅在点击时读取选区，不监听接口或复制整页。|Select visible text on the page, then click Capture. Only your selection is read when you click.
捕获所选文字|Capture selection
任务标题草稿|Draft title
按当前页面重新生成|Regenerate from page
可直接填写，也可选择记录或捕获网页文字|Enter a title, select a record, or capture page text
任务描述草稿|Draft description
可直接填写任务描述；没有关联问题也能进入下一步。|Enter a description. You can continue without linking an issue.
已捕获附件 · 点击查看|Captured attachments · click to preview
确认问题与上下文|Review issue details
等待详情|Waiting for details
等待捕获 · 请打开一个 Bug 的详情|Waiting for capture · open a Bug detail page
选择 Bug|Select Bug
选择 Issue|Select issue
选择问题|Select issue
打开 Bug 详情后，内容会自动同步到这里。|Open a Bug detail page to sync its content here.
截图上传版本|Screenshot version
压缩版|Compressed
原图|Original
压缩版最长边不超过 2200 像素；点击下一步时生成并预览实际要上传的文件。无法压缩时请切换原图。|Compressed images are at most 2,200 px on the longest side. The upload is prepared and previewed when you continue. Choose Original if compression fails.
任务标题|Task title
可直接填写，或捕获 Bug 后自动填入|Enter a title or capture a Bug to fill it in
已生成 [BugDone] #编号 和末尾查重标记；点击下一步后可编辑，提交时不会改写。|Includes the [BugDone] number and duplicate check marker. You can edit it before submitting.
只读分享链接|Read-only share link
捕获项目 ID 和 Bug ID 后生成|Generated after capturing the project and Bug IDs
采用 BugDone 原生分享地址规则，已同步到下方预览。|Uses the BugDone share URL and appears in the preview below.
提交内容预览（可编辑）|Task content preview · editable
重新生成|Regenerate
可直接填写任务内容；捕获详情后也会自动生成。|Enter task details or capture a Bug to generate them.
手动导入 BugDone 响应|Import BugDone response
自动捕获不可用时，可导入列表或详情接口的响应。|If automatic capture is unavailable, import a list or detail API response.
BugDone 响应 JSON|BugDone response JSON
粘贴 Result / ReturnObj 格式 JSON，不要粘贴请求头或 Cookie|Paste Result / ReturnObj JSON without request headers or cookies
导入响应|Import response
快速创建|Quick create
新建空白任务|New blank task
任务描述|Task description
添加描述...|Add a description...
🔗 当前浏览页面|🔗 Current page
来源将随任务保存|The source page will be saved with this task
来源附件 · 查看或手动添加|Source attachments · preview or add
连接后可选择智能体接收任务|Connect to assign an agent
任务状态|Task status
◯ 待办|◯ To do
待整理|Backlog
进行中|In progress
待审核|In review
已完成|Done
已阻塞|Blocked
优先级|Priority
－ 无优先级|－ No priority
低|Low
中|Medium
高|High
紧急|Urgent
处理智能体|Agent
选择智能体|Select agent
项目|Project
无项目|No project
更多选项|More options
标签|Label
无标签|No label
开始日期|Start date
截止日期|Due date
添加本地附件|Add local attachment
智能体任务|Agent task
继续创建|Keep creating
创建任务 ↵|Create task ↵
更改会自动保存|Changes are saved automatically
恢复偏好默认值|Reset preferences
基础配置|Connection
API 服务根地址|API base URL
选择官方服务，或添加你自己的 Multica 服务。|Choose the official service or add your own Multica server.
添加自建服务器|Add custom server
添加|Add
访问令牌（API Token）|API token
用于连接 Multica，自动保存到脚本存储；修改后点击手动连接验证。|Used to connect to Multica. Saved automatically; click Connect to verify changes.
手动连接 / 刷新|Connect / refresh
自建服务器还需允许油猴或 Mac App 网络桥访问。|Custom servers must allow access from Tampermonkey or the Mac app network bridge.
任务默认配置|Task defaults
默认工作区|Default workspace
请先连接|Connect first
新任务使用这个工作区，可随时切换。|New tasks use this workspace. You can change it anytime.
默认项目|Default project
预先填入任务创建页，提交前仍可修改。|Prefilled when creating a task. You can change it before submitting.
默认处理智能体|Default agent
新任务默认指派给这位智能体。|New tasks are assigned to this agent by default.
默认标签|Default label
不指定标签|No label
新任务默认使用的标签，可留空。|Applied to new tasks. Leave blank for no label.
捕获设置|Capture settings
启用信息捕获|Enable capture
暂停自动捕获，保留已有内容与草稿；不改变各站点的启停状态。|Pause automatic capture while keeping content and drafts. Site switches stay unchanged.
站点捕获|Site capture
与站点配置中的开关共用状态；关闭总开关时，下面的站点不会自动捕获。|Shares switches with Site profiles. Sites do not capture while the main switch is off.
图片默认版本|Default image version
后续捕获默认使用的图片版本，单次任务仍可切换。|Used for future captures. You can change it per task.
压缩图|Compressed
日志默认版本|Default log version
后续捕获默认使用的日志版本；仅对支持日志精简的来源生效。|Used for future captures where log summaries are supported.
自动带入捕获附件|Add captured attachments
新草稿自动关联捕获的附件；关闭后仍可在任务页预览并手动添加，已有任务草稿不变。|Automatically add captured attachments to new drafts. You can still add them manually.
UI 设置|Appearance
语言/Language|语言/Language
选择工作台界面语言，立即生效。|Choose the workspace language. Changes apply immediately.
入口显示范围|Launcher visibility
隐藏入口时，仍可用快捷键或油猴菜单打开工作台。|Use the shortcut or Tampermonkey menu when the launcher is hidden.
仅匹配配置的页面（默认）|Matching pages (default)
所有 HTTPS 网页|All HTTPS pages
仅快捷键或菜单打开|Shortcut or menu only
打开／关闭任务面板快捷键|Panel shortcut
在当前网页按快捷键打开或关闭面板|Open or close the panel from the current page
当前任务面板快捷键|Current panel shortcut
修改|Change
恢复默认|Reset
主面板显示样式|Panel layout
选择工作台以侧边栏或浮窗方式显示|Choose a sidebar or floating panel.
侧边栏|Sidebar
浮窗|Floating
显示抽屉把手|Show drawer handle
仅侧边栏模式生效。打开面板后显示边缘把手，点击可收起或展开。|In sidebar mode, show a handle to collapse or expand the panel.
隐藏 BugDone 原有 AI 按钮|Hide BugDone AI button
隐藏页面内置的 AI 入口（openIntelligentTracking）|Hide the page's built-in AI button.
在 GitHub 查看项目|View project on GitHub
在 GitHub 查看 Site Multica Bridge 仓库|View Site Multica Bridge on GitHub
用于定义目标网站、适用页面和信息捕获规则，将捕获结果整理为 AI 任务的标题、内容和附件。内置配置可直接使用或调整；新增网站请先选择“新建配置”，再使用模板。|Define sites, pages, and capture rules to turn page content into task details and attachments. Edit a built-in profile or create a new one from a template.
内置站点配置|Built-in profiles
内置 · 已启用 · 查看规则|Built-in · Enabled · View rules
友盟 APM|Umeng APM
启用BugDone站点|Enable BugDone
启用友盟 APM站点|Enable Umeng APM
启用GitHub Issues站点|Enable GitHub Issues
导入声明式 JSON 配置，可为 HTTPS 网站指定列表页、详情页、接口和字段映射。配置不会执行网页脚本；保存后当前页面立即应用；其他已打开页面需刷新。|Import JSON rules for HTTPS pages, APIs, and fields. Profiles do not run page scripts. Changes apply here immediately; refresh other open tabs.
内置配置也可调整；删除内置覆盖会恢复默认。来源身份与查重键保持稳定，自定义配置保存后手动启用。|You can edit built-in profiles. Removing an override restores its default. Enable custom profiles after saving.
此站点的默认标签|Default label for this site
继承全局默认标签|Use global default
指定标签（绑定当前服务和工作区）|Choose a label for this workspace
站点指定标签|Site label
进入任务创建页时应用；用户最后的选择优先。指定标签不会跨工作区使用。修改后点击校验并保存。|Applied when creating a task. Your final selection takes priority. Save changes after editing.
配置 JSON|Profile JSON
新建配置模板类型|New profile template
接口捕获模板|API capture template
文本捕获模板|Text capture template
空白填写模板|Blank task template
使用合成模板新建|Use sample template
粘贴符合 schemaVersion: 2 的站点配置，不要包含 Token、Cookie 或私密日志|Paste a schemaVersion: 2 profile without tokens, cookies, or private logs
校验并保存|Validate and save
启用 / 停用|Enable / disable
导出配置|Export profile
回滚上一版|Restore previous version
删除所选配置|Delete selected profile
用合成响应试运行字段映射|Test field mapping with sample data
粘贴不含私密信息的合成响应 JSON；内容不会保存|Paste sample response JSON without private data; it will not be saved
试运行|Test
配置字段说明与填写规则|Profile field guide
处理列表站点|History site
刷新状态|Refresh status
共 0 条|0 records
这里记录本浏览器中已提交给 Multica-AI 的 Bug。打开本栏会查询任务状态；删除只移除本地记录，不会删除 Multica 任务。|Tasks submitted from this browser appear here. Opening History checks their status. Deleting a record does not delete its Multica task.
下一步：AI任务创建 →|Next: Create task →
尚未提交 · 请先核对 Bug 详情。|Not submitted · review the Bug details first.
恢复偏好默认值？|Reset preferences?
任务默认配置、图片和日志版本、附件默认关联、界面样式、入口位置和快捷键将恢复默认。|Task defaults, attachment options, layout, launcher position, and shortcut will be reset.
保留服务器、访问令牌、自建服务器列表、处理列表、站点配置和启停状态、捕获总开关、附件及当前任务草稿。未缓存的默认选项将在下次连接时选择首项。|Connection details, history, site profiles, capture switch, attachments, and your current draft will be kept.
取消|Cancel
附件预览|Attachment preview
附件图片|Attachment image
关闭附件预览|Close attachment preview
打开原始附件 ↗|Open original attachment ↗
创建成功|Task created
展开工作台|Expand workspace
关闭工作台|Collapse workspace
未配置|Not configured
连接中|Connecting
已连接|Connected
连接失败|Connection failed
待连接|Ready to connect
正在保存…|Saving…
已保存|Saved
保存失败，请重试|Save failed. Try again.
仅保存在当前页面|Saved for this page only
已保存到当前会话|Saved for this session
内置|Built-in
自定义|Custom
已启用|Enabled
已停用|Disabled
查看规则|View rules
新建配置|New profile
选择标签|Select label
手动捕获|Manual capture
删除|Delete
全部站点|All sites
未识别来源|Unknown source
下一步|Next
`;
  var translations = Object.fromEntries(entries.trim().split("\n").map((line) => {
    const index = line.indexOf("|");
    return [line.slice(0, index), line.slice(index + 1)];
  }));
  var moreEntries = `
将模板填入新配置 JSON|Fill the new profile JSON with a template
仅在选择“新建配置”时可使用模板|Available only when New profile is selected
请先填写有效的配置 JSON|Enter valid profile JSON first
自动捕获已恢复。|Automatic capture resumed.
自动捕获已暂停，已有内容与草稿仍保留。|Automatic capture paused. Existing content and drafts are kept.
附件默认设置已保存，仅影响后续新草稿。|Attachment default saved for new drafts.
版本默认值已保存，当前记录和任务中的版本选择保持不变。|Format default saved. Current record and task choices are unchanged.
配置已保存；当前页面已重载捕获规则。|Profile saved. Capture rules reloaded for this page.
请先保存配置|Save the profile first
捕获配置已立即启用或停用。|Capture profile updated immediately.
没有可回滚的上一版|No previous version is available
已恢复上一版配置并重载。|Previous profile restored and reloaded.
请先选择已保存配置|Select a saved profile first
请先选择配置|Select a profile first
已恢复内置配置|Built-in profile restored
配置已删除并停止捕获|Profile deleted and capture stopped
入口显示范围已保存；快捷键仍可打开工作台。|Launcher visibility saved. The shortcut still opens the workspace.
已作为手动草稿进入任务创建；仅对本次草稿防重复，不自动修改源站问题状态。|Manual draft opened. Duplicate checking applies to this draft only; the source issue is unchanged.
正在生成压缩截图，请稍候…|Preparing compressed screenshots…
请先捕获一条记录或选取网页文字。|Capture a record or select page text first.
已新建空白任务；没有稳定来源 ID，仅对本次草稿防重复。|Blank task created. Duplicate checking applies to this draft only.
快捷键已恢复默认。|Shortcut reset.
每个附件须为 1 字节至 20 MiB。|Each attachment must be between 1 byte and 20 MiB.
已按当前页面重新生成草稿。|Draft regenerated from the current page.
当前桥接只支持智能体任务。|This bridge supports agent tasks only.
自建服务已添加并保存，请手动连接。|Custom server saved. Connect to verify it.
手动填写|Manual entry
可直接填写标题和描述；下一步按手动草稿处理。|Enter a title and description to continue with a manual draft.
默认处理智能体已保存。|Default agent saved.
默认处理智能体保存失败。|Could not save the default agent.
默认工作区已清空并保存。|Default workspace cleared and saved.
已切换工作区，相关选项已更新。|Workspace changed. Related options updated.
默认项目已保存。|Default project saved.
默认项目保存失败。|Could not save the default project.
默认标签已保存。|Default label saved.
默认标签保存失败。|Could not save the default label.
已隐藏 BugDone 原有 AI 按钮。|Built-in BugDone AI button hidden.
已显示 BugDone 原有 AI 按钮。|Built-in BugDone AI button shown.
AI 按钮显示设置保存失败。|Could not save AI button visibility.
已启用抽屉把手，仅侧边栏模式生效。|Drawer handle enabled in sidebar mode.
已隐藏抽屉把手。|Drawer handle hidden.
抽屉把手设置保存失败，请重试。|Could not save drawer handle setting. Try again.
主面板显示样式保存失败。|Could not save panel layout.
偏好已恢复默认；连接配置和用户数据已保留。|Preferences reset. Connection details and user data were kept.
未找到有效的 BugDone Bug 数据|No valid BugDone data found
响应已导入，请选择 Bug 核对预览。|Response imported. Select a Bug to review.
当前环境未能安装自动捕获。可在“Bug 详情”中使用“手动导入 BugDone 响应”继续操作。|Automatic capture is unavailable here. Use Import BugDone response to continue.
当前使用网页本地存储保存配置和处理列表。|Settings and history are stored in this website's local storage.
浏览器存储不可用，请允许当前网站保存数据后刷新。|Browser storage is unavailable. Allow this site to save data, then reload.
空白填写|Blank entry
文本模板|Text template
网页内容选取|Select page text
按文本模板组合页面标题、地址和主动选取的文字；不监听接口。|Build a draft from the page title, URL, and selected text. No API traffic is observed.
此站点使用空白填写；补充标题和内容后即可进入下一步。|Enter a title and description to continue with this blank profile.
按站点配置读取列表和详情；核对内容与附件后创建任务。|Read lists and details using this site profile. Review content and attachments before creating a task.
选取网页可见文字后创建通用 AI 任务。|Select visible page text to create a task.
选择记录|Select record
不关联问题 · 手动填写|No linked issue · enter manually
等待接口响应|Waiting for API response
详情已捕获|Details captured
仅列表摘要|List summary only
已选取|Selection captured
图片无法加载，可尝试打开原始附件。|Could not load the image. Try opening the original attachment.
正在读取文本…|Reading text…
无法在面板内读取此文本附件。可尝试打开原始附件。|Could not read this text attachment here. Try opening the original.
此文件格式暂不支持面板内预览，可打开原始附件。|Preview unavailable for this file. Open the original attachment.
此附件无法预览。|This attachment cannot be previewed.
原图 · 切换压缩|Original · use compressed
压缩 · 切换原图|Compressed · use original
已添加来源附件，提交任务时上传。|Source attachment added. It will upload when you submit.
详情已就绪|Details ready
已保存 ·|Saved ·
已捕获详情|Details captured
请打开崩溃详情|Open the crash details
仅捕获列表摘要，请进入详情页面|Only a list summary was captured. Open the detail page.
已捕获所选文字；请核对并进入 AI 任务创建。|Selection captured. Review it and continue to Create task.
仅捕获列表：请先打开此 Bug 的详情，待出现“✓详情”后提交。|Only the list was captured. Open this Bug's details before submitting.
已捕获详情。提交时会先上传截图到 Multica，再创建并指派任务。|Details captured. Screenshots will upload before the task is created and assigned.
先读取智能体|Load agents first
未设置默认智能体|No default agent selected
Multica 官方 · https://api.multica.ai|Multica official · https://api.multica.ai
选择 API 服务|Select API service
不指定项目|No project
选择工作区|Select workspace
连接成功，但此账号没有可用工作区|Connected, but this account has no available workspaces.
任务草稿只有列表摘要，请先打开详情并重新进入任务创建|This draft contains only a list summary. Open the details and start task creation again.
已找到并复用已有任务，未重复创建|Existing task reused. No duplicate was created.
任务已创建并指派|Task created and assigned
复用任务未带当前所选标签，请在 Multica 中添加。|The reused task does not have the selected label. Add it in Multica.
创建响应未包含所选标签，请在 Multica 中核对。|The selected label was missing from the response. Check it in Multica.
BugDone 状态已确认为「处理中」。|BugDone status confirmed as In progress.
处理中|In progress
待办|To do
未知|Unknown
提交时间未知|Submission time unavailable
请先选择工作区|Select a workspace first
智能体选择保存失败|Could not save agent selection
请按快捷键…|Press a shortcut…
最多保存 20 个站点配置|You can save up to 20 site profiles.
配置文件不得超过 80 KB|Profile JSON must be under 80 KB.
接口响应上限或字段规则已改变|Response limit or field rules changed
不能修改已有配置 ID；请使用新建配置|A saved profile ID cannot be changed. Create a new profile.
响应样本超过 4 MB|Sample response exceeds 4 MB.
缺少有效来源身份，请重新打开 BugDone 详情|Source identity is missing. Reopen the BugDone details.
API 地址请填写服务根地址，例如 https://api.multica.ai|Enter an API base URL such as https://api.multica.ai.
API 地址请填写服务根地址|Enter the API base URL.
远程 API 必须使用 HTTPS|Remote APIs must use HTTPS.
请填写 Token 和工作区完整 UUID|Enter a token and full workspace UUID.
Multica 项目 ID 必须是完整 UUID|The Multica project ID must be a full UUID.
请填写访问令牌|Enter an API token.
工作区 ID 必须是完整 UUID，或留空|Enter a full workspace UUID or leave it blank.
项目 ID 必须是完整 UUID，或留空|Enter a full project UUID or leave it blank.
标题和描述不能为空|Enter a title and description.
请选择处理智能体|Select an agent.
截止日期不能早于开始日期|Due date cannot be before start date.
查询已有任务失败；已停止创建以防重复|Could not check existing tasks. Creation stopped to avoid a duplicate.
搜索结果过多，无法确认是否重复；请人工核对|Too many search results to confirm uniqueness. Check in Multica.
任务响应 ID 不匹配|Task response ID does not match.
已有本地关联，但任务暂时无法核验；请检查权限、归档或标题修改，已停止重复创建|A locally linked task could not be verified. Check access, archive status, or title changes in Multica.
上次提交结果未确认，当前搜索仍未找到任务。请在 Multica 人工核对；脚本不会自动再次创建。|The previous submission is unconfirmed and search found no task. Check Multica before trying again.
缺少稳定来源键，不能执行自动查重创建|A stable source key is required for duplicate checking.
标题或描述缺少来源标记，无法可靠查重；请在信息捕获中重新生成|The source marker is missing from the title or description. Regenerate it in Capture.
本地关联任务无法核验；已停止重复创建|The locally linked task could not be verified. Creation stopped.
上次提交结果未确认；请先在 Multica 核对，脚本不会自动重发|The previous submission is unconfirmed. Check Multica; the script will not resubmit automatically.
手动草稿缺少本次捕获标识|This manual draft is missing its capture ID.
本次手动草稿的已提交任务暂时无法核验；已停止重复创建|The submitted task for this draft could not be verified. Creation stopped.
本次手动草稿的提交结果未确认；请先在 Multica 核对|Submission for this draft is unconfirmed. Check Multica first.
任务标题缺少 BugDone 查重标记，请在信息捕获中重新生成|The BugDone duplicate marker is missing. Regenerate the title in Capture.
响应不是有效 JSON，请检查 BugDone 登录状态|Invalid JSON response. Check your BugDone sign-in.
BugDone 请求超时，状态可能已改变，请刷新确认|BugDone request timed out. Refresh to confirm the status.
API 发生跨域跳转，已停止|API redirected to another origin. Request stopped.
＋ 添加自建服务器|＋ Add custom server
正在连接并读取工作区…|Connecting and loading workspaces…
连接已验证，已恢复本地选项；需要更新时点击刷新。|Connection verified. Saved options restored. Refresh to update them.
正在检查重复任务，确认不存在后上传附件并创建…|Checking for duplicates before uploading attachments and creating the task…
切换处理列表站点|Switch history site
此站点暂无处理记录，可切换其他站点或全部站点查看。|No history for this site. Choose another site or All sites.
任务 ID 未返回|Task ID unavailable
未命名任务|Untitled task
Multica 状态：待查询|Multica status: Not checked
去详情页>|Open source >
打开关联的原始问题详情页|Open the linked source detail page
旧记录未保存来源链接，且无法从来源标识恢复|The source link cannot be recovered for this older record
已从本地处理列表删除；不会删除 Multica 中的任务。|Local history record deleted. The Multica task remains.
Multica 状态：未找到对应任务|Multica status: Task not found
Multica 状态：请切换到提交时的服务和工作区|Multica status: Switch to the original server and workspace
Multica 状态：请先完成 API 和工作区配置|Multica status: Configure API and workspace first
Multica 状态：查询中…|Multica status: Checking…
请稍后重试|Try again later
api（缺省）接口捕获；text 只在主动捕获时把 pageTitle/pageUrl/selectedText 填入 draft 模板；blank 空白填写。text/blank 可省略 captures、record、dedup，不能声明自动附件或源站动作。|api captures responses by default. text uses the page title, URL, and selected text on request. blank starts with an empty draft. text and blank may omit capture fields and cannot define automatic attachments or source actions.
配置格式版本；支持 1 和 2，新配置使用 2。|Profile schema version. Versions 1 and 2 are supported; use 2 for new profiles.
站点配置唯一标识，使用小写字母、数字和连字符；不能与内置配置重复。|Unique site profile ID using lowercase letters, numbers, and hyphens. It must not duplicate a built-in ID.
此配置的修订号，修改映射时建议递增。|Profile revision number. Increase it when changing mappings.
是否自动捕获；新导入默认停用，核对后在此页启用。|Whether to capture automatically. New imports are disabled until reviewed.
允许读取的 HTTPS 站点根地址；不是页面路径，也不包含请求密钥。|Allowed HTTPS origins, without page paths or request secrets.
浏览器地址规则：kind 为 list 或 detail，path 支持单段 :参数 与 *。页面地址不等于接口地址。|Page URL rules: kind is list or detail; path supports one-segment :parameters and *. Page URLs differ from API URLs.
接口规则：id、GET/POST method、同站点 origin、path（可含 :参数）、maxResponseBytes；requestOnPage 可在当前匹配页面主动 GET JSON，可选 requestKeys 用于核对请求身份。|API rules define id, GET/POST method, same-site origin, path, and maxResponseBytes. requestOnPage may GET JSON on a matching page; requestKeys can verify request identity.
可选接口响应成功条件：有限的 JSON path 与 equals 值；若响应没有成功标志可省略。|Optional success condition using a limited JSON path and equals value.
从响应中提取列表或详情：kind、JSON path、array/object type；列表包装项可用 itemPath 指向实际记录。|Extract list or detail data using kind, JSON path, and array/object type. itemPath can point to a nested record.
记录字段路径：scopeId、recordId、title 必填；number、descriptionHtml、descriptionText、sourceUrl 可选。路径支持 $.field.subfield，或按顺序取非空值的路径数组。|Record paths require scopeId, recordId, and title. Other fields are optional. Use $.field.subfield or an ordered list of fallback paths.
任务标题模板 titleTemplate、可选正文模板 descriptionTemplate（支持 description/sourceUrl/shareUrl）；可插入 {{siteId}}、{{scopeId}}、{{recordId}}、{{number}}、{{title}}。|Task titleTemplate and optional descriptionTemplate support source fields and listed identity placeholders.
mode: inherit 继承全局、none 不带标签、fixed 指定标签；fixed 必须同时配置 id、api、workspace。用户在任务创建页可覆盖。|Label mode: inherit uses the global default, none omits a label, and fixed specifies one. fixed requires id, api, and workspace. Users can override it per task.
scopeTemplate 校验页面与记录范围，recordParam 校验详情编号，recordFormat 限制编号格式，sourceTemplate 核对规范来源链接。|scopeTemplate checks page and record scope; recordParam checks the detail number; recordFormat and sourceTemplate validate the number and source URL.
name 显示来源名称；recordLabel 记录选择标题；hideSelectors / drawerSelectors 为简单 ID 或 class 选择器；drawerPaddingSelectors 在抽屉期间保持目标左内边距的正常值，关闭后恢复，用于兼容滚动条补偿。旧内置覆盖会继承此项默认值，显式 [] 可关闭。|name is the source label; recordLabel labels the record picker. Selector fields control elements and sidebar spacing. Old built-in overrides inherit default padding selectors; [] disables them.
shareTemplate 生成只读分享链接；stack 中的 maxStacks、maxLines、maxChars 控制精简堆栈。|shareTemplate creates a read-only share link. stack limits the summary with maxStacks, maxLines, and maxChars.
来源键模板 keyTemplate，必须包含 {{scopeId}} 和 {{recordId}}，用于跨浏览器查重。|keyTemplate is the stable source key for duplicate checks and must include scopeId and recordId.
最多 8 条：kind: text 读取响应文本，需 maxChars（最多 200000）；kind: image-url 读取配置允许的 HTTPS 图片地址。两者均需 id、path、filenameTemplate；items 配置数组内 url/name/filter，allowedOrigins 单独限定下载域，transform 配置图片压缩；提交前可移除。|Up to eight attachments: text reads response text with maxChars; image-url reads allowed HTTPS images. Each needs id, path, and filenameTemplate. items and allowedOrigins control arrays and download hosts. Attachments can be removed before submission.
可信动作列表。BugDone 支持 bugdone.start-processing，可用 enabled 关闭；仅新建成功执行，复用任务不写回。禁止任意脚本或 POST。|Trusted post-creation actions. BugDone supports bugdone.start-processing after a new task succeeds. Disable it with enabled. Reused tasks do not write back. Arbitrary scripts and POST are forbidden.
`;
  Object.assign(translations, Object.fromEntries(moreEntries.trim().split("\n").map((line) => {
    const index = line.indexOf("|");
    return [line.slice(0, index), line.slice(index + 1)];
  })));
  function normalizeLanguage(value) {
    return value === "zh" ? "zh" : "en";
  }
  __name(normalizeLanguage, "normalizeLanguage");
  function isDefaultProfileText(profile2, defaults, field) {
    const base = defaults.find((item) => item.id === profile2?.id);
    if (!base) return false;
    return field === "name" ? profile2.metadata?.name === base.metadata?.name : field === "recordLabel" && profile2.presentation?.recordLabel === base.presentation?.recordLabel;
  }
  __name(isDefaultProfileText, "isDefaultProfileText");
  function translate(value, language = "en") {
    if (language === "zh" || typeof value !== "string") return value;
    const match = value.match(/^(\s*)(.*?)(\s*)$/s);
    const body = match[2];
    if (translations[body]) return match[1] + translations[body] + match[3];
    const created = body.match(/^(已找到并复用已有任务，未重复创建|任务已创建并指派)：([^\n]*)\n任务 ID：([^\n]*)([\s\S]*)$/);
    if (created) return match[1] + `${translations[created[1]]}: ${created[2]}
Task ID: ${created[3]}${created[4].split("\n").map((line, index) => index ? translate(line, "en") : line).join("\n")}` + match[3];
    const count = body.match(/^共 (\d+) 条$/);
    if (count) return match[1] + `${count[1]} records` + match[3];
    const badge = body.match(/^Multica-AI · (未配置|连接中|已连接|连接失败|待连接)$/);
    if (badge) return match[1] + `Multica-AI · ${translations[badge[1]]}` + match[3];
    const profile2 = body.match(/^内置 · (已启用|已停用) · 查看规则$/);
    if (profile2) return match[1] + `Built-in · ${translations[profile2[1]]} · View rules` + match[3];
    const dynamic = [
      [/^(未配置|连接中|已连接|连接失败|待连接) · 脚本 v(.+)；点击查看详情$/, (m2) => `${translations[m2[1]]} · Script v${m2[2]}; click for details`],
      [/^启用(.+)捕获$/, (m2) => `Enable ${m2[1] === "友盟 APM" ? "Umeng APM" : m2[1]} capture`],
      [/^(.+) · 保存后立即应用。来源身份与查重键不可改；回滚可恢复上一版。$/, (m2) => `${m2[1]} · Changes apply when saved. Source identity and duplicate key cannot change. Restore the previous version if needed.`],
      [/^已保存并应用。读取规则变更：(.+)。请核对后启用。$/, (m2) => `Saved. Capture rules changed: ${m2[1].split("；").map((part) => part.replace(/^站点 /, "Site ").replace(/^页面 /, "Page ").replace(/^接口 /, "API ").replace("接口响应上限或字段规则已改变", translations["接口响应上限或字段规则已改变"])).join("; ")}. Review before enabling.`],
      [/^已保存并应用。$/, () => `Saved and applied.`],
      [/^试运行 (.+)：匹配 (\d+) 条，有效 (\d+) 条，详情 (\d+) 条，缺少身份 (\d+) 条。样本未保存。$/, (m2) => `Test ${m2[1]}: ${m2[2]} matched, ${m2[3]} valid, ${m2[4]} details, ${m2[5]} missing identity. Sample not saved.`],
      [/^在当前网页按 (.+) 打开或关闭面板$/, (m2) => `Press ${m2[1]} on this page to open or close the panel`],
      [/^友盟堆栈：(精简版|完整版) TXT$/, (m2) => `Umeng stack: ${translations[m2[1]]} TXT`],
      [/^BugDone 截图：(压缩版|原图)$/, (m2) => `BugDone screenshot: ${translations[m2[1]]}`],
      [/^友盟已加载 (\d+)\/(\d+) 条日志详情；未打开的明细不会包含在任务中。$/, (m2) => `Loaded ${m2[1]}/${m2[2]} Umeng log details. Unopened details will not be included.`],
      [/^快捷键已保存：(.+)$/, (m2) => `Shortcut saved: ${m2[1]}`],
      [/^已切换为(侧边栏|浮窗)模式。$/, (m2) => `Switched to ${translations[m2[1]]} mode.`],
      [/^连接成功，已读取 (\d+) 个工作区及当前工作区的选项。$/, (m2) => `Connected. Loaded ${m2[1]} workspaces and options for the current workspace.`],
      [/^当前 (\d+) 条 · 总计 (\d+)\/100$/, (m2) => `${m2[1]} shown · ${m2[2]}/100 total`],
      [/^已保存的智能体 · (.+)$/, (m2) => `Saved agent · ${m2[1]}`],
      [/^已保存 · (.+)$/, (m2) => `Saved · ${m2[1]}`],
      [/^(.+)（(\d+)）$/, (m2) => `${m2[1] === "全部站点" ? "All sites" : m2[1] === "未识别来源" ? "Unknown source" : m2[1]} (${m2[2]})`],
      [/^Multica 状态：查询失败（(.+)）$/, (m2) => `Multica status: Check failed (${translations[m2[1]] || m2[1]})`],
      [/^Multica 状态：(.+)（提交时）$/, (m2) => `Multica status: ${translations[m2[1]] || m2[1]} (at submission)`],
      [/^Multica 状态：(.+)$/, (m2) => `Multica status: ${translations[m2[1]] || m2[1]}`],
      [/^(.+) · 提交于 (.+?)( · .+)?$/, (m2) => `${m2[1] === "手动捕获" ? "Manual capture" : m2[1]} · Submitted ${m2[2]}${m2[3] || ""}`],
      [/^提交于 (.+)$/, (m2) => `Submitted ${m2[1]}`],
      [/^接口捕获失败：(.+)$/, (m2) => `API capture failed: ${translations[m2[1]] || m2[1]}`],
      [/^可能重复：本地处理列表已有相同网页和选取内容（(.+)）。请核对后再创建。$/, (m2) => `Possible duplicate: this page and selection are already in local history (${m2[1]}). Review before creating.`],
      [/^原始记录有 (\d+) 个附件，目前仅捕获 (\d+) 个；请核对附件是否完整。$/, (m2) => `The source has ${m2[1]} attachments, but only ${m2[2]} were captured. Check that none are missing.`],
      [/^连接验证失败（HTTP (\d+)），请检查地址和令牌$/, (m2) => `Connection verification failed (HTTP ${m2[1]}). Check the server and token.`],
      [/^连接失败（HTTP (\d+)），请检查地址和令牌$/, (m2) => `Connection failed (HTTP ${m2[1]}). Check the server and token.`],
      [/^读取 (.+) 列表失败：响应结构不受支持$/, (m2) => `Could not load ${m2[1]}: unsupported response format.`],
      [/^读取(.+)失败（HTTP (\d+)）$/, (m2) => `Could not load ${m2[1]} (HTTP ${m2[2]}).`],
      [/^任务状态查询失败（HTTP (\d+)）$/, (m2) => `Could not check task status (HTTP ${m2[1]}).`],
      [/^创建未确认（HTTP (\d+)）：(.+)$/, (m2) => `Task creation is unconfirmed (HTTP ${m2[1]}): ${translations[m2[2]] || m2[2]}`],
      [/^创建未确认（HTTP (\d+)）；请在 Multica 核对后再操作$/, (m2) => `Task creation is unconfirmed (HTTP ${m2[1]}). Check Multica before trying again.`],
      [/^(查看|添加|移除) (.+)$/, (m2) => `${{ 查看: "View", 添加: "Add", 移除: "Remove" }[m2[1]]} ${m2[2]}`],
      [/^BugDone 状态同步未确认：(.+)。Multica 任务已创建，请到 BugDone 核对。$/, (m2) => `BugDone status update unconfirmed: ${m2[1]}. The Multica task was created; check BugDone.`],
      [/^BugDone 当前为「(.+)」，未自动修改。$/, (m2) => `BugDone status is ${translations[m2[1]] || m2[1]}; no automatic change was made.`],
      [/^#(.+) ✓详情 (.*)$/, (m2) => `#${m2[1]} ✓ Details ${m2[2].replace("· 已提交 Multica-AI 处理 ·", "· Submitted to Multica-AI ·")}`],
      [/^#(.+) 列表 (.*)$/, (m2) => `#${m2[1]} List ${m2[2].replace("· 已提交 Multica-AI 处理 ·", "· Submitted to Multica-AI ·")}`],
      [/^已捕获 (\d+) 个 Bug · (\d+) 个详情$/, (m2) => `${m2[1]} Bugs captured · ${m2[2]} with details`],
      [/^(已捕获详情|请打开崩溃详情) · 行为日志 (\d+) 条 · 堆栈 (\d+) 份(.*)$/, (m2) => `${translations[m2[1]]} · ${m2[2]} behavior logs · ${m2[3]} stacks${m2[4] ? m2[4].replace(/尚未捕获错误明细列表/, "error detail list not captured").replace(/明细列表 (\d+)\/(\d+)，已加载详情 (\d+)\/(\d+)（点击其他明细以继续捕获）/, (_2, a, b2, c, d2) => `detail list ${a}/${b2}, loaded ${c}/${d2} (open more details to capture them)`) : ""}`],
      [/^(已捕获详情|仅捕获列表摘要，请进入详情页面) · (.+) · 文本附件 (\d+) 份(.*)$/, (m2) => `${translations[m2[1]]} · ${m2[2]} · ${m2[3]} text attachments${m2[4]}`],
      [/^(内置|自定义) · (.+) · (.+) · (已启用|已停用)$/, (m2) => `${translations[m2[1]]} · ${m2[1] === "内置" && m2[2] === "友盟 APM" ? "Umeng APM" : m2[2]} · ${m2[3]} · ${translations[m2[4]]}`]
    ];
    for (const [pattern, format] of dynamic) {
      const found = body.match(pattern);
      if (found) return match[1] + format(found) + match[3];
    }
    return value;
  }
  __name(translate, "translate");
  function createLocalizer(root, initialLanguage = "en") {
    let language = normalizeLanguage(initialLanguage);
    const originalText = /* @__PURE__ */ new WeakMap(), originalAttrs = /* @__PURE__ */ new WeakMap(), lastText = /* @__PURE__ */ new WeakMap(), lastAttrs = /* @__PURE__ */ new WeakMap();
    const attributes = ["aria-label", "title", "placeholder", "alt"];
    const skip = /* @__PURE__ */ __name((element) => element?.closest?.("[data-i18n-ignore],style,svg,textarea,pre,code,.processing-title,.processing-identifier,#profile-json,#profile-sample,#json,#capture-description,#description,#task-description"), "skip");
    function translateNode(node2) {
      if (node2.nodeType === 3) {
        if (skip(node2.parentElement)) return;
        const current = node2.nodeValue;
        if (current !== lastText.get(node2)) originalText.set(node2, current);
        const next = translate(originalText.get(node2) ?? current, language);
        lastText.set(node2, next);
        if (current !== next) node2.nodeValue = next;
        return;
      }
      if (node2.nodeType !== 1 && node2.nodeType !== 11) return;
      if (node2.nodeType === 1 && skip(node2) && node2.tagName !== "TEXTAREA") return;
      for (const attr of node2.nodeType === 1 ? attributes : []) {
        if (!node2.hasAttribute(attr)) continue;
        const current = node2.getAttribute(attr), previous = lastAttrs.get(node2)?.[attr];
        if (current !== previous) originalAttrs.set(node2, { ...originalAttrs.get(node2), [attr]: current });
        const next = translate(originalAttrs.get(node2)?.[attr] ?? current, language);
        lastAttrs.set(node2, { ...lastAttrs.get(node2), [attr]: next });
        if (current !== next) node2.setAttribute(attr, next);
      }
      if (node2.nodeType === 1 && skip(node2)) return;
      for (const child of node2.childNodes) translateNode(child);
    }
    __name(translateNode, "translateNode");
    let queued = false;
    const observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        translateNode(root);
      });
    });
    translateNode(root);
    observer.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attributes });
    return { setLanguage(next) {
      language = normalizeLanguage(next);
      translateNode(root);
    }, getLanguage() {
      return language;
    }, disconnect() {
      observer.disconnect();
    } };
  }
  __name(createLocalizer, "createLocalizer");

  // .generated/version.js
  var SCRIPT_VERSION = "3.1.7";

  // src/ui/mount.js
  function createMount(ctx) {
    return /* @__PURE__ */ __name(function mount() {
      ctx.debug("开始挂载按钮");
      if (!document.getElementById("bugdone-multica-page-shift")) {
        const style = document.createElement("style");
        style.id = "bugdone-multica-page-shift";
        style.textContent = "";
        document.head.append(style);
      }
      const host = document.createElement("div");
      host.id = "bugdone-multica-bridge";
      document.body.append(host);
      ctx.root = host.attachShadow({ mode: "closed" });
      document.documentElement.setAttribute("data-bugdone-multica-started", ctx.SCRIPT_VERSION);
      ctx.watchNativeAI();
      ctx.root.innerHTML = createPanelMarkup(SCRIPT_VERSION);
      const localizer = createLocalizer(ctx.root, ctx.readValue("language", "en"));
      ctx.$("language").value = localizer.getLanguage();
      ctx.$("language").onchange = () => ctx.run(() => {
        const language = ctx.$("language").value;
        ctx.writeValue("language", language);
        localizer.setLanguage(language);
        ctx.updateMenuLanguage(language);
        ctx.renderProcessing();
        ctx.message(language === "zh" ? "语言已切换为中文。" : "Language changed to English.", "success");
      });
      ctx.renderServers();
      const renderCaptureSettings = /* @__PURE__ */ __name(() => {
        ctx.$("capture-enabled").checked = ctx.config.captureEnabled !== false;
        ctx.$("capture-auto-attachments").checked = ctx.config.autoCaptureAttachments !== false;
        for (const [id2, selected] of [
          ["capture-image-compressed", ctx.config.defaultImageMode === "compressed"],
          ["capture-image-original", ctx.config.defaultImageMode === "original"],
          ["capture-log-summary", ctx.config.defaultLogMode === "summary"],
          ["capture-log-full", ctx.config.defaultLogMode === "full"]
        ]) ctx.$(id2).setAttribute("aria-pressed", String(selected));
        const list = ctx.$("capture-sites");
        list.replaceChildren();
        for (const profile2 of ctx.profileRegistry()) {
          const row = document.createElement("div");
          row.className = "setting-row";
          row.dataset.profileId = profile2.id;
          const copy = document.createElement("div");
          copy.className = "setting-copy";
          const title = document.createElement("strong");
          title.textContent = profile2.metadata?.name || profile2.id;
          if (!isDefaultProfileText(profile2, BUILTIN_PROFILES, "name")) title.dataset.i18nIgnore = "";
          const description = document.createElement("small");
          description.textContent = profile2.allowedOrigins.map((url) => new URL(url).hostname).join("、");
          copy.append(title, description);
          const label = document.createElement("label");
          label.className = "switch setting-control";
          label.setAttribute("aria-label", `启用${title.textContent}捕获`);
          const input = document.createElement("input");
          input.type = "checkbox";
          input.checked = profile2.enabled;
          input.dataset.profileId = profile2.id;
          input.id = profile2.adapter === "umeng" ? "enable-umeng" : `capture-site-${profile2.id}`;
          input.onchange = () => ctx.run(() => {
            const current = ctx.profileRegistry().find((p) => p.id === profile2.id);
            if (current) persistProfile({ ...current, enabled: input.checked }, true, true);
          });
          const track = document.createElement("span");
          track.className = "switch-track";
          track.setAttribute("aria-hidden", "true");
          label.append(input, track);
          row.append(copy, label);
          list.append(row);
        }
        for (const [name, id2] of [["bugdone", "bugdone"], ["umeng", "umeng-apm-crash"], ["github", "github-issues"]]) {
          const input = ctx.$(`builtin-enable-${name}`), profile2 = ctx.profileRegistry().find((p) => p.id === id2);
          input.checked = !!profile2?.enabled;
          input.onchange = () => ctx.run(() => {
            const current = ctx.profileRegistry().find((p) => p.id === id2);
            if (current) persistProfile({ ...current, enabled: input.checked }, true, true);
          });
        }
      }, "renderCaptureSettings");
      const selectedProfileId = /* @__PURE__ */ __name(() => ctx.$("profile-list").value.replace(/^builtin:/, ""), "selectedProfileId");
      const selectedProfile = /* @__PURE__ */ __name(() => ctx.profileRegistry().find((p) => p.id === selectedProfileId()), "selectedProfile");
      const renderProfileList = /* @__PURE__ */ __name((selected = "builtin:github-issues") => {
        const list = ctx.$("profile-list");
        list.replaceChildren();
        for (const profile2 of ctx.profileRegistry()) {
          const builtin = BUILTIN_PROFILES.some((p) => p.id === profile2.id), option = document.createElement("option");
          option.value = (builtin ? "builtin:" : "") + profile2.id;
          option.textContent = `${builtin ? "内置" : "自定义"} · ${profile2.metadata?.name || profile2.id} · ${profile2.allowedOrigins.map((x2) => new URL(x2).hostname).join("、")} · ${profile2.enabled ? "已启用" : "已停用"}`;
          list.append(option);
        }
        const empty = document.createElement("option");
        empty.value = "";
        empty.textContent = "新建配置";
        list.append(empty);
        list.value = selected;
        const umeng = ctx.profileRegistry().find((p) => p.adapter === "umeng");
        renderCaptureSettings();
        ctx.$("umeng-profile-state").textContent = `内置 · ${umeng?.enabled ? "已启用" : "已停用"} · 查看规则`;
        for (const profile2 of BUILTIN_PROFILES) {
          const button2 = ctx.$(profile2.adapter === "umeng" ? "open-umeng-profile" : profile2.adapter === "bugdone" ? "open-bugdone-profile" : "open-github-profile");
          button2.querySelector("span").textContent = `内置 · ${ctx.profileRegistry().find((p) => p.id === profile2.id)?.enabled ? "已启用" : "已停用"} · 查看规则`;
        }
      }, "renderProfileList");
      const renderProfileLabel = /* @__PURE__ */ __name((profile2) => {
        const label = profile2?.defaultLabel || { mode: "inherit" };
        ctx.$("profile-label-mode").value = label.mode;
        const c = { api: ctx.$("api").value || ctx.config.api, workspace: ctx.$("workspace").value || ctx.config.workspace };
        const catalog2 = ctx.readValue(`catalog:${c.api}:${c.workspace}`, {}) || {};
        ctx.fillSelect("profile-label-value", catalog2.labels || [], label.mode === "fixed" ? label.id : "", "选择标签");
        ctx.$("profile-label-value").hidden = label.mode !== "fixed";
      }, "renderProfileLabel");
      const renderProfileSelection = /* @__PURE__ */ __name(() => {
        const profile2 = selectedProfile(), creating = ctx.$("profile-list").value === "";
        ctx.$("profile-json").readOnly = false;
        for (const id2 of ["profile-template-mode", "use-profile-template"]) {
          ctx.$(id2).disabled = !creating;
          ctx.$(id2).title = creating ? "将模板填入新配置 JSON" : "仅在选择“新建配置”时可使用模板";
        }
        ctx.$("profile-json").value = profile2 ? JSON.stringify(profile2, null, 2) : "";
        renderProfileLabel(profile2);
        ctx.$("profile-response-test").hidden = !!profile2?.captureMode && profile2.captureMode !== "api";
        ctx.$("profile-feedback").textContent = profile2 ? `${profile2.metadata?.name || profile2.id} · 保存后立即应用。来源身份与查重键不可改；回滚可恢复上一版。` : "";
      }, "renderProfileSelection");
      const persistProfile = /* @__PURE__ */ __name((profile2, remember = true, preserveEditor = false) => {
        const editing = ctx.$("profile-list").value, editor = ctx.$("profile-json").value;
        const previous = ctx.profileRegistry().find((p) => p.id === profile2.id);
        if (previous && remember) ctx.writeValue(`profilePrevious:${profile2.id}`, previous);
        if (BUILTIN_PROFILES.some((p) => p.id === profile2.id)) {
          ctx.builtinOverrides = { ...ctx.builtinOverrides, [profile2.id]: profile2 };
          ctx.writeValue("builtinProfileOverrides", ctx.builtinOverrides);
        } else {
          const next = [...ctx.customProfiles.filter((p) => p.id !== profile2.id), profile2];
          if (next.length > 20) throw Error("最多保存 20 个站点配置");
          ctx.writeValue("siteProfiles", next);
          ctx.customProfiles = next;
        }
        ctx.refreshCaptureRuntime(true);
        renderProfileList(preserveEditor ? editing : (BUILTIN_PROFILES.some((p) => p.id === profile2.id) ? "builtin:" : "") + profile2.id);
        if (!preserveEditor) renderProfileSelection();
        else try {
          const draft = JSON.parse(editor);
          if (draft.id === profile2.id) {
            draft.enabled = profile2.enabled;
            ctx.$("profile-json").value = JSON.stringify(draft, null, 2);
          }
        } catch (_2) {
        }
      }, "persistProfile");
      renderProfileList();
      renderProfileSelection();
      ctx.$("profile-list").onchange = renderProfileSelection;
      const editLabelJson = /* @__PURE__ */ __name(() => {
        ctx.$("profile-label-value").hidden = ctx.$("profile-label-mode").value !== "fixed";
        try {
          const profile2 = JSON.parse(ctx.$("profile-json").value), mode = ctx.$("profile-label-mode").value;
          profile2.defaultLabel = mode === "fixed" ? { mode, id: ctx.$("profile-label-value").value, api: ctx.$("api").value, workspace: ctx.$("workspace").value } : { mode };
          ctx.$("profile-json").value = JSON.stringify(profile2, null, 2);
        } catch {
          ctx.$("profile-feedback").textContent = "请先填写有效的配置 JSON";
        }
      }, "editLabelJson");
      ctx.$("profile-label-mode").onchange = editLabelJson;
      ctx.$("profile-label-value").onchange = editLabelJson;
      ctx.$("profile-json").addEventListener("change", () => {
        try {
          renderProfileLabel(JSON.parse(ctx.$("profile-json").value));
        } catch {
        }
      });
      ctx.$("profile-json").addEventListener("catalogrefresh", () => {
        try {
          renderProfileLabel(JSON.parse(ctx.$("profile-json").value));
        } catch {
        }
      });
      ctx.$("capture-enabled").onchange = () => ctx.run(() => {
        ctx.config.captureEnabled = ctx.$("capture-enabled").checked;
        ctx.persistConfig(ctx.config);
        ctx.refreshCaptureRuntime(true);
        renderCaptureSettings();
        ctx.message(ctx.config.captureEnabled ? "自动捕获已恢复。" : "自动捕获已暂停，已有内容与草稿仍保留。");
      });
      ctx.$("capture-auto-attachments").onchange = () => ctx.run(() => {
        ctx.config.autoCaptureAttachments = ctx.$("capture-auto-attachments").checked;
        ctx.persistConfig(ctx.config);
        renderCaptureSettings();
        ctx.message("附件默认设置已保存，仅影响后续新草稿。", "success");
      });
      for (const [id2, key, value] of [
        ["capture-image-compressed", "defaultImageMode", "compressed"],
        ["capture-image-original", "defaultImageMode", "original"],
        ["capture-log-summary", "defaultLogMode", "summary"],
        ["capture-log-full", "defaultLogMode", "full"]
      ]) ctx.$(id2).onclick = () => ctx.run(() => {
        ctx.config[key] = value;
        ctx.persistConfig(ctx.config);
        renderCaptureSettings();
        ctx.message("版本默认值已保存，当前记录和任务中的版本选择保持不变。", "success");
      });
      for (const [button2, id2] of [["open-bugdone-profile", "bugdone"], ["open-umeng-profile", "umeng-apm-crash"], ["open-github-profile", "github-issues"]]) ctx.$(button2).onclick = () => {
        ctx.$("profile-list").value = "builtin:" + id2;
        renderProfileSelection();
        ctx.$("profile-json").scrollIntoView({ block: "nearest" });
      };
      ctx.$("use-profile-template").onclick = () => {
        if (ctx.$("profile-list").value !== "" || ctx.$("use-profile-template").disabled) return;
        renderProfileSelection();
        ctx.$("profile-json").value = JSON.stringify({ api: PROFILE_TEMPLATE, text: PAGE_TEXT_TEMPLATE, blank: PAGE_BLANK_TEMPLATE }[ctx.$("profile-template-mode").value] || PROFILE_TEMPLATE, null, 2);
        ctx.$("profile-json").focus();
        ctx.$("profile-response-test").hidden = ctx.$("profile-template-mode").value !== "api";
      };
      ctx.$("save-profile").onclick = () => ctx.run(() => {
        const raw = ctx.$("profile-json").value;
        if (raw.length > 8e4) throw Error("配置文件不得超过 80 KB");
        const profile2 = validateSiteProfile(JSON.parse(raw)), previous = ctx.profileRegistry().find((p) => p.id === profile2.id);
        if (selectedProfileId() && profile2.id !== selectedProfileId()) throw Error("不能修改已有配置 ID；请使用新建配置");
        assertProfileIdentityUnchanged(previous, profile2);
        const changes = profileObservationChanges(previous, profile2);
        const saved = { ...profile2, enabled: !!previous?.enabled && profile2.enabled && !changes.length };
        persistProfile(saved);
        ctx.$("profile-feedback").textContent = `已保存并应用。${changes.length ? "读取规则变更：" + changes.join("；") + "。请核对后启用。" : ""}`;
        ctx.message("配置已保存；当前页面已重载捕获规则。", "success");
      });
      ctx.$("toggle-profile").onclick = () => ctx.run(() => {
        const p = selectedProfile();
        if (!p) throw Error("请先保存配置");
        persistProfile({ ...p, enabled: !p.enabled }, true, true);
        ctx.message("捕获配置已立即启用或停用。", "success");
      });
      ctx.$("rollback-profile").onclick = () => ctx.run(() => {
        const previous = ctx.readValue(`profilePrevious:${selectedProfileId()}`, null);
        if (!previous) throw Error("没有可回滚的上一版");
        persistProfile(validateSiteProfile(previous));
        ctx.message("已恢复上一版配置并重载。", "success");
      });
      ctx.$("export-profile").onclick = () => ctx.run(() => {
        const profile2 = selectedProfile();
        if (!profile2) throw Error("请先选择已保存配置");
        const url = URL.createObjectURL(new Blob([JSON.stringify(profile2, null, 2)], { type: "application/json" }));
        const link2 = document.createElement("a");
        link2.href = url;
        link2.download = `${profile2.id}.json`;
        link2.click();
        setTimeout(() => URL.revokeObjectURL(url), 1e3);
      });
      ctx.$("test-profile").onclick = () => ctx.run(() => {
        const profile2 = validateSiteProfile(JSON.parse(ctx.$("profile-json").value)), sample = ctx.$("profile-sample").value;
        if (sample.length > 4e6) throw Error("响应样本超过 4 MB");
        const result = testProfileSample(profile2, JSON.parse(sample));
        ctx.$("profile-feedback").textContent = `试运行 ${result.ruleId}：匹配 ${result.matched} 条，有效 ${result.valid} 条，详情 ${result.detail} 条，缺少身份 ${result.missingIdentity} 条。样本未保存。`;
      });
      ctx.$("delete-profile").onclick = () => ctx.run(() => {
        const id2 = selectedProfileId();
        if (!id2) throw Error("请先选择配置");
        const builtin = BUILTIN_PROFILES.some((p) => p.id === id2);
        if (builtin) {
          delete ctx.builtinOverrides[id2];
          ctx.writeValue("builtinProfileOverrides", ctx.builtinOverrides);
        } else {
          ctx.customProfiles = ctx.customProfiles.filter((p) => p.id !== id2);
          ctx.writeValue("siteProfiles", ctx.customProfiles);
        }
        ctx.refreshCaptureRuntime(true);
        renderProfileList(builtin ? "builtin:" + id2 : "");
        renderProfileSelection();
        ctx.message(builtin ? "已恢复内置配置" : "配置已删除并停止捕获", "success");
      });
      ctx.$("token").value = ctx.config.token || "";
      ctx.setConnectionPhase("idle");
      ctx.fillSelect("workspace", ctx.readValue(`workspaces:${ctx.config.api}`, []), ctx.config.workspace, "请先连接", false);
      if (ctx.config.workspace && !ctx.$("workspace").value) ctx.fillSelect("workspace", [{ id: ctx.config.workspace, name: ctx.config.workspaceAlias || ctx.config.workspace }], ctx.config.workspace, "请先连接");
      const catalog = ctx.readValue(`catalog:${ctx.config.api}:${ctx.config.workspace}`, {}) || {};
      ctx.fillSelect("default-project", catalog.projects || (ctx.config.project ? [{ id: ctx.config.project, name: ctx.config.projectAlias || ctx.config.project }] : []), ctx.config.project, "不指定项目");
      ctx.fillSelect("task-project", catalog.projects || (ctx.config.project ? [{ id: ctx.config.project, name: ctx.config.projectAlias || ctx.config.project }] : []), ctx.config.project, "无项目");
      ctx.fillSelect("default-label", catalog.labels || [], ctx.config.label, "不指定标签");
      ctx.fillSelect("task-label", catalog.labels || [], ctx.config.label, "无标签");
      for (const id2 of ["task-label", "task-project"]) ctx.$(id2).addEventListener("change", () => {
        ctx.$(id2).dataset.userEdited = "true";
        ctx.$(id2).dataset.context = `${ctx.$("api").value}:${ctx.$("workspace").value}`;
      });
      ctx.$("hide-native-ai").checked = ctx.config.hideNativeAI !== false;
      ctx.$("show-drawer-handle").checked = ctx.config.showDrawerHandle !== false;
      ctx.$("entry-visibility").value = ctx.config.entryVisibility;
      ctx.$("entry-visibility").addEventListener("change", () => {
        ctx.config.entryVisibility = ctx.$("entry-visibility").value;
        ctx.syncEntryVisibility();
        ctx.persistConfig({ ...ctx.config });
        ctx.message("入口显示范围已保存；快捷键仍可打开工作台。", "success");
      });
      ctx.applyPanelMode(ctx.config.displayMode);
      function showShortcut() {
        const label = ctx.config.shortcut.replaceAll("+", " + ");
        ctx.$("shortcut").value = label;
        ctx.$("shortcut-description").textContent = `在当前网页按 ${label} 打开或关闭面板`;
      }
      __name(showShortcut, "showShortcut");
      showShortcut();
      const handle = ctx.$("drawer-handle");
      const refreshHandleTheme = /* @__PURE__ */ __name(() => {
        if (!handle.hidden) handle.dataset.theme = drawerBackgroundTheme(document, window, handle);
      }, "refreshHandleTheme");
      handle.addEventListener("pointerenter", refreshHandleTheme);
      handle.addEventListener("transitionend", refreshHandleTheme);
      const themeObserver = new MutationObserver(refreshHandleTheme);
      for (const element of [document.documentElement, document.body]) themeObserver.observe(element, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-color-mode", "data-dark-theme", "data-light-theme"] });
      themeObserver.observe(handle, { attributes: true, attributeFilter: ["hidden", "data-open"] });
      window.addEventListener("pagehide", () => themeObserver.disconnect(), { once: true });
      const launch = ctx.$("launch");
      let drag = null, suppressLaunchClick = false;
      const launchViewport = /* @__PURE__ */ __name(() => ({
        left: window.visualViewport?.offsetLeft || 0,
        top: window.visualViewport?.offsetTop || 0,
        width: window.visualViewport?.width || window.innerWidth,
        height: window.visualViewport?.height || window.innerHeight
      }), "launchViewport");
      const placeLaunch = /* @__PURE__ */ __name((position) => {
        launch.style.left = `${position.left}px`;
        launch.style.top = `${position.top}px`;
        launch.style.right = "auto";
        launch.style.bottom = "auto";
      }, "placeLaunch");
      function constrainLaunch(reason, requested) {
        if (drag && !requested) return;
        const rect = launch.getBoundingClientRect(), viewport = launchViewport();
        if (!rect.width || !rect.height || !viewport.width || !viewport.height) return;
        const before = requested || rect, position = fitLaunchPosition(before, rect, viewport);
        const corrected = Math.abs(position.left - before.left) > 0.5 || Math.abs(position.top - before.top) > 0.5;
        if (requested || corrected) placeLaunch(position);
        if (corrected) {
          ctx.launchPosition = position;
          try {
            ctx.writeValue("launchPosition", position);
          } catch (_2) {
          }
          ctx.debug("入口位置已自动校正", { reason, previous: { left: before.left, top: before.top }, position, viewport });
        }
      }
      __name(constrainLaunch, "constrainLaunch");
      if (ctx.launchPosition && Number.isFinite(Number(ctx.launchPosition.left)) && Number.isFinite(Number(ctx.launchPosition.top))) {
        constrainLaunch("restore", { left: Number(ctx.launchPosition.left), top: Number(ctx.launchPosition.top) });
      }
      launch.addEventListener("pointerdown", (e) => {
        if (e.button !== void 0 && e.button !== 0) return;
        const rect = launch.getBoundingClientRect();
        launch.setPointerCapture?.(e.pointerId);
        drag = { pointerId: e.pointerId, dx: e.clientX - rect.left, dy: e.clientY - rect.top, x: e.clientX, y: e.clientY, moved: false };
      });
      launch.addEventListener("pointermove", (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 4) drag.moved = true;
        if (!drag.moved) return;
        placeLaunch(fitLaunchPosition({ left: e.clientX - drag.dx, top: e.clientY - drag.dy }, launch.getBoundingClientRect(), launchViewport()));
      });
      launch.addEventListener("pointerup", (e) => {
        if (!drag || e.pointerId !== drag.pointerId) return;
        if (drag.moved) {
          suppressLaunchClick = true;
          try {
            ctx.writeValue("launchPosition", { left: launch.getBoundingClientRect().left, top: launch.getBoundingClientRect().top });
          } catch (_2) {
          }
          setTimeout(() => {
            suppressLaunchClick = false;
          }, 0);
        }
        drag = null;
        constrainLaunch("drag-end");
      });
      launch.addEventListener("pointercancel", () => {
        drag = null;
        constrainLaunch("drag-cancel");
      });
      launch.onclick = () => {
        if (suppressLaunchClick) return;
        if (launch.getAttribute("aria-expanded") === "true") ctx.closePanel();
        else {
          ctx.openPanel();
          ctx.root.querySelector("[role=tab][aria-selected=true]").focus();
        }
      };
      ctx.$("close").onclick = () => {
        ctx.closePanel();
        ctx.$("launch").focus();
      };
      ctx.$("drawer-handle").onclick = () => {
        if (launch.getAttribute("aria-expanded") === "true") ctx.closePanel();
        else ctx.openPanel();
      };
      window.addEventListener("resize", () => {
        ctx.syncPageLayout(ctx.$("launch").getAttribute("aria-expanded") === "true");
        constrainLaunch("window-resize");
      });
      window.visualViewport?.addEventListener("resize", () => constrainLaunch("viewport-resize"));
      window.visualViewport?.addEventListener("scroll", () => constrainLaunch("viewport-scroll"));
      if (typeof ResizeObserver === "function") new ResizeObserver(() => constrainLaunch("button-resize")).observe(launch);
      ctx.$("panel").addEventListener("keydown", (e) => {
        if (e.key !== "Escape" || e.isComposing) return;
        e.stopPropagation();
        if (!ctx.$("attachment-preview").hidden) ctx.closeAttachmentPreview();
        else ctx.$("close").click();
      });
      for (const type of ["keydown", "keypress", "keyup"]) {
        ctx.$("panel").addEventListener(type, (e) => {
          if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || e.target.isContentEditable) e.stopPropagation();
        });
      }
      ctx.$("attachment-preview-close").onclick = ctx.closeAttachmentPreview;
      ctx.$("attachment-preview").onclick = (event) => {
        if (event.target === ctx.$("attachment-preview")) ctx.closeAttachmentPreview();
      };
      const tabs = [...ctx.root.querySelectorAll('[role="tab"]')];
      tabs.forEach((tab, index) => {
        tab.onclick = () => ctx.switchTab(tab.dataset.tab);
        tab.onkeydown = (e) => {
          let next;
          if (e.key === "ArrowRight") next = (index + 1) % tabs.length;
          if (e.key === "ArrowLeft") next = (index + tabs.length - 1) % tabs.length;
          if (e.key === "Home") next = 0;
          if (e.key === "End") next = tabs.length - 1;
          if (next !== void 0) {
            e.preventDefault();
            ctx.switchTab(tabs[next].dataset.tab, true);
          }
        };
      });
      const showStackMode = /* @__PURE__ */ __name(() => {
        ctx.$("umeng-stack-summary").setAttribute("aria-pressed", String(ctx.umengStackMode === "summary"));
        ctx.$("umeng-stack-full").setAttribute("aria-pressed", String(ctx.umengStackMode === "full"));
      }, "showStackMode");
      const showImageMode = /* @__PURE__ */ __name(() => {
        ctx.$("bug-image-compressed").setAttribute("aria-pressed", String(ctx.bugImageMode === "compressed"));
        ctx.$("bug-image-original").setAttribute("aria-pressed", String(ctx.bugImageMode === "original"));
      }, "showImageMode");
      const chooseStackMode = /* @__PURE__ */ __name((mode) => {
        ctx.umengStackMode = mode;
        showStackMode();
        ctx.renderCapturedRecords();
        if (ctx.taskDraft?.sourceKey && ctx.taskDraft.sourceKey === ctx.activeDraft?.sourceKey) {
          ctx.taskDraft = { ...ctx.taskDraft, attachments: structuredClone(ctx.activeDraft.attachments) };
          ctx.renderSelectedAttachments();
        }
        if (ctx.activeDraft?.sourceKey && ctx.attachmentDraftKey === ctx.activeDraft.sourceKey && ctx.selectedAttachments.some((item) => item.generated)) {
          ctx.selectedAttachments = [
            ...ctx.selectedAttachments.filter((item) => !item.generated),
            ...ctx.activeDraft.attachments.filter((item) => !ctx.removedAutoAttachments.has(`${ctx.activeDraft.sourceKey}:${item.name}`)).map((item) => ({ ...item, generated: true, attachmentScope: ctx.activeDraft.sourceKey }))
          ];
          ctx.$("task-attachment-mode").textContent = `友盟堆栈：${mode === "summary" ? "精简版 TXT" : "完整版 TXT"}`;
          ctx.$("task-attachment-mode").hidden = !ctx.activeDraft.attachments.length;
          ctx.renderSelectedAttachments();
        }
      }, "chooseStackMode");
      ctx.$("umeng-stack-summary").onclick = () => chooseStackMode("summary");
      ctx.$("umeng-stack-full").onclick = () => chooseStackMode("full");
      const chooseImageMode = /* @__PURE__ */ __name((mode) => ctx.run(async () => {
        const previous = ctx.bugImageMode;
        ctx.bugImageMode = mode;
        showImageMode();
        const bug = ctx.bugs.get(ctx.$("bug").value);
        if (bug && ctx.taskDraft?.legacyBug?.BugId === bug.BugId) ctx.taskDraft = { ...ctx.taskDraft, captureDefaults: { ...ctx.taskDraft.captureDefaults || capturePreferences(ctx.config), defaultImageMode: mode } };
        if (bug && ctx.attachmentDraftKey === `bugdone:${bug.BugId}` && ctx.selectedAttachments.some((item) => item.generated)) {
          try {
            const generated = await ctx.prepareBugDoneImages(bug, mode, ctx.removedAutoAttachments);
            ctx.selectedAttachments = [...ctx.selectedAttachments.filter((item) => !item.generated), ...generated];
            ctx.$("task-attachment-mode").textContent = `BugDone 截图：${mode === "compressed" ? "压缩版" : "原图"}`;
            ctx.$("task-attachment-mode").hidden = !generated.length;
            ctx.renderSelectedAttachments();
          } catch (error) {
            ctx.bugImageMode = previous;
            showImageMode();
            throw error;
          }
        }
      }), "chooseImageMode");
      ctx.$("bug-image-compressed").onclick = () => {
        void chooseImageMode("compressed");
      };
      ctx.$("bug-image-original").onclick = () => {
        void chooseImageMode("original");
      };
      showImageMode();
      showStackMode();
      ctx.$("next").onclick = () => ctx.run(async () => {
        const previousCaptureDefaults = ctx.taskDraft?.captureDefaults, previousAttachmentKey = ctx.attachmentDraftKey;
        const bug = ctx.siteMode === "bugdone" ? ctx.bugs.get(ctx.$("bug").value) : null;
        const records = ctx.siteMode === "umeng" ? ctx.umengState.records : ctx.capturedRecords;
        const selectedRecord = ctx.siteMode === "bugdone" ? bug?.captureRecord : records.get(ctx.$("capture-record").value);
        const useManual = !selectedRecord || ctx.activeDraft?.siteId === "manual";
        if (useManual) {
          const title = ctx.$(ctx.siteMode === "bugdone" ? "title" : "capture-title").value;
          const description = ctx.$(ctx.siteMode === "bugdone" ? "description" : "capture-description").value;
          const context = manualDraftContext(ctx.siteMode !== "bugdone" ? ctx.activeDraft : null, ctx.activeProfile, location.href);
          ctx.taskDraft = snapshotTaskDraft(buildTypedManualDraft({ title, description, url: context.url, previous: ctx.taskDraft, sourceDraft: ctx.activeDraft }), context.profile);
          ctx.selectedAttachments = ctx.selectedAttachments.filter((item) => !item.generated);
          ctx.attachmentDraftKey = `manual:${ctx.taskDraft.draftId}`;
          ctx.$("task-title").value = title;
          ctx.$("task-description").value = description;
          ctx.$("task-source").textContent = ctx.taskDraft.sourceUrl;
          ctx.$("task-attachment-mode").hidden = true;
          ctx.renderSelectedAttachments();
          ctx.message("已作为手动草稿进入任务创建；仅对本次草稿防重复，不自动修改源站问题状态。");
        } else if (ctx.siteMode === "bugdone") {
          const nextKey = `bugdone:${ctx.$("bug").value}`;
          if (ctx.attachmentDraftKey !== nextKey && ctx.config.autoCaptureAttachments && ctx.bugImageMode === "compressed" && bug.attachments?.some((item) => item.image)) ctx.message("正在生成压缩截图，请稍候…");
          const generated = ctx.attachmentDraftKey !== nextKey && ctx.config.autoCaptureAttachments ? await ctx.prepareBugDoneImages(bug, ctx.bugImageMode, ctx.removedAutoAttachments) : [];
          if (!bug.captureRecord) throw Error("缺少有效来源身份，请重新打开 BugDone 详情");
          ctx.taskDraft = snapshotTaskDraft({ ...buildCapturedDraft(bug.captureRecord, ctx.activeProfile || BUGDONE_PROFILE, ctx.readValue("language", "en")), detail: bug.detail }, ctx.activeProfile || BUGDONE_PROFILE, bug);
          ctx.selectedAttachments = nextDraftAttachments(ctx.selectedAttachments, generated, { previousKey: ctx.attachmentDraftKey, key: nextKey, include: ctx.config.autoCaptureAttachments });
          ctx.attachmentDraftKey = nextKey;
          ctx.$("task-title").value = ctx.$("title").value;
          ctx.$("task-description").value = ctx.$("description").value;
          ctx.$("task-source").textContent = bug.sourceUrl || location.href;
          ctx.$("task-attachment-mode").textContent = `BugDone 截图：${ctx.bugImageMode === "compressed" ? "压缩版" : "原图"}`;
          ctx.$("task-attachment-mode").hidden = !ctx.selectedAttachments.some((item) => item.generated);
          ctx.renderSelectedAttachments();
        } else {
          if (!ctx.activeDraft) {
            ctx.message("请先捕获一条记录或选取网页文字。", "warning");
            return;
          }
          if (ctx.siteMode === "umeng") {
            const record = ctx.umengState.records.get(ctx.$("capture-record").value);
            const coverage = record?.logDetailCoverage;
            if (coverage && coverage.total > coverage.captured)
              ctx.message(`友盟已加载 ${coverage.captured}/${coverage.total} 条日志详情；未打开的明细不会包含在任务中。`, "warning");
          }
          ctx.taskDraft = snapshotTaskDraft(ctx.activeDraft, ctx.activeDraft.siteId === "manual" ? null : ctx.activeProfile);
          const nextKey = ctx.activeDraft.sourceKey || `manual:${ctx.activeDraft.draftId}`;
          const previousKey = ctx.attachmentDraftKey;
          ctx.attachmentDraftKey = nextKey;
          ctx.$("task-title").value = ctx.$("capture-title").value;
          ctx.$("task-description").value = ctx.$("capture-description").value;
          ctx.$("task-source").textContent = ctx.activeDraft.sourceUrl || location.href;
          ctx.selectedAttachments = nextDraftAttachments(ctx.selectedAttachments, (ctx.activeDraft.attachments || []).filter((item) => !ctx.removedAutoAttachments.has(`${ctx.activeDraft.sourceKey}:${item.name}`)).map((item) => ({ ...item, original: ctx.config.defaultImageMode === "original", generated: true, attachmentScope: ctx.activeDraft.sourceKey })), { previousKey, key: nextKey, include: ctx.config.autoCaptureAttachments });
          ctx.$("task-attachment-mode").textContent = ctx.siteMode === "umeng" ? `友盟堆栈：${ctx.umengStackMode === "summary" ? "精简版 TXT" : "完整版 TXT"}` : "";
          ctx.$("task-attachment-mode").hidden = ctx.siteMode !== "umeng" || !ctx.selectedAttachments.some((item) => item.generated || item.fromCapture);
          ctx.renderSelectedAttachments();
        }
        ctx.taskDraft.captureDefaults = previousAttachmentKey === ctx.attachmentDraftKey && previousCaptureDefaults || { ...capturePreferences(ctx.config), defaultImageMode: ctx.siteMode === "bugdone" ? ctx.bugImageMode : ctx.config.defaultImageMode, defaultLogMode: ctx.siteMode === "umeng" ? ctx.umengStackMode : ctx.config.defaultLogMode };
        ctx.$("source-attachments").open = ctx.taskDraft.captureDefaults.autoCaptureAttachments === false;
        ctx.renderSelectedAttachments();
        ctx.applyTaskDefaultLabel(ctx.taskDraft?.profile || null);
        ctx.switchTab("multica", true);
      });
      ctx.$("new-blank-task").onclick = () => {
        ctx.activeDraft = {
          siteId: "manual",
          scopeId: location.origin,
          recordId: "",
          sourceKey: "",
          draftId: crypto.randomUUID(),
          sourceUrl: location.href,
          title: "",
          description: "",
          attachments: []
        };
        ctx.taskDraft = snapshotTaskDraft(ctx.activeDraft);
        ctx.selectedAttachments = [];
        ctx.attachmentDraftKey = `manual:${ctx.activeDraft.draftId}`;
        ctx.renderSelectedAttachments();
        ctx.$("task-attachment-mode").hidden = true;
        ctx.$("task-title").value = "";
        ctx.$("task-description").value = `${ctx.readValue("language", "en") === "zh" ? "来源：" : "Source: "}${location.href}

`;
        ctx.$("task-source").textContent = location.href;
        ctx.applyTaskDefaultLabel(null);
        ctx.$("task-title").focus();
        ctx.message("已新建空白任务；没有稳定来源 ID，仅对本次草稿防重复。");
      };
      ctx.$("task-more").onclick = () => {
        ctx.$("task-extras").open = !ctx.$("task-extras").open;
      };
      let capturingShortcut = false;
      ctx.$("edit-shortcut").onclick = () => {
        capturingShortcut = true;
        ctx.$("shortcut").value = "请按快捷键…";
        ctx.$("shortcut").focus();
      };
      ctx.$("shortcut").onblur = () => {
        if (capturingShortcut) {
          capturingShortcut = false;
          showShortcut();
        }
      };
      ctx.$("reset-shortcut").onclick = () => {
        capturingShortcut = false;
        ctx.config.shortcut = DEFAULT_SHORTCUT;
        ctx.config.shortcutCustomized = false;
        showShortcut();
        ctx.persistConfig({ ...ctx.config });
        ctx.message("快捷键已恢复默认。", "success");
      };
      window.addEventListener("keydown", (event) => {
        if (event.repeat || event.isComposing) return;
        if (capturingShortcut) {
          event.preventDefault();
          event.stopImmediatePropagation();
          if (event.key === "Escape") {
            capturingShortcut = false;
            showShortcut();
            return;
          }
          const shortcut = shortcutFromEvent(event);
          if (!shortcut) return;
          ctx.config.shortcut = shortcut;
          ctx.config.shortcutCustomized = true;
          capturingShortcut = false;
          showShortcut();
          ctx.persistConfig({ ...ctx.config });
          ctx.message(`快捷键已保存：${ctx.$("shortcut").value}`, "success");
          return;
        }
        if (!shortcutMatches(event, ctx.config.shortcut)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (ctx.$("launch").getAttribute("aria-expanded") === "true") ctx.closePanel();
        else {
          ctx.openPanel();
          ctx.switchTab("multica", true);
        }
      }, true);
      ctx.$("task-attachments").onclick = () => ctx.$("attachment-picker").click();
      ctx.$("attachment-picker").onchange = (event) => {
        const files2 = [...event.target.files || []];
        if (files2.some((file) => !file.size || file.size > 20 * 1024 * 1024)) {
          ctx.message("每个附件须为 1 字节至 20 MiB。", "warning");
          event.target.value = "";
          return;
        }
        ctx.selectedAttachments.push(...files2.map((file) => ({ name: file.name, file })));
        event.target.value = "";
        ctx.renderSelectedAttachments();
      };
      ctx.$("capture-selection").onclick = () => ctx.run(ctx.captureSelection);
      ctx.$("reset-page-capture").onclick = () => ctx.run(() => {
        if (!ctx.activeProfile?.captureMode || ctx.activeProfile.captureMode === "api") return;
        ctx.activeDraft = null;
        ctx.pagePreviewContext = "";
        ctx.$("capture-title").dataset.generated = "true";
        ctx.$("capture-description").dataset.generated = "true";
        ctx.renderPageCapturePreview();
        ctx.message("已按当前页面重新生成草稿。");
      });
      ctx.$("capture-record").onchange = () => {
        ctx.captureRecordChoice = { url: location.href, key: ctx.$("capture-record").value };
        ctx.activeDraft = null;
        ctx.renderCapturedRecords();
      };
      const keepManualCapture = /* @__PURE__ */ __name(() => {
        if (!ctx.$("capture-record").value) ctx.captureRecordChoice = { url: location.href, key: "" };
      }, "keepManualCapture");
      ctx.$("capture-title").addEventListener("input", () => {
        ctx.$("capture-title").dataset.generated = "false";
        keepManualCapture();
      });
      ctx.$("capture-description").addEventListener("input", () => {
        ctx.$("capture-description").dataset.generated = "false";
        keepManualCapture();
      });
      ctx.$("agent-task").onchange = () => {
        ctx.$("submit").disabled = !ctx.$("agent-task").checked;
        if (!ctx.$("agent-task").checked) ctx.message("当前桥接只支持智能体任务。");
      };
      ctx.$("open-multica").onclick = () => {
        let opened = false;
        const openWebsite = /* @__PURE__ */ __name(() => {
          const tab = window.open("about:blank", "_blank");
          if (!tab) {
            window.location.assign("https://multica.ai");
            return;
          }
          tab.opener = null;
          tab.location.replace("https://multica.ai");
        }, "openWebsite");
        const onNativeOpen = /* @__PURE__ */ __name(() => {
          opened = true;
          clearTimeout(fallbackTimer);
        }, "onNativeOpen");
        window.addEventListener("fastlane:multica-opened", onNativeOpen, { once: true });
        const fallbackTimer = setTimeout(() => {
          window.removeEventListener("fastlane:multica-opened", onNativeOpen);
          if (opened || document.hidden || !document.hasFocus()) return;
          openWebsite();
        }, 1800);
        try {
          window.location.href = "multica://open";
        } catch {
          clearTimeout(fallbackTimer);
          window.removeEventListener("fastlane:multica-opened", onNativeOpen);
          openWebsite();
        }
      };
      const manuallyConnect = /* @__PURE__ */ __name(() => ctx.run(async () => {
        clearTimeout(tokenSaveTimer);
        ctx.persistConnectionSettings();
        await ctx.connect();
      }), "manuallyConnect");
      ctx.$("refresh-connection").onclick = manuallyConnect;
      ctx.$("connect").onclick = manuallyConnect;
      ctx.$("add-api").onclick = () => ctx.run(async () => {
        const c = validateConnection({ api: ctx.$("custom-api").value.trim(), token: "address-only" });
        const saved = ctx.configuredServers().filter((api2) => api2 !== "https://api.multica.ai");
        if (!saved.includes(c.api)) saved.push(c.api);
        ctx.writeValue("servers", saved);
        ctx.renderServers();
        ctx.$("api").value = c.api;
        ctx.$("custom-api").value = "";
        ctx.$("custom-server-panel").hidden = true;
        ctx.$("api").dispatchEvent(new Event("change"));
        ctx.message("自建服务已添加并保存，请手动连接。", "success");
      });
      ctx.switchTab(ctx.initialPanelIntent.tab || "bug");
      if (ctx.initialPanelIntent.open) ctx.openPanel();
      ctx.$("bug").onchange = () => {
        ctx.currentId = ctx.$("bug").value;
        ctx.$("bug").dataset.manual = String(!ctx.currentId);
        if (ctx.currentId) ctx.preview();
        else {
          ctx.$("bug-state").textContent = "手动填写";
          ctx.$("share-url").value = "";
          ctx.$("warning").textContent = "可直接填写标题和描述；下一步按手动草稿处理。";
          ctx.renderCaptureAttachments();
        }
      };
      ctx.$("restore").onclick = () => ctx.preview(true);
      const keepManualBug = /* @__PURE__ */ __name(() => {
        if (!ctx.$("bug").value) {
          ctx.$("bug").dataset.manual = "true";
          ctx.currentId = "";
        }
      }, "keepManualBug");
      ctx.$("title").addEventListener("input", () => {
        ctx.$("title").dataset.generated = "false";
        keepManualBug();
      });
      ctx.$("description").addEventListener("input", () => {
        ctx.$("description").dataset.generated = "false";
        keepManualBug();
      });
      const syncAgent = bindAgentPicker(ctx.$("agent"));
      bindAgentPicker(ctx.$("default-agent"));
      ctx.$("agent").addEventListener("change", () => {
        ctx.config.agent = ctx.$("agent").value;
        try {
          ctx.writeValue("config", { ...ctx.config, agent: ctx.config.agent });
        } catch (e) {
          ctx.debug("智能体选择保存失败", { errorType: e.name }, "warn");
        }
      });
      ctx.renderAgentChoices(ctx.config, catalog.agents || ctx.readValue(agentCacheKey(ctx.config), []));
      ctx.$("default-agent").addEventListener("change", () => {
        const previous = ctx.config.defaultAgent;
        ctx.config.defaultAgent = ctx.$("default-agent").value;
        ctx.config.defaultAgentCustomized = true;
        if (!ctx.$("agent").value || ctx.$("agent").value === previous) ctx.$("agent").value = ctx.config.defaultAgent;
        syncAgent();
        ctx.config.agent = ctx.$("agent").value;
        try {
          ctx.persistConfig({ ...ctx.config });
          ctx.message("默认处理智能体已保存。", "success");
        } catch (e) {
          ctx.message("默认处理智能体保存失败。", "error");
        }
      });
      ctx.$("api").addEventListener("change", () => {
        const api2 = ctx.$("api").value;
        ctx.setConnectionPhase("idle");
        if (api2 === "__add__") {
          ctx.$("custom-server-panel").hidden = false;
          ctx.$("custom-api").focus();
          return;
        }
        ctx.$("custom-server-panel").hidden = true;
        ctx.fillSelect("workspace", ctx.readValue(`workspaces:${api2}`, []), "", "请先连接", true);
        for (const id2 of ["default-project", "task-project", "default-label", "task-label"]) ctx.fillSelect(id2, [], "", "请先连接");
        ctx.renderAgentChoices({ agent: "", defaultAgent: "" }, []);
        try {
          ctx.persistConnectionSettings();
        } catch (error) {
          ctx.message(error.message, "error");
        }
      });
      let tokenSaveTimer;
      const saveToken = /* @__PURE__ */ __name(() => {
        clearTimeout(tokenSaveTimer);
        tokenSaveTimer = null;
        try {
          ctx.persistConnectionSettings();
        } catch (error) {
          ctx.message(error.message, "error");
        }
      }, "saveToken");
      ctx.$("token").addEventListener("input", () => {
        ctx.setConnectionPhase("idle");
        ctx.$("settings-save-state").textContent = "正在保存…";
        clearTimeout(tokenSaveTimer);
        tokenSaveTimer = setTimeout(saveToken, 300);
      });
      ctx.$("token").addEventListener("change", saveToken);
      window.addEventListener("pagehide", () => {
        if (tokenSaveTimer) saveToken();
      });
      ctx.$("workspace").addEventListener("change", () => ctx.run(async () => {
        const workspace = ctx.$("workspace").value;
        ctx.config = { ...ctx.config, api: ctx.$("api").value, token: ctx.$("token").value, workspace, workspaceAlias: workspace ? ctx.$("workspace").selectedOptions[0]?.textContent || "" : "", project: "", projectAlias: "", defaultAgent: "", agent: "", label: "", projectCustomized: false, defaultAgentCustomized: false };
        ctx.persistConfig(ctx.config);
        for (const id2 of ["default-project", "task-project", "default-label", "task-label"]) ctx.fillSelect(id2, [], "", "请先选择工作区");
        ctx.renderAgentChoices({ agent: "", defaultAgent: "" }, []);
        if (!workspace) {
          ctx.message("默认工作区已清空并保存。", "success");
          return;
        }
        const catalog2 = ctx.readValue(`catalog:${ctx.config.api}:${workspace}`, null);
        const workspaces = ctx.readValue(`workspaces:${ctx.config.api}`, null);
        if (needsCatalogRefresh(ctx.config, ctx.readValue(`connection-tag:${ctx.config.api}`, ""), workspaces, catalog2))
          await ctx.loadWorkspaceData(validateConfig(ctx.config));
        else ctx.applyCatalog(ctx.config, catalog2);
        ctx.config = {
          ...ctx.config,
          project: ctx.$("default-project").value,
          defaultAgent: ctx.$("default-agent").value,
          agent: ctx.$("agent").value,
          label: ctx.$("default-label").value
        };
        ctx.persistConfig(ctx.config);
        void ctx.syncAgentAvatars();
        ctx.message("已切换工作区，相关选项已更新。", "success");
      }));
      for (const id2 of ["default-project", "default-label"]) ctx.$(id2).addEventListener("change", () => {
        const taskId = id2 === "default-project" ? "task-project" : "task-label";
        if (id2 === "default-project") {
          ctx.config.project = ctx.$(id2).value;
          ctx.config.projectCustomized = true;
          ctx.$(taskId).value = ctx.$(id2).value;
          try {
            ctx.persistConfig({ ...ctx.config });
            ctx.message("默认项目已保存。", "success");
          } catch {
            ctx.message("默认项目保存失败。", "error");
          }
        } else if (ctx.$("task-label").dataset.userEdited !== "true") ctx.applyTaskDefaultLabel(ctx.taskDraft ? ctx.taskDraft.profile : ctx.activeProfile);
        if (id2 === "default-label") {
          ctx.config.label = ctx.$(id2).value;
          try {
            ctx.persistConfig({ ...ctx.config });
            ctx.message("默认标签已保存。", "success");
          } catch (error) {
            ctx.message("默认标签保存失败。", "error");
          }
        }
      });
      ctx.$("hide-native-ai").addEventListener("change", () => {
        ctx.config.hideNativeAI = ctx.$("hide-native-ai").checked;
        ctx.setNativeAIVisibility(ctx.config.hideNativeAI);
        try {
          ctx.persistConfig({ ...ctx.config });
          ctx.message(ctx.config.hideNativeAI ? "已隐藏 BugDone 原有 AI 按钮。" : "已显示 BugDone 原有 AI 按钮。", "success");
        } catch (e) {
          ctx.message("AI 按钮显示设置保存失败。", "error");
        }
      });
      ctx.$("show-drawer-handle").addEventListener("change", () => {
        const previous = ctx.config.showDrawerHandle !== false;
        ctx.config.showDrawerHandle = ctx.$("show-drawer-handle").checked;
        try {
          ctx.persistConfig({ ...ctx.config });
          ctx.syncPageLayout(ctx.$("launch").getAttribute("aria-expanded") === "true");
          ctx.message(ctx.config.showDrawerHandle ? "已启用抽屉把手，仅侧边栏模式生效。" : "已隐藏抽屉把手。", "success");
        } catch (error) {
          ctx.config.showDrawerHandle = previous;
          ctx.$("show-drawer-handle").checked = previous;
          ctx.message("抽屉把手设置保存失败，请重试。", "error");
        }
      });
      for (const [id2, mode] of [["mode-sidebar", "sidebar"], ["mode-floating", "floating"]]) ctx.$(id2).onclick = () => {
        ctx.applyPanelMode(mode);
        try {
          ctx.persistConfig({ ...ctx.config });
          ctx.message(`已切换为${mode === "sidebar" ? "侧边栏" : "浮窗"}模式。`, "success");
        } catch (e) {
          ctx.message("主面板显示样式保存失败。", "error");
        }
      };
      ctx.$("reset-preferences").onclick = () => ctx.$("reset-preferences-dialog").showModal();
      ctx.$("cancel-reset-preferences").onclick = () => ctx.$("reset-preferences-dialog").close();
      ctx.$("confirm-reset-preferences").onclick = () => {
        ctx.$("reset-preferences-dialog").close();
        void ctx.run(() => {
          clearTimeout(tokenSaveTimer);
          ctx.persistConnectionSettings();
          const verified = ctx.readValue(`connection-tag:${ctx.config.api}`, "") === connectionCacheTag(ctx.config.api, ctx.config.token);
          const workspaces = verified ? ctx.readValue(`workspaces:${ctx.config.api}`, []) || [] : [];
          const first = workspaces.find((item) => item?.id && item.is_archived !== true);
          const cached = first ? ctx.readValue(`catalog:${ctx.config.api}:${first.id}`, {}) || {} : {};
          const catalog2 = { projects: cached.projects || [], agents: cached.agents || [], labels: cached.labels || [] };
          const next = restorePreferenceDefaults(ctx.config, workspaces, catalog2);
          ctx.persistConfig(next);
          ctx.config = next;
          ctx.fillSelect("workspace", workspaces, ctx.config.workspace, "请先连接");
          ctx.applyCatalog(ctx.config, catalog2);
          ctx.$("hide-native-ai").checked = ctx.config.hideNativeAI;
          ctx.$("show-drawer-handle").checked = ctx.config.showDrawerHandle !== false;
          ctx.$("entry-visibility").value = ctx.config.entryVisibility;
          capturingShortcut = false;
          showShortcut();
          ctx.applyPanelMode(ctx.config.displayMode);
          ctx.setNativeAIVisibility(ctx.config.hideNativeAI);
          ctx.syncEntryVisibility();
          renderCaptureSettings();
          ctx.refreshCaptureRuntime(true);
          ctx.launchPosition = null;
          ctx.writeValue("launchPosition", null);
          for (const property of ["left", "top", "right", "bottom"]) launch.style.removeProperty(property);
          constrainLaunch("reset-preferences");
          if (!ctx.config.workspace) ctx.setConnectionPhase("idle");
          ctx.message("偏好已恢复默认；连接配置和用户数据已保留。", "success");
        });
      };
      ctx.$("submit").onclick = () => ctx.run(ctx.submit);
      ctx.$("import").onclick = () => ctx.run(async () => {
        const text2 = ctx.$("json").value;
        if (!parseResponse(text2).length) throw Error("未找到有效的 BugDone Bug 数据");
        ctx.collect(text2);
        ctx.$("json").value = "";
        ctx.switchTab("bug", true);
        ctx.message("响应已导入，请选择 Bug 核对预览。");
      });
      ctx.syncCaptureUI();
      ctx.renderProcessing();
      if (ctx.captureHookFailed) ctx.message("当前环境未能安装自动捕获。可在“Bug 详情”中使用“手动导入 BugDone 响应”继续操作。");
      if (!ctx.hasGMStorage) ctx.message("当前使用网页本地存储保存配置和处理列表。");
      if (ctx.storageFailed) ctx.message("浏览器存储不可用，请允许当前网站保存数据后刷新。");
      ctx.debug("界面挂载完成", { buttonConnected: host.isConnected, capturedBugs: ctx.bugs.size });
      requestAnimationFrame(() => {
        if (launch.hidden) {
          ctx.debug("入口按显示范围隐藏", { mode: ctx.config.entryVisibility });
          return;
        }
        constrainLaunch("initial-layout");
        const rect = launch.getBoundingClientRect(), style = getComputedStyle(launch);
        const inViewport = rect.right > 0 && rect.bottom > 0 && rect.left < innerWidth && rect.top < innerHeight;
        const visible = launch.isConnected && rect.width > 0 && rect.height > 0 && inViewport && style.display !== "none" && style.visibility === "visible" && Number(style.opacity) > 0;
        const x2 = (Math.max(0, rect.left) + Math.min(innerWidth, rect.right)) / 2;
        const y2 = (Math.max(0, rect.top) + Math.min(innerHeight, rect.bottom)) / 2;
        const topElement = visible ? document.elementFromPoint(x2, y2) : null;
        const covered = visible && topElement !== host && topElement !== launch;
        ctx.debug(visible && !covered ? "入口已显示" : "入口未显示或被遮挡", {
          buttonConnected: launch.isConnected,
          visible,
          inViewport,
          covered,
          position: { left: Math.round(rect.left), top: Math.round(rect.top), width: Math.round(rect.width), height: Math.round(rect.height) },
          viewport: { width: innerWidth, height: innerHeight },
          zIndex: style.zIndex,
          connectionState: ctx.connectionPhase
        }, visible && !covered ? "info" : "warn");
      });
      if (ctx.config.token && ctx.config.api && entryShouldShow(ctx.config.entryVisibility, ctx.activeProfile)) void ctx.run(ctx.connectIfNeeded);
    }, "mount");
  }
  __name(createMount, "createMount");

  // src/ui/menus.js
  function createLocalizedMenus({ register, unregister, open, initialLanguage = "en" }) {
    let ids = [], current = "";
    const setLanguage = /* @__PURE__ */ __name((next) => {
      const language = normalizeLanguage(next);
      if (language === current || ids.length && typeof unregister !== "function") return;
      for (const id2 of ids) unregister(id2);
      ids = [];
      current = language;
      if (typeof register !== "function") return;
      ids.push(register(language === "zh" ? "打开 Issues处理工作台" : "Open Issues workspace", () => open()));
      ids.push(register(language === "zh" ? "设置入口显示范围" : "Set launcher visibility", () => open("settings")));
    }, "setLanguage");
    setLanguage(initialLanguage);
    return { setLanguage };
  }
  __name(createLocalizedMenus, "createLocalizedMenus");

  // src/platform/storage.js
  function createStorage({ debug = /* @__PURE__ */ __name(() => {
  }, "debug"), window: window2 = globalThis.window, GM_getValue: GM_getValue2 = globalThis.GM_getValue, GM_setValue: GM_setValue2 = globalThis.GM_setValue } = {}) {
    const hasGMStorage = typeof GM_getValue2 === "function" && typeof GM_setValue2 === "function";
    const hasNativeStorage = typeof window2.FastlaneNativeStorage?.getValue === "function" && typeof window2.FastlaneNativeStorage?.setValue === "function";
    const nativeStorageNamespace = "local.site.multica";
    const storagePrefix = "bugdone-multica:";
    let storageMode = "网页本地存储";
    let storageFailed = false;
    const memoryStore = /* @__PURE__ */ new Map();
    function readValue(key, fallback) {
      const storageKey = storagePrefix + key;
      if (hasGMStorage) {
        try {
          const value = GM_getValue2(storageKey, void 0);
          if (value !== void 0) {
            storageMode = "油猴脚本存储";
            return value;
          }
        } catch (e) {
          debug("油猴存储读取失败，尝试网页存储", { errorType: e.name }, "warn");
        }
      }
      if (hasNativeStorage) {
        for (const namespace of [nativeStorageNamespace, "local.bugdone.multica"]) {
          try {
            const value = window2.FastlaneNativeStorage.getValue(namespace, storageKey, void 0);
            if (value !== void 0) {
              if (namespace !== nativeStorageNamespace) {
                try {
                  window2.FastlaneNativeStorage.setValue(nativeStorageNamespace, storageKey, value);
                } catch (e) {
                  debug("旧原生存储迁移未完成", { errorType: e.name }, "warn");
                }
              }
              storageMode = "Fastlane 原生脚本存储";
              return value;
            }
          } catch (e) {
            debug("原生脚本存储读取失败，尝试回退", { errorType: e.name }, "warn");
          }
        }
      }
      try {
        const raw = window2.localStorage.getItem(storageKey);
        if (raw !== null) {
          const value = JSON.parse(raw);
          if (hasGMStorage) try {
            GM_setValue2(storageKey, value);
            storageMode = "油猴脚本存储";
          } catch (_2) {
          }
          else if (hasNativeStorage) try {
            window2.FastlaneNativeStorage.setValue(nativeStorageNamespace, storageKey, value);
            storageMode = "Fastlane 原生脚本存储";
          } catch (_2) {
          }
          return value;
        }
      } catch (e) {
        debug("localStorage 不可用，尝试 sessionStorage", { errorType: e.name }, "warn");
      }
      try {
        const raw = window2.sessionStorage.getItem(storageKey);
        if (raw !== null) {
          storageMode = "网页会话存储";
          return JSON.parse(raw);
        }
      } catch (e) {
        debug("sessionStorage 不可用，使用内存缓存", { errorType: e.name }, "warn");
      }
      return memoryStore.has(key) ? memoryStore.get(key) : fallback;
    }
    __name(readValue, "readValue");
    function writeValue(key, value) {
      const storageKey = storagePrefix + key;
      const serialized = JSON.stringify(value);
      if (hasGMStorage) {
        try {
          GM_setValue2(storageKey, value);
          storageMode = "油猴脚本存储";
          return;
        } catch (e) {
          debug("油猴存储写入失败，尝试网页存储", { errorType: e.name }, "warn");
        }
      }
      if (hasNativeStorage) {
        try {
          window2.FastlaneNativeStorage.setValue(nativeStorageNamespace, storageKey, value);
          storageMode = "Fastlane 原生脚本存储";
          return;
        } catch (e) {
          debug("原生脚本存储写入失败，尝试网页存储", { errorType: e.name }, "warn");
        }
      }
      try {
        window2.localStorage.setItem(storageKey, serialized);
        storageMode = "网页本地存储";
        return;
      } catch (e) {
        debug("localStorage 写入失败，尝试 sessionStorage", { errorType: e.name }, "warn");
      }
      try {
        window2.sessionStorage.setItem(storageKey, serialized);
        storageMode = "网页会话存储";
        return;
      } catch (e) {
        debug("sessionStorage 写入失败，使用内存缓存", { errorType: e.name }, "warn");
      }
      memoryStore.set(key, value);
      storageMode = "页面内存缓存";
    }
    __name(writeValue, "writeValue");
    return { readValue, writeValue, hasGMStorage, hasNativeStorage, get mode() {
      return storageMode;
    }, get failed() {
      return storageFailed;
    } };
  }
  __name(createStorage, "createStorage");

  // src/multica/network.js
  function createNetwork({ debug = /* @__PURE__ */ __name(() => {
  }, "debug"), setConnectionPhase = /* @__PURE__ */ __name(() => {
  }, "setConnectionPhase"), window: window2 = globalThis.window, fetch: fetch2 = globalThis.fetch, AbortController: AbortController2 = globalThis.AbortController, location: location2 = globalThis.location, GM_xmlhttpRequest: GM_xmlhttpRequest2 = globalThis.GM_xmlhttpRequest } = {}) {
    async function bugDoneForm(params) {
      const controller = new AbortController2();
      const timer = setTimeout(() => controller.abort(), 12e3);
      try {
        const response = await fetch2("/Service/Bugdone/BugAPI.ashx", {
          method: "POST",
          credentials: "same-origin",
          redirect: "error",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
          body: new URLSearchParams(params).toString(),
          signal: controller.signal
        });
        if (!response.ok) throw Error(`HTTP ${response.status}`);
        try {
          return await response.json();
        } catch {
          throw Error("响应不是有效 JSON，请检查 BugDone 登录状态");
        }
      } catch (error) {
        if (error.name === "AbortError") throw Error("BugDone 请求超时，状态可能已改变，请刷新确认");
        throw error;
      } finally {
        clearTimeout(timer);
      }
    }
    __name(bugDoneForm, "bugDoneForm");
    function request(c) {
      return (method, path, body) => new Promise((resolve, reject) => {
        let done = false, handle;
        const tag = connectionCacheTag(c.api, c.token);
        const finish = /* @__PURE__ */ __name((fn, x2) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          if (fn === reject || x2?.status === 401) setConnectionPhase("error", tag);
          fn(x2);
        }, "finish");
        const timer = setTimeout(() => {
          finish(reject, Error("请求超时；提交结果可能未知，请勿盲目重复创建"));
          handle?.abort();
        }, 3e4);
        const headers = { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" };
        if (c.workspace) headers["X-Workspace-ID"] = c.workspace;
        try {
          if (typeof GM_xmlhttpRequest2 === "function") {
            handle = GM_xmlhttpRequest2({
              method,
              url: c.api + path,
              anonymous: true,
              redirect: "error",
              headers,
              data: body ? JSON.stringify(body) : void 0,
              onload: /* @__PURE__ */ __name((r) => {
                let data;
                try {
                  data = JSON.parse(r.responseText);
                } catch {
                  data = null;
                }
                if (r.finalUrl && new URL(r.finalUrl).origin !== c.api) return finish(reject, Error("API 发生跨域跳转，已停止"));
                finish(resolve, { status: r.status, data });
              }, "onload"),
              onerror: /* @__PURE__ */ __name(() => finish(reject, Error("网络失败：检查 API 地址、油猴 @connect 权限和浏览器网络设置")), "onerror"),
              onabort: /* @__PURE__ */ __name(() => finish(reject, Error("请求已中止")), "onabort")
            });
          } else if (typeof window2.FastlaneNativeNetwork?.request === "function") {
            const options2 = { method, url: c.api + path, headers, timeoutMs: 3e4, responseType: "text" };
            if (body) options2.body = JSON.stringify(body);
            window2.FastlaneNativeNetwork.request(options2).then((response) => {
              if (response.url && new URL(response.url).origin !== c.api) throw Error("API 发生跨域跳转，已停止");
              let data;
              try {
                data = JSON.parse(response.body);
              } catch {
                data = null;
              }
              finish(resolve, { status: response.status, data });
            }).catch((error) => finish(reject, Error(`原生网络桥请求失败：${error.message || String(error)}`)));
            debug("Multica API 使用 Fastlane 原生网络桥");
          } else if (typeof fetch2 === "function" && typeof AbortController2 === "function") {
            const controller = new AbortController2();
            handle = { abort: /* @__PURE__ */ __name(() => controller.abort(), "abort") };
            fetch2(c.api + path, { method, headers, body: body ? JSON.stringify(body) : void 0, redirect: "error", signal: controller.signal }).then((response) => {
              if (response.url && new URL(response.url).origin !== c.api) throw Error("API 发生跨域跳转，已停止");
              return response.text().then((text2) => {
                let data;
                try {
                  data = JSON.parse(text2);
                } catch {
                  data = null;
                }
                return { status: response.status, data };
              });
            }).then((result) => finish(resolve, result)).catch((error) => {
              if (error.name === "AbortError") return finish(reject, Error("请求已中止"));
              const detail = error.message === "Load failed" || error.message === "Failed to fetch" ? `WebView 跨域请求被拒绝（通常是 API CORS、TLS 证书或网络策略）。请更新带原生网络桥的 Mac App，或让 API 允许来源 ${location2.origin} 及 Authorization、X-Workspace-ID、Content-Type 请求头。` : error.message || "请检查 API 地址和网络连接";
              finish(reject, Error(`WebView API 请求失败：${detail}`));
            });
            debug("Multica API 使用 WebView fetch 兼容通道");
          } else throw Error("当前 WebView 没有 GM_xmlhttpRequest、FastlaneNativeNetwork 或 fetch/AbortController，无法访问 Multica API");
        } catch (e) {
          finish(reject, e);
        }
      });
    }
    __name(request, "request");
    function gmCall(options2) {
      return new Promise((resolve, reject) => {
        GM_xmlhttpRequest2({
          ...options2,
          anonymous: true,
          redirect: "error",
          timeout: 6e4,
          onload: resolve,
          onerror: /* @__PURE__ */ __name(() => reject(Error("网络请求失败")), "onerror"),
          ontimeout: /* @__PURE__ */ __name(() => reject(Error("网络请求超时")), "ontimeout"),
          onabort: /* @__PURE__ */ __name(() => reject(Error("网络请求已中止")), "onabort")
        });
      });
    }
    __name(gmCall, "gmCall");
    return { bugDoneForm, request, gmCall };
  }
  __name(createNetwork, "createNetwork");

  // src/attachments/service.js
  function createAttachments({ message = /* @__PURE__ */ __name(() => {
  }, "message"), gmCall, window: window2 = globalThis.window, document: document2 = globalThis.document, fetch: fetch2 = globalThis.fetch, GM_xmlhttpRequest: GM_xmlhttpRequest2 = globalThis.GM_xmlhttpRequest } = {}) {
    async function loadBugDoneImageBlob(attachment) {
      const source = new URL(attachment.url);
      if (source.protocol !== "https:" || !(attachment.allowedOrigins || ["https://img.bugdone.cn"]).includes(source.origin) || source.username || source.password || source.hash)
        throw Error("BugDone 图片地址不属于允许的 HTTPS 图片域");
      let blob;
      if (typeof window2.FastlaneNativeNetwork?.request === "function") {
        try {
          const response = await window2.FastlaneNativeNetwork.request({
            method: "GET",
            url: source.href,
            responseType: "base64",
            timeoutMs: 6e4
          });
          if (response.status !== 200 || typeof response.bodyBase64 !== "string") throw Error(`HTTP ${response.status}`);
          const binary = atob(response.bodyBase64);
          const bytes = new Uint8Array(binary.length);
          for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
          const type = Object.entries(response.headers || {}).find(([key]) => key.toLowerCase() === "content-type")?.[1] || "image/png";
          blob = new Blob([bytes], { type });
        } catch (nativeError) {
          try {
            const response = await fetch2(source.href, { credentials: "omit", mode: "cors" });
            if (!response.ok) throw Error(`HTTP ${response.status}`);
            blob = await response.blob();
          } catch (_2) {
            throw Error(`无法读取压缩所需的图片数据（${nativeError.message}）；请切换原图`);
          }
        }
      } else if (typeof GM_xmlhttpRequest2 === "function") {
        const response = await gmCall({ method: "GET", url: source.href, responseType: "blob" });
        if (response.status !== 200 || !(response.response instanceof Blob)) throw Error(`读取图片失败（HTTP ${response.status}）`);
        blob = response.response;
      } else {
        const response = await fetch2(source.href, { credentials: "omit", mode: "cors" });
        if (!response.ok) throw Error(`读取图片失败（HTTP ${response.status}）`);
        blob = await response.blob();
      }
      if (!blob.size || blob.size > 20 * 1024 * 1024 || !blob.type.toLowerCase().startsWith("image/"))
        throw Error("来源不是有效图片或超过 20 MiB");
      return blob;
    }
    __name(loadBugDoneImageBlob, "loadBugDoneImageBlob");
    async function compressBugDoneImage(attachment) {
      const source = await loadBugDoneImageBlob(attachment);
      if (source.type.toLowerCase() === "image/gif") throw Error(`「${attachment.name}」为 GIF，请切换原图以保留动画`);
      const objectUrl = URL.createObjectURL(source);
      let image;
      try {
        image = await new Promise((resolve, reject) => {
          const element = new Image();
          element.onload = () => resolve(element);
          element.onerror = () => reject(Error("图片解码失败"));
          element.src = objectUrl;
        });
        const width = image.naturalWidth, height = image.naturalHeight;
        if (!width || !height || width * height > 4e7) throw Error("图片尺寸无效或过大");
        const ratio = Math.min(1, (attachment.transform?.maxDimension || 2200) / Math.max(width, height));
        const canvas = document2.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * ratio));
        canvas.height = Math.max(1, Math.round(height * ratio));
        const context = canvas.getContext("2d");
        if (!context) throw Error("当前环境无法压缩图片");
        context.fillStyle = "#fff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        const encode = /* @__PURE__ */ __name((type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality)), "encode");
        let blob = await encode("image/webp", attachment.transform?.quality || 0.9);
        let extension = "webp";
        if (!blob || blob.type !== "image/webp") {
          blob = await encode("image/jpeg", attachment.transform?.quality || 0.92);
          extension = "jpg";
        }
        if (!blob?.size || blob.size >= source.size) throw Error("压缩后未减小体积，请切换原图提交");
        return { blob, name: `${String(attachment.name || "screenshot").replace(/\.[^.]+$/, "")}.${extension}` };
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    }
    __name(compressBugDoneImage, "compressBugDoneImage");
    async function prepareBugDoneImages(bug, mode, removedNames, compressor = compressBugDoneImage) {
      const images = (bug.attachments || []).filter((item) => item.image && !removedNames.has(`${bug.BugId}:${item.name}`));
      if (mode === "original") return images.map((item) => ({
        ...item,
        remoteImage: true,
        original: true,
        generated: true,
        attachmentScope: bug.BugId,
        attachmentKey: item.name
      }));
      const prepared = [];
      for (const item of images) {
        const compressed = await compressor(item);
        prepared.push({
          ...item,
          name: compressed.name,
          file: compressed.blob,
          remoteImage: false,
          generated: true,
          attachmentScope: bug.BugId,
          attachmentKey: item.name
        });
      }
      return prepared;
    }
    __name(prepareBugDoneImages, "prepareBugDoneImages");
    async function uploadImage(c, attachment) {
      const source = new URL(attachment.url);
      const allowedOrigins = attachment.allowedOrigins || ["https://img.bugdone.cn"];
      if (source.protocol !== "https:" || !allowedOrigins.includes(source.origin) || source.username || source.password || source.hash)
        throw Error("图片地址不属于配置允许的 HTTPS 图片域");
      const target = `${c.api}/api/upload-file`;
      let status, data;
      if (typeof window2.FastlaneNativeNetwork?.request === "function") {
        const response = await window2.FastlaneNativeNetwork.request({
          method: "POST",
          url: target,
          sourceUrl: source.href,
          filename: attachment.name,
          headers: { Authorization: `Bearer ${c.token}`, "X-Workspace-ID": c.workspace },
          timeoutMs: 6e4,
          responseType: "text"
        });
        status = response.status;
        try {
          data = JSON.parse(response.body);
        } catch {
          data = null;
        }
      } else if (typeof GM_xmlhttpRequest2 === "function") {
        const image = await gmCall({ method: "GET", url: source.href, responseType: "blob" });
        if (image.status !== 200 || !(image.response instanceof Blob)) throw Error(`读取图片失败（HTTP ${image.status}）`);
        if (image.response.size > 20 * 1024 * 1024) throw Error("图片超过 20 MiB");
        if (!image.response.type.startsWith("image/")) throw Error("BugDone 返回的不是图片");
        const form = new FormData();
        form.append("file", image.response, attachment.name);
        const uploaded = await gmCall({ method: "POST", url: target, headers: {
          Authorization: `Bearer ${c.token}`,
          "X-Workspace-ID": c.workspace
        }, data: form });
        status = uploaded.status;
        try {
          data = JSON.parse(uploaded.responseText);
        } catch {
          data = null;
        }
      } else {
        throw Error("当前环境没有可用的跨域图片上传通道");
      }
      if (status < 200 || status >= 300 || !data?.id) throw Error(`上传失败（HTTP ${status}）：${String(data?.error || data?.message || "请检查 Multica 文件存储配置").slice(0, 150)}`);
      return data;
    }
    __name(uploadImage, "uploadImage");
    async function uploadLocalAttachment(c, attachment) {
      const blob = attachment.file || new Blob([attachment.content || ""], { type: attachment.mimeType || "text/plain" });
      if (!(blob instanceof Blob) || !blob.size || blob.size > 20 * 1024 * 1024) throw Error("附件必须为 1 字节至 20 MiB 的本地文件");
      const name = String(attachment.name || "attachment").replace(/[\\/\r\n"]/g, "_").slice(0, 180);
      const target = `${c.api}/api/upload-file`;
      let status, data;
      if (typeof GM_xmlhttpRequest2 === "function") {
        const form = new FormData();
        form.append("file", blob, name);
        const result = await gmCall({ method: "POST", url: target, headers: {
          Authorization: `Bearer ${c.token}`,
          "X-Workspace-ID": c.workspace
        }, data: form });
        status = result.status;
        try {
          data = JSON.parse(result.responseText);
        } catch {
          data = null;
        }
      } else if (typeof window2.FastlaneNativeNetwork?.request === "function") {
        const encoder = new TextEncoder();
        const boundary = `Fastlane-${crypto.randomUUID()}`;
        const start = encoder.encode(`--${boundary}\r
Content-Disposition: form-data; name="file"; filename="${name}"\r
Content-Type: ${blob.type || "application/octet-stream"}\r
\r
`);
        const end = encoder.encode(`\r
--${boundary}--\r
`);
        const options2 = {
          method: "POST",
          url: target,
          headers: {
            Authorization: `Bearer ${c.token}`,
            "X-Workspace-ID": c.workspace,
            "Content-Type": `multipart/form-data; boundary=${boundary}`
          },
          timeoutMs: 6e4,
          responseType: "text"
        };
        const size = start.length + blob.size + end.length;
        let result;
        if (size > 1048576) {
          if (typeof window2.FastlaneNativeNetwork.uploadFile !== "function")
            throw Error("当前 Mac App 网络桥单个本地附件上限为 1 MiB；请更新 FastlaneTool 后重试");
          result = await window2.FastlaneNativeNetwork.uploadFile(
            options2,
            new Blob([start, blob, end], { type: options2.headers["Content-Type"] })
          );
        } else {
          const payload = new Uint8Array(await blob.arrayBuffer());
          const multipart = new Uint8Array(size);
          multipart.set(start);
          multipart.set(payload, start.length);
          multipart.set(end, start.length + payload.length);
          let binary = "";
          for (let i = 0; i < multipart.length; i += 32768) binary += String.fromCharCode(...multipart.subarray(i, i + 32768));
          result = await window2.FastlaneNativeNetwork.request({ ...options2, bodyBase64: btoa(binary) });
        }
        status = result.status;
        try {
          data = JSON.parse(result.body);
        } catch {
          data = null;
        }
      } else throw Error("当前环境没有可用的本地附件上传通道");
      if (status < 200 || status >= 300 || !data?.id) throw Error(`附件上传失败（HTTP ${status}）`);
      return data.id;
    }
    __name(uploadLocalAttachment, "uploadLocalAttachment");
    async function prepareSelectedAttachments(c, body, attachments) {
      const ids = [...body.attachment_ids || []];
      for (let index = 0; index < attachments.length; index++) {
        message(`正在上传附件 ${index + 1}/${attachments.length}：${attachments[index].name}`);
        try {
          const item = attachments[index];
          const prepared = item.remoteImage && item.transform && !item.original ? { ...item, ...await compressBugDoneImage(item) } : null;
          ids.push(prepared ? await uploadLocalAttachment(c, { ...prepared, file: prepared.blob }) : item.remoteImage ? (await uploadImage(c, item)).id : await uploadLocalAttachment(c, item));
        } catch (error) {
          throw Error(`附件「${attachments[index].name}」上传失败：${error.message}；任务尚未创建。此前已上传的文件可能暂存在 Multica。`);
        }
      }
      return ids.length ? { ...body, attachment_ids: ids } : body;
    }
    __name(prepareSelectedAttachments, "prepareSelectedAttachments");
    return { loadBugDoneImageBlob, compressBugDoneImage, prepareBugDoneImages, uploadImage, uploadLocalAttachment, prepareSelectedAttachments };
  }
  __name(createAttachments, "createAttachments");

  // .generated/page-world.txt
  var page_world_default = '(() => {\n  var __defProp = Object.defineProperty;\n  var __name = (target, value) => __defProp(target, "name", { value, configurable: true });\n\n  // src/platform/hooks.js\n  function installRouteHooks(page, changed) {\n    const restores = [];\n    const notify = /* @__PURE__ */ __name(() => {\n      try {\n        changed();\n      } catch (_) {\n      }\n    }, "notify");\n    for (const method of ["pushState", "replaceState"]) {\n      const original = page.history?.[method];\n      if (typeof original !== "function") continue;\n      const wrapped = /* @__PURE__ */ __name(function(...args) {\n        const before = page.location.href;\n        const result = original.apply(this, args);\n        if (page.location.href !== before) notify();\n        return result;\n      }, "wrapped");\n      page.history[method] = wrapped;\n      restores.push(() => {\n        if (page.history[method] === wrapped) page.history[method] = original;\n      });\n    }\n    page.addEventListener("popstate", notify);\n    page.addEventListener("hashchange", notify);\n    return () => {\n      restores.reverse().forEach((restore) => restore());\n      page.removeEventListener("popstate", notify);\n      page.removeEventListener("hashchange", notify);\n    };\n  }\n  __name(installRouteHooks, "installRouteHooks");\n  function installCaptureHooks(page, collectResponse, matches) {\n    let stopped = false;\n    const restores = [];\n    const requests = /* @__PURE__ */ new WeakMap();\n    const absoluteURL = /* @__PURE__ */ __name((value) => {\n      try {\n        return new URL(String(value), page.location?.href).href;\n      } catch {\n        return String(value);\n      }\n    }, "absoluteURL");\n    const selectRequest = /* @__PURE__ */ __name((body, rule) => {\n      if (!rule?.requestKeys?.length || typeof body !== "string" || body.length > 1e5) return {};\n      let parsed;\n      try {\n        parsed = JSON.parse(body);\n      } catch {\n        return {};\n      }\n      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};\n      return Object.fromEntries(rule.requestKeys.filter((key) => Object.hasOwn(parsed, key) && ["string", "number"].includes(typeof parsed[key])).map((key) => [key, parsed[key]]));\n    }, "selectRequest");\n    const deliver = /* @__PURE__ */ __name((value, rule, request, sourceUrl) => {\n      const text = typeof value === "string" ? value : JSON.stringify(value);\n      if (stopped || typeof text !== "string" || new TextEncoder().encode(text).byteLength > (rule?.maxResponseBytes || 4e6)) return;\n      collectResponse(value, { ruleId: rule?.id || "", request, sourceUrl });\n    }, "deliver");\n    const prototype = page.XMLHttpRequest?.prototype;\n    if (prototype) {\n      const originalOpen = prototype.open, originalSend = prototype.send;\n      prototype.open = function(method, url, ...args) {\n        requests.set(this, { method: String(method).toUpperCase(), url: String(url) });\n        return originalOpen.call(this, method, url, ...args);\n      };\n      prototype.send = function(...args) {\n        const request = requests.get(this);\n        const rule = !stopped && request && matches(absoluteURL(request.url), request.method);\n        const selected = selectRequest(args[0], rule);\n        const sourceUrl = page.location?.href || "";\n        if (rule) this.addEventListener("load", function() {\n          if (this.status !== 200) return;\n          try {\n            deliver(this.responseType === "json" ? this.response : this.responseText, rule, selected, sourceUrl);\n          } catch (_) {\n          }\n        }, { once: true });\n        return originalSend.apply(this, args);\n      };\n      const wrappedOpen = prototype.open, wrappedSend = prototype.send;\n      restores.push(() => {\n        if (prototype.open === wrappedOpen) prototype.open = originalOpen;\n        if (prototype.send === wrappedSend) prototype.send = originalSend;\n      });\n    }\n    if (typeof page.fetch === "function") {\n      const originalFetch = page.fetch;\n      page.fetch = function(...args) {\n        const result = originalFetch.apply(this, args);\n        const input = args[0];\n        const url = typeof input === "string" || input instanceof URL ? String(input) : input?.url;\n        const method = String(args[1]?.method || input?.method || "GET").toUpperCase();\n        const rule = !stopped && matches(absoluteURL(url), method), selected = selectRequest(args[1]?.body, rule);\n        const sourceUrl = page.location?.href || "";\n        if (rule) Promise.resolve(result).then(async (response) => {\n          if (response.ok) deliver(await response.clone().text(), rule, selected, sourceUrl);\n        }).catch(() => {\n        });\n        return result;\n      };\n      const wrappedFetch = page.fetch;\n      restores.push(() => {\n        if (page.fetch === wrappedFetch) page.fetch = originalFetch;\n      });\n    }\n    return { xhr: !!prototype, fetch: typeof page.fetch === "function", stop() {\n      stopped = true;\n      restores.reverse().forEach((restore) => restore());\n    } };\n  }\n  __name(installCaptureHooks, "installCaptureHooks");\n\n  // src/sites/builtins.js\n  var BUGDONE_PROFILE = {\n    schemaVersion: 2,\n    id: "bugdone",\n    version: 2,\n    enabled: true,\n    metadata: { name: "BugDone" },\n    adapter: "bugdone",\n    defaultLabel: { mode: "inherit" },\n    presentation: { recordLabel: "选择问题", hideSelectors: ["#openIntelligentTracking"], drawerSelectors: ["#asideProblem"] },\n    links: { shareTemplate: "https://www.bugdone.cn/cn/bugPreview/{{scopeId}}/{{recordId}}" },\n    allowedOrigins: ["https://www.bugdone.cn", "https://bugdone.cn"],\n    pages: [\n      { kind: "list", path: "/cn/bugManagement_*" },\n      { kind: "list", path: "/cn/bugManagement/:view/:projectId/:productId" },\n      { kind: "detail", path: "/cn/bugPreview/:projectId/:bugId" }\n    ],\n    captures: [{\n      id: "bug-api",\n      method: "POST",\n      origin: "https://www.bugdone.cn",\n      path: "/Service/BugDone/BugAPI.ashx",\n      maxResponseBytes: 4e6,\n      success: { path: "$.Result", equals: 1 },\n      variants: [\n        { kind: "list", path: "$.ReturnObj.ItemList", type: "array" },\n        { kind: "detail", path: "$.ReturnObj", type: "object" }\n      ]\n    }],\n    record: {\n      scopeId: "$.ProjectId",\n      recordId: "$.BugId",\n      title: "$.BugTitle",\n      number: "$.BugCode",\n      descriptionHtml: "$.Description",\n      fields: {\n        projectName: "$.ProjectName",\n        productName: "$.ProductName",\n        moduleName: "$.ModuleName",\n        priority: "$.StrPriority",\n        state: "$.StrBugStatus",\n        environment: "$.Environment"\n      }\n    },\n    draft: {\n      titleTemplate: "[BugDone] #{{number}} {{title}} [BugDone:{{recordId}}]",\n      descriptionTemplate: "[BugDone:{{recordId}}]\\n\\n来源：{{sourceUrl}}\\n只读分享：{{shareUrl}}\\nBug ID：{{recordId}}\\n编号：{{number}}\\n项目：{{projectName}}\\n产品：{{productName}}\\n模块：{{moduleName}}\\n优先级：{{priority}}\\nBugDone 状态：{{state}}\\n环境：{{environment}}\\n\\n任务要求：\\n{{title}}\\n\\n详细描述：\\n{{description}}\\n\\n截图与附件：\\n{{attachmentLinks}}\\n\\n请分析问题并修复，在交付时说明根因、修改和验证结果；遇到信息不足时先在任务中说明。"\n    },\n    dedup: { keyTemplate: "bugdone:{{scopeId}}:{{recordId}}" },\n    attachments: [{\n      id: "screenshots",\n      kind: "image-url",\n      path: "$.BugAccessoryList",\n      items: { url: "$.FullFileUrl", name: "$.FileName", extension: "$.ext", filter: { path: "$.ActiveFlg", notEquals: false } },\n      filenameTemplate: "bug-{{recordId}}.png",\n      allowedOrigins: ["https://img.bugdone.cn"],\n      transform: { preset: "image", maxDimension: 2200, quality: 0.9 }\n    }],\n    postActions: [{ adapter: "bugdone.start-processing", enabled: true }]\n  };\n  BUGDONE_PROFILE.captures.push({ ...BUGDONE_PROFILE.captures[0], id: "bug-api-alias", origin: "https://bugdone.cn" });\n  var PAGE_TEXT_TEMPLATE = {\n    schemaVersion: 2,\n    id: "example-text-page",\n    version: 1,\n    enabled: false,\n    captureMode: "text",\n    metadata: { name: "文本捕获示例" },\n    allowedOrigins: ["https://docs.example.test"],\n    pages: [{ kind: "manual", path: "/**" }],\n    draft: { titleTemplate: "{{pageTitle}}", descriptionTemplate: "来源：{{pageUrl}}\\n\\n选取内容：\\n{{selectedText}}" }\n  };\n  var PAGE_BLANK_TEMPLATE = {\n    ...PAGE_TEXT_TEMPLATE,\n    id: "example-blank-page",\n    captureMode: "blank",\n    metadata: { name: "空白填写示例" },\n    draft: { titleTemplate: "", descriptionTemplate: "" }\n  };\n\n  // src/capture/matching.js\n  function matchSiteCapture(profile, { url, method, bytes = 0, contentType = "" }) {\n    if (!profile?.enabled) return null;\n    const parsed = locationOf(url, profile.allowedOrigins[0]);\n    if (!profile.allowedOrigins.includes(parsed?.origin)) return null;\n    if (!parsed || contentType && !/\\bjson\\b|\\+json\\b/i.test(contentType)) return null;\n    return (profile.captures || []).find((rule) => rule.method === String(method).toUpperCase() && rule.origin === parsed.origin && pathMatches(rule.path, parsed.pathname) && bytes <= rule.maxResponseBytes) || null;\n  }\n  __name(matchSiteCapture, "matchSiteCapture");\n  function pathMatches(pattern, pathname) {\n    const source = pattern.split("/").map((part) => part.startsWith(":") ? "[^/]+" : part.split("*").map((value) => value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")).join("[^/]*")).join("/");\n    return new RegExp(`^${source}/?$`, "i").test(pathname);\n  }\n  __name(pathMatches, "pathMatches");\n  function locationOf(url, base) {\n    try {\n      return new URL(String(url), base);\n    } catch {\n      return null;\n    }\n  }\n  __name(locationOf, "locationOf");\n\n  // src/platform/page-world.js\n  window.__multicaPageWorld || (window.__multicaPageWorld = {\n    capture(profile, channel) {\n      window.__multicaCaptureStop?.();\n      const hooks = installCaptureHooks(window, (value, meta) => window.postMessage({ channel, text: typeof value === "string" ? value : JSON.stringify(value), meta }, location.origin), (url, method) => matchSiteCapture(profile, { url, method }));\n      window.__multicaCaptureStop = hooks.stop;\n    },\n    routes(channel) {\n      installRouteHooks(window, () => window.dispatchEvent(new Event(channel)));\n    }\n  });\n})();\n';

  // src/platform/page-injection.js
  function captureBootstrap(profile2, channel) {
    return page_world_default + "\nwindow.__multicaPageWorld.capture(" + JSON.stringify(profile2) + "," + JSON.stringify(channel) + ");";
  }
  __name(captureBootstrap, "captureBootstrap");
  function routeBootstrap(channel) {
    return page_world_default + "\nwindow.__multicaPageWorld.routes(" + JSON.stringify(channel) + ");";
  }
  __name(routeBootstrap, "routeBootstrap");

  // src/app.js
  function startApp() {
    let siteMode = siteModeForUrl(window.location.href);
    const panelSessionKey = "site-multica-bridge:panel-state:v1";
    let panelSessionState = { open: false, tab: "bug" };
    try {
      panelSessionState = JSON.parse(window.sessionStorage.getItem(panelSessionKey) || "null") || panelSessionState;
    } catch (_2) {
    }
    let panelHandoff = null;
    try {
      panelHandoff = panelHandoffState(window.name);
      if (panelHandoff) window.name = "";
    } catch (_2) {
    }
    const initialPanelIntent = resolvePanelLaunchState(panelSessionState, panelHandoff);
    panelSessionState = { ...initialPanelIntent };
    function persistPanelSessionState(patch) {
      panelSessionState = { ...panelSessionState, ...patch };
      try {
        window.sessionStorage.setItem(panelSessionKey, JSON.stringify(panelSessionState));
      } catch (_2) {
      }
    }
    __name(persistPanelSessionState, "persistPanelSessionState");
    const DEBUG = true;
    function debug(stage, data = {}, level = "info") {
      if (DEBUG) console[level](`[网页→Multica] ${stage}`, data);
    }
    __name(debug, "debug");
    debug("脚本已启动", {
      version: SCRIPT_VERSION,
      path: location.pathname,
      readyState: document.readyState,
      unsafeWindow: typeof unsafeWindow !== "undefined",
      GM_xmlhttpRequest: typeof GM_xmlhttpRequest === "function",
      FastlaneNativeNetwork: typeof window.FastlaneNativeNetwork?.request === "function",
      fetch: typeof fetch === "function",
      abortController: typeof AbortController === "function",
      webLocks: !!navigator.locks
    });
    const bugs = /* @__PURE__ */ new Map(), capturedRecords = /* @__PURE__ */ new Map(), umengState = createUmengCaptureState();
    let currentId = "", root, busy = false, previewFingerprint = "", previewRecordId = "", activeDraft = null, taskDraft = null;
    let selectedAttachments = [];
    let captureRecordChoice = null;
    let uiScheduled = false, pagePreviewContext = "";
    let attachmentDraftKey = "";
    let umengStackMode = "summary", bugImageMode = "compressed", captureModeRecordKey = "";
    const removedAutoAttachments = /* @__PURE__ */ new Set();
    const storage = createStorage({ debug, GM_getValue: typeof GM_getValue === "function" ? GM_getValue : void 0, GM_setValue: typeof GM_setValue === "function" ? GM_setValue : void 0 });
    const { readValue, writeValue } = storage;
    let menus;
    let customProfiles = [];
    try {
      const saved = readValue("siteProfiles", []);
      if (Array.isArray(saved)) customProfiles = saved.slice(0, 20).flatMap((value) => {
        try {
          return [validateSiteProfile(value)];
        } catch {
          return [];
        }
      });
    } catch (_2) {
    }
    let activeProfile = null;
    let builtinOverrides = readValue("builtinProfileOverrides", {}) || {};
    function profileRegistry() {
      return [...BUILTIN_PROFILES.map((base) => {
        const fallback = { ...base, enabled: base.adapter === "umeng" ? config.umengCaptureEnabled !== false : base.enabled };
        try {
          return builtinOverrides[base.id] ? validateSiteProfile(builtinOverrides[base.id]) : fallback;
        } catch {
          return fallback;
        }
      }), ...customProfiles];
    }
    __name(profileRegistry, "profileRegistry");
    function sourceName(id2) {
      return id2 === "manual" ? "手动捕获" : profileRegistry().find((p) => p.id === id2)?.metadata?.name || id2 || "BugDone";
    }
    __name(sourceName, "sourceName");
    let config = { api: "https://api.multica.ai", workspace: "", workspaceAlias: "", token: "", agent: "", defaultAgent: "", project: "", projectAlias: "", label: "" };
    config.hideNativeAI = true;
    config.umengCaptureEnabled = true;
    config.displayMode = "floating";
    config.showDrawerHandle = true;
    config.entryVisibility = "configured";
    config.shortcut = DEFAULT_SHORTCUT;
    config.shortcutCustomized = false;
    let submittedBugs = [];
    let board;
    let launchPosition = readValue("launchPosition", null);
    const savedConfig = readValue("config", null);
    config = normalizeShortcutConfig({ ...config, ...savedConfig || {} });
    config = { ...config, ...capturePreferences(config) };
    bugImageMode = config.defaultImageMode;
    umengStackMode = config.defaultLogMode;
    config.projectCustomized = savedConfig?.projectCustomized ?? !!(savedConfig && Object.hasOwn(savedConfig, "project"));
    config.defaultAgentCustomized = savedConfig?.defaultAgentCustomized ?? !!(savedConfig && Object.hasOwn(savedConfig, "defaultAgent"));
    if (siteMode === "umeng" && config.umengCaptureEnabled === false) siteMode = "manual";
    if (!["floating", "sidebar"].includes(config.displayMode)) config.displayMode = "floating";
    if (!/^(?=.*(?:Ctrl|Alt|Meta))(?:Ctrl\+)?(?:Alt\+)?(?:Meta\+)?(?:Shift\+)?[A-Z0-9]$/.test(config.shortcut || "")) config.shortcut = DEFAULT_SHORTCUT;
    if (!["configured", "all", "shortcut"].includes(config.entryVisibility)) config.entryVisibility = "configured";
    let connectionPhase = "idle";
    function setConnectionPhase(phase, expectedTag) {
      if (expectedTag && root && expectedTag !== connectionCacheTag($2("api").value, $2("token").value)) return;
      connectionPhase = phase;
      if (!root) return;
      const launch = $2("launch");
      if (!launch) return;
      const badge = connectionBadge({ api: $2("api").value, token: $2("token").value }, phase);
      launch.querySelector(".launch-text").textContent = `Multica-AI · ${badge.text}`;
      launch.querySelector(".status-dot").style.backgroundColor = badge.color;
      launch.title = `${badge.text} · 脚本 v${SCRIPT_VERSION}；点击查看详情`;
    }
    __name(setConnectionPhase, "setConnectionPhase");
    function syncHistory() {
      submittedBugs = reconcileHistory(submittedBugs, readValue("submittedBugs", null));
    }
    __name(syncHistory, "syncHistory");
    syncHistory();
    function submittedFor(id2) {
      return submittedBugs.find((x2) => x2 && x2.bugId === id2);
    }
    __name(submittedFor, "submittedFor");
    function rememberSubmittedDraft(draft, issue, c) {
      const identity = draft.sourceKey || `manual:${draft.draftId}`;
      const item = {
        siteId: draft.siteId,
        sourceKey: identity,
        fingerprint: draft.fingerprint || "",
        captureSiteId: draft.profile?.id || draft.captureProfile?.id || (draft.siteId !== "manual" ? draft.siteId : ""),
        captureSiteName: draft.profile?.metadata?.name || draft.captureProfile?.metadata?.name || "",
        ...draft.legacyBug ? { bugId: draft.legacyBug.BugId, bugCode: draft.legacyBug.BugCode } : {},
        title: draft.title,
        issueId: issue.id,
        sourceUrl: draft.sourceUrl || "",
        detailUrl: draftSourceDetailUrl(draft),
        agentId: issue.assignee_type === "agent" ? issue.assignee_id : c.agent,
        identifier: issue.identifier || "",
        issueTitle: issue.title || "",
        submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
        api: c.api,
        status: issue.status || "",
        workspace: c.workspace,
        workspaceAlias: c.workspaceAlias || "",
        project: c.project || "",
        projectAlias: c.projectAlias || ""
      };
      submittedBugs = [item, ...submittedBugs.filter((x2) => x2.workspace !== c.workspace || x2.api && x2.api !== c.api || x2.sourceKey !== identity && (!draft.legacyBug || x2.bugId !== draft.legacyBug.BugId))].slice(0, 100);
      try {
        writeValue("submittedBugs", submittedBugs);
      } catch (error) {
        debug("通用处理列表保存失败", { errorType: error.name }, "warn");
      }
      return item;
    }
    __name(rememberSubmittedDraft, "rememberSubmittedDraft");
    function forgetSubmitted(item) {
      const identity = item.sourceKey || item.bugId;
      submittedBugs = submittedBugs.filter((x2) => x2 !== item && !(identity && (x2.sourceKey || x2.bugId) === identity && x2.workspace === item.workspace && (x2.api || "") === (item.api || "")));
      try {
        writeValue("submittedBugs", submittedBugs);
      } catch (e) {
        debug("已处理列表删除失败", { errorType: e.name }, "warn");
      }
    }
    __name(forgetSubmitted, "forgetSubmitted");
    const hiddenSiteElements = /* @__PURE__ */ new Map();
    function setNativeAIVisibility(hidden) {
      for (const [el, display2] of hiddenSiteElements) el.style.display = display2;
      hiddenSiteElements.clear();
      if (!hidden) return;
      for (const selector of activeProfile?.presentation?.hideSelectors || []) document.querySelectorAll(selector).forEach((el) => {
        hiddenSiteElements.set(el, el.style.display);
        el.style.display = "none";
      });
    }
    __name(setNativeAIVisibility, "setNativeAIVisibility");
    function updateSiteLayoutStyle() {
      pageLayout.updateStyle();
      if (root) syncPageLayout($2("launch").getAttribute("aria-expanded") === "true");
    }
    __name(updateSiteLayoutStyle, "updateSiteLayoutStyle");
    function watchNativeAI() {
      setNativeAIVisibility(config.hideNativeAI !== false);
      if (!document.body) return;
      const observer = new MutationObserver(() => setNativeAIVisibility(config.hideNativeAI !== false));
      observer.observe(document.body, { childList: true, subtree: true });
      window.addEventListener("pagehide", () => observer.disconnect(), { once: true });
    }
    __name(watchNativeAI, "watchNativeAI");
    const $2 = /* @__PURE__ */ __name((id2) => root.getElementById(id2), "$");
    let panelCloseTimer = 0;
    const pageLayout = createPageLayout({ document, window, getPresentation: /* @__PURE__ */ __name(() => resolveDrawerPresentation(activeProfile, BUILTIN_PROFILES), "getPresentation") });
    let drawerHandle = null;
    function syncDrawerHandle(open) {
      const button2 = root && $2("drawer-handle");
      if (!button2) return;
      drawerHandle || (drawerHandle = createDrawerHandle(button2));
      drawerHandle.sync({ enabled: config.showDrawerHandle !== false, mode: config.displayMode, allowed: entryShouldShow(config.entryVisibility, activeProfile), page: location.href, open });
    }
    __name(syncDrawerHandle, "syncDrawerHandle");
    function syncPageLayout(open) {
      pageLayout.sync(open, config.displayMode);
      syncDrawerHandle(open);
    }
    __name(syncPageLayout, "syncPageLayout");
    function openPanel() {
      const panel = $2("panel");
      clearTimeout(panelCloseTimer);
      panel.hidden = false;
      $2("launch").setAttribute("aria-expanded", "true");
      syncPageLayout(true);
      if (config.displayMode === "sidebar") {
        panel.dataset.open = "false";
        panel.getBoundingClientRect();
        panel.dataset.open = "true";
      }
      if (!$2("view-processing").hidden) {
        renderProcessing();
        void refreshProcessingStatuses();
      }
      persistPanelSessionState({ open: true });
      void syncAgentAvatars();
    }
    __name(openPanel, "openPanel");
    function closePanel() {
      closeAgentMenu();
      closeAttachmentPreview();
      if ($2("reset-preferences-dialog")?.open) $2("reset-preferences-dialog").close();
      const panel = $2("panel");
      $2("launch").setAttribute("aria-expanded", "false");
      syncPageLayout(false);
      if (config.displayMode === "sidebar" && !panel.hidden) {
        panel.dataset.open = "false";
        panelCloseTimer = setTimeout(() => {
          if (panel.dataset.open !== "true") panel.hidden = true;
        }, pageLayout.duration() + 20);
      } else panel.hidden = true;
      board?.pause();
      persistPanelSessionState({ open: false });
    }
    __name(closePanel, "closePanel");
    function applyPanelMode(mode) {
      config.displayMode = mode === "sidebar" ? "sidebar" : "floating";
      $2("panel").dataset.display = config.displayMode;
      $2("mode-sidebar").setAttribute("aria-pressed", String(config.displayMode === "sidebar"));
      $2("mode-floating").setAttribute("aria-pressed", String(config.displayMode === "floating"));
      $2("panel").dataset.open = String(!$2("panel").hidden);
      syncPageLayout(!$2("panel").hidden);
    }
    __name(applyPanelMode, "applyPanelMode");
    function collect(data) {
      try {
        const items = parseResponse(data, activeProfile?.adapter === "bugdone" ? activeProfile : BUGDONE_PROFILE, { sourceUrl: location.href });
        const profile2 = activeProfile?.adapter === "bugdone" ? activeProfile : BUGDONE_PROFILE;
        collectStandardRecords(profile2, extractProfileItems(profile2.captures[0], data), capturedRecords, location.href);
        debug("响应解析完成", { bugs: items.length, details: items.filter((b2) => b2.detail).length });
        for (const b2 of items) {
          b2.sourceUrl = location.href;
          if (b2.captureRecord) b2.captureRecord.sourceUrl = location.href;
          bugs.set(b2.BugId, mergeBug(bugs.get(b2.BugId), b2));
          if (b2.detail && (!root || $2("bug").dataset.manual !== "true")) currentId = b2.BugId;
        }
        if (items.length && root) renderBugs();
      } catch (e) {
        debug("响应解析跳过", { errorType: e.name }, "warn");
      }
    }
    __name(collect, "collect");
    function collectUmeng(response, meta) {
      try {
        const record = applyUmengCapture(umengState, response, meta, activeProfile || UMENG_PROFILE);
        if (record && root) renderCapturedRecords();
        if (record) debug("友盟记录已更新", { kind: meta.ruleId, detail: record.detail, logs: record.logs.length });
      } catch (error) {
        debug("友盟响应解析跳过", { errorType: error.name }, "warn");
      }
    }
    __name(collectUmeng, "collectUmeng");
    function collectCustom(response, meta) {
      try {
        const rule = activeProfile?.captures.find((item) => item.id === meta.ruleId);
        if (!rule || !matchProfilePage(activeProfile, meta.sourceUrl)) return;
        const count = collectStandardRecords(activeProfile, extractProfileItems(rule, response), capturedRecords, meta.sourceUrl);
        if (count && root) renderCapturedRecords();
        if (count) debug("配置站点记录已更新", { profile: activeProfile.id, records: count });
      } catch (error) {
        debug("配置站点响应解析跳过", { errorType: error.name }, "warn");
      }
    }
    __name(collectCustom, "collectCustom");
    let captureEpoch = 0, captureStops = [], captureHookFailed = false, observedCaptureContext = "", observedProfileSignature = "";
    function injectCaptureScript(code) {
      const node2 = document.createElement("script");
      node2.textContent = code;
      (document.head || document.documentElement).appendChild(node2);
      node2.remove();
    }
    __name(injectCaptureScript, "injectCaptureScript");
    function installConfiguredPageBridge(profile2, receive, epoch) {
      let cancelled = false, timer = 0;
      const channel = `multica-${epoch}-${Math.random().toString(36).slice(2)}`;
      const listener = /* @__PURE__ */ __name((event) => {
        const data = event.data;
        if (cancelled || event.source !== window || event.origin !== location.origin || data?.channel !== channel || typeof data.text !== "string") return;
        const rule = profile2.captures.find((x2) => x2.id === data.meta?.ruleId);
        if (!rule || new TextEncoder().encode(data.text).byteLength > rule.maxResponseBytes) return;
        receive(data.text, data.meta);
      }, "listener");
      window.addEventListener("message", listener);
      const start = /* @__PURE__ */ __name(() => {
        if (cancelled) return;
        if (!document.documentElement) {
          timer = setTimeout(start, 30);
          return;
        }
        try {
          injectCaptureScript(captureBootstrap(profile2, channel));
        } catch (error) {
          debug("页面世界监听安装失败", { errorType: error.name }, "warn");
        }
      }, "start");
      start();
      return () => {
        cancelled = true;
        clearTimeout(timer);
        window.removeEventListener("message", listener);
        if (document.documentElement) try {
          injectCaptureScript("window.__multicaCaptureStop?.(); window.__multicaCaptureStop=null;");
        } catch {
        }
      };
    }
    __name(installConfiguredPageBridge, "installConfiguredPageBridge");
    function syncEntryVisibility() {
      if (!root) return;
      $2("launch").hidden = !entryShouldShow(config.entryVisibility, activeProfile);
      syncDrawerHandle($2("launch").getAttribute("aria-expanded") === "true");
    }
    __name(syncEntryVisibility, "syncEntryVisibility");
    function renderPageCapturePreview() {
      if (config.captureEnabled === false) return;
      const context = JSON.stringify([location.href, activeProfile]);
      if (pagePreviewContext === context) return;
      pagePreviewContext = context;
      if (["capture-title", "capture-description"].some((id2) => $2(id2).dataset.generated === "false" && $2(id2).value)) return;
      activeDraft = buildPageCaptureDraft(activeProfile, { title: document.title, url: location.href });
      for (const [id2, value] of [["capture-title", activeDraft.title], ["capture-description", activeDraft.description]]) {
        $2(id2).value = value;
        $2(id2).dataset.generated = "true";
      }
      $2("capture-state").textContent = activeProfile.captureMode === "blank" ? "空白填写" : "文本模板";
      renderCaptureAttachments();
    }
    __name(renderPageCapturePreview, "renderPageCapturePreview");
    function syncCaptureUI() {
      if (!root) {
        if (document.body && entryShouldShow(config.entryVisibility, activeProfile)) scheduleDelayedMount();
        return;
      }
      syncEntryVisibility();
      $2("capture-paused").hidden = config.captureEnabled !== false;
      $2("bugdone-capture").hidden = siteMode !== "bugdone";
      $2("generic-capture").hidden = siteMode === "bugdone";
      $2("umeng-selector").hidden = !["umeng", "custom"].includes(siteMode);
      $2("umeng-stack-options").hidden = siteMode !== "umeng";
      $2("reset-page-capture").hidden = !activeProfile?.captureMode || activeProfile.captureMode === "api";
      $2("manual-selector").hidden = siteMode !== "manual" || activeProfile?.captureMode === "blank";
      $2("capture-heading").toggleAttribute("data-i18n-ignore", !!activeProfile && !isDefaultProfileText(activeProfile, BUILTIN_PROFILES, "name"));
      $2("capture-heading").textContent = activeProfile ? sourceName(activeProfile.id) : "网页内容选取";
      $2("capture-help").textContent = activeProfile?.captureMode === "text" ? "按文本模板组合页面标题、地址和主动选取的文字；不监听接口。" : activeProfile?.captureMode === "blank" ? "此站点使用空白填写；补充标题和内容后即可进入下一步。" : activeProfile ? "按站点配置读取列表和详情；核对内容与附件后创建任务。" : "选取网页可见文字后创建通用 AI 任务。";
      const label = $2("umeng-selector").querySelector("label");
      if (label) {
        label.toggleAttribute("data-i18n-ignore", !!activeProfile?.presentation?.recordLabel && !isDefaultProfileText(activeProfile, BUILTIN_PROFILES, "recordLabel"));
        label.textContent = activeProfile?.presentation?.recordLabel || "选择记录";
      }
      root.querySelector(".brand small").textContent = "Issues处理工作台";
      root.querySelectorAll(".brand-icon, #launch img").forEach((image) => {
        image.hidden = siteMode !== "bugdone";
      });
      if (siteMode === "bugdone") renderBugs();
      else if (siteMode === "manual" && activeProfile) renderPageCapturePreview();
      else if (activeProfile) renderCapturedRecords();
      setNativeAIVisibility(config.hideNativeAI !== false);
      updateSiteLayoutStyle();
    }
    __name(syncCaptureUI, "syncCaptureUI");
    function refreshCaptureRuntime(force = false) {
      const profile2 = selectSiteProfile(profileRegistry(), location.href);
      const context = JSON.stringify([location.href, profile2, config.captureEnabled]);
      if (!force && context === observedCaptureContext) return;
      observedCaptureContext = context;
      const epoch = ++captureEpoch;
      captureStops.splice(0).reverse().forEach((stop) => stop());
      const signature = JSON.stringify(profile2);
      if (signature !== observedProfileSignature) {
        capturedRecords.clear();
        bugs.clear();
        for (const value of Object.values(umengState)) value.clear();
        if (activeDraft?.siteId !== "manual") activeDraft = null;
        previewFingerprint = "";
        previewRecordId = "";
        currentId = "";
        captureRecordChoice = null;
        observedProfileSignature = signature;
      }
      activeProfile = profile2;
      siteMode = profile2?.captureMode && profile2.captureMode !== "api" ? "manual" : profile2?.adapter || (profile2 ? "custom" : "manual");
      syncCaptureUI();
      if (root) {
        renderProcessing();
        if (!$2("panel").hidden && !$2("view-processing").hidden) void refreshProcessingStatuses();
      }
      if (config.captureEnabled === false || !profile2 || profile2.captureMode && profile2.captureMode !== "api") return;
      const sourceUrl = location.href;
      const receive = /* @__PURE__ */ __name((text2, meta) => {
        if (config.captureEnabled === false || epoch !== captureEpoch || location.href !== sourceUrl || meta?.sourceUrl !== sourceUrl || !matchProfilePage(profile2, meta.sourceUrl)) return;
        if (profile2.adapter === "bugdone") collect(text2);
        else if (profile2.adapter === "umeng") collectUmeng(text2, meta);
        else collectCustom(text2, meta);
      }, "receive");
      const passive = { ...profile2, captures: profile2.captures.filter((rule2) => !rule2.requestOnPage) };
      if (passive.captures.length) {
        try {
          captureStops.push(installConfiguredPageBridge(passive, receive, epoch));
          const page = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;
          const hooks = installCaptureHooks(page, receive, (url, method) => matchSiteCapture(passive, { url, method }));
          captureStops.push(hooks.stop);
        } catch (error) {
          captureHookFailed = true;
          debug("接口监听安装失败", { errorType: error.name }, "warn");
        }
      }
      const rule = profile2.captures.find((rule2) => rule2.requestOnPage && rule2.origin === location.origin && pathMatches(rule2.path, location.pathname));
      if (!rule) return;
      const controller = new AbortController();
      captureStops.push(() => controller.abort());
      void (async () => {
        try {
          const response = await window.fetch(sourceUrl, { method: "GET", credentials: "same-origin", headers: { Accept: "application/json" }, signal: controller.signal });
          const text2 = await response.text();
          if (epoch !== captureEpoch || location.href !== sourceUrl) return;
          if (!response.ok || !matchSiteCapture(profile2, { url: sourceUrl, method: "GET", bytes: new TextEncoder().encode(text2).byteLength, contentType: response.headers.get("content-type") || "text/html" })) throw Error("接口返回非 JSON、错误状态或超出大小限制");
          if (matchProfilePage(profile2, sourceUrl)?.kind === "detail" && !extractProfileItems(rule, text2).some(({ item, kind }) => profileIdentityMatches(profile2, item, sourceUrl) && normalizeCapturedRecord(profile2, item, { kind, sourceUrl })))
            throw Error("详情响应缺少有效记录，可能是接口结构已变化");
          receive(text2, { ruleId: rule.id, sourceUrl, request: {} });
        } catch (error) {
          if (epoch === captureEpoch && error.name !== "AbortError") {
            debug("页面接口捕获失败", { errorType: error.name }, "warn");
            if (root) message(`接口捕获失败：${error.message}`, "warning");
          }
        }
      })();
    }
    __name(refreshCaptureRuntime, "refreshCaptureRuntime");
    const routeChannel = `multica-route-${Math.random().toString(36).slice(2)}`;
    window.addEventListener(routeChannel, () => refreshCaptureRuntime());
    try {
      installRouteHooks(typeof unsafeWindow !== "undefined" ? unsafeWindow : window, () => refreshCaptureRuntime());
    } catch (error) {
      debug("路由监听安装失败", { errorType: error.name }, "warn");
    }
    const installPageRoutes = /* @__PURE__ */ __name(() => {
      if (!document.documentElement) {
        setTimeout(installPageRoutes, 30);
        return;
      }
      try {
        injectCaptureScript(routeBootstrap(routeChannel));
      } catch (error) {
        debug("页面路由监听安装失败", { errorType: error.name }, "warn");
      }
    }, "installPageRoutes");
    installPageRoutes();
    refreshCaptureRuntime();
    setInterval(() => refreshCaptureRuntime(), 800);
    function message(text2, kind = "info") {
      const el = $2("message");
      el.textContent = text2;
      el.className = `status-${kind}`;
    }
    __name(message, "message");
    function settings(requireConnection = true) {
      const values = { ...capturePreferences(config), api: $2("api").value.trim(), workspace: $2("workspace").value, workspaceAlias: $2("workspace").selectedOptions[0]?.textContent || "", token: $2("token").value, project: $2("default-project").value, projectAlias: $2("default-project").selectedOptions[0]?.textContent || "", agent: $2("agent").value, defaultAgent: $2("default-agent").value, label: $2("default-label").value, hideNativeAI: $2("hide-native-ai").checked, umengCaptureEnabled: config.umengCaptureEnabled, displayMode: config.displayMode, showDrawerHandle: config.showDrawerHandle !== false, entryVisibility: config.entryVisibility, shortcut: config.shortcut, shortcutCustomized: config.shortcutCustomized, projectCustomized: config.projectCustomized, defaultAgentCustomized: config.defaultAgentCustomized };
      return requireConnection ? validateConfig(values) : validateStoredConfig(values);
    }
    __name(settings, "settings");
    function persistConfig(next = config) {
      try {
        writeValue("config", next);
        if (root && $2("settings-save-state")) {
          const mode = typeof storage.mode === "string" ? storage.mode : "", limited = /会话|内存/.test(mode);
          $2("settings-save-state").textContent = mode.includes("内存") ? "仅保存在当前页面" : mode.includes("会话") ? "已保存到当前会话" : "已保存";
          $2("settings-save-state").dataset.kind = limited ? "warning" : "success";
        }
      } catch (error) {
        if (root && $2("settings-save-state")) {
          $2("settings-save-state").textContent = "保存失败，请重试";
          $2("settings-save-state").dataset.kind = "error";
        }
        throw error;
      }
    }
    __name(persistConfig, "persistConfig");
    function persistConnectionSettings() {
      const api2 = $2("api").value === "__add__" ? config.api : $2("api").value, changed = config.api !== api2;
      const next = validateStoredConfig({
        ...config,
        api: api2,
        token: $2("token").value,
        ...changed ? { workspace: "", workspaceAlias: "", project: "", projectAlias: "", defaultAgent: "", agent: "", label: "", projectCustomized: false, defaultAgentCustomized: false } : {}
      });
      persistConfig(next);
      if (changed || config.token !== next.token) setConnectionPhase("idle");
      config = next;
    }
    __name(persistConnectionSettings, "persistConnectionSettings");
    const network = createNetwork({ debug, setConnectionPhase, GM_xmlhttpRequest: typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : void 0 });
    const { bugDoneForm, request, gmCall } = network;
    const attachments = createAttachments({ message, gmCall, GM_xmlhttpRequest: typeof GM_xmlhttpRequest === "function" ? GM_xmlhttpRequest : void 0 });
    const { loadBugDoneImageBlob, compressBugDoneImage, prepareBugDoneImages, uploadImage, uploadLocalAttachment, prepareSelectedAttachments } = attachments;
    function configuredShareUrl(b2, profile2) {
      return profileShareUrl(profile2, { scopeId: b2.ProjectId, recordId: b2.BugId, siteId: profile2.id, number: b2.BugCode });
    }
    __name(configuredShareUrl, "configuredShareUrl");
    function description(b2) {
      const profile2 = activeProfile?.adapter === "bugdone" ? activeProfile : BUGDONE_PROFILE;
      const record = b2.captureRecord || normalizeCapturedRecord(profile2, b2, { kind: b2.detail ? "detail" : "list", sourceUrl: b2.sourceUrl });
      return record ? buildCapturedDraft({ ...record, sourceUrl: b2.sourceUrl, attachments: b2.attachments }, profile2, readValue("language", "en")).description : "";
    }
    __name(description, "description");
    function renderBugs() {
      const select = $2("bug");
      const selected = currentId || select.value;
      select.replaceChildren();
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "不关联问题 · 手动填写";
      select.append(empty);
      for (const b3 of bugs.values()) {
        const o = document.createElement("option");
        o.value = b3.BugId;
        o.textContent = `#${b3.BugCode} ${b3.detail ? "✓详情" : "列表"} ${submittedFor(b3.BugId) ? "· 已提交 Multica-AI 处理 ·" : ""}${b3.BugTitle}`;
        select.append(o);
      }
      if (select.dataset.manual === "true") select.value = "";
      else if (bugs.has(selected)) select.value = selected;
      else if (bugs.size) select.value = bugs.keys().next().value;
      currentId = select.value;
      $2("count").textContent = bugs.size ? `已捕获 ${bugs.size} 个 Bug · ${[...bugs.values()].filter((b3) => b3.detail).length} 个详情` : "等待捕获 · 请打开一个 Bug 的详情";
      const b2 = bugs.get(currentId);
      if (b2 && JSON.stringify(b2) !== previewFingerprint) {
        preview();
      }
    }
    __name(renderBugs, "renderBugs");
    function renderCapturedRecords() {
      if (!root || !["umeng", "custom"].includes(siteMode)) return;
      const select = $2("capture-record");
      const selected = select.value;
      const records = siteMode === "umeng" ? umengState.records : capturedRecords;
      select.replaceChildren();
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "不关联问题 · 手动填写";
      select.append(empty);
      for (const [key, record2] of records) {
        const option = document.createElement("option");
        option.value = key;
        option.textContent = `#${record2.number || record2.recordId} ${record2.detail ? "✓详情" : "列表"} ${record2.title}`;
        select.append(option);
      }
      const route = siteMode === "umeng" ? umengRoute(location.href) : null;
      const preferred = route?.errorId && [...records].find(([, item]) => item.scopeId === route.appId && item.recordId === route.errorId)?.[0] || [...records].find(([, item]) => item.sourceUrl && locationOf(item.sourceUrl)?.pathname === location.pathname && item.detail)?.[0];
      const manualChoice = captureRecordChoice?.url === location.href && captureRecordChoice.key === "";
      select.value = manualChoice ? "" : chooseCapturedRecord(records, {
        selected,
        preferred,
        manual: captureRecordChoice?.url === location.href ? captureRecordChoice.key : ""
      });
      const record = records.get(select.value);
      $2("capture-state").textContent = record ? record.detail ? "详情已捕获" : "仅列表摘要" : manualChoice ? "手动填写" : "等待接口响应";
      if (!record || activeDraft?.siteId === "manual") {
        renderCaptureAttachments();
        return;
      }
      applyRecordCaptureDefaults(recordKey(record));
      const draft = siteMode === "umeng" ? buildUmengDraft(record, umengStackMode, activeProfile || UMENG_PROFILE, readValue("language", "en")) : buildCapturedDraft(record, activeProfile, readValue("language", "en"));
      const update = capturePreviewUpdate(
        activeDraft?.sourceKey,
        draft.sourceKey,
        $2("capture-title").dataset.generated === "true",
        $2("capture-description").dataset.generated === "true"
      );
      activeDraft = draft;
      if (update.title) {
        $2("capture-title").value = draft.title;
        $2("capture-title").dataset.generated = "true";
      }
      if (update.description) {
        $2("capture-description").value = draft.description;
        $2("capture-description").dataset.generated = "true";
      }
      const coverage = record.logCoverage;
      $2("capture-coverage").textContent = siteMode === "umeng" ? `${record.detail ? "已捕获详情" : "请打开崩溃详情"} · 行为日志 ${record.logs.filter((x2) => x2.kind === "behavior").length} 条 · 堆栈 ${record.logs.filter((x2) => x2.kind === "stack").length} 份${coverage ? ` · 明细列表 ${coverage.captured}/${coverage.total}，已加载详情 ${record.logDetailCoverage?.captured || 0}/${coverage.total}（点击其他明细以继续捕获）` : " · 尚未捕获错误明细列表"}` : `${record.detail ? "已捕获详情" : "仅捕获列表摘要，请进入详情页面"} · ${activeProfile.id} · 文本附件 ${(record.attachments || []).length} 份${record.attachmentWarnings?.length ? ` · ${record.attachmentWarnings.join("；")}` : ""}`;
      renderCaptureAttachments();
    }
    __name(renderCapturedRecords, "renderCapturedRecords");
    function captureSelection() {
      const selection = selectedVisibleText(window.getSelection(), root);
      const draft = activeProfile?.captureMode === "text" ? buildPageCaptureDraft(activeProfile, { title: document.title, text: selection, url: location.href }) : buildManualDraft({ title: document.title, text: selection, url: location.href, language: readValue("language", "en") });
      activeDraft = { ...draft, draftId: crypto.randomUUID() };
      $2("capture-title").value = draft.title;
      $2("capture-description").value = draft.description;
      $2("capture-title").dataset.generated = "false";
      $2("capture-description").dataset.generated = "false";
      $2("capture-state").textContent = "已选取";
      renderCaptureAttachments();
      const possible = submittedBugs.find((item) => item.fingerprint === draft.fingerprint && item.api === config.api && item.workspace === config.workspace);
      message(possible ? `可能重复：本地处理列表已有相同网页和选取内容（${possible.identifier || possible.issueId}）。请核对后再创建。` : "已捕获所选文字；请核对并进入 AI 任务创建。", possible ? "warning" : "success");
    }
    __name(captureSelection, "captureSelection");
    async function readRemotePreviewText(value) {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.username || url.password) throw Error("文本预览只接受 HTTPS 地址");
      let body;
      if (typeof window.FastlaneNativeNetwork?.request === "function") {
        const response = await window.FastlaneNativeNetwork.request({
          method: "GET",
          url: url.href,
          responseType: "text",
          timeoutMs: 3e4
        });
        if (response.status < 200 || response.status >= 300) throw Error(`HTTP ${response.status}`);
        body = response.body;
      } else if (typeof GM_xmlhttpRequest === "function") {
        const response = await gmCall({ method: "GET", url: url.href, responseType: "text" });
        if (response.status < 200 || response.status >= 300) throw Error(`HTTP ${response.status}`);
        body = response.responseText;
      } else {
        const response = await fetch(url.href, { credentials: "omit", mode: "cors" });
        if (!response.ok) throw Error(`HTTP ${response.status}`);
        if (Number(response.headers.get("content-length")) > 1e6) throw Error("文件过大");
        body = await response.text();
      }
      if (typeof body !== "string" || body.length > 1e6) throw Error("文件过大或不是文本");
      return body;
    }
    __name(readRemotePreviewText, "readRemotePreviewText");
    function attachmentPreviewDescriptor(item) {
      const name = String(item?.name || "附件");
      const file = item?.file instanceof Blob ? item.file : null;
      const url = safeURL(item?.url);
      const image = !!(item?.image || item?.remoteImage || file?.type.startsWith("image/") || /\.(?:png|jpe?g|gif|webp|bmp)$/i.test(name));
      const text2 = typeof item?.content === "string" || !!file?.type.startsWith("text/") || /\.(?:txt|log|json|csv|md)$/i.test(name);
      if (file) return { kind: image ? "image-file" : text2 ? "text-file" : "unavailable", name, file };
      if (typeof item?.content === "string") return { kind: "text-content", name, content: item.content };
      if (url) return { kind: image ? "image-url" : text2 ? "text-url" : "link", name, url };
      return { kind: "unavailable", name };
    }
    __name(attachmentPreviewDescriptor, "attachmentPreviewDescriptor");
    let attachmentPreviewUrl = "", attachmentPreviewRequest = 0;
    function closeAttachmentPreview() {
      attachmentPreviewRequest++;
      $2("attachment-preview").hidden = true;
      $2("attachment-preview-image").removeAttribute("src");
      if (attachmentPreviewUrl) URL.revokeObjectURL(attachmentPreviewUrl);
      attachmentPreviewUrl = "";
    }
    __name(closeAttachmentPreview, "closeAttachmentPreview");
    async function openAttachmentPreview(item) {
      closeAttachmentPreview();
      const requestId = attachmentPreviewRequest;
      const descriptor = attachmentPreviewDescriptor(item);
      const view = $2("attachment-preview");
      const image = $2("attachment-preview-image");
      const text2 = $2("attachment-preview-text");
      const link2 = $2("attachment-preview-link");
      $2("attachment-preview-title").dataset.i18nIgnore = "";
      $2("attachment-preview-title").textContent = descriptor.name;
      image.hidden = true;
      text2.hidden = true;
      link2.hidden = !descriptor.url;
      if (descriptor.url) link2.href = descriptor.url;
      else link2.removeAttribute("href");
      view.hidden = false;
      $2("attachment-preview-close").focus();
      if (descriptor.kind === "image-url" || descriptor.kind === "image-file") {
        if (descriptor.kind === "image-file") attachmentPreviewUrl = URL.createObjectURL(descriptor.file);
        image.src = descriptor.url || attachmentPreviewUrl;
        image.hidden = false;
        image.onerror = () => {
          if (requestId !== attachmentPreviewRequest) return;
          image.hidden = true;
          text2.textContent = "图片无法加载，可尝试打开原始附件。";
          text2.hidden = false;
        };
        return;
      }
      text2.hidden = false;
      if (descriptor.kind === "text-content") {
        text2.textContent = descriptor.content.slice(0, 2e5) + (descriptor.content.length > 2e5 ? "\n\n（预览仅显示前 200,000 字符）" : "");
        return;
      }
      if (descriptor.kind === "text-file" || descriptor.kind === "text-url") {
        text2.textContent = "正在读取文本…";
        try {
          const content = descriptor.file ? await descriptor.file.slice(0, 2e5).text() : await readRemotePreviewText(descriptor.url);
          const length = descriptor.file?.size || content.length;
          if (requestId === attachmentPreviewRequest) text2.textContent = content.slice(0, 2e5) + (length > 2e5 ? "\n\n（预览仅显示前 200 KB）" : "");
        } catch (_2) {
          if (requestId === attachmentPreviewRequest) text2.textContent = "无法在面板内读取此文本附件。可尝试打开原始附件。";
        }
        return;
      }
      text2.textContent = descriptor.kind === "link" ? "此文件格式暂不支持面板内预览，可打开原始附件。" : "此附件无法预览。";
    }
    __name(openAttachmentPreview, "openAttachmentPreview");
    function renderAttachmentItems(list, items, removable = false, onAdd = null) {
      list.replaceChildren();
      for (const item of items) {
        const row = document.createElement("div");
        row.className = "attachment-item";
        const open = document.createElement("button");
        open.type = "button";
        open.className = "attachment-open";
        const filename = document.createElement("span");
        filename.dataset.i18nIgnore = "";
        filename.textContent = item.name;
        open.append(filename);
        open.setAttribute("aria-label", `查看 ${item.name}`);
        open.onclick = () => {
          void openAttachmentPreview(item);
        };
        row.append(open);
        if (onAdd) {
          const add = document.createElement("button");
          add.type = "button";
          add.textContent = "添加";
          add.setAttribute("aria-label", `添加 ${item.name}`);
          add.onclick = () => onAdd(item);
          row.append(add);
        }
        if (removable && item.remoteImage && item.transform) {
          const toggle = document.createElement("button");
          toggle.type = "button";
          toggle.textContent = item.original ? "原图 · 切换压缩" : "压缩 · 切换原图";
          toggle.onclick = () => {
            item.original = !item.original;
            renderSelectedAttachments();
          };
          row.append(toggle);
        }
        if (removable) {
          const remove = document.createElement("button");
          remove.type = "button";
          remove.textContent = "×";
          remove.setAttribute("aria-label", `移除 ${item.name}`);
          remove.onclick = () => {
            if (item.generated) removedAutoAttachments.add(`${item.attachmentScope}:${item.attachmentKey || item.name}`);
            selectedAttachments = selectedAttachments.filter((value) => value !== item);
            renderSelectedAttachments();
          };
          row.append(remove);
        }
        list.append(row);
      }
    }
    __name(renderAttachmentItems, "renderAttachmentItems");
    function renderCaptureAttachments() {
      if (!root) return;
      const items = siteMode === "bugdone" ? bugs.get($2("bug").value)?.attachments || [] : activeDraft?.attachments || [];
      const list = $2(siteMode === "bugdone" ? "bug-attachments" : "capture-attachments");
      renderAttachmentItems(list, items);
      list.parentElement.hidden = !items.length;
    }
    __name(renderCaptureAttachments, "renderCaptureAttachments");
    function renderSelectedAttachments() {
      if (!root) return;
      renderAttachmentItems($2("selected-attachments"), selectedAttachments, true);
      const key = /* @__PURE__ */ __name((item) => `${item.url || ""}|${item.attachmentKey || item.name || ""}`, "key");
      const available = (taskDraft?.attachments || []).filter((item) => !selectedAttachments.some((selected) => (selected.generated || selected.fromCapture) && key(selected) === key(item)));
      $2("source-attachments").hidden = !available.length;
      renderAttachmentItems($2("available-source-attachments"), available, false, (item) => {
        selectedAttachments.push({
          ...structuredClone(item),
          fromCapture: true,
          generated: false,
          attachmentKey: item.name,
          original: (taskDraft.captureDefaults || capturePreferences(config)).defaultImageMode === "original"
        });
        renderSelectedAttachments();
        message("已添加来源附件，提交任务时上传。", "success");
      });
    }
    __name(renderSelectedAttachments, "renderSelectedAttachments");
    function applyRecordCaptureDefaults(key) {
      if (captureModeRecordKey === key) return;
      captureModeRecordKey = key;
      bugImageMode = config.defaultImageMode;
      umengStackMode = config.defaultLogMode;
      if (!root) return;
      for (const [id2, selected] of [
        ["bug-image-compressed", bugImageMode === "compressed"],
        ["bug-image-original", bugImageMode === "original"],
        ["umeng-stack-summary", umengStackMode === "summary"],
        ["umeng-stack-full", umengStackMode === "full"]
      ]) $2(id2).setAttribute("aria-pressed", String(selected));
    }
    __name(applyRecordCaptureDefaults, "applyRecordCaptureDefaults");
    function preview(force = false) {
      const b2 = bugs.get($2("bug").value);
      if (!b2) return;
      currentId = b2.BugId;
      applyRecordCaptureDefaults(`bugdone:${b2.BugId}`);
      previewFingerprint = JSON.stringify(b2);
      const update = capturePreviewUpdate(
        force ? "" : previewRecordId,
        b2.BugId,
        $2("title").dataset.generated !== "false",
        $2("description").dataset.generated !== "false"
      );
      previewRecordId = b2.BugId;
      if (update.title) {
        $2("title").value = b2.captureRecord ? buildCapturedDraft(b2.captureRecord, activeProfile || BUGDONE_PROFILE, readValue("language", "en")).title : bugTaskTitle(b2);
        $2("title").dataset.generated = "true";
      }
      if (update.description) {
        $2("description").value = description(b2);
        $2("description").dataset.generated = "true";
      }
      $2("share-url").value = configuredShareUrl(b2, activeProfile || BUGDONE_PROFILE);
      renderCaptureAttachments();
      $2("bug-state").textContent = b2.detail ? "详情已就绪" : "等待详情";
      const expected = Number(b2.PicCount) + Number(b2.AttachmentCount);
      $2("warning").textContent = !b2.detail ? "仅捕获列表：请先打开此 Bug 的详情，待出现“✓详情”后提交。" : b2.attachments.length < expected ? `原始记录有 ${expected} 个附件，目前仅捕获 ${b2.attachments.length} 个；请核对附件是否完整。` : "已捕获详情。提交时会先上传截图到 Multica，再创建并指派任务。";
    }
    __name(preview, "preview");
    async function run(action) {
      if (busy) return;
      busy = true;
      root.querySelectorAll("button[data-action]").forEach((x2) => x2.disabled = true);
      try {
        await action();
      } catch (e) {
        message(e.message || String(e), "error");
      } finally {
        busy = false;
        root.querySelectorAll("button[data-action]").forEach((x2) => x2.disabled = false);
      }
    }
    __name(run, "run");
    function renderAgentChoices(c, list) {
      const choices = agentChoices(c, list);
      for (const [id2, label, selected] of [
        ["agent", choices.agents.length ? "选择智能体" : "先读取智能体", choices.selectedAgent],
        ["default-agent", "未设置默认智能体", choices.selectedDefault]
      ]) {
        const select = $2(id2);
        select.replaceChildren();
        const empty = document.createElement("option");
        empty.value = "";
        empty.textContent = label;
        select.append(empty);
        for (const agent of choices.agents) {
          const option = document.createElement("option");
          option.value = agent.id;
          option.textContent = agent.name;
          const avatar = avatarSource(agent.avatar_url, c.api);
          if (avatar) option.dataset.avatar = avatar;
          if (!agent.name.startsWith("已保存的智能体 · ")) option.dataset.i18nIgnore = "";
          select.append(option);
        }
        select.value = selected;
      }
      return choices.agents.length;
    }
    __name(renderAgentChoices, "renderAgentChoices");
    function fillSelect(id2, items, selected, emptyLabel, chooseFirst = false) {
      const select = $2(id2);
      select.replaceChildren();
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = emptyLabel;
      select.append(empty);
      for (const item of items) {
        if (!item?.id || item.is_archived === true) continue;
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name || item.title || item.key || item.id;
        if (id2 !== "api" || item.id !== "https://api.multica.ai") option.dataset.i18nIgnore = "";
        select.append(option);
      }
      if (selected && ![...select.options].some((option) => option.value === selected)) {
        const saved = document.createElement("option");
        saved.value = selected;
        saved.textContent = `已保存 · ${selected}`;
        select.append(saved);
      }
      if (selected && [...select.options].some((option) => option.value === selected)) select.value = selected;
      else if (chooseFirst && select.options.length > 1) select.selectedIndex = 1;
      return select.value;
    }
    __name(fillSelect, "fillSelect");
    function configuredServers() {
      const saved = readValue("servers", []);
      return ["https://api.multica.ai", ...Array.isArray(saved) ? saved : []].filter((value, index, all) => all.indexOf(value) === index);
    }
    __name(configuredServers, "configuredServers");
    function renderServers() {
      const servers = configuredServers().map((api2) => ({ id: api2, name: api2 === "https://api.multica.ai" ? "Multica 官方 · https://api.multica.ai" : api2 }));
      if (config.api && !servers.some((item) => item.id === config.api)) servers.push({ id: config.api, name: config.api });
      fillSelect("api", servers, config.api, "选择 API 服务", true);
      const add = document.createElement("option");
      add.value = "__add__";
      add.textContent = "＋ 添加自建服务器";
      $2("api").append(add);
    }
    __name(renderServers, "renderServers");
    let avatarRequest;
    async function syncAgentAvatars() {
      if (avatarRequest || connectionPhase !== "connected" || $2("launch").getAttribute("aria-expanded") !== "true") return;
      const job = {};
      avatarRequest = job;
      try {
        const c = settings(), key = `catalog:${c.api}:${c.workspace}`;
        const tag = connectionCacheTag(c.api, c.token);
        if (readValue(`connection-tag:${c.api}`, "") !== tag) return;
        const cached = readValue(key, null);
        if (!cached?.agents?.length) return;
        const latest = await refreshAgentAvatars(cached, request(c));
        if (job !== avatarRequest || connectionPhase !== "connected" || $2("workspace").value !== c.workspace || connectionCacheTag($2("api").value, $2("token").value.trim()) !== tag) return;
        const current = readValue(key, null);
        if (!current || readValue(`connection-tag:${c.api}`, "") !== tag) return;
        const save = latest !== cached && current.avatarsCheckedAt === cached.avatarsCheckedAt;
        const catalog = save ? latest : current;
        if (save) writeValue(key, catalog);
        const images = new Map(catalog.agents.filter(Boolean).map((a) => [a.id, avatarSource(a.avatar_url, c.api)]));
        let changed = false;
        for (const id2 of ["agent", "default-agent"]) {
          for (const option of $2(id2).options) {
            const image = images.get(option.value);
            if (image === void 0 || image === (option.dataset.avatar || "")) continue;
            if (image) option.dataset.avatar = image;
            else delete option.dataset.avatar;
            changed = true;
          }
        }
        if (changed && !$2("view-processing").hidden) board?.render();
      } catch (error) {
        debug("头像同步失败，保留本地目录", { errorType: error.name }, "warn");
      } finally {
        if (avatarRequest === job) avatarRequest = null;
      }
    }
    __name(syncAgentAvatars, "syncAgentAvatars");
    function applyCatalog(c, data) {
      avatarRequest = null;
      const sameContext = c.api === config.api && c.workspace === config.workspace;
      const project = sameContext && data.projects.some((item) => item.id === config.project) ? config.project : "";
      const agent = sameContext && data.agents.some((item) => item.id === config.agent) ? config.agent : "";
      const defaultAgent = sameContext && data.agents.some((item) => item.id === config.defaultAgent) ? config.defaultAgent : "";
      const projectContext = `${c.api}:${c.workspace}`, projectSelect = $2("task-project");
      const keepProject = projectSelect.dataset.userEdited === "true" && projectSelect.dataset.context === projectContext;
      fillSelect("default-project", data.projects, project, "不指定项目", !sameContext || !config.projectCustomized);
      fillSelect("task-project", data.projects, keepProject ? projectSelect.value : project, "无项目", !keepProject && (!sameContext || !config.projectCustomized));
      projectSelect.dataset.context = projectContext;
      projectSelect.dataset.userEdited = String(keepProject);
      renderAgentChoices({ ...c, agent, defaultAgent }, data.agents);
      if ((!sameContext || !config.defaultAgentCustomized) && !$2("default-agent").value && $2("default-agent").options.length > 1) $2("default-agent").selectedIndex = 1;
      if ((!sameContext || !config.defaultAgentCustomized) && !$2("agent").value && $2("agent").options.length > 1) $2("agent").selectedIndex = 1;
      const label = sameContext ? config.label || "" : "";
      fillSelect("default-label", data.labels, label, "不指定标签");
      const labelContext = `${c.api}:${c.workspace}`, labelSelect = $2("task-label");
      const keepEdited = labelSelect.dataset.userEdited === "true" && labelSelect.dataset.context === labelContext;
      fillSelect("task-label", data.labels, keepEdited ? labelSelect.value : resolveProfileLabel(taskDraft ? taskDraft.profile : activeProfile, { ...c, label }).value, "无标签");
      labelSelect.dataset.context = labelContext;
      labelSelect.dataset.userEdited = String(keepEdited);
    }
    __name(applyCatalog, "applyCatalog");
    function applyTaskDefaultLabel(profile2 = activeProfile) {
      const c = { ...config, api: $2("api").value, workspace: $2("workspace").value, label: $2("default-label").value };
      const result = resolveProfileLabel(profile2, c), catalog = readValue(`catalog:${c.api}:${c.workspace}`, {}) || {};
      fillSelect("task-label", catalog.labels || [], result.value, "无标签");
      $2("task-label").dataset.userEdited = "false";
      $2("task-label").dataset.context = `${c.api}:${c.workspace}`;
      if (result.warning) message(result.warning, "warning");
    }
    __name(applyTaskDefaultLabel, "applyTaskDefaultLabel");
    async function loadWorkspaceData(c) {
      const paths = [["projects", "/api/projects"], ["agents", "/api/agents"], ["labels", "/api/labels"]];
      const results = await Promise.all(paths.map(async ([key, path]) => {
        const response = await request(c)("GET", path);
        if (response.status !== 200) throw Error(`读取${key}失败（HTTP ${response.status}）`);
        return [key, listItems(response.data, key)];
      }));
      const data = { ...Object.fromEntries(results), avatarsCheckedAt: Date.now() };
      applyCatalog(c, data);
      writeValue(`catalog:${c.api}:${c.workspace}`, data);
      if (!$2("view-processing").hidden) board?.render();
      return data;
    }
    __name(loadWorkspaceData, "loadWorkspaceData");
    async function connect() {
      let tag;
      setConnectionPhase("connecting");
      try {
        const c = validateConnection({ api: $2("api").value, token: $2("token").value, workspace: "" });
        tag = connectionCacheTag(c.api, c.token);
        message("正在连接并读取工作区…");
        const response = await request(c)("GET", "/api/workspaces");
        if (response.status !== 200) throw Error(`连接失败（HTTP ${response.status}），请检查地址和令牌`);
        const workspaces = listItems(response.data, "workspaces");
        const preferred = workspaces.some((item) => item.id === config.workspace) ? config.workspace : "";
        const selected = fillSelect("workspace", workspaces, preferred, "选择工作区", true);
        if (!selected) throw Error("连接成功，但此账号没有可用工作区");
        const scoped = { ...c, workspace: selected };
        await loadWorkspaceData(scoped);
        config = {
          ...config,
          ...scoped,
          workspace: selected,
          project: $2("default-project").value,
          defaultAgent: $2("default-agent").value,
          agent: $2("agent").value,
          label: $2("default-label").value
        };
        persistConfig(config);
        writeValue(`workspaces:${c.api}`, workspaces);
        writeValue(`connection-tag:${c.api}`, tag);
        setConnectionPhase("connected", tag);
        message(`连接成功，已读取 ${workspaces.length} 个工作区及当前工作区的选项。`, "success");
      } catch (error) {
        setConnectionPhase("error", tag);
        throw error;
      }
    }
    __name(connect, "connect");
    async function connectIfNeeded() {
      if (!$2("token").value.trim() || $2("api").value === "__add__") {
        setConnectionPhase("idle");
        return;
      }
      const c = { api: $2("api").value, token: $2("token").value, workspace: $2("workspace").value };
      const tag = connectionCacheTag(c.api, c.token);
      setConnectionPhase("connecting", tag);
      const workspaces = readValue(`workspaces:${c.api}`, null);
      const catalog = readValue(`catalog:${c.api}:${c.workspace}`, null);
      try {
        if (needsCatalogRefresh(c, readValue(`connection-tag:${c.api}`, ""), workspaces, catalog)) {
          await connect();
          return;
        }
        await verifyConnection(request({ ...c, workspace: "" }));
        fillSelect("workspace", workspaces, c.workspace, "选择工作区", true);
        applyCatalog(c, catalog);
        config = {
          ...config,
          ...c,
          project: $2("default-project").value,
          defaultAgent: $2("default-agent").value,
          agent: $2("agent").value,
          label: $2("default-label").value
        };
        persistConfig(config);
        setConnectionPhase("connected", tag);
        void syncAgentAvatars();
        message("连接已验证，已恢复本地选项；需要更新时点击刷新。", "success");
      } catch (error) {
        setConnectionPhase("error", tag);
        throw error;
      }
    }
    __name(connectIfNeeded, "connectIfNeeded");
    async function submit() {
      if (!taskDraft) taskDraft = snapshotTaskDraft(buildTypedManualDraft({ title: $2("task-title").value, description: $2("task-description").value, url: location.href }));
      if (needsCapturedDetail(taskDraft) && !taskDraft.detail) throw Error("任务草稿只有列表摘要，请先打开详情并重新进入任务创建");
      const c = settings();
      c.project = $2("task-project").value;
      c.projectAlias = $2("task-project").selectedOptions[0]?.textContent || "";
      if (!$2("agent-task").checked) throw Error("当前桥接只支持智能体任务");
      const body = buildIssueBody({
        title: $2("task-title").value,
        description: $2("task-description").value,
        agent: c.agent,
        project: c.project,
        status: $2("task-status").value,
        priority: $2("task-priority").value,
        label: $2("task-label").value,
        startDate: $2("task-start").value,
        dueDate: $2("task-due").value
      });
      const draft = { ...taskDraft, title: body.title }, attachments2 = [...selectedAttachments];
      const lockName = draft.legacyBug ? cacheKey(c, draft.legacyBug.BugId) : `multica-draft:${c.api}:${c.workspace}:${draft.sourceKey || draft.draftId}`;
      const create = /* @__PURE__ */ __name(() => submitTaskOnce({
        c,
        draft,
        body,
        api: request(c),
        get: readValue,
        set: writeValue,
        prepareBody: /* @__PURE__ */ __name((value) => prepareSelectedAttachments(c, value, attachments2), "prepareBody")
      }), "create");
      message("正在检查重复任务，确认不存在后上传附件并创建…");
      const result = navigator.locks ? await navigator.locks.request(lockName, create) : await create();
      syncHistory();
      rememberSubmittedDraft(draft, result.issue, c);
      renderProcessing();
      if (siteMode === "bugdone") renderBugs();
      const text2 = `${result.existing ? "已找到并复用已有任务，未重复创建" : "任务已创建并指派"}：${result.issue.identifier || ""}
任务 ID：${result.issue.id}`;
      if (!result.existing) showSuccess(text2);
      const notes = [];
      if (issueLabelState(result.issue, body.label_ids?.[0]) === "missing") notes.push(result.existing ? "复用任务未带当前所选标签，请在 Multica 中添加。" : "创建响应未包含所选标签，请在 Multica 中核对。");
      const profile2 = profileRegistry().find((p) => p.id === draft.siteId) || draft.profile;
      const actions = await runProfilePostActions(
        profile2,
        { siteId: draft.siteId, sourceUrl: draft.sourceUrl, bug: draft.legacyBug, existing: result.existing },
        { "bugdone.start-processing": /* @__PURE__ */ __name((context) => startBugDoneProcessing(context.bug, bugDoneForm), "bugdone.start-processing") }
      );
      for (const action of actions) {
        if (action.kind === "started" || action.kind === "already-processing") {
          notes.push("BugDone 状态已确认为「处理中」。");
          const bug = bugs.get(draft.legacyBug?.BugId);
          if (bug) {
            bug.StrBugStatus = "处理中";
            if (bug.captureRecord?.fields) bug.captureRecord.fields.state = "处理中";
            renderBugs();
          }
        } else if (action.kind === "error") notes.push(`BugDone 状态同步未确认：${action.message}。Multica 任务已创建，请到 BugDone 核对。`);
        else notes.push(`BugDone 当前为「${action.state}」，未自动修改。`);
      }
      const warning = result.existing || issueLabelState(result.issue, body.label_ids?.[0]) === "missing" || actions.some((x2) => !["started", "already-processing"].includes(x2.kind));
      message([text2, ...notes].join("\n"), warning ? "warning" : "success");
      if ($2("continue-create").checked) {
        taskDraft = null;
        if (activeDraft?.siteId === "manual") activeDraft = null;
        selectedAttachments = [];
        renderSelectedAttachments();
        $2("task-title").value = "";
        $2("task-description").value = "";
        switchTab("bug");
      }
    }
    __name(submit, "submit");
    function switchTab(name, focus = false) {
      closeAgentMenu();
      root.querySelectorAll('[role="tab"]').forEach((tab) => {
        const selected = tab.dataset.tab === name;
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
        if (selected && focus) tab.focus();
      });
      root.querySelectorAll('[role="tabpanel"]').forEach((panel) => {
        panel.hidden = panel.id !== `view-${name}`;
      });
      $2("bug-action-bar").hidden = name !== "bug";
      if (name === "processing") {
        renderProcessing();
        void refreshProcessingStatuses();
      } else board?.pause();
      if (name === "profiles") $2("profile-json").dispatchEvent(new Event("catalogrefresh"));
      persistPanelSessionState({ tab: name });
      if (["multica", "settings", "processing"].includes(name)) void syncAgentAvatars();
    }
    __name(switchTab, "switchTab");
    function showToast(text2, { kind = "success", title = "创建成功", mark = "✓", duration = 5500 } = {}) {
      const box = $2("success");
      box.dataset.kind = kind;
      box.querySelector(".success-mark").textContent = mark;
      box.querySelector("strong").textContent = title;
      box.querySelector(".success-copy").textContent = text2;
      box.hidden = false;
      box.classList.remove("success-pop");
      void box.offsetWidth;
      box.classList.add("success-pop");
      try {
        if (typeof box.showPopover === "function" && !box.matches(":popover-open")) box.showPopover();
      } catch (_2) {
      }
      clearTimeout(showToast.timer);
      showToast.timer = setTimeout(() => {
        try {
          if (box.matches(":popover-open")) box.hidePopover();
        } catch (_2) {
        }
        box.hidden = true;
      }, duration);
    }
    __name(showToast, "showToast");
    function showSuccess(text2) {
      showToast(text2);
    }
    __name(showSuccess, "showSuccess");
    function captureQuotes() {
      const bugMode = siteMode === "bugdone", language = readValue("language", "en");
      const current = [$2(bugMode ? "title" : "capture-title").value, $2(bugMode ? "description" : "capture-description").value].filter(Boolean).join("\n");
      const records = bugMode ? bugs : siteMode === "umeng" ? umengState.records : capturedRecords;
      const choices = Array.from(records.values(), (record) => ({
        label: bugMode ? record.BugTitle || record.BugCode : record.title || record.number || record.recordId,
        text: /* @__PURE__ */ __name(() => {
          if (bugMode) return [record.BugTitle, description(record)].filter(Boolean).join("\n");
          const draft = siteMode === "umeng" ? buildUmengDraft(record, umengStackMode, activeProfile || UMENG_PROFILE, language) : buildCapturedDraft(record, activeProfile, language);
          return [draft.title, draft.description].filter(Boolean).join("\n");
        }, "text")
      }));
      return { current, choices };
    }
    __name(captureQuotes, "captureQuotes");
    function renderProcessing() {
      board || (board = createBoard({
        root,
        $: $2,
        settings,
        request,
        readValue,
        writeValue,
        profileRegistry,
        showToast,
        uploadLocalAttachment,
        openAttachmentPreview,
        captureQuotes,
        syncHistory,
        items: /* @__PURE__ */ __name(() => submittedBugs, "items"),
        remove: /* @__PURE__ */ __name((item) => {
          syncHistory();
          forgetSubmitted(item);
          if (siteMode === "bugdone") renderBugs();
        }, "remove")
      }));
      board.render();
    }
    __name(renderProcessing, "renderProcessing");
    function refreshProcessingStatuses(force = false) {
      return board?.refresh(force);
    }
    __name(refreshProcessingStatuses, "refreshProcessingStatuses");
    const mount = createMount({
      get siteMode() {
        return siteMode;
      },
      get SCRIPT_VERSION() {
        return SCRIPT_VERSION;
      },
      get initialPanelIntent() {
        return initialPanelIntent;
      },
      get debug() {
        return debug;
      },
      get bugs() {
        return bugs;
      },
      get capturedRecords() {
        return capturedRecords;
      },
      get umengState() {
        return umengState;
      },
      get currentId() {
        return currentId;
      },
      set currentId(value) {
        currentId = value;
      },
      get root() {
        return root;
      },
      set root(value) {
        root = value;
      },
      get activeDraft() {
        return activeDraft;
      },
      set activeDraft(value) {
        activeDraft = value;
      },
      get taskDraft() {
        return taskDraft;
      },
      set taskDraft(value) {
        taskDraft = value;
      },
      get selectedAttachments() {
        return selectedAttachments;
      },
      set selectedAttachments(value) {
        selectedAttachments = value;
      },
      get captureRecordChoice() {
        return captureRecordChoice;
      },
      set captureRecordChoice(value) {
        captureRecordChoice = value;
      },
      get pagePreviewContext() {
        return pagePreviewContext;
      },
      set pagePreviewContext(value) {
        pagePreviewContext = value;
      },
      get attachmentDraftKey() {
        return attachmentDraftKey;
      },
      set attachmentDraftKey(value) {
        attachmentDraftKey = value;
      },
      get umengStackMode() {
        return umengStackMode;
      },
      set umengStackMode(value) {
        umengStackMode = value;
      },
      get bugImageMode() {
        return bugImageMode;
      },
      set bugImageMode(value) {
        bugImageMode = value;
      },
      get removedAutoAttachments() {
        return removedAutoAttachments;
      },
      get hasGMStorage() {
        return storage.hasGMStorage;
      },
      get storageFailed() {
        return storage.failed;
      },
      get readValue() {
        return readValue;
      },
      get writeValue() {
        return writeValue;
      },
      get updateMenuLanguage() {
        return (language) => menus?.setLanguage(language);
      },
      get customProfiles() {
        return customProfiles;
      },
      set customProfiles(value) {
        customProfiles = value;
      },
      get activeProfile() {
        return activeProfile;
      },
      get builtinOverrides() {
        return builtinOverrides;
      },
      set builtinOverrides(value) {
        builtinOverrides = value;
      },
      get profileRegistry() {
        return profileRegistry;
      },
      get config() {
        return config;
      },
      set config(value) {
        config = value;
      },
      get launchPosition() {
        return launchPosition;
      },
      set launchPosition(value) {
        launchPosition = value;
      },
      get connectionPhase() {
        return connectionPhase;
      },
      get setConnectionPhase() {
        return setConnectionPhase;
      },
      get setNativeAIVisibility() {
        return setNativeAIVisibility;
      },
      get watchNativeAI() {
        return watchNativeAI;
      },
      get $() {
        return $2;
      },
      get syncPageLayout() {
        return syncPageLayout;
      },
      get openPanel() {
        return openPanel;
      },
      get closePanel() {
        return closePanel;
      },
      get applyPanelMode() {
        return applyPanelMode;
      },
      get collect() {
        return collect;
      },
      get captureHookFailed() {
        return captureHookFailed;
      },
      get syncEntryVisibility() {
        return syncEntryVisibility;
      },
      get renderPageCapturePreview() {
        return renderPageCapturePreview;
      },
      get syncCaptureUI() {
        return syncCaptureUI;
      },
      get refreshCaptureRuntime() {
        return refreshCaptureRuntime;
      },
      get message() {
        return message;
      },
      get persistConfig() {
        return persistConfig;
      },
      get persistConnectionSettings() {
        return persistConnectionSettings;
      },
      get prepareBugDoneImages() {
        return prepareBugDoneImages;
      },
      get renderCapturedRecords() {
        return renderCapturedRecords;
      },
      get captureSelection() {
        return captureSelection;
      },
      get closeAttachmentPreview() {
        return closeAttachmentPreview;
      },
      get renderCaptureAttachments() {
        return renderCaptureAttachments;
      },
      get renderSelectedAttachments() {
        return renderSelectedAttachments;
      },
      get preview() {
        return preview;
      },
      get run() {
        return run;
      },
      get renderAgentChoices() {
        return renderAgentChoices;
      },
      get fillSelect() {
        return fillSelect;
      },
      get configuredServers() {
        return configuredServers;
      },
      get renderServers() {
        return renderServers;
      },
      get applyCatalog() {
        return applyCatalog;
      },
      get syncAgentAvatars() {
        return syncAgentAvatars;
      },
      get applyTaskDefaultLabel() {
        return applyTaskDefaultLabel;
      },
      get loadWorkspaceData() {
        return loadWorkspaceData;
      },
      get connect() {
        return connect;
      },
      get connectIfNeeded() {
        return connectIfNeeded;
      },
      get submit() {
        return submit;
      },
      get switchTab() {
        return switchTab;
      },
      get renderProcessing() {
        return renderProcessing;
      },
      get refreshProcessingStatuses() {
        return refreshProcessingStatuses;
      }
    });
    function mountWithDiagnostics() {
      try {
        mount();
      } catch (e) {
        debug("界面挂载失败", { errorType: e.name }, "error");
      }
    }
    __name(mountWithDiagnostics, "mountWithDiagnostics");
    function scheduleDelayedMount() {
      if (uiScheduled) return;
      uiScheduled = true;
      debug("页面已就绪，安排延迟初始化", { delayMs: UI_DELAY_MS });
      setTimeout(/* @__PURE__ */ __name(function delayedFunction() {
        uiScheduled = false;
        if (!entryShouldShow(config.entryVisibility, activeProfile)) {
          debug("入口按显示范围隐藏", { mode: config.entryVisibility });
          return;
        }
        debug("延迟回调已执行", { bodyReady: !!document.body });
        if (!document.body) {
          uiScheduled = false;
          debug("页面主体尚不可用，等待后重试", {}, "warn");
          setTimeout(scheduleDelayedMount, 300);
          return;
        }
        if (!document.getElementById("bugdone-multica-bridge")) mountWithDiagnostics();
      }, "delayedFunction"), UI_DELAY_MS);
    }
    __name(scheduleDelayedMount, "scheduleDelayedMount");
    function openWorkbenchFromCommand(tab = "multica") {
      if (!document.body) {
        document.addEventListener("DOMContentLoaded", () => openWorkbenchFromCommand(tab), { once: true });
        return;
      }
      if (!root) mountWithDiagnostics();
      if (!root || !$2("panel")) return;
      openPanel();
      switchTab(tab, true);
      if (config.token && config.api) void run(connectIfNeeded);
    }
    __name(openWorkbenchFromCommand, "openWorkbenchFromCommand");
    window.addEventListener("keydown", (event) => {
      if (root || event.repeat || event.isComposing || !shortcutMatches(event, config.shortcut)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      openWorkbenchFromCommand();
    }, true);
    menus = createLocalizedMenus({
      register: typeof GM_registerMenuCommand === "function" ? GM_registerMenuCommand : null,
      unregister: typeof GM_unregisterMenuCommand === "function" ? GM_unregisterMenuCommand : null,
      open: openWorkbenchFromCommand,
      initialLanguage: readValue("language", "en")
    });
    if (document.readyState !== "loading") scheduleDelayedMount();
    else {
      debug("等待 DOMContentLoaded，再延迟初始化");
      document.addEventListener("DOMContentLoaded", scheduleDelayedMount, { once: true });
    }
  }
  __name(startApp, "startApp");

  // src/index.js
  if (typeof window !== "undefined" && siteModeForUrl(window.location.href) !== "unsupported") startApp();
})();
