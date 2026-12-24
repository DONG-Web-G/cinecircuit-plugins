// Generated from tools/subtitlemanualupload. See README.md for attribution.
const { ref, computed, nextTick, openBlock, createElementBlock, Fragment, createTextVNode, toDisplayString, renderList, resolveComponent, createBlock, withCtx, createVNode, normalizeClass, createElementVNode, createCommentVNode, mergeProps, withModifiers, onMounted, onUnmounted, unref, watch, inject, reactive, isRef } = globalThis.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__;
function unwrapResponse(response) {
  if (response && Object.prototype.hasOwnProperty.call(response, "data") && response.success !== void 0) {
    return response.data;
  }
  return (response == null ? void 0 : response.data) ?? response;
}
function mediaLabel(media) {
  if (!media) return "";
  return media.year ? `${media.title} (${media.year})` : `${media.title || ""}`;
}
function targetLabel(target) {
  return (target == null ? void 0 : target.label) || (target == null ? void 0 : target.target_label) || "";
}
function formatMediaType(type) {
  return type === "tv" ? "剧集" : "电影";
}
function rarDependencyModeLabel(mode) {
  if (mode === "container_install") return "容器内自动安装";
  if (mode === "mapped_binary") return "宿主机映射文件";
  return "仅检测";
}
function seasonLabel(season) {
  const value = Number(season || 0);
  return value === 0 ? "特别篇" : `第 ${value} 季`;
}
function compactTargetName(target) {
  if (!target) return "";
  if (target.media_type !== "tv") return target.basename || targetLabel(target);
  const season = Number(target.season || 0);
  const episode = Number(target.episode || 0);
  if (season && episode) {
    const code = `S${String(season).padStart(2, "0")}E${String(episode).padStart(2, "0")}`;
    const name = target.basename || targetLabel(target);
    const title = name.replace(new RegExp(`(?:^|[ ._-]+)${code}(?!\\d)`, "i"), "").replace(/^[ ._-]+/, "");
    return title ? `${code} · ${title}` : code;
  }
  return target.basename || targetLabel(target);
}
function mediaStat(media) {
  const count = Number((media == null ? void 0 : media.local_count) || 0);
  if ((media == null ? void 0 : media.media_type) === "tv") {
    const seasonCount = Number((media == null ? void 0 : media.season_count) || 0);
    return `${seasonCount || "-"} 季 · ${count} 集本地资源`;
  }
  return `${count || 1} 个本地资源`;
}
function historyMediaStat(item) {
  const subtitleCount = Number((item == null ? void 0 : item.subtitle_count) || 0);
  const targetCount = Number((item == null ? void 0 : item.target_count) || 0);
  if ((item == null ? void 0 : item.media_type) === "tv") return `${targetCount} 集 · ${subtitleCount} 个外挂字幕`;
  return `${subtitleCount} 个外挂字幕`;
}
function formatBytes(value) {
  const size = Number(value || 0);
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`;
  if (size >= 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${size} B`;
}
function formatOffset(value) {
  const number = Number(value || 0);
  return `${number >= 0 ? "+" : ""}${number.toFixed(3)}s`;
}
function timelineBaseText(base2) {
  const value = String(base2 || "");
  if (value.startsWith("embedded:")) return "内嵌字幕基准";
  if (value === "audio:rms" || value === "audio:rms:cache") return "RMS 音频检测（低精度）";
  if (value === "audio:webrtc" || value === "audio:webrtc:cache") return "WebRTC 音频检测";
  if (value.startsWith("audio:")) return "音频基准";
  return value || "未知基准";
}
function timelineConfidenceText(value) {
  const known = {
    high: "高可信",
    medium: "中可信",
    low: "低可信",
    rejected: "已拒绝"
  };
  return known[value] || value || "未知可信度";
}
function timelineRiskText(value) {
  const known = {
    offset_over_120s: "偏移超过 120s",
    offset_over_configured_max: "超过配置最大偏移",
    low_score: "匹配分数过低",
    weak_score_margin: "最佳与次优差距过小",
    unstable_subtitle_activity: "字幕活动区间异常",
    unusual_scale_factor: "帧率比例异常"
  };
  return known[value] || value;
}
function timelineResultText(item) {
  const timeline = (item == null ? void 0 : item.timeline) || {};
  if (!timeline.enabled) return "未启用智能调轴";
  const base2 = timelineBaseText(timeline.base);
  if (timeline.kept_original) return "调轴低可信，已保留原始时间轴";
  if (timeline.applied) {
    return `已调轴 ${formatOffset(timeline.offset_seconds)} · ${base2}`;
  }
  return `未调整：偏移 ${formatOffset(timeline.offset_seconds)} 小于阈值 · ${base2}`;
}
function timelineMetaItems(item) {
  const timeline = (item == null ? void 0 : item.timeline) || item || {};
  if (!timeline.enabled) return [];
  const items = [];
  if (timeline.confidence) items.push(`置信度：${timelineConfidenceText(timeline.confidence)}`);
  if (timeline.score_margin !== void 0) items.push(`差距：${Number(timeline.score_margin || 0).toFixed(3)}`);
  if (timeline.active_ratio !== void 0) items.push(`活动：${(Number(timeline.active_ratio || 0) * 100).toFixed(1)}%`);
  (timeline.risk_flags || []).forEach((flag) => items.push(timelineRiskText(flag)));
  return items;
}
function readableErrorDetail(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value.map((item) => readableErrorDetail(item)).filter(Boolean).join("；");
  }
  if (typeof value === "object") {
    const direct = value.message || value.msg || value.detail || value.reason || value.error;
    if (direct) return readableErrorDetail(direct);
    const parts = [];
    if (Array.isArray(value.loc) && value.loc.length) parts.push(value.loc.join("."));
    if (value.type) parts.push(value.type);
    if (parts.length) return parts.join("：");
    try {
      return JSON.stringify(value, null, 0);
    } catch (_) {
      return String(value);
    }
  }
  return String(value);
}
function errorMessage(err, fallback) {
  var _a, _b, _c, _d, _e, _f;
  return readableErrorDetail(
    ((_b = (_a = err == null ? void 0 : err.response) == null ? void 0 : _a.data) == null ? void 0 : _b.detail) || ((_d = (_c = err == null ? void 0 : err.response) == null ? void 0 : _c.data) == null ? void 0 : _d.message) || ((_e = err == null ? void 0 : err.data) == null ? void 0 : _e.detail) || ((_f = err == null ? void 0 : err.data) == null ? void 0 : _f.message) || (err == null ? void 0 : err.message) || fallback
  );
}
function buildOutputName(target, item) {
  if (!target) return "";
  const basename = target.basename || "subtitle";
  const suffix = (item == null ? void 0 : item.language_suffix) || "und";
  let ext = (item == null ? void 0 : item.ext) || ".srt";
  if (!ext.startsWith(".")) ext = `.${ext}`;
  return `${basename}.${suffix}${ext.toLowerCase()}`;
}
function resolvePluginBase(pluginBase) {
  const raw = typeof pluginBase === "function" ? pluginBase() : (pluginBase == null ? void 0 : pluginBase.value) ?? pluginBase;
  return raw || "plugin/SubtitleManualUpload";
}
function createSubtitleManualUploadApi(api, pluginBase) {
  const get = (endpoint) => api.get(`${resolvePluginBase(pluginBase)}${endpoint}`);
  const post = (endpoint, payload) => api.post(`${resolvePluginBase(pluginBase)}${endpoint}`, payload);
  return {
    unwrapResponse,
    clearSubtitles(payload) {
      return post("/clear_subtitles", payload);
    },
    timelineFixExisting(payload) {
      return post("/timeline_fix_existing", payload);
    },
    restoreSubtitleBackup(payload) {
      return post("/restore_subtitle_backup", payload);
    },
    aiTasks(payload) {
      return post("/ai_tasks", payload);
    },
    timelineTasks(payload) {
      return post("/timeline_tasks", payload);
    },
    aiSubmit(payload) {
      return post("/ai_submit", payload);
    },
    aiCancel(payload) {
      return post("/ai_cancel", payload);
    },
    aiRestart(payload) {
      return post("/ai_restart", payload);
    },
    status() {
      return get("/status");
    },
    autoTransferQueue() {
      return get("/auto_transfer_queue");
    },
    retryAutoTransferTask(payload) {
      return post("/auto_transfer_queue/retry", payload);
    },
    clearAutoTransferHistory(payload = {}) {
      return post("/auto_transfer_queue/clear_history", payload);
    },
    onlineStatus() {
      return get("/online_status");
    },
    refreshIndex(payload = {}) {
      return post("/refresh_index", payload);
    },
    search(params) {
      return get(`/search?${params.toString()}`);
    },
    matchHistory(params) {
      return get(`/match_history?${params.toString()}`);
    },
    targets(params) {
      return get(`/targets?${params.toString()}`);
    },
    deleteSubtitle(payload) {
      return post("/delete_subtitle", payload);
    },
    onlineManualLinks(payload) {
      return post("/online_manual_links", payload);
    },
    onlineSearchProvider(payload) {
      return post("/online_search_provider", payload);
    },
    onlineAiSubmit(payload) {
      return post("/online_ai_submit", payload);
    },
    onlineDownloadPreview(payload) {
      return post("/online_download_preview", payload);
    },
    prepareUpload(formData) {
      return post("/prepare_upload", formData);
    },
    applyUpload(payload) {
      return post("/apply_upload", payload);
    }
  };
}
const INSTALL_HINT = "请先安装并启用";
function buildAiStatusDetail(aiStatus = {}) {
  const message = String((aiStatus == null ? void 0 : aiStatus.message) || "").trim();
  const needsInstallHint = message === "插件未启用" || message === "请先安装并启用 AI字幕生成(联动版)";
  if (!needsInstallHint) return message || "请先安装并启用 AI字幕生成(联动版)";
  return message === "插件未启用" ? `${message}，${INSTALL_HINT}` : INSTALL_HINT;
}
function buildAiSummaryText({ aiEnabled, aiAvailable, aiStatus, aiSummary }) {
  const pluginName = (aiStatus == null ? void 0 : aiStatus.plugin_name) || "AI字幕生成(联动版)";
  if (!aiEnabled) return "AI 字幕联动";
  if (!aiAvailable) return pluginName;
  const summary = aiSummary || {};
  const parts = [];
  if (summary.in_progress) parts.push(`${summary.in_progress} 个生成中`);
  if (summary.pending) parts.push(`${summary.pending} 个排队`);
  if (summary.failed) parts.push(`${summary.failed} 个失败`);
  if (summary.completed) parts.push(`${summary.completed} 个完成`);
  if (summary.ignored) parts.push(`${summary.ignored} 个忽略`);
  if (summary.no_audio) parts.push(`${summary.no_audio} 个无音轨`);
  if (summary.cancelled) parts.push(`${summary.cancelled} 个取消`);
  return parts.length ? `AI：${parts.join(" / ")}` : `${pluginName}：暂无当前资源任务`;
}
const EMPTY_AI_TASK_DATA = {
  summary: { total: 0, active: 0, pending: 0, in_progress: 0, completed: 0, ignored: 0, no_audio: 0, failed: 0, cancelled: 0 }
};
const aiRestartSourceOptions = [
  { title: "沿用原任务来源", value: "reuse" },
  { title: "自动选择", value: "auto" },
  { title: "选中外挂字幕", value: "matched_external" },
  { title: "本地外挂字幕", value: "local_external" },
  { title: "视频内嵌字幕", value: "embedded" },
  { title: "音轨 ASR", value: "asr" }
];
function createEmptyAiTaskData(current = {}) {
  return {
    ...current,
    summary: { ...EMPTY_AI_TASK_DATA.summary },
    tasks: [],
    task_by_target: {},
    tasks_by_target: {}
  };
}
function useAiTasks({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  status,
  visibleTargets,
  selectedMedia,
  selectedSeason,
  selectedTargets,
  batchUploadTargets,
  targetById,
  isLocked,
  lockedTargetPayload,
  isStreamTarget: isStreamTarget2,
  formatBytes: formatBytes2
}) {
  const aiSubmitting = ref(false);
  const aiCancelling = ref(false);
  const aiTasksLoading = ref(false);
  const aiTaskDialog = ref(false);
  const aiTaskDialogTarget = ref(null);
  const aiTaskScopeTargets = ref([]);
  const aiTaskLoadToken = ref(0);
  const aiRestartSourcePolicy = ref("reuse");
  const aiRestartSubtitlePath = ref("");
  const aiSelectedTaskIds = ref([]);
  const aiStatusStripRef = ref(null);
  const aiTaskData = ref(createEmptyAiTaskData());
  let aiTaskTimer = null;
  const aiStatus = computed(() => {
    var _a;
    return aiTaskData.value.status || ((_a = status.value) == null ? void 0 : _a.ai_subtitle) || {};
  });
  const aiEnabled = computed(() => aiStatus.value.enabled !== false);
  const aiAvailable = computed(() => aiEnabled.value && aiStatus.value.available === true);
  const aiSummary = computed(() => aiTaskData.value.summary || {});
  const aiHasActiveTasks = computed(() => Number(aiSummary.value.active || 0) > 0);
  const aiBatchCancelTargets = computed(() => batchUploadTargets.value.filter((target) => isAiTaskActive(aiTaskForTarget(target))));
  const aiCapableBatchTargets = computed(() => batchUploadTargets.value.filter((target) => !isStreamTarget2(target)));
  const aiBatchLabel = computed(() => {
    var _a;
    if (((_a = selectedMedia.value) == null ? void 0 : _a.media_type) !== "tv") return "AI 生成字幕";
    if (selectedTargets.value.length) return `AI 生成选中 ${selectedTargets.value.length} 集`;
    return selectedSeason.value === "all" ? "AI 生成全部季" : "AI 生成本季";
  });
  const aiSummaryText = computed(() => buildAiSummaryText({
    aiEnabled: aiEnabled.value,
    aiAvailable: aiAvailable.value,
    aiStatus: aiStatus.value,
    aiSummary: aiSummary.value
  }));
  const aiDialogTasks = computed(() => {
    var _a;
    const targetId = (_a = aiTaskDialogTarget.value) == null ? void 0 : _a.id;
    if (targetId) {
      return (aiTaskData.value.tasks_by_target || {})[targetId] || [];
    }
    return aiTaskData.value.tasks || [];
  });
  const aiDialogHasScopeTargets = computed(() => aiTaskScopeTargets.value.length > 0);
  const aiDialogHasExistingTasks = computed(() => Boolean(aiDialogTasks.value.length));
  const aiDialogActiveTasks = computed(() => aiDialogTasks.value.filter((task) => isAiTaskActive(task)));
  const aiDialogHasActiveTasks = computed(() => aiDialogActiveTasks.value.length > 0);
  const aiDialogRestartableTasks = computed(() => aiDialogTasks.value.filter((task) => isAiTaskRestartable(task)));
  const aiDialogSelectedRestartableTasks = computed(() => {
    const selected = new Set(aiSelectedTaskIds.value);
    return aiDialogRestartableTasks.value.filter((task) => selected.has(task.task_id));
  });
  const aiDialogSelectedAllowedTasks = computed(() => aiDialogSelectedRestartableTasks.value.filter(isAiTaskAllowed));
  const aiDialogActionText = computed(() => aiDialogHasExistingTasks.value ? "重新生成选中" : "生成");
  const aiDialogSourceLabel = computed(() => aiDialogHasExistingTasks.value ? "重新生成来源" : "生成来源");
  const aiRestartSubtitleOptions = computed(() => {
    const target = aiTaskDialogTarget.value;
    const subtitles = (target == null ? void 0 : target.subtitles) || [];
    return subtitles.filter((subtitle) => String(subtitle.ext || "").toLowerCase() === ".srt").map((subtitle) => ({
      title: `${subtitle.name} · ${formatBytes2(subtitle.size)}`,
      value: subtitle.path
    }));
  });
  function applyAiTaskData(data) {
    aiTaskData.value = data || aiTaskData.value;
    if (aiTaskData.value.status) {
      status.value = { ...status.value, ai_subtitle: aiTaskData.value.status };
    }
  }
  function resetAiTasks() {
    aiTaskDialogTarget.value = null;
    aiTaskScopeTargets.value = [];
    aiTaskData.value = createEmptyAiTaskData(aiTaskData.value);
    stopAiPolling();
  }
  function stopAiPolling() {
    if (aiTaskTimer) {
      clearTimeout(aiTaskTimer);
      aiTaskTimer = null;
    }
  }
  function scheduleAiPolling() {
    stopAiPolling();
    if (!aiHasActiveTasks.value || !currentAiTaskTargets().length) return;
    aiTaskTimer = setTimeout(() => {
      loadAiTasks({ silent: true });
    }, 5e3);
  }
  function currentAiTaskTargets() {
    return aiTaskScopeTargets.value.length ? aiTaskScopeTargets.value : visibleTargets.value;
  }
  async function loadAiTasks(options = {}) {
    const scopeTargets = Array.isArray(options.targets) && options.targets.length ? options.targets : currentAiTaskTargets();
    const requestToken = options.requestToken || 0;
    const requestTargetIds = scopeTargets.map((item) => item.id).join("|");
    if (!scopeTargets.length) {
      if (requestToken && requestToken !== aiTaskLoadToken.value) return;
      aiTaskData.value = createEmptyAiTaskData(aiTaskData.value);
      stopAiPolling();
      return;
    }
    if (!options.silent) aiTasksLoading.value = true;
    try {
      const response = await pluginApi.value.aiTasks({
        target_ids: scopeTargets.map((item) => item.id)
      });
      if (requestToken && requestToken !== aiTaskLoadToken.value) return;
      if (requestToken) {
        const currentTargetIds = currentAiTaskTargets().map((item) => item.id).join("|");
        if (currentTargetIds !== requestTargetIds) return;
      }
      applyAiTaskData(unwrapResponse2(response) || aiTaskData.value);
      aiSelectedTaskIds.value = aiSelectedTaskIds.value.filter((taskId) => {
        const task = (aiTaskData.value.tasks || []).find((item) => item.task_id === taskId);
        return task && isAiTaskAllowed(task);
      });
    } catch (err) {
      if (!options.silent) {
        error.value = errorMessage2(err, "读取 AI 字幕任务失败");
      }
    } finally {
      if (!options.silent) aiTasksLoading.value = false;
      scheduleAiPolling();
    }
  }
  function aiTaskForTarget(target) {
    return (aiTaskData.value.task_by_target || {})[target == null ? void 0 : target.id] || null;
  }
  function isAiTaskActive(task) {
    return Boolean(task && (task.active || ["pending", "in_progress"].includes(task.status)));
  }
  function isAiTaskRestartable(task) {
    return Boolean(task && !isAiTaskActive(task) && ["completed", "failed", "cancelled", "ignored", "no_audio"].includes(task.status));
  }
  function targetForAiTask(task) {
    return targetById.value.get(task == null ? void 0 : task.target_id) || null;
  }
  function isAiTaskAllowed(task) {
    if (!isAiTaskRestartable(task)) return false;
    const target = targetForAiTask(task);
    if (!target) return false;
    return !isLocked(target.id) && target.writable !== false && !isStreamTarget2(target);
  }
  function aiTaskColor(target) {
    const task = aiTaskForTarget(target);
    if (!aiAvailable.value) return void 0;
    if (!task) return "primary";
    if (task.status === "pending") return "info";
    if (task.status === "in_progress") return "warning";
    if (task.status === "completed") return "success";
    if (task.status === "failed") return "error";
    if (task.status === "no_audio") return "grey";
    if (task.status === "cancelled") return "grey";
    return "secondary";
  }
  function aiTaskIcon(target) {
    const task = aiTaskForTarget(target);
    if (!task) return "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z";
    if (task.status === "pending") return "svg:M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z";
    if (task.status === "in_progress") return "svg:M10.5 15.5C10.5 15.87 10.4 16.2 10.22 16.5C9.88 15.91 9.24 15.5 8.5 15.5S7.12 15.91 6.78 16.5C6.61 16.2 6.5 15.87 6.5 15.5C6.5 14.4 7.4 13.5 8.5 13.5S10.5 14.4 10.5 15.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16M15.5 13.5C14.4 13.5 13.5 14.4 13.5 15.5C13.5 15.87 13.61 16.2 13.78 16.5C14.12 15.91 14.76 15.5 15.5 15.5S16.88 15.91 17.22 16.5C17.4 16.2 17.5 15.87 17.5 15.5C17.5 14.4 16.61 13.5 15.5 13.5Z";
    if (task.status === "completed") return "svg:M23 12L20.6 9.2L20.9 5.5L17.3 4.7L15.4 1.5L12 3L8.6 1.5L6.7 4.7L3.1 5.5L3.4 9.2L1 12L3.4 14.8L3.1 18.5L6.7 19.3L8.6 22.5L12 21L15.4 22.5L17.3 19.3L20.9 18.5L20.6 14.8L23 12M18.7 16.9L16 17.5L14.6 19.9L12 18.8L9.4 19.9L8 17.5L5.3 16.9L5.5 14.1L3.7 12L5.5 9.9L5.3 7.1L8 6.5L9.4 4.1L12 5.2L14.6 4.1L16 6.5L18.7 7.1L18.5 9.9L20.3 12L18.5 14.1L18.7 16.9M16.6 7.6L18 9L10 17L6 13L7.4 11.6L10 14.2L16.6 7.6Z";
    if (task.status === "failed") return "svg:M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z";
    if (task.status === "no_audio") return "svg:M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z";
    if (task.status === "cancelled") return "svg:M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z";
    return "svg:M19 8H20V9H19V8M20 5H19V7H20V6H20.5C20.78 6 21 5.78 21 5.5V3.5C21 3.22 20.78 3 20.5 3H18V4H20V5M17 3H16V7H17V3M13.5 15.5C13.5 16.61 14.4 17.5 15.5 17.5S17.5 16.61 17.5 15.5 16.61 13.5 15.5 13.5 13.5 14.4 13.5 15.5M17 8H16V9H17V8M22 14H21C21 12.5 20.53 11.13 19.74 10H16.97C18.19 10.91 19 12.36 19 14V16H21V17H19V20H5V17H3V16H5V14C5 11.24 7.24 9 10 9H14C14.34 9 14.68 9.04 15 9.1V7.08C14.67 7.03 14.34 7 14 7H13V5.73C13.6 5.39 14 4.74 14 4C14 2.9 13.11 2 12 2S10 2.9 10 4C10 4.74 10.4 5.39 11 5.73V7H10C6.13 7 3 10.13 3 14H2C1.45 14 1 14.45 1 15V18C1 18.55 1.45 19 2 19H3V20C3 21.11 3.9 22 5 22H19C20.11 22 21 21.11 21 20V19H22C22.55 19 23 18.55 23 18V15C23 14.45 22.55 14 22 14M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5Z";
  }
  function aiTaskTitle(target) {
    const task = aiTaskForTarget(target);
    if (isStreamTarget2(target)) return "STRM 资源暂不支持 AI 生成字幕";
    if (!aiEnabled.value) return "AI 字幕联动已关闭";
    if (!aiAvailable.value) return aiStatus.value.message || "请先安装并启用 AI字幕生成(联动版)";
    if (!task) return "调用 AI 字幕生成";
    return task.message || task.status_label || "查看 AI 任务状态";
  }
  function aiTaskStatusClass(target) {
    const task = aiTaskForTarget(target);
    return task ? `ai-${task.status}` : "ai-idle";
  }
  function aiTaskIconForTask(task) {
    if (!task) return "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z";
    if (task.status === "completed") return "svg:M10.5 15.5C10.5 15.87 10.4 16.2 10.22 16.5C9.88 15.91 9.24 15.5 8.5 15.5S7.12 15.91 6.78 16.5C6.61 16.2 6.5 15.87 6.5 15.5C6.5 14.4 7.4 13.5 8.5 13.5S10.5 14.4 10.5 15.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16M15.5 13.5C14.4 13.5 13.5 14.4 13.5 15.5C13.5 15.87 13.61 16.2 13.78 16.5C14.12 15.91 14.76 15.5 15.5 15.5S16.88 15.91 17.22 16.5C17.4 16.2 17.5 15.87 17.5 15.5C17.5 14.4 16.61 13.5 15.5 13.5Z";
    if (task.status === "failed") return "svg:M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z";
    if (task.status === "cancelled") return "svg:M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z";
    if (task.status === "no_audio") return "svg:M12,4L9.91,6.09L12,8.18M4.27,3L3,4.27L7.73,9H3V15H7L12,20V13.27L16.25,17.53C15.58,18.04 14.83,18.46 14,18.7V20.77C15.38,20.45 16.63,19.82 17.68,18.96L19.73,21L21,19.73L12,10.73M19,12C19,12.94 18.8,13.82 18.46,14.64L19.97,16.15C20.62,14.91 21,13.5 21,12C21,7.72 18,4.14 14,3.23V5.29C16.89,6.15 19,8.83 19,12M16.5,12C16.5,10.23 15.5,8.71 14,7.97V10.18L16.45,12.63C16.5,12.43 16.5,12.21 16.5,12Z";
    if (task.status === "ignored") return "svg:M12,14A2,2 0 0,1 14,16A2,2 0 0,1 12,18A2,2 0 0,1 10,16A2,2 0 0,1 12,14M23.46,8.86L21.87,15.75L15,14.16L18.8,11.78C17.39,9.5 14.87,8 12,8C8.05,8 4.77,10.86 4.12,14.63L2.15,14.28C2.96,9.58 7.06,6 12,6C15.58,6 18.73,7.89 20.5,10.72L23.46,8.86Z";
    if (isAiTaskActive(task)) return "svg:M13,2.03V2.05L13,4.05C17.39,4.59 20.5,8.58 19.96,12.97C19.5,16.61 16.64,19.5 13,19.93V21.93C18.5,21.38 22.5,16.5 21.95,11C21.5,6.25 17.73,2.5 13,2.03M11,2.06C9.05,2.25 7.19,3 5.67,4.26L7.1,5.74C8.22,4.84 9.57,4.26 11,4.06V2.06M4.26,5.67C3,7.19 2.25,9.04 2.05,11H4.05C4.24,9.58 4.8,8.23 5.69,7.1L4.26,5.67M2.06,13C2.26,14.96 3.03,16.81 4.27,18.33L5.69,16.9C4.81,15.77 4.24,14.42 4.06,13H2.06M7.1,18.37L5.67,19.74C7.18,21 9.04,21.79 11,22V20C9.58,19.82 8.23,19.25 7.1,18.37M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z";
    return "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z";
  }
  function aiStatusText(task) {
    if (!task) return "未提交";
    return task.message || task.status_label || task.status;
  }
  function openAiTaskDialog(target = null, options = {}) {
    aiTaskDialogTarget.value = target;
    aiRestartSubtitlePath.value = "";
    aiSelectedTaskIds.value = [];
    aiTaskDialog.value = true;
    const scopeTargets = Array.isArray(options.targets) && options.targets.length ? options.targets : target ? [target] : visibleTargets.value;
    aiTaskScopeTargets.value = scopeTargets;
    const existingTasks = target ? aiTaskForTarget(target) ? [aiTaskForTarget(target)] : [] : (aiTaskData.value.tasks || []).filter((task) => scopeTargets.some((item) => item.id === task.target_id));
    aiRestartSourcePolicy.value = existingTasks.length ? "reuse" : "auto";
    const requestToken = ++aiTaskLoadToken.value;
    loadAiTasks({ silent: true, targets: scopeTargets, requestToken }).then(() => {
      if (aiTaskDialog.value && requestToken === aiTaskLoadToken.value) {
        aiRestartSourcePolicy.value = aiDialogHasExistingTasks.value ? "reuse" : "auto";
      }
    });
  }
  async function focusAiStatusStrip() {
    var _a, _b;
    await nextTick();
    const el = aiStatusStripRef.value;
    if (!el) return;
    (_a = el.scrollIntoView) == null ? void 0 : _a.call(el, { behavior: "smooth", block: "center" });
    (_b = el.focus) == null ? void 0 : _b.call(el, { preventScroll: true });
  }
  async function submitAiForTargets(scopeTargets) {
    return submitAiForTargetsWithOptions(scopeTargets);
  }
  async function submitAiForTargetsWithOptions(scopeTargets, options = {}) {
    const streamCount = scopeTargets.filter(isStreamTarget2).length;
    const usableTargets = scopeTargets.filter((item) => !isLocked(item.id) && item.writable !== false);
    const capableTargets = usableTargets.filter((item) => !isStreamTarget2(item));
    if (!usableTargets.length || !capableTargets.length) {
      error.value = streamCount ? "STRM 资源暂不支持 AI 生成字幕，请选择本地视频文件" : "没有可生成 AI 字幕的目标：选中的集数可能都已锁定";
      return;
    }
    if (!aiAvailable.value) {
      error.value = aiStatus.value.message || "请先安装并启用 AI字幕生成(联动版)";
      return;
    }
    aiSubmitting.value = true;
    error.value = "";
    message.value = "";
    try {
      const payload = {
        target_ids: usableTargets.map((item) => item.id),
        locked_target_ids: lockedTargetPayload()
      };
      if (options.source_policy) payload.source_policy = options.source_policy;
      if (options.source_subtitle_path) payload.source_subtitle_path = options.source_subtitle_path;
      if (options.overwrite_policy) payload.overwrite_policy = options.overwrite_policy;
      const response = await pluginApi.value.aiSubmit(payload);
      const data = unwrapResponse2(response) || {};
      if (data.tasks) {
        applyAiTaskData(data.tasks);
      }
      aiTaskScopeTargets.value = usableTargets;
      message.value = (response == null ? void 0 : response.message) || "已提交 AI 字幕生成任务";
      await loadAiTasks({ silent: true, targets: usableTargets });
    } catch (err) {
      error.value = errorMessage2(err, "提交 AI 字幕任务失败");
    } finally {
      aiSubmitting.value = false;
    }
  }
  async function cancelAiForTargets(scopeTargets) {
    const activeTargets = scopeTargets.filter((target) => isAiTaskActive(aiTaskForTarget(target)));
    if (!activeTargets.length) {
      message.value = { type: "warning", text: "当前范围没有可取消的 AI 字幕任务" };
      return;
    }
    aiCancelling.value = true;
    error.value = "";
    message.value = "";
    try {
      const response = await pluginApi.value.aiCancel({
        target_ids: activeTargets.map((item) => item.id),
        locked_target_ids: lockedTargetPayload()
      });
      const data = unwrapResponse2(response) || {};
      if (data.tasks) {
        applyAiTaskData(data.tasks);
      }
      aiTaskScopeTargets.value = activeTargets;
      message.value = (response == null ? void 0 : response.message) || "已取消 AI 字幕任务";
      await loadAiTasks({ silent: true, targets: activeTargets });
    } catch (err) {
      error.value = errorMessage2(err, "取消 AI 字幕任务失败");
    } finally {
      aiCancelling.value = false;
    }
  }
  function openBatchAiGenerate() {
    openAiTaskDialog(null, { targets: batchUploadTargets.value });
  }
  function cancelBatchAiGenerate() {
    cancelAiForTargets(batchUploadTargets.value);
  }
  function cancelDialogAiTasks() {
    const scopeTargets = aiTaskDialogTarget.value ? [aiTaskDialogTarget.value] : aiTaskScopeTargets.value.length ? aiTaskScopeTargets.value : visibleTargets.value;
    cancelAiForTargets(scopeTargets);
  }
  async function regenerateDialogAiTasks() {
    const selectedTaskIds = aiDialogSelectedAllowedTasks.value.map((task) => task.task_id);
    return regenerateAiTasksByIds(selectedTaskIds);
  }
  async function regenerateSingleAiTask(task) {
    if (!isAiTaskAllowed(task)) return;
    await regenerateAiTasksByIds([task.task_id]);
  }
  async function regenerateAiTasksByIds(taskIds = []) {
    const scopeTargets = aiTaskDialogTarget.value ? [aiTaskDialogTarget.value] : aiTaskScopeTargets.value.length ? aiTaskScopeTargets.value : visibleTargets.value;
    const usableTargets = scopeTargets.filter((item) => !isLocked(item.id) && item.writable !== false && !isStreamTarget2(item));
    if (!usableTargets.length) {
      message.value = { type: "warning", text: "没有可重新生成 AI 字幕的目标：选中的集数可能都已锁定或是 STRM" };
      return;
    }
    if (aiRestartSourcePolicy.value === "matched_external" && !aiRestartSubtitlePath.value) {
      message.value = { type: "warning", text: "请先选择要用于重新生成的外挂 SRT 字幕" };
      return;
    }
    const hasExistingTasks = aiDialogHasExistingTasks.value;
    if (hasExistingTasks && !taskIds.length) {
      message.value = { type: "warning", text: "请先勾选可重新生成的 AI 历史任务；锁定、不可写、STRM 或正在处理的任务不能重跑" };
      return;
    }
    const sourcePolicy = !hasExistingTasks && aiRestartSourcePolicy.value === "reuse" ? "auto" : aiRestartSourcePolicy.value;
    const overwritePolicy = hasExistingTasks ? sourcePolicy === "reuse" ? "backup_replace" : "new_variant" : sourcePolicy === "auto" ? "skip" : "new_variant";
    if (!hasExistingTasks) {
      await submitAiForTargetsWithOptions(usableTargets, {
        source_policy: sourcePolicy,
        source_subtitle_path: sourcePolicy === "matched_external" ? aiRestartSubtitlePath.value : "",
        overwrite_policy: overwritePolicy
      });
      return;
    }
    aiSubmitting.value = true;
    error.value = "";
    message.value = "";
    try {
      const response = await pluginApi.value.aiRestart({
        target_ids: usableTargets.map((item) => item.id),
        task_ids: taskIds,
        locked_target_ids: lockedTargetPayload(),
        source_policy: sourcePolicy,
        source_subtitle_path: sourcePolicy === "matched_external" ? aiRestartSubtitlePath.value : "",
        overwrite_policy: overwritePolicy
      });
      const data = unwrapResponse2(response) || {};
      if (data.tasks) {
        applyAiTaskData(data.tasks);
      }
      aiTaskScopeTargets.value = usableTargets;
      message.value = (response == null ? void 0 : response.message) || "已重新提交 AI 字幕生成任务";
      await loadAiTasks({ silent: true, targets: usableTargets });
    } catch (err) {
      error.value = errorMessage2(err, "重新生成 AI 字幕任务失败");
    } finally {
      aiSubmitting.value = false;
    }
  }
  function openSingleAiGenerate(target) {
    openAiTaskDialog(target);
  }
  return {
    aiSubmitting,
    aiCancelling,
    aiTasksLoading,
    aiTaskDialog,
    aiTaskDialogTarget,
    aiTaskScopeTargets,
    aiRestartSourcePolicy,
    aiRestartSubtitlePath,
    aiSelectedTaskIds,
    aiStatusStripRef,
    aiTaskData,
    aiStatus,
    aiEnabled,
    aiAvailable,
    aiSummary,
    aiHasActiveTasks,
    aiBatchCancelTargets,
    aiCapableBatchTargets,
    aiBatchLabel,
    aiSummaryText,
    aiDialogTasks,
    aiDialogHasScopeTargets,
    aiDialogHasExistingTasks,
    aiDialogActiveTasks,
    aiDialogHasActiveTasks,
    aiDialogRestartableTasks,
    aiDialogSelectedRestartableTasks,
    aiDialogSelectedAllowedTasks,
    aiDialogActionText,
    aiDialogSourceLabel,
    aiRestartSubtitleOptions,
    applyAiTaskData,
    resetAiTasks,
    stopAiPolling,
    scheduleAiPolling,
    currentAiTaskTargets,
    loadAiTasks,
    aiTaskForTarget,
    isAiTaskActive,
    isAiTaskRestartable,
    targetForAiTask,
    isAiTaskAllowed,
    aiTaskColor,
    aiTaskIcon,
    aiTaskTitle,
    aiTaskStatusClass,
    aiTaskIconForTask,
    aiStatusText,
    openAiTaskDialog,
    focusAiStatusStrip,
    submitAiForTargets,
    submitAiForTargetsWithOptions,
    cancelAiForTargets,
    openBatchAiGenerate,
    cancelBatchAiGenerate,
    cancelDialogAiTasks,
    regenerateDialogAiTasks,
    regenerateSingleAiTask,
    regenerateAiTasksByIds,
    openSingleAiGenerate
  };
}
const EMPTY_AUTO_TRANSFER_QUEUE = {
  summary: { total: 0, active: 0, pending: 0, retry_wait: 0, in_progress: 0, completed: 0, skipped: 0, failed: 0 }
};
function createEmptyAutoTransferQueue() {
  return {
    summary: { ...EMPTY_AUTO_TRANSFER_QUEUE.summary },
    tasks: [],
    rate_limits: {},
    season_package_cache: []
  };
}
function useAutoTransferQueue({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message
}) {
  const autoTransferQueue = ref(createEmptyAutoTransferQueue());
  const autoQueueDialog = ref(false);
  const autoQueueMutating = ref(false);
  const autoQueueActionTaskId = ref("");
  let autoQueueTimer = null;
  const autoQueueSummary = computed(() => {
    var _a;
    return ((_a = autoTransferQueue.value) == null ? void 0 : _a.summary) || {};
  });
  const autoQueueTasks = computed(() => {
    var _a;
    return ((_a = autoTransferQueue.value) == null ? void 0 : _a.tasks) || [];
  });
  const autoQueueActive = computed(() => Number(autoQueueSummary.value.active || 0) > 0);
  const autoQueueSummaryText = computed(() => {
    const parts = [];
    if (autoQueueSummary.value.in_progress) parts.push(`${autoQueueSummary.value.in_progress} 个处理中`);
    if (autoQueueSummary.value.pending) parts.push(`${autoQueueSummary.value.pending} 个排队`);
    if (autoQueueSummary.value.retry_wait) parts.push(`${autoQueueSummary.value.retry_wait} 个等待重试`);
    if (autoQueueSummary.value.failed) parts.push(`${autoQueueSummary.value.failed} 个失败`);
    if (autoQueueSummary.value.completed) parts.push(`${autoQueueSummary.value.completed} 个完成`);
    if (autoQueueSummary.value.skipped) parts.push(`${autoQueueSummary.value.skipped} 个跳过`);
    return parts.length ? parts.join(" / ") : "暂无自动入库任务";
  });
  function applyAutoTransferSummary(summary) {
    autoTransferQueue.value = { ...autoTransferQueue.value, summary };
  }
  function stopAutoQueuePolling() {
    if (autoQueueTimer) {
      clearTimeout(autoQueueTimer);
      autoQueueTimer = null;
    }
  }
  function scheduleAutoQueuePolling() {
    stopAutoQueuePolling();
    if (!autoQueueActive.value) return;
    autoQueueTimer = setTimeout(() => {
      loadAutoTransferQueue();
    }, autoQueueSummary.value.pending || autoQueueSummary.value.in_progress ? 3e3 : 6e4);
  }
  async function loadAutoTransferQueue() {
    try {
      const response = await pluginApi.value.autoTransferQueue();
      autoTransferQueue.value = unwrapResponse2(response) || autoTransferQueue.value;
      scheduleAutoQueuePolling();
    } catch (err) {
      error.value = errorMessage2(err, "读取自动入库队列失败");
    }
  }
  async function retryAutoTransferTask(task, options = {}) {
    if (!(task == null ? void 0 : task.id) || autoQueueMutating.value) return;
    const forceLowConfidence = Boolean(options.forceLowConfidence);
    if (forceLowConfidence && !window.confirm("确认无视智能调轴低可信结果，强制重新处理并直接入库？")) return;
    autoQueueMutating.value = true;
    autoQueueActionTaskId.value = task.id;
    error.value = "";
    try {
      const response = await pluginApi.value.retryAutoTransferTask({
        task_id: task.id,
        force_low_confidence: forceLowConfidence
      });
      autoTransferQueue.value = unwrapResponse2(response) || autoTransferQueue.value;
      message.value = (response == null ? void 0 : response.message) || (forceLowConfidence ? "已强制重试自动入库任务" : "已重试自动入库任务");
      scheduleAutoQueuePolling();
    } catch (err) {
      error.value = errorMessage2(err, "重试自动入库任务失败");
    } finally {
      autoQueueMutating.value = false;
      autoQueueActionTaskId.value = "";
    }
  }
  async function clearAutoTransferHistory() {
    if (autoQueueMutating.value) return;
    if (!window.confirm("确认清空已完成、已跳过和失败的自动入库历史任务？正在处理的任务会保留。")) return;
    autoQueueMutating.value = true;
    error.value = "";
    try {
      const response = await pluginApi.value.clearAutoTransferHistory();
      autoTransferQueue.value = unwrapResponse2(response) || autoTransferQueue.value;
      message.value = (response == null ? void 0 : response.message) || "已清空自动入库历史任务";
    } catch (err) {
      error.value = errorMessage2(err, "清空自动入库历史失败");
    } finally {
      autoQueueMutating.value = false;
    }
  }
  return {
    autoTransferQueue,
    autoQueueDialog,
    autoQueueMutating,
    autoQueueActionTaskId,
    autoQueueSummary,
    autoQueueTasks,
    autoQueueActive,
    autoQueueSummaryText,
    applyAutoTransferSummary,
    stopAutoQueuePolling,
    scheduleAutoQueuePolling,
    loadAutoTransferQueue,
    retryAutoTransferTask,
    clearAutoTransferHistory
  };
}
const MATCH_HISTORY_PAGE_SIZE = 20;
function useMatchHistory({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  clearing,
  searchKeyword,
  mediaType,
  selectedMedia,
  clearTargetState,
  lockedTargetPayload,
  isStreamTarget: isStreamTarget2,
  seasonLabel: seasonLabel2,
  runSearch,
  fixExistingTimeline
}) {
  const rootTab = ref("match");
  const matchHistoryLoading = ref(false);
  const matchHistoryRefreshing = ref(false);
  const matchHistoryItems = ref([]);
  const matchHistoryPage = ref(1);
  const matchHistoryPageSize = MATCH_HISTORY_PAGE_SIZE;
  const matchHistoryTotal = ref(0);
  const matchHistoryHasMore = ref(false);
  const expandedHistoryIds = ref([]);
  const expandedHistorySeasonKeys = ref([]);
  const expandedHistoryTargetIds = ref([]);
  const selectedHistoryTargetIds = ref({});
  let historyTimelineTimer = null;
  const matchHistorySummary = computed(() => {
    if (matchHistoryRefreshing.value && !matchHistoryTotal.value) return "正在读取匹配历史";
    if (!matchHistoryTotal.value) return "暂无已匹配字幕记录";
    return `${matchHistoryTotal.value} 部资源有外挂字幕记录`;
  });
  function historyExpanded(item) {
    return expandedHistoryIds.value.includes(item == null ? void 0 : item.id);
  }
  function toggleHistoryExpanded(item) {
    const id = item == null ? void 0 : item.id;
    if (!id) return;
    if (expandedHistoryIds.value.includes(id)) {
      expandedHistoryIds.value = expandedHistoryIds.value.filter((value) => value !== id);
      return;
    }
    expandedHistoryIds.value = [...expandedHistoryIds.value, id];
  }
  function historySeasonKey(item, group) {
    return `${(item == null ? void 0 : item.id) || "history"}:${(group == null ? void 0 : group.key) || (group == null ? void 0 : group.season) || "all"}`;
  }
  function historySeasonExpanded(item, group) {
    return expandedHistorySeasonKeys.value.includes(historySeasonKey(item, group));
  }
  function toggleHistorySeasonExpanded(item, group) {
    const key = historySeasonKey(item, group);
    if (expandedHistorySeasonKeys.value.includes(key)) {
      expandedHistorySeasonKeys.value = expandedHistorySeasonKeys.value.filter((value) => value !== key);
      return;
    }
    expandedHistorySeasonKeys.value = [...expandedHistorySeasonKeys.value, key];
  }
  function historyTargetExpanded(target) {
    return expandedHistoryTargetIds.value.includes(target == null ? void 0 : target.id);
  }
  function toggleHistoryTargetExpanded(target) {
    const id = target == null ? void 0 : target.id;
    if (!id) return;
    if (expandedHistoryTargetIds.value.includes(id)) {
      expandedHistoryTargetIds.value = expandedHistoryTargetIds.value.filter((value) => value !== id);
      return;
    }
    expandedHistoryTargetIds.value = [...expandedHistoryTargetIds.value, id];
  }
  function historyDeletableTargets(item) {
    return ((item == null ? void 0 : item.targets) || []).filter((target) => (target == null ? void 0 : target.id) && (target.subtitles || []).length);
  }
  function historySelectedIds(item) {
    const id = item == null ? void 0 : item.id;
    return id ? selectedHistoryTargetIds.value[id] || [] : [];
  }
  function historySelectedCount(item) {
    const selected = new Set(historySelectedIds(item));
    return historyDeletableTargets(item).filter((target) => selected.has(target.id)).length;
  }
  function allHistoryTargetsSelected(item) {
    const targets = historyDeletableTargets(item);
    return targets.length > 0 && historySelectedCount(item) === targets.length;
  }
  function setHistorySelection(item, ids) {
    const itemId = item == null ? void 0 : item.id;
    if (!itemId) return;
    selectedHistoryTargetIds.value = {
      ...selectedHistoryTargetIds.value,
      [itemId]: Array.from(new Set(ids))
    };
  }
  function toggleHistoryTarget(item, targetId, checked) {
    if (!(item == null ? void 0 : item.id) || !targetId) return;
    const selected = new Set(historySelectedIds(item));
    if (checked) {
      selected.add(targetId);
    } else {
      selected.delete(targetId);
    }
    setHistorySelection(item, Array.from(selected));
  }
  function toggleHistoryItemTargets(item) {
    if (allHistoryTargetsSelected(item)) {
      setHistorySelection(item, []);
      return;
    }
    setHistorySelection(item, historyDeletableTargets(item).map((target) => target.id));
  }
  function historySeasonGroups(item) {
    const targets = historyDeletableTargets(item);
    if (!targets.length) return [];
    if ((item == null ? void 0 : item.media_type) !== "tv") {
      return [
        {
          key: "movie",
          direct: true,
          targets,
          subtitleCount: targets.reduce((sum, target) => sum + (target.subtitles || []).length, 0)
        }
      ];
    }
    const groups = /* @__PURE__ */ new Map();
    targets.forEach((target) => {
      const season = Number(target.season || 0);
      if (!groups.has(season)) {
        groups.set(season, {
          key: `season-${season}`,
          season,
          label: seasonLabel2(season),
          targets: [],
          subtitleCount: 0
        });
      }
      const group = groups.get(season);
      group.targets.push(target);
      group.subtitleCount += (target.subtitles || []).length;
    });
    return Array.from(groups.values()).sort((a, b) => a.season - b.season);
  }
  function historySeasonSelectedCount(item, group) {
    const selected = new Set(historySelectedIds(item));
    return ((group == null ? void 0 : group.targets) || []).filter((target) => selected.has(target.id)).length;
  }
  function allHistorySeasonTargetsSelected(item, group) {
    const targets = (group == null ? void 0 : group.targets) || [];
    if (!targets.length) return false;
    return historySeasonSelectedCount(item, group) === targets.length;
  }
  function historySeasonPartiallySelected(item, group) {
    const count = historySeasonSelectedCount(item, group);
    return count > 0 && count < ((group == null ? void 0 : group.targets) || []).length;
  }
  function toggleHistorySeasonTargets(item, group, checked) {
    var _a;
    if (!(item == null ? void 0 : item.id) || !((_a = group == null ? void 0 : group.targets) == null ? void 0 : _a.length)) return;
    const selected = new Set(historySelectedIds(item));
    (group.targets || []).forEach((target) => {
      if (!(target == null ? void 0 : target.id)) return;
      if (checked) {
        selected.add(target.id);
      } else {
        selected.delete(target.id);
      }
    });
    setHistorySelection(item, Array.from(selected));
  }
  async function clearHistoryTargets(item, targetsToClear, label) {
    const targetIds = (targetsToClear || []).map((target) => target.id).filter(Boolean);
    if (!targetIds.length || clearing.value) return;
    const subtitleCount = (targetsToClear || []).reduce((sum, target) => sum + (target.subtitles || []).length, 0);
    const confirmed = window.confirm(`确认删除${label}的 ${subtitleCount} 个外挂字幕？`);
    if (!confirmed) return;
    clearing.value = true;
    error.value = "";
    message.value = "";
    try {
      const response = await pluginApi.value.clearSubtitles({
        target_ids: targetIds,
        locked_target_ids: lockedTargetPayload()
      });
      const data = unwrapResponse2(response) || {};
      message.value = (response == null ? void 0 : response.message) || `已删除 ${data.count || 0} 个外挂字幕`;
      setHistorySelection(item, []);
      await loadMatchHistory();
    } catch (err) {
      error.value = errorMessage2(err, "批量删除外挂字幕失败");
    } finally {
      clearing.value = false;
    }
  }
  function clearHistorySelectedSubtitles(item) {
    const selected = new Set(historySelectedIds(item));
    const targetsToClear = historyDeletableTargets(item).filter((target) => selected.has(target.id));
    clearHistoryTargets(item, targetsToClear, "选中集数");
  }
  function historyTimelineTargets(item) {
    return historyDeletableTargets(item).filter((target) => !isStreamTarget2(target) && (target.subtitles || []).length);
  }
  function historySelectedTimelineTargets(item) {
    const selected = new Set(historySelectedIds(item));
    return historyTimelineTargets(item).filter((target) => selected.has(target.id));
  }
  function fixHistorySelectedTimeline(item) {
    const targets = historySelectedTimelineTargets(item);
    fixExistingTimeline(targets.map((target) => ({ target_id: target.id })), "选中集数");
  }
  function fixHistorySubtitleTimeline(target, subtitle) {
    if (!target || !subtitle) return;
    fixExistingTimeline(
      [{ target_id: target.id, subtitle_path: subtitle.path }],
      subtitle.name || "单个字幕"
    );
  }
  function stopHistoryTimelinePolling() {
    if (historyTimelineTimer) {
      clearTimeout(historyTimelineTimer);
      historyTimelineTimer = null;
    }
  }
  function historyHasActiveTimelineTask() {
    return matchHistoryItems.value.some((item) => (item.targets || []).some((target) => {
      const task = target.timeline_task;
      return task && (task.active || ["pending", "in_progress"].includes(task.status));
    }));
  }
  function scheduleHistoryTimelinePolling() {
    stopHistoryTimelinePolling();
    if (!matchHistoryRefreshing.value && !historyHasActiveTimelineTask()) return;
    historyTimelineTimer = setTimeout(async () => {
      await loadMatchHistory();
      scheduleHistoryTimelinePolling();
    }, matchHistoryRefreshing.value ? 1e3 : 3e3);
  }
  function submitRootSearch() {
    if (rootTab.value === "history") {
      loadMatchHistory();
      return;
    }
    runSearch();
  }
  async function loadMatchHistory(options = {}) {
    const append = Boolean(options.append);
    const page = append ? matchHistoryPage.value + 1 : 1;
    matchHistoryLoading.value = true;
    error.value = "";
    try {
      const params = new URLSearchParams();
      params.set("keyword", searchKeyword.value.trim());
      params.set("media_type", mediaType.value);
      params.set("page", String(page));
      params.set("page_size", String(matchHistoryPageSize));
      const response = await pluginApi.value.matchHistory(params);
      const data = unwrapResponse2(response) || {};
      matchHistoryPage.value = Number(data.page || page);
      matchHistoryTotal.value = Number(data.total || 0);
      matchHistoryHasMore.value = Boolean(data.has_more);
      matchHistoryItems.value = append ? [...matchHistoryItems.value, ...data.items || []] : data.items || [];
      matchHistoryRefreshing.value = Boolean(data.refreshing);
      if (data.refresh_error && !data.refreshing) {
        error.value = String(data.refresh_error);
      }
      scheduleHistoryTimelinePolling();
    } catch (err) {
      error.value = errorMessage2(err, "读取匹配历史失败");
    } finally {
      matchHistoryLoading.value = false;
    }
  }
  function loadMoreMatchHistory() {
    if (matchHistoryLoading.value || !matchHistoryHasMore.value) return;
    loadMatchHistory({ append: true });
  }
  function setRootTab(tab) {
    rootTab.value = tab;
    selectedMedia.value = null;
    clearTargetState();
    if (tab === "history" && !matchHistoryItems.value.length) {
      loadMatchHistory();
    }
  }
  return {
    rootTab,
    matchHistoryLoading,
    matchHistoryRefreshing,
    matchHistoryItems,
    matchHistoryPage,
    matchHistoryPageSize,
    matchHistoryTotal,
    matchHistoryHasMore,
    expandedHistoryIds,
    expandedHistorySeasonKeys,
    expandedHistoryTargetIds,
    selectedHistoryTargetIds,
    matchHistorySummary,
    historyExpanded,
    toggleHistoryExpanded,
    historySeasonKey,
    historySeasonExpanded,
    toggleHistorySeasonExpanded,
    historyTargetExpanded,
    toggleHistoryTargetExpanded,
    historyDeletableTargets,
    historySelectedIds,
    historySelectedCount,
    allHistoryTargetsSelected,
    setHistorySelection,
    toggleHistoryTarget,
    toggleHistoryItemTargets,
    historySeasonGroups,
    historySeasonSelectedCount,
    allHistorySeasonTargetsSelected,
    historySeasonPartiallySelected,
    toggleHistorySeasonTargets,
    clearHistoryTargets,
    clearHistorySelectedSubtitles,
    historyTimelineTargets,
    historySelectedTimelineTargets,
    fixHistorySelectedTimeline,
    fixHistorySubtitleTimeline,
    stopHistoryTimelinePolling,
    historyHasActiveTimelineTask,
    scheduleHistoryTimelinePolling,
    submitRootSearch,
    loadMatchHistory,
    loadMoreMatchHistory,
    setRootTab
  };
}
function useMediaSearch({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  selectedMedia,
  clearTargetState
}) {
  const searching = ref(false);
  const searchKeyword = ref("");
  const mediaType = ref("all");
  const medias = ref([]);
  const mediaPage = ref(1);
  const mediaPageSize = 24;
  const mediaTotal = ref(0);
  const mediaHasMore = ref(false);
  const mediaPrefetchPages = ref({});
  const failedPosterImages = ref({});
  let mediaSearchToken = 0;
  function posterImageKey(item, url) {
    return `${(item == null ? void 0 : item.id) || (item == null ? void 0 : item.media_id) || (item == null ? void 0 : item.title) || ""}\0${url || ""}`;
  }
  function posterImageSrc(item) {
    const url = (item == null ? void 0 : item.poster_thumb_url) || (item == null ? void 0 : item.poster_url) || "";
    if (!url || failedPosterImages.value[posterImageKey(item, url)]) return "";
    return url;
  }
  function markPosterFailed(item) {
    const url = (item == null ? void 0 : item.poster_thumb_url) || (item == null ? void 0 : item.poster_url) || "";
    if (!url) return;
    failedPosterImages.value = {
      ...failedPosterImages.value,
      [posterImageKey(item, url)]: true
    };
  }
  function posterLoading(index) {
    return index < 6 ? "eager" : "lazy";
  }
  function posterFetchPriority(index) {
    return index < 6 ? "high" : "low";
  }
  function mediaRequestKey(keyword, type, page) {
    return `${type || "all"}\0${keyword || ""}\0${page}`;
  }
  function clearMediaPrefetch() {
    mediaPrefetchPages.value = {};
  }
  async function fetchMediaPage(keyword, type, page) {
    const params = new URLSearchParams();
    params.set("keyword", keyword);
    params.set("media_type", type);
    params.set("page", String(page));
    params.set("page_size", String(mediaPageSize));
    const response = await pluginApi.value.search(params);
    return unwrapResponse2(response) || {};
  }
  function applyMediaPage(data, page, append) {
    mediaPage.value = Number(data.page || page);
    mediaTotal.value = Number(data.total || 0);
    mediaHasMore.value = Boolean(data.has_more);
    medias.value = append ? [...medias.value, ...data.medias || []] : data.medias || [];
  }
  async function prefetchMediaPage(page, token) {
    var _a, _b;
    if (!mediaHasMore.value || page <= mediaPage.value) return;
    const keyword = searchKeyword.value.trim();
    const type = mediaType.value;
    const key = mediaRequestKey(keyword, type, page);
    if (((_a = mediaPrefetchPages.value[key]) == null ? void 0 : _a.loading) || ((_b = mediaPrefetchPages.value[key]) == null ? void 0 : _b.data)) return;
    mediaPrefetchPages.value = {
      ...mediaPrefetchPages.value,
      [key]: { loading: true }
    };
    try {
      const data = await fetchMediaPage(keyword, type, page);
      if (token !== mediaSearchToken) return;
      mediaPrefetchPages.value = {
        ...mediaPrefetchPages.value,
        [key]: { data }
      };
    } catch (err) {
      if (token !== mediaSearchToken) return;
      const nextCache = { ...mediaPrefetchPages.value };
      delete nextCache[key];
      mediaPrefetchPages.value = nextCache;
    }
  }
  async function runSearch(options = {}) {
    var _a;
    const keyword = searchKeyword.value.trim();
    const append = Boolean(options.append);
    const page = append ? mediaPage.value + 1 : 1;
    if (!append) {
      mediaSearchToken += 1;
      clearMediaPrefetch();
    }
    const token = mediaSearchToken;
    const cacheKey = mediaRequestKey(keyword, mediaType.value, page);
    const cachedPage = append ? (_a = mediaPrefetchPages.value[cacheKey]) == null ? void 0 : _a.data : null;
    if (cachedPage) {
      const nextCache = { ...mediaPrefetchPages.value };
      delete nextCache[cacheKey];
      mediaPrefetchPages.value = nextCache;
      applyMediaPage(cachedPage, page, true);
      prefetchMediaPage(page + 1, token);
      return;
    }
    searching.value = true;
    error.value = "";
    message.value = "";
    if (!append) {
      selectedMedia.value = null;
      clearTargetState == null ? void 0 : clearTargetState();
    }
    try {
      const data = await fetchMediaPage(keyword, mediaType.value, page);
      if (token !== mediaSearchToken) return;
      applyMediaPage(data, page, append);
      prefetchMediaPage(page + 1, token);
    } catch (err) {
      error.value = errorMessage2(err, "搜索本地资源失败");
    } finally {
      if (token === mediaSearchToken) {
        searching.value = false;
      }
    }
  }
  function loadMoreMedia() {
    if (searching.value || !mediaHasMore.value) return;
    runSearch({ append: true });
  }
  return {
    searching,
    searchKeyword,
    mediaType,
    medias,
    mediaPage,
    mediaPageSize,
    mediaTotal,
    mediaHasMore,
    mediaPrefetchPages,
    failedPosterImages,
    posterImageKey,
    posterImageSrc,
    markPosterFailed,
    posterLoading,
    posterFetchPriority,
    mediaRequestKey,
    clearMediaPrefetch,
    fetchMediaPage,
    applyMediaPage,
    prefetchMediaPage,
    runSearch,
    loadMoreMedia
  };
}
const providerCatalog = [
  {
    id: "subhd",
    name: "SubHD",
    root_url: "https://subhd.tv",
    default_enabled: true,
    priority: 35,
    media_types: [
      "movie",
      "tv"
    ]
  },
  {
    id: "assrt",
    name: "射手网(伪)",
    root_url: "https://2.assrt.net",
    default_enabled: false,
    priority: 30,
    media_types: [
      "movie",
      "tv"
    ]
  },
  {
    id: "opensubtitles",
    name: "OpenSubtitles",
    root_url: "https://www.opensubtitles.com",
    default_enabled: false,
    priority: 20,
    media_types: [
      "movie",
      "tv"
    ]
  },
  {
    id: "subtitlecat",
    name: "SubtitleCat",
    root_url: "https://www.subtitlecat.com",
    default_enabled: true,
    priority: 10,
    media_types: [
      "movie",
      "tv"
    ]
  },
  {
    id: "subdl",
    name: "SubDL",
    root_url: "https://subdl.com",
    default_enabled: false,
    priority: 20,
    media_types: [
      "movie",
      "tv"
    ]
  }
];
const onlineProviderItems = providerCatalog.map((item) => ({ title: item.name, value: item.id }));
const defaultOnlineProviderIds = providerCatalog.filter((item) => item.default_enabled).map((item) => item.id);
const onlineLanguageItems = [
  { title: "中英", value: "chi&eng" },
  { title: "中日", value: "chi&jp" },
  { title: "中韩", value: "chi&kr" },
  { title: "其他双语", value: "other_bilingual" },
  { title: "中文", value: "chinese" },
  { title: "英文", value: "english" },
  { title: "日文", value: "japanese" },
  { title: "韩文", value: "korean" },
  { title: "其他", value: "other" },
  { title: "待确认", value: "und" }
];
function onlineResultKey(item) {
  return `${(item == null ? void 0 : item.provider) || "unknown"}:${(item == null ? void 0 : item.result_id) || (item == null ? void 0 : item.page_url) || (item == null ? void 0 : item.title) || ""}`;
}
function providerName(providerId) {
  const known = onlineProviderItems.find((item) => item.value === providerId);
  return (known == null ? void 0 : known.title) || providerId || "未知来源";
}
function providerPriority(providerId) {
  var _a;
  return ((_a = providerCatalog.find((item) => item.id === providerId)) == null ? void 0 : _a.priority) || 0;
}
function onlineResultMeta(item) {
  const parts = [];
  if (item.language) parts.push(item.language);
  if (item.translation_source === "site_translation") parts.push("站点翻译");
  if (item.translation_source === "original_upload") parts.push("原始上传");
  if (item.format) parts.push(item.format);
  if (item.season || item.episode) {
    parts.push(`S${String(item.season || 0).padStart(2, "0")}E${String(item.episode || 0).padStart(2, "0")}`);
  }
  if (item.score) parts.push(`匹配 ${item.score}`);
  return parts.join(" · ") || "等待下载后自动匹配";
}
function isOnlineResultDownloadable(item) {
  return (item == null ? void 0 : item.downloadable) !== false;
}
function onlineResultLanguageCategory(item) {
  const category = String((item == null ? void 0 : item.language_category) || "").toLowerCase();
  if (["chinese", "english", "japanese", "korean", "other"].includes(category)) return category;
  const filter = onlineResultLanguageFilterCategory(item);
  if (["chi&eng", "chi&jp", "chi&kr", "other_bilingual"].includes(filter)) return "chinese";
  return filter === "und" ? "other" : filter;
}
function onlineResultLanguageFilterCategory(item) {
  const bucket = (item == null ? void 0 : item.language_bucket) || "und";
  const category = { chi: "chinese", cht: "chinese", eng: "english", jpn: "japanese", kor: "korean" }[bucket] || bucket;
  return onlineLanguageItems.some((item2) => item2.value === category) ? category : "und";
}
function onlineResultLanguagePriority(item) {
  const category = onlineResultLanguageCategory(item);
  if (category === "chinese") return 40;
  if (category === "english") return 30;
  if (category === "japanese" || category === "korean") return 20;
  return 10;
}
function onlineResultIdentityPriority(item) {
  const status = String((item == null ? void 0 : item.identity_status) || "").toLowerCase();
  if (status === "strong") return 30;
  if (status === "weak") return 10;
  return 0;
}
function isForeignOnlineResult(item) {
  return onlineResultLanguageCategory(item) !== "chinese";
}
function providerProgressText(state) {
  if (state === "searching") return "搜索中";
  if (state === "done") return "已完成";
  if (state === "timeout") return "超时";
  if (state === "cancelled") return "已停止";
  if (state === "error") return "失败";
  return "等待";
}
function providerProgressColor(state) {
  if (state === "searching") return "info";
  if (state === "done") return "success";
  if (state === "timeout") return "warning";
  if (state === "cancelled") return "default";
  if (state === "error") return "warning";
  return "default";
}
const ONLINE_PROVIDER_TIMEOUT_MS = 25e3;
const ONLINE_DOWNLOAD_TIMEOUT_MS = 35e3;
const SUBHD_TIMEOUT_MS = 6e4;
function useOnlineSubtitles({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  selectedMedia,
  selectedTargets,
  selectedSeason,
  batchUploadTargets,
  isLocked,
  lockedTargetPayload,
  compactTargetName: compactTargetName2,
  aiAvailable,
  timelineNeedsRiskyConfirm,
  confirmRiskyTimelineOffset,
  prepareOnlineUploadState,
  openOnlinePreview,
  closeUploadDialog,
  applyAiTaskData,
  setAiTaskScopeTargets,
  loadAiTasks,
  focusAiStatusStrip,
  applyTimelineTaskData,
  loadTimelineTasks
}) {
  const onlineSearching = ref(false);
  const onlineDownloading = ref(false);
  const onlinePreviewDownloading = ref(false);
  const onlineAiDownloading = ref(false);
  const onlineError = ref("");
  const onlineDialog = ref(false);
  const onlineAiConfirmDialog = ref(false);
  const onlineTitle = ref("");
  const onlineScope = ref("auto");
  const onlineKeyword = ref("");
  const onlineTargets = ref([]);
  const onlineStatus = ref({ providers: [], capabilities: {} });
  const onlineSelectedProviders = ref([...defaultOnlineProviderIds]);
  const onlineResults = ref([]);
  const onlineLanguageFilter = ref("all");
  const onlineProviderFilter = ref("all");
  const onlineMessages = ref([]);
  const onlineManualLinks = ref([]);
  const onlineProviderProgress = ref({});
  const selectedOnlineResultIds = ref([]);
  let onlineSearchSeq = 0;
  let onlineDownloadSeq = 0;
  const hasOnlineResults = computed(() => onlineResults.value.length > 0);
  const matchesLanguage = (item) => onlineLanguageFilter.value === "all" || onlineResultLanguageFilterCategory(item) === onlineLanguageFilter.value;
  const matchesProvider = (item) => onlineProviderFilter.value === "all" || item.provider === onlineProviderFilter.value;
  const filteredOnlineResults = computed(() => onlineResults.value.filter((item) => matchesLanguage(item) && matchesProvider(item)));
  const onlineLanguageFilterItems = computed(() => {
    const results = onlineResults.value.filter(matchesProvider);
    const counts = results.reduce((acc, item) => {
      const category = onlineResultLanguageFilterCategory(item);
      acc[category] = (acc[category] || 0) + 1;
      return acc;
    }, {});
    return [
      { title: `全部 ${results.length}`, value: "all" },
      ...onlineLanguageItems.map((item) => ({ title: `${item.title} ${counts[item.value] || 0}`, value: item.value }))
    ];
  });
  const onlineProviderFilterItems = computed(() => {
    const results = onlineResults.value.filter(matchesLanguage);
    const counts = results.reduce((acc, item) => {
      const provider = item.provider || "unknown";
      acc[provider] = (acc[provider] || 0) + 1;
      return acc;
    }, {});
    return [
      { title: `全部 ${results.length}`, value: "all" },
      ...onlineProviderItems.map((item) => ({ title: `${item.title} ${counts[item.value] || 0}`, value: item.value }))
    ];
  });
  const selectedOnlineResults = computed(() => {
    const picked = new Set(selectedOnlineResultIds.value);
    return onlineResults.value.filter((item) => picked.has(onlineResultKey(item)) && isOnlineResultDownloadable(item));
  });
  const canSubmitOnlineAiTranslate = computed(() => {
    return aiAvailable.value && selectedOnlineResults.value.length > 0 && selectedOnlineResults.value.every(isForeignOnlineResult);
  });
  const onlineMessageType = computed(() => {
    return (onlineMessages.value || []).some((item) => item.level !== "info") ? "warning" : "info";
  });
  const onlineProviderProgressItems = computed(() => onlineSelectedProviders.value.map((provider) => ({
    provider,
    state: onlineProviderProgress.value[provider] || "idle"
  })));
  const onlineAiConfirmText = computed(() => {
    const count = selectedOnlineResults.value.length;
    const targetCount = onlineTargets.value.length;
    return `将把当前范围的 ${targetCount} 个目标提交给 AI字幕生成(联动版)；已选择 ${count} 个外语结果，提交后会关闭在线搜索并打开 AI 状态。`;
  });
  const onlineBatchLabel = computed(() => {
    var _a;
    if (((_a = selectedMedia.value) == null ? void 0 : _a.media_type) !== "tv") return "搜索在线字幕";
    if (selectedTargets.value.length) return `搜索选中 ${selectedTargets.value.length} 集`;
    return selectedSeason.value === "all" ? "搜索全部季字幕包" : "搜索本季字幕包";
  });
  function syncConfiguredProviders() {
    var _a;
    const configured = (((_a = onlineStatus.value) == null ? void 0 : _a.enabled_providers) || []).filter((provider) => onlineProviderItems.some((item) => item.value === provider));
    onlineSelectedProviders.value = Array.from(new Set(configured));
  }
  async function loadOnlineStatus() {
    try {
      const response = await pluginApi.value.onlineStatus();
      onlineStatus.value = unwrapResponse2(response) || onlineStatus.value;
      syncConfiguredProviders();
    } catch (err) {
      onlineError.value = errorMessage2(err, "加载在线字幕源状态失败");
    }
  }
  async function openOnlineDialog(scopeTargets, title, scope) {
    const usableTargets = scopeTargets.filter((item) => !isLocked(item.id) && item.writable !== false);
    if (!usableTargets.length) {
      error.value = "没有可搜索的目标：选中的集数可能都已锁定";
      return;
    }
    onlineTitle.value = title;
    onlineScope.value = scope;
    onlineTargets.value = usableTargets;
    prepareOnlineUploadState(usableTargets, title);
    onlineKeyword.value = "";
    onlineResults.value = [];
    onlineLanguageFilter.value = "all";
    onlineProviderFilter.value = "all";
    onlineMessages.value = [];
    onlineManualLinks.value = [];
    onlineProviderProgress.value = {};
    selectedOnlineResultIds.value = [];
    onlineError.value = "";
    error.value = "";
    message.value = "";
    onlineDialog.value = true;
    await loadOnlineStatus();
    await loadOnlineManualLinks();
    await runOnlineSearch();
  }
  function openBatchOnlineSearch() {
    var _a, _b;
    const title = ((_a = selectedMedia.value) == null ? void 0 : _a.media_type) === "tv" ? onlineBatchLabel.value : "搜索在线字幕";
    const scope = ((_b = selectedMedia.value) == null ? void 0 : _b.media_type) === "tv" ? selectedTargets.value.length ? "batch" : "season" : "movie";
    openOnlineDialog(batchUploadTargets.value, title, scope);
  }
  function openSingleOnlineSearch(target) {
    openOnlineDialog([target], `搜索 ${compactTargetName2(target)}`, "episode");
  }
  function onlinePayload() {
    return {
      target_ids: onlineTargets.value.map((item) => item.id),
      locked_target_ids: lockedTargetPayload(),
      media: selectedMedia.value,
      scope: onlineScope.value,
      keyword: onlineKeyword.value.trim(),
      providers: onlineSelectedProviders.value
    };
  }
  async function loadOnlineManualLinks() {
    if (!onlineTargets.value.length) return;
    try {
      const response = await pluginApi.value.onlineManualLinks(onlinePayload());
      const data = unwrapResponse2(response) || {};
      onlineManualLinks.value = data.links || [];
    } catch (err) {
      onlineError.value = errorMessage2(err, "生成手动搜索链接失败");
    }
  }
  async function runOnlineSearch() {
    if (!onlineTargets.value.length || onlineSearching.value) return;
    if (!onlineSelectedProviders.value.length) {
      onlineError.value = "请至少选择一个在线字幕源";
      return;
    }
    const searchSeq = ++onlineSearchSeq;
    const providers = [...onlineSelectedProviders.value];
    const payload = onlinePayload();
    onlineSearching.value = true;
    onlineError.value = "";
    onlineResults.value = [];
    onlineLanguageFilter.value = "all";
    onlineProviderFilter.value = "all";
    onlineMessages.value = [];
    selectedOnlineResultIds.value = [];
    onlineProviderProgress.value = Object.fromEntries(providers.map((provider) => [provider, "searching"]));
    const finishSearch = () => {
      if (searchSeq !== onlineSearchSeq) return;
      if (!onlineResults.value.length && !onlineMessages.value.length) {
        onlineMessages.value = [{ level: "info", message: "没有搜索到可自动下载的字幕，可使用手动搜索链接。" }];
      }
      onlineSearching.value = false;
    };
    const searchProvider = async (provider) => {
      try {
        const response = await withTimeout(
          pluginApi.value.onlineSearchProvider({
            ...payload,
            provider,
            providers: [provider]
          }),
          provider === "subhd" ? SUBHD_TIMEOUT_MS : ONLINE_PROVIDER_TIMEOUT_MS,
          `${providerName(provider)} 搜索超时，已保留其它字幕源结果。`
        );
        if (searchSeq !== onlineSearchSeq) return;
        const data = unwrapResponse2(response) || {};
        mergeOnlineResults(data.results || []);
        appendOnlineMessages(data.messages || []);
        await nextTick();
        onlineProviderProgress.value = { ...onlineProviderProgress.value, [provider]: "done" };
      } catch (err) {
        if (searchSeq !== onlineSearchSeq) return;
        onlineProviderProgress.value = {
          ...onlineProviderProgress.value,
          [provider]: (err == null ? void 0 : err.name) === "TimeoutError" ? "timeout" : "error"
        };
        appendOnlineMessages([{
          provider,
          level: (err == null ? void 0 : err.name) === "TimeoutError" ? "info" : "warning",
          message: errorMessage2(err, `${providerName(provider)} 在线字幕搜索失败`)
        }]);
      }
    };
    Promise.allSettled(providers.map((provider) => searchProvider(provider))).then(finishSearch);
  }
  function stopOnlineSearch() {
    if (!onlineSearching.value) return;
    onlineSearchSeq += 1;
    onlineSearching.value = false;
    onlineProviderProgress.value = Object.fromEntries(
      Object.entries(onlineProviderProgress.value).map(([provider, state]) => [
        provider,
        state === "searching" ? "cancelled" : state
      ])
    );
    appendOnlineMessages([{ level: "info", message: "已停止等待未返回的字幕源，已显示的结果会保留。" }]);
  }
  function closeOnlineDialog() {
    if (onlineSearching.value) {
      stopOnlineSearch();
    }
    if (onlineDownloading.value) {
      stopOnlineDownload();
    }
    onlineDialog.value = false;
  }
  function updateOnlineDialog(value) {
    if (value) {
      onlineDialog.value = true;
      return;
    }
    closeOnlineDialog();
  }
  function withTimeout(promise, timeoutMs, timeoutMessage) {
    let timer = null;
    const timeout = new Promise((resolve, reject) => {
      timer = window.setTimeout(() => {
        const err = new Error(timeoutMessage);
        err.name = "TimeoutError";
        reject(err);
      }, timeoutMs);
    });
    return Promise.race([promise, timeout]).finally(() => {
      if (timer) window.clearTimeout(timer);
    });
  }
  function mergeOnlineResults(items) {
    const merged = new Map(onlineResults.value.map((item) => [onlineResultKey(item), item]));
    (items || []).forEach((item) => {
      if (item) merged.set(onlineResultKey(item), item);
    });
    onlineResults.value = Array.from(merged.values()).sort((a, b) => {
      const provider = providerPriority(b.provider) - providerPriority(a.provider);
      if (provider) return provider;
      const language = onlineResultLanguagePriority(b) - onlineResultLanguagePriority(a);
      if (language) return language;
      const identity = onlineResultIdentityPriority(b) - onlineResultIdentityPriority(a);
      if (identity) return identity;
      const score = Number(b.score || 0) - Number(a.score || 0);
      if (score) return score;
      return providerName(a.provider).localeCompare(providerName(b.provider), "zh-Hans-CN");
    });
  }
  function appendOnlineMessages(items) {
    const merged = new Map((onlineMessages.value || []).map((item) => [`${item.provider || ""}:${item.level || ""}:${item.message || ""}`, item]));
    (items || []).forEach((item) => {
      if (item == null ? void 0 : item.message) {
        merged.set(`${item.provider || ""}:${item.level || ""}:${item.message || ""}`, item);
      }
    });
    onlineMessages.value = Array.from(merged.values());
  }
  function toggleOnlineResult(item, checked) {
    if (!isOnlineResultDownloadable(item)) return;
    const key = onlineResultKey(item);
    const set = new Set(selectedOnlineResultIds.value);
    if (checked) {
      set.add(key);
    } else {
      set.delete(key);
    }
    selectedOnlineResultIds.value = Array.from(set);
  }
  function requestOnlineAiTranslate() {
    if (!selectedOnlineResults.value.length || onlineDownloading.value) return;
    if (!canSubmitOnlineAiTranslate.value) {
      onlineError.value = aiAvailable.value ? "请只选择外语字幕结果后再提交 AI 翻译。" : "AI 字幕生成联动当前不可用，无法提交翻译任务。";
      return;
    }
    onlineError.value = "";
    onlineAiConfirmDialog.value = true;
  }
  function confirmOnlineAiTranslate() {
    onlineAiConfirmDialog.value = false;
    submitOnlineAiTranslate();
  }
  async function submitOnlineAiTranslate() {
    if (!selectedOnlineResults.value.length || onlineDownloading.value) return;
    if (!canSubmitOnlineAiTranslate.value) {
      onlineError.value = aiAvailable.value ? "请只选择外语字幕结果后再提交 AI 翻译。" : "AI 字幕生成联动当前不可用，无法提交翻译任务。";
      return;
    }
    const allowRiskyOffset = timelineNeedsRiskyConfirm.value;
    if (allowRiskyOffset && !confirmRiskyTimelineOffset("在线字幕提交 AI 前智能调轴")) return;
    const downloadSeq = ++onlineDownloadSeq;
    onlineDownloading.value = true;
    onlineAiDownloading.value = true;
    onlineError.value = "";
    const submittedTargets = [...onlineTargets.value];
    try {
      const response = await withTimeout(
        pluginApi.value.onlineAiSubmit({
          ...onlinePayload(),
          results: selectedOnlineResults.value,
          allow_risky_offset: allowRiskyOffset
        }),
        ONLINE_DOWNLOAD_TIMEOUT_MS,
        "AI 字幕任务提交仍在等待响应，已停止等待；可稍后打开 AI 状态刷新查看。"
      );
      if (downloadSeq !== onlineDownloadSeq) return;
      const data = unwrapResponse2(response) || {};
      const aiResult = data.ai_translate || data;
      if (data.tasks) {
        applyAiTaskData(data.tasks);
      } else if (aiResult.tasks) {
        applyAiTaskData(aiResult.tasks);
      }
      if (data.timeline_tasks) {
        applyTimelineTaskData(data.timeline_tasks);
      }
      closeUploadDialog();
      onlineDialog.value = false;
      message.value = (response == null ? void 0 : response.message) || "已提交 AI 字幕翻译任务，请查看 AI 字幕生成状态";
      setAiTaskScopeTargets(submittedTargets);
      await loadAiTasks({ silent: true, targets: submittedTargets });
      await loadTimelineTasks({ silent: true, targets: submittedTargets });
      await focusAiStatusStrip();
    } catch (err) {
      if (downloadSeq !== onlineDownloadSeq) return;
      onlineError.value = errorMessage2(err, "提交 AI 字幕翻译失败");
    } finally {
      if (downloadSeq === onlineDownloadSeq) {
        onlineDownloading.value = false;
        onlineAiDownloading.value = false;
      }
    }
  }
  async function downloadOnlinePreview() {
    if (!selectedOnlineResults.value.length || onlineDownloading.value) return;
    const downloadSeq = ++onlineDownloadSeq;
    onlineDownloading.value = true;
    onlinePreviewDownloading.value = true;
    onlineError.value = "";
    try {
      const response = await withTimeout(
        pluginApi.value.onlineDownloadPreview({
          ...onlinePayload(),
          results: selectedOnlineResults.value
        }),
        selectedOnlineResults.value.some((item) => item.provider === "subhd") ? SUBHD_TIMEOUT_MS : ONLINE_DOWNLOAD_TIMEOUT_MS,
        "在线字幕源响应超时，已停止等待；可换一个结果重试，或打开手动链接下载后上传。"
      );
      if (downloadSeq !== onlineDownloadSeq) return;
      const data = unwrapResponse2(response) || {};
      openOnlinePreview(data, (response == null ? void 0 : response.message) || "已下载在线字幕并生成匹配预览");
      onlineDialog.value = false;
    } catch (err) {
      if (downloadSeq !== onlineDownloadSeq) return;
      onlineError.value = errorMessage2(err, "在线字幕下载预览失败");
    } finally {
      if (downloadSeq === onlineDownloadSeq) {
        onlineDownloading.value = false;
        onlinePreviewDownloading.value = false;
        onlineAiDownloading.value = false;
      }
    }
  }
  function stopOnlineDownload() {
    if (!onlineDownloading.value) return;
    onlineDownloadSeq += 1;
    onlineDownloading.value = false;
    onlinePreviewDownloading.value = false;
    onlineAiDownloading.value = false;
    onlineError.value = "已停止等待在线字幕下载，当前搜索结果仍可继续选择。";
  }
  return {
    onlineSearching,
    onlineDownloading,
    onlinePreviewDownloading,
    onlineAiDownloading,
    onlineError,
    onlineDialog,
    onlineAiConfirmDialog,
    onlineTitle,
    onlineScope,
    onlineKeyword,
    onlineTargets,
    onlineStatus,
    onlineSelectedProviders,
    onlineResults,
    onlineLanguageFilter,
    onlineProviderFilter,
    onlineMessages,
    onlineManualLinks,
    onlineProviderProgress,
    selectedOnlineResultIds,
    hasOnlineResults,
    filteredOnlineResults,
    onlineLanguageFilterItems,
    onlineProviderFilterItems,
    selectedOnlineResults,
    canSubmitOnlineAiTranslate,
    onlineMessageType,
    onlineProviderProgressItems,
    onlineAiConfirmText,
    onlineBatchLabel,
    syncConfiguredProviders,
    loadOnlineStatus,
    openOnlineDialog,
    openBatchOnlineSearch,
    openSingleOnlineSearch,
    onlinePayload,
    loadOnlineManualLinks,
    runOnlineSearch,
    stopOnlineSearch,
    closeOnlineDialog,
    updateOnlineDialog,
    withTimeout,
    mergeOnlineResults,
    appendOnlineMessages,
    toggleOnlineResult,
    requestOnlineAiTranslate,
    confirmOnlineAiTranslate,
    submitOnlineAiTranslate,
    downloadOnlinePreview,
    stopOnlineDownload
  };
}
const DEFAULT_STATUS = {
  enabled: false,
  source: "CC 本地整理记录",
  index: {
    ready: false,
    updated_at: "",
    entry_count: 0,
    media_count: 0,
    expires_in: 0
  },
  archive_support: {
    zip: true,
    rar: false,
    rar_tool: "",
    rar_tool_path: "/usr/bin/unar",
    rar_python: false,
    rar_python_package: "rarfile",
    dependency_mode: "none",
    dependency_status: {}
  },
  timeline_fixer: { available: false, modules: {} },
  ai_subtitle: {
    enabled: true,
    installed: false,
    available: false,
    running: false,
    queue_ready: false,
    plugin_name: "AI字幕生成(联动版)",
    plugin_version: "",
    message: "请先安装并启用 AI字幕生成(联动版)",
    counts: {},
    updated_at: ""
  }
};
function usePluginStatus({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  rootTab,
  selectedMedia,
  selectedSeason,
  applyAiStatus,
  applyAutoTransferSummary,
  loadAutoTransferQueue,
  loadTargets,
  loadMatchHistory,
  runSearch
}) {
  const status = ref({ ...DEFAULT_STATUS });
  const loading = ref(false);
  const refreshing = ref(false);
  let indexRefreshTimer = null;
  const indexStatus = computed(() => {
    var _a;
    return ((_a = status.value) == null ? void 0 : _a.index) || {};
  });
  const indexSummary = computed(() => {
    if (!indexStatus.value.ready) return "媒体库清单尚未缓存";
    const parts = [
      `${indexStatus.value.media_count || 0} 个媒体`,
      `${indexStatus.value.entry_count || 0} 个视频`
    ];
    if (indexStatus.value.updated_at) parts.push(`更新于 ${indexStatus.value.updated_at}`);
    return parts.join(" · ");
  });
  const archiveStatus = computed(() => {
    var _a;
    return ((_a = status.value) == null ? void 0 : _a.archive_support) || { zip: true, rar: false, rar_tool: "", rar_python: false };
  });
  const rarAvailable = computed(() => archiveStatus.value.rar === true);
  const rarPythonAvailable = computed(() => archiveStatus.value.rar_python === true);
  const rarDependencyStatus = computed(() => archiveStatus.value.dependency_status || {});
  const timelineStatus = computed(() => {
    var _a;
    return ((_a = status.value) == null ? void 0 : _a.timeline_fixer) || { available: false, modules: {} };
  });
  const timelineAvailable = computed(() => timelineStatus.value.available === true);
  const timelineConfiguredMaxOffset = computed(() => {
    const value = Number(timelineStatus.value.configured_max_offset_seconds || timelineStatus.value.max_offset_seconds || 120);
    return Number.isFinite(value) && value > 0 ? value : 120;
  });
  const timelineNeedsRiskyConfirm = computed(() => timelineConfiguredMaxOffset.value > 120);
  const timelineMissing = computed(() => {
    const missing = [];
    if (timelineStatus.value.ffmpeg === false) missing.push("ffmpeg");
    if (timelineStatus.value.ffprobe === false) missing.push("ffprobe");
    const modules = timelineStatus.value.modules || {};
    Object.entries(modules).forEach(([name, ok]) => {
      if (name === "webrtcvad") return;
      if (!ok) missing.push(name);
    });
    return missing.join("、");
  });
  function applyStatus(nextStatus, options = {}) {
    status.value = nextStatus || status.value;
    if (status.value.ai_subtitle) {
      applyAiStatus == null ? void 0 : applyAiStatus(status.value.ai_subtitle);
    }
    if (options.syncAutoTransfer && status.value.auto_transfer_queue) {
      applyAutoTransferSummary == null ? void 0 : applyAutoTransferSummary(status.value.auto_transfer_queue);
      if (Number(status.value.auto_transfer_queue.active || 0) > 0) {
        loadAutoTransferQueue == null ? void 0 : loadAutoTransferQueue();
      }
    }
  }
  async function loadStatus() {
    loading.value = true;
    error.value = "";
    try {
      const response = await pluginApi.value.status();
      applyStatus(unwrapResponse2(response) || status.value, { syncAutoTransfer: true });
    } catch (err) {
      error.value = errorMessage2(err, "加载插件状态失败");
    } finally {
      loading.value = false;
    }
  }
  function stopIndexRefreshPolling() {
    if (indexRefreshTimer) {
      clearTimeout(indexRefreshTimer);
      indexRefreshTimer = null;
    }
  }
  function scheduleIndexRefreshPolling() {
    var _a, _b;
    stopIndexRefreshPolling();
    if (!((_b = (_a = status.value) == null ? void 0 : _a.index) == null ? void 0 : _b.refreshing)) {
      refreshing.value = false;
      return;
    }
    refreshing.value = true;
    indexRefreshTimer = setTimeout(async () => {
      await pollIndexRefresh();
    }, 3e3);
  }
  async function pollIndexRefresh() {
    var _a, _b, _c, _d;
    try {
      const response = await pluginApi.value.status();
      const nextStatus = unwrapResponse2(response) || status.value;
      const wasRefreshing = Boolean((_b = (_a = status.value) == null ? void 0 : _a.index) == null ? void 0 : _b.refreshing);
      applyStatus(nextStatus);
      if ((_c = nextStatus.index) == null ? void 0 : _c.refresh_error) {
        error.value = nextStatus.index.refresh_error;
        refreshing.value = false;
        return;
      }
      if (wasRefreshing && !((_d = nextStatus.index) == null ? void 0 : _d.refreshing)) {
        refreshing.value = false;
        if (selectedMedia.value) {
          await (loadTargets == null ? void 0 : loadTargets(selectedMedia.value, selectedSeason.value || "all"));
        } else if (rootTab.value === "history") {
          await (loadMatchHistory == null ? void 0 : loadMatchHistory());
        } else {
          await (runSearch == null ? void 0 : runSearch());
        }
        message.value = "媒体库资源清单刷新完成";
        return;
      }
      scheduleIndexRefreshPolling();
    } catch (err) {
      refreshing.value = false;
      error.value = errorMessage2(err, "刷新媒体库清单状态失败");
    }
  }
  async function refreshIndex() {
    var _a, _b, _c;
    refreshing.value = true;
    error.value = "";
    try {
      const response = await pluginApi.value.refreshIndex({});
      const data = unwrapResponse2(response) || {};
      if (data.index) {
        status.value = { ...status.value, index: data.index };
      }
      if ((_a = data.index) == null ? void 0 : _a.refreshing) {
        scheduleIndexRefreshPolling();
      } else if (selectedMedia.value) {
        await (loadTargets == null ? void 0 : loadTargets(selectedMedia.value, selectedSeason.value || "all"));
      } else if (rootTab.value === "history") {
        await (loadMatchHistory == null ? void 0 : loadMatchHistory());
      } else {
        await (runSearch == null ? void 0 : runSearch());
      }
      message.value = (response == null ? void 0 : response.message) || "已刷新媒体库资源清单";
    } catch (err) {
      error.value = errorMessage2(err, "刷新媒体库清单失败");
      refreshing.value = false;
    } finally {
      if (!((_c = (_b = status.value) == null ? void 0 : _b.index) == null ? void 0 : _c.refreshing)) {
        refreshing.value = false;
      }
    }
  }
  return {
    status,
    loading,
    refreshing,
    indexStatus,
    indexSummary,
    archiveStatus,
    rarAvailable,
    rarPythonAvailable,
    rarDependencyStatus,
    timelineStatus,
    timelineAvailable,
    timelineConfiguredMaxOffset,
    timelineNeedsRiskyConfirm,
    timelineMissing,
    loadStatus,
    refreshIndex,
    stopIndexRefreshPolling,
    scheduleIndexRefreshPolling
  };
}
function useTargets({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  clearRelatedState,
  beforeLoadTargets,
  afterTargetsLoaded,
  runSearch
}) {
  const resolving = ref(false);
  const selectedMedia = ref(null);
  const detailTab = ref("match");
  const seasons = ref([]);
  const selectedSeason = ref("all");
  const targets = ref([]);
  const selectedTargetIds = ref([]);
  const lockedTargetIds = ref([]);
  const expandedDetailTargetIds = ref([]);
  const visibleTargets = computed(() => targets.value || []);
  const selectedTargets = computed(() => {
    const picked = new Set(selectedTargetIds.value || []);
    return visibleTargets.value.filter((item) => picked.has(item.id));
  });
  const targetById = computed(() => new Map(visibleTargets.value.map((target) => [target.id, target])));
  const unlockedVisibleTargets = computed(() => visibleTargets.value.filter((item) => !isLocked(item.id) && item.writable !== false));
  const allVisibleSelected = computed(() => {
    if (!visibleTargets.value.length) return false;
    const picked = new Set(selectedTargetIds.value || []);
    return visibleTargets.value.every((item) => picked.has(item.id));
  });
  function isLocked(targetId) {
    return lockedTargetIds.value.includes(targetId);
  }
  function lockedTargetPayload() {
    return [...lockedTargetIds.value];
  }
  function isTargetActionDisabled(target) {
    return isLocked(target.id) || target.writable === false;
  }
  function detailExpanded(target) {
    return expandedDetailTargetIds.value.includes(target == null ? void 0 : target.id);
  }
  function toggleDetailExpanded(target) {
    const id = target == null ? void 0 : target.id;
    if (!id) return;
    if (expandedDetailTargetIds.value.includes(id)) {
      expandedDetailTargetIds.value = expandedDetailTargetIds.value.filter((item) => item !== id);
      return;
    }
    expandedDetailTargetIds.value = [...expandedDetailTargetIds.value, id];
  }
  function clearTargetState() {
    seasons.value = [];
    detailTab.value = "match";
    selectedSeason.value = "all";
    targets.value = [];
    selectedTargetIds.value = [];
    clearRelatedState == null ? void 0 : clearRelatedState();
  }
  function buildMediaParams(media, season) {
    const params = new URLSearchParams();
    params.set("media_type", media.media_type || "");
    if (media.tmdb_id) params.set("tmdb_id", String(media.tmdb_id));
    if (media.douban_id) params.set("douban_id", String(media.douban_id));
    if (media.title) params.set("title", media.title);
    if (media.year) params.set("year", media.year);
    if (season !== null && season !== void 0 && season !== "") {
      params.set("season", String(season));
    }
    return params;
  }
  async function loadTargets(media = selectedMedia.value, season = selectedSeason.value) {
    if (!media) return;
    resolving.value = true;
    error.value = "";
    message.value = "";
    beforeLoadTargets == null ? void 0 : beforeLoadTargets();
    try {
      const params = buildMediaParams(media, season || "all");
      const response = await pluginApi.value.targets(params);
      const data = unwrapResponse2(response) || {};
      selectedMedia.value = data.media || media;
      seasons.value = data.seasons || [];
      selectedSeason.value = data.selected_season ?? "all";
      targets.value = data.targets || [];
      selectedTargetIds.value = [];
      await (afterTargetsLoaded == null ? void 0 : afterTargetsLoaded(targets.value));
    } catch (err) {
      error.value = errorMessage2(err, "读取本地视频目标失败");
    } finally {
      resolving.value = false;
    }
  }
  async function selectMedia(media) {
    selectedMedia.value = media;
    clearTargetState();
    await loadTargets(media, "all");
  }
  async function changeSeason(season) {
    selectedSeason.value = season;
    detailTab.value = "match";
    selectedTargetIds.value = [];
    await loadTargets(selectedMedia.value, season);
  }
  function resetSelection() {
    selectedMedia.value = null;
    clearTargetState();
    runSearch == null ? void 0 : runSearch();
  }
  function toggleSelectAll() {
    if (allVisibleSelected.value) {
      selectedTargetIds.value = [];
      return;
    }
    selectedTargetIds.value = visibleTargets.value.map((item) => item.id);
  }
  function toggleTarget(targetId, checked) {
    const set = new Set(selectedTargetIds.value);
    if (checked) {
      set.add(targetId);
    } else {
      set.delete(targetId);
    }
    selectedTargetIds.value = Array.from(set);
  }
  function toggleLock(targetId) {
    if (isLocked(targetId)) {
      lockedTargetIds.value = lockedTargetIds.value.filter((item) => item !== targetId);
      return;
    }
    lockedTargetIds.value = [...lockedTargetIds.value, targetId];
  }
  return {
    resolving,
    selectedMedia,
    detailTab,
    seasons,
    selectedSeason,
    targets,
    selectedTargetIds,
    lockedTargetIds,
    expandedDetailTargetIds,
    visibleTargets,
    selectedTargets,
    targetById,
    unlockedVisibleTargets,
    allVisibleSelected,
    isLocked,
    lockedTargetPayload,
    isTargetActionDisabled,
    detailExpanded,
    toggleDetailExpanded,
    clearTargetState,
    buildMediaParams,
    loadTargets,
    selectMedia,
    changeSeason,
    resetSelection,
    toggleSelectAll,
    toggleTarget,
    toggleLock
  };
}
const EMPTY_TIMELINE_TASK_DATA = {
  summary: { total: 0, active: 0, pending: 0, in_progress: 0, completed: 0, skipped: 0, failed: 0 }
};
function createEmptyTimelineTaskData() {
  return {
    summary: { ...EMPTY_TIMELINE_TASK_DATA.summary },
    tasks: [],
    task_by_target: {}
  };
}
function useTimelineTasks({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  visibleTargets,
  selectedSubtitleTargets,
  lockedTargetPayload,
  timelineAvailable,
  timelineNeedsRiskyConfirm,
  timelineMissing,
  confirmRiskyTimelineOffset,
  isStreamTarget: isStreamTarget2,
  timelineResultText: timelineResultText2,
  loadMatchHistory,
  scheduleHistoryTimelinePolling
}) {
  const timelineFixing = ref(false);
  const timelineTaskData = ref(createEmptyTimelineTaskData());
  let timelineTaskTimer = null;
  const selectedTimelineTargets = computed(() => selectedSubtitleTargets.value.filter((target) => !isStreamTarget2(target)));
  function applyTimelineTaskData(data) {
    timelineTaskData.value = data || timelineTaskData.value;
  }
  function resetTimelineTasks() {
    timelineTaskData.value = createEmptyTimelineTaskData();
    stopTimelinePolling();
  }
  function stopTimelinePolling() {
    if (timelineTaskTimer) {
      clearTimeout(timelineTaskTimer);
      timelineTaskTimer = null;
    }
  }
  function scheduleTimelinePolling() {
    var _a, _b;
    stopTimelinePolling();
    if (!Number(((_b = (_a = timelineTaskData.value) == null ? void 0 : _a.summary) == null ? void 0 : _b.active) || 0) || !visibleTargets.value.length) return;
    timelineTaskTimer = setTimeout(() => {
      loadTimelineTasks({ silent: true });
    }, 4e3);
  }
  async function loadTimelineTasks(options = {}) {
    const scopeTargets = Array.isArray(options.targets) && options.targets.length ? options.targets : visibleTargets.value;
    if (!scopeTargets.length) {
      timelineTaskData.value = createEmptyTimelineTaskData();
      stopTimelinePolling();
      return;
    }
    try {
      const response = await pluginApi.value.timelineTasks({
        target_ids: scopeTargets.map((item) => item.id)
      });
      applyTimelineTaskData(unwrapResponse2(response) || timelineTaskData.value);
    } catch (err) {
      if (!options.silent) {
        error.value = errorMessage2(err, "读取智能调轴任务失败");
      }
    } finally {
      scheduleTimelinePolling();
    }
  }
  function timelineTaskForTarget(target) {
    if (!target) return null;
    return (timelineTaskData.value.task_by_target || {})[target.id] || target.timeline_task || null;
  }
  function timelineTaskText(task) {
    if (!task) return "暂无调轴记录";
    if (task.status === "completed" && task.timeline) {
      return timelineResultText2({ timeline: task.timeline });
    }
    return task.message || task.status_label || task.status || "暂无调轴记录";
  }
  async function fixExistingTimeline(items, label = "选中字幕") {
    if (!timelineAvailable.value) {
      error.value = `智能调轴不可用：缺少 ${timelineMissing.value || "依赖"}`;
      return;
    }
    if (!items.length) {
      error.value = "没有可调轴的历史字幕";
      return;
    }
    const confirmed = window.confirm(`确认对${label}提交 ${items.length} 个智能调轴任务？`);
    if (!confirmed) return;
    const allowRiskyOffset = timelineNeedsRiskyConfirm.value;
    if (allowRiskyOffset && !confirmRiskyTimelineOffset(`${label}智能调轴`)) return;
    timelineFixing.value = true;
    error.value = "";
    message.value = "";
    try {
      const response = await pluginApi.value.timelineFixExisting({
        items,
        locked_target_ids: lockedTargetPayload(),
        allow_risky_offset: allowRiskyOffset
      });
      const data = unwrapResponse2(response) || {};
      message.value = (response == null ? void 0 : response.message) || `已提交 ${data.accepted || 0} 个智能调轴任务`;
      await loadMatchHistory();
      scheduleHistoryTimelinePolling();
    } catch (err) {
      error.value = errorMessage2(err, "提交历史字幕智能调轴失败");
    } finally {
      timelineFixing.value = false;
    }
  }
  function fixSelectedDetailTimeline() {
    fixExistingTimeline(
      selectedTimelineTargets.value.map((target) => ({ target_id: target.id })),
      "选中集数"
    );
  }
  return {
    timelineFixing,
    timelineTaskData,
    selectedTimelineTargets,
    applyTimelineTaskData,
    resetTimelineTasks,
    stopTimelinePolling,
    scheduleTimelinePolling,
    loadTimelineTasks,
    timelineTaskForTarget,
    timelineTaskText,
    fixExistingTimeline,
    fixSelectedDetailTimeline
  };
}
function useUploadPreview({
  pluginApi,
  unwrapResponse: unwrapResponse2,
  errorMessage: errorMessage2,
  error,
  message,
  selectedTargets,
  visibleTargets,
  selectedMedia,
  selectedSeason,
  isLocked,
  lockedTargetPayload,
  loadTargets,
  timelineAvailable,
  timelineNeedsRiskyConfirm,
  confirmRiskyTimelineOffset,
  isStreamTarget: isStreamTarget2,
  compactTargetName: compactTargetName2,
  seasonLabel: seasonLabel2,
  buildOutputName: buildOutputName2
}) {
  const preparing = ref(false);
  const applying = ref(false);
  const dragging = ref(false);
  const uploadDialog = ref(false);
  const uploadTitle = ref("");
  const uploadScopeTargets = ref([]);
  const files = ref([]);
  const preview = ref(null);
  const fileInputRef = ref(null);
  const fixTimeline = ref(false);
  const batchLanguageSuffix = ref("");
  const lastWritten = ref([]);
  const uploadTargets = computed(() => uploadScopeTargets.value.filter((item) => !isLocked(item.id) && item.writable !== false));
  const batchUploadTargets = computed(() => {
    const base2 = selectedTargets.value.length ? selectedTargets.value : visibleTargets.value;
    return base2.filter((item) => !isLocked(item.id) && item.writable !== false);
  });
  const targetSelectItems = computed(() => uploadTargets.value.map((target) => ({
    title: compactTargetName2(target),
    value: target.id
  })));
  const canPrepare = computed(() => uploadTargets.value.length > 0 && files.value.length > 0);
  const canApply = computed(() => {
    const items = selectedPreviewItems.value;
    return items.length > 0 && items.every((item) => item.target_id);
  });
  const hasPreviewItems = computed(() => {
    var _a;
    return (((_a = preview.value) == null ? void 0 : _a.items) || []).length > 0;
  });
  const selectedPreviewItems = computed(() => {
    var _a;
    return (((_a = preview.value) == null ? void 0 : _a.items) || []).filter((item) => item.selected !== false);
  });
  const selectedPreviewTargets = computed(() => {
    const targetMap = new Map(uploadTargets.value.map((target) => [target.id, target]));
    return selectedPreviewItems.value.map((item) => targetMap.get(item.target_id)).filter(Boolean);
  });
  const allSelectedPreviewTargetsAreStream = computed(() => {
    const items = selectedPreviewTargets.value;
    return items.length > 0 && items.every(isStreamTarget2);
  });
  const hasSelectedPreviewStreamTargets = computed(() => selectedPreviewTargets.value.some(isStreamTarget2));
  const timelineEnabledForApply = computed(() => fixTimeline.value && timelineAvailable.value && !allSelectedPreviewTargetsAreStream.value);
  function clearUploadPreviewState() {
    preview.value = null;
    lastWritten.value = [];
  }
  function clearUploadDialogState() {
    files.value = [];
    preview.value = null;
    batchLanguageSuffix.value = "";
  }
  function normalizePreviewItems() {
    var _a;
    if (!((_a = preview.value) == null ? void 0 : _a.items)) return;
    const preferSingleCandidate = preview.value.source === "online" && preview.value.items.length > 1;
    preview.value.items.forEach((item, index) => {
      const target = uploadTargets.value.find((targetItem) => targetItem.id === item.target_id);
      item.output_name = item.output_name || buildOutputName2(target, item);
      item.selected = item.selected !== false && (!preferSingleCandidate || index === 0);
    });
  }
  function openUploadDialog(scopeTargets, title) {
    const usableTargets = scopeTargets.filter((item) => !isLocked(item.id) && item.writable !== false);
    if (!usableTargets.length) {
      error.value = "没有可上传的目标：选中的集数可能都已锁定";
      return false;
    }
    uploadScopeTargets.value = usableTargets;
    uploadTitle.value = title;
    if (usableTargets.every(isStreamTarget2)) {
      fixTimeline.value = false;
    }
    files.value = [];
    preview.value = null;
    batchLanguageSuffix.value = "";
    lastWritten.value = [];
    error.value = "";
    message.value = "";
    uploadDialog.value = true;
    return true;
  }
  function openBatchUpload() {
    const title = selectedTargets.value.length ? `批量上传选中 ${batchUploadTargets.value.length} 集` : `批量上传 ${selectedSeason.value === "all" ? "全部季" : seasonLabel2(selectedSeason.value)}`;
    openUploadDialog(batchUploadTargets.value, title);
  }
  function openSingleUpload(target) {
    openUploadDialog([target], `上传 ${compactTargetName2(target)}`);
  }
  function prepareOnlineUploadState(scopeTargets, title) {
    uploadScopeTargets.value = scopeTargets;
    uploadTitle.value = `${title} · 在线字幕`;
    lastWritten.value = [];
    preview.value = null;
    files.value = [];
  }
  function openOnlinePreview(data, responseMessage) {
    preview.value = data;
    batchLanguageSuffix.value = "";
    normalizePreviewItems();
    uploadDialog.value = true;
    message.value = responseMessage || "已下载在线字幕并生成匹配预览";
  }
  async function onPickFiles(event) {
    var _a;
    const pickedFiles = Array.from(((_a = event == null ? void 0 : event.target) == null ? void 0 : _a.files) || []);
    mergeFiles(pickedFiles);
    if (fileInputRef.value) {
      fileInputRef.value.value = "";
    }
    await prepareUploadAfterFiles(pickedFiles);
  }
  function mergeFiles(inputFiles) {
    const existing = new Map(files.value.map((item) => [`${item.name}-${item.size}`, item]));
    for (const file of inputFiles) {
      const key = `${file.name}-${file.size}`;
      if (!existing.has(key)) {
        existing.set(key, file);
      }
    }
    files.value = Array.from(existing.values());
    lastWritten.value = [];
  }
  function removeFile(file) {
    files.value = files.value.filter((item) => !(item.name === file.name && item.size === file.size));
  }
  function openFileDialog() {
    var _a;
    (_a = fileInputRef.value) == null ? void 0 : _a.click();
  }
  async function handleDrop(event) {
    var _a;
    event.preventDefault();
    dragging.value = false;
    const dropped = Array.from(((_a = event.dataTransfer) == null ? void 0 : _a.files) || []);
    mergeFiles(dropped);
    await prepareUploadAfterFiles(dropped);
  }
  function handleDragOver(event) {
    event.preventDefault();
    dragging.value = true;
  }
  function handleDragLeave(event) {
    event.preventDefault();
    dragging.value = false;
  }
  async function prepareUpload() {
    if (!canPrepare.value || preparing.value) return;
    preparing.value = true;
    error.value = "";
    try {
      const targetIds = uploadTargets.value.map((item) => item.id);
      const formData = new FormData();
      formData.append("target_ids", JSON.stringify(targetIds));
      files.value.forEach((file) => {
        formData.append("files", file);
      });
      const response = await pluginApi.value.prepareUpload(formData);
      preview.value = unwrapResponse2(response);
      batchLanguageSuffix.value = "";
      normalizePreviewItems();
      message.value = (response == null ? void 0 : response.message) || "已生成匹配预览";
    } catch (err) {
      error.value = errorMessage2(err, "上传预解析失败");
    } finally {
      preparing.value = false;
    }
  }
  async function prepareUploadAfterFiles(inputFiles) {
    if (!inputFiles.length || hasPreviewItems.value || !canPrepare.value) return;
    await prepareUpload();
  }
  function updatePreviewTarget(uploadId, targetId) {
    var _a;
    const item = (((_a = preview.value) == null ? void 0 : _a.items) || []).find((previewItem) => previewItem.upload_id === uploadId);
    if (!item) return;
    const target = uploadTargets.value.find((targetItem) => targetItem.id === targetId);
    item.target_id = targetId;
    item.output_name = buildOutputName2(target, item);
  }
  function updateLanguageSuffix(uploadId, value) {
    var _a;
    const item = (((_a = preview.value) == null ? void 0 : _a.items) || []).find((previewItem) => previewItem.upload_id === uploadId);
    if (!item) return;
    item.language_suffix = String(value || "").trim() || "und";
    const target = uploadTargets.value.find((targetItem) => targetItem.id === item.target_id);
    item.output_name = buildOutputName2(target, item);
  }
  function togglePreviewItem(uploadId, checked) {
    var _a;
    const item = (((_a = preview.value) == null ? void 0 : _a.items) || []).find((previewItem) => previewItem.upload_id === uploadId);
    if (!item) return;
    item.selected = Boolean(checked);
  }
  function applyBatchLanguageSuffix(value = batchLanguageSuffix.value) {
    var _a, _b;
    const suffix = String(value || "").trim();
    if (!suffix || !((_b = (_a = preview.value) == null ? void 0 : _a.items) == null ? void 0 : _b.length)) return;
    selectedPreviewItems.value.forEach((item) => {
      item.language_suffix = suffix;
      const target = uploadTargets.value.find((targetItem) => targetItem.id === item.target_id);
      item.output_name = buildOutputName2(target, item);
    });
  }
  function resetUploadPreview() {
    files.value = [];
    preview.value = null;
    batchLanguageSuffix.value = "";
    lastWritten.value = [];
    error.value = "";
    message.value = "";
  }
  async function applyUpload() {
    if (!canApply.value || !preview.value) return;
    const allowRiskyOffset = timelineEnabledForApply.value && timelineNeedsRiskyConfirm.value;
    if (allowRiskyOffset && !confirmRiskyTimelineOffset("写入字幕智能调轴")) return;
    applying.value = true;
    error.value = "";
    try {
      const payload = {
        session_id: preview.value.session_id,
        fix_timeline: timelineEnabledForApply.value,
        allow_risky_offset: allowRiskyOffset,
        locked_target_ids: lockedTargetPayload(),
        items: selectedPreviewItems.value.map((item) => ({
          upload_id: item.upload_id,
          target_id: item.target_id,
          ext: item.ext,
          language_suffix: item.language_suffix
        }))
      };
      const response = await pluginApi.value.applyUpload(payload);
      const data = unwrapResponse2(response) || {};
      const written = data.written || [];
      const successMessage = (response == null ? void 0 : response.message) || `已写入 ${data.count || 0} 个字幕文件`;
      files.value = [];
      preview.value = null;
      uploadDialog.value = false;
      await loadTargets(selectedMedia.value, selectedSeason.value);
      message.value = successMessage;
      lastWritten.value = written;
    } catch (err) {
      error.value = errorMessage2(err, "写入字幕失败");
    } finally {
      applying.value = false;
    }
  }
  return {
    preparing,
    applying,
    dragging,
    uploadDialog,
    uploadTitle,
    uploadScopeTargets,
    files,
    preview,
    fileInputRef,
    fixTimeline,
    batchLanguageSuffix,
    lastWritten,
    uploadTargets,
    batchUploadTargets,
    targetSelectItems,
    canPrepare,
    canApply,
    hasPreviewItems,
    selectedPreviewItems,
    selectedPreviewTargets,
    allSelectedPreviewTargetsAreStream,
    hasSelectedPreviewStreamTargets,
    timelineEnabledForApply,
    clearUploadPreviewState,
    clearUploadDialogState,
    normalizePreviewItems,
    openUploadDialog,
    openBatchUpload,
    openSingleUpload,
    prepareOnlineUploadState,
    openOnlinePreview,
    onPickFiles,
    mergeFiles,
    removeFile,
    openFileDialog,
    handleDrop,
    handleDragOver,
    handleDragLeave,
    prepareUpload,
    prepareUploadAfterFiles,
    updatePreviewTarget,
    updateLanguageSuffix,
    togglePreviewItem,
    applyBatchLanguageSuffix,
    resetUploadPreview,
    applyUpload
  };
}
const _export_sfc = (sfc, props) => {
  const target = sfc.__vccOpts || sfc;
  for (const [key, val] of props) {
    target[key] = val;
  }
  return target;
};
const _hoisted_1$h = ["title", "aria-expanded"];
const _sfc_main$h = {
  __name: "FileLabel",
  props: { text: { type: String, required: true } },
  setup(__props) {
    const props = __props;
    const expanded = ref(false);
    const parts = computed(() => {
      const match = props.text.match(/(\.[a-z]{2,3}(?:&[a-z]{2,3})?)?(\.(?:srt|ass|ssa|sbv|sub|sup|idx|vtt|webvtt|smi|sami|ttml|dfxp|mkv|mp4|strm|zip|rar|7z))$/i);
      if (!match) return [props.text];
      return [props.text.slice(0, match.index), match[1], match[2]].filter(Boolean);
    });
    return (_ctx, _cache) => {
      return openBlock(), createElementBlock("button", {
        type: "button",
        class: "smu-file-label",
        title: __props.text,
        "aria-expanded": expanded.value,
        onClick: _cache[0] || (_cache[0] = ($event) => expanded.value = !expanded.value)
      }, [
        expanded.value ? (openBlock(), createElementBlock(Fragment, { key: 0 }, [
          createTextVNode(toDisplayString(__props.text), 1)
        ], 64)) : (openBlock(true), createElementBlock(Fragment, { key: 1 }, renderList(parts.value, (part, index) => {
          return openBlock(), createElementBlock("span", { key: index }, toDisplayString(part), 1);
        }), 128))
      ], 8, _hoisted_1$h);
    };
  }
};
const FileLabel = /* @__PURE__ */ _export_sfc(_sfc_main$h, [["__scopeId", "data-v-8379423d"]]);
const _hoisted_1$g = { class: "online-title-actions" };
const _hoisted_2$d = {
  key: 1,
  class: "ai-restart-options"
};
const _hoisted_3$d = ["title"];
const _hoisted_4$c = { class: "text-wrap text-break" };
const _hoisted_5$b = {
  key: 2,
  class: "ai-task-list"
};
const _hoisted_6$a = { class: "ai-task-badge" };
const _hoisted_7$a = { class: "ai-task-main" };
const _hoisted_8$a = { key: 0 };
const _hoisted_9$9 = { key: 1 };
const _hoisted_10$8 = { key: 2 };
const _hoisted_11$8 = { class: "ai-task-time" };
const _hoisted_12$8 = {
  key: 3,
  class: "empty-state"
};
const _sfc_main$g = {
  __name: "AiTaskDialog",
  props: {
    modelValue: { type: Boolean, default: false },
    mobile: { type: Boolean, default: false },
    aiTaskDialogTarget: { type: Object, default: null },
    compactTargetName: { type: Function, required: true },
    aiSummaryText: { type: String, default: "" },
    aiDialogHasActiveTasks: { type: Boolean, default: false },
    aiCancelling: { type: Boolean, default: false },
    aiAvailable: { type: Boolean, default: false },
    aiDialogTasks: { type: Array, default: () => [] },
    aiDialogHasScopeTargets: { type: Boolean, default: false },
    aiDialogHasExistingTasks: { type: Boolean, default: false },
    aiDialogSelectedAllowedTasks: { type: Array, default: () => [] },
    aiSubmitting: { type: Boolean, default: false },
    aiDialogActionText: { type: String, default: "" },
    aiTasksLoading: { type: Boolean, default: false },
    aiStatus: { type: Object, default: () => ({}) },
    aiRestartSourcePolicy: { type: String, default: "" },
    aiRestartSourceOptions: { type: Array, default: () => [] },
    aiDialogSourceLabel: { type: String, default: "" },
    aiRestartSubtitlePath: { type: String, default: "" },
    aiRestartSubtitleOptions: { type: Array, default: () => [] },
    aiSelectedTaskIds: { type: Array, default: () => [] },
    isAiTaskAllowed: { type: Function, required: true },
    aiTaskIconForTask: { type: Function, required: true },
    aiStatusText: { type: Function, required: true }
  },
  emits: [
    "update:modelValue",
    "update:aiRestartSourcePolicy",
    "update:aiRestartSubtitlePath",
    "update:aiSelectedTaskIds",
    "cancel-dialog-ai-tasks",
    "regenerate-dialog-ai-tasks",
    "load-ai-tasks",
    "regenerate-single-ai-task"
  ],
  setup(__props) {
    const props = __props;
    const aiStatusDetail = computed(() => buildAiStatusDetail(props.aiStatus));
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VDivider = resolveComponent("VDivider");
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VSelect = resolveComponent("VSelect");
      const _component_VListItem = resolveComponent("VListItem");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VChip = resolveComponent("VChip");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createBlock(_component_VDialog, {
        "model-value": __props.modelValue,
        fullscreen: props.mobile,
        scrollable: props.mobile,
        "max-width": "860",
        "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => _ctx.$emit("update:modelValue", $event))
      }, {
        default: withCtx(() => [
          createVNode(_component_VCard, {
            class: normalizeClass(["ai-task-dialog", { "smu-mobile-dialog-card": props.mobile }]),
            rounded: props.mobile ? 0 : "xl"
          }, {
            default: withCtx(() => [
              createVNode(_component_VCardTitle, { class: "dialog-title" }, {
                default: withCtx(() => [
                  createElementVNode("div", null, [
                    createVNode(FileLabel, {
                      text: __props.aiTaskDialogTarget ? `AI 状态 · ${__props.compactTargetName(__props.aiTaskDialogTarget)}` : "AI 字幕生成状态"
                    }, null, 8, ["text"]),
                    createElementVNode("p", null, toDisplayString(__props.aiSummaryText) + " · 状态来自 AI字幕生成(联动版) 队列", 1)
                  ]),
                  createElementVNode("div", _hoisted_1$g, [
                    __props.aiDialogHasActiveTasks ? (openBlock(), createBlock(_component_VBtn, {
                      key: 0,
                      variant: "tonal",
                      color: "error",
                      "prepend-icon": "svg:M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z",
                      loading: __props.aiCancelling,
                      onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("cancel-dialog-ai-tasks"))
                    }, {
                      default: withCtx(() => [..._cache[8] || (_cache[8] = [
                        createTextVNode(" 取消任务 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])) : createCommentVNode("", true),
                    __props.aiAvailable && (__props.aiDialogHasScopeTargets || __props.aiTaskDialogTarget || __props.aiDialogTasks.length) ? (openBlock(), createBlock(_component_VBtn, {
                      key: 1,
                      variant: "tonal",
                      color: "warning",
                      "prepend-icon": "svg:M10.5 15.5C10.5 15.87 10.4 16.2 10.22 16.5C9.88 15.91 9.24 15.5 8.5 15.5S7.12 15.91 6.78 16.5C6.61 16.2 6.5 15.87 6.5 15.5C6.5 14.4 7.4 13.5 8.5 13.5S10.5 14.4 10.5 15.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16M15.5 13.5C14.4 13.5 13.5 14.4 13.5 15.5C13.5 15.87 13.61 16.2 13.78 16.5C14.12 15.91 14.76 15.5 15.5 15.5S16.88 15.91 17.22 16.5C17.4 16.2 17.5 15.87 17.5 15.5C17.5 14.4 16.61 13.5 15.5 13.5Z",
                      disabled: __props.aiDialogHasExistingTasks && !__props.aiDialogSelectedAllowedTasks.length,
                      loading: __props.aiSubmitting,
                      onClick: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("regenerate-dialog-ai-tasks"))
                    }, {
                      default: withCtx(() => [
                        createTextVNode(toDisplayString(__props.aiDialogActionText), 1)
                      ]),
                      _: 1
                    }, 8, ["disabled", "loading"])) : createCommentVNode("", true),
                    createVNode(_component_VBtn, {
                      variant: "tonal",
                      color: "primary",
                      icon: "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
                      title: "刷新任务",
                      "aria-label": "刷新任务",
                      loading: __props.aiTasksLoading,
                      onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("load-ai-tasks"))
                    }, null, 8, ["loading"])
                  ]),
                  createVNode(_component_VBtn, {
                    class: "dialog-close-btn",
                    icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                    "aria-label": "关闭任务",
                    variant: "text",
                    onClick: _cache[3] || (_cache[3] = ($event) => _ctx.$emit("update:modelValue", false))
                  })
                ]),
                _: 1
              }),
              createVNode(_component_VDivider),
              createVNode(_component_VCardText, null, {
                default: withCtx(() => [
                  !__props.aiAvailable ? (openBlock(), createBlock(_component_VAlert, {
                    key: 0,
                    class: "mb-4",
                    type: "warning",
                    variant: "tonal",
                    text: aiStatusDetail.value
                  }, null, 8, ["text"])) : createCommentVNode("", true),
                  __props.aiAvailable && (__props.aiDialogHasScopeTargets || __props.aiTaskDialogTarget || __props.aiDialogTasks.length) ? (openBlock(), createElementBlock("div", _hoisted_2$d, [
                    createVNode(_component_VSelect, {
                      "mobile-layout": false,
                      "model-value": __props.aiRestartSourcePolicy,
                      items: __props.aiRestartSourceOptions,
                      label: __props.aiDialogSourceLabel,
                      density: "comfortable",
                      hint: "改选来源会写入来源变体后缀，如 .aiasr.srt 或 .aiembedded.srt",
                      "persistent-hint": "",
                      "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => _ctx.$emit("update:aiRestartSourcePolicy", $event))
                    }, null, 8, ["model-value", "items", "label"]),
                    __props.aiRestartSourcePolicy === "matched_external" ? (openBlock(), createBlock(_component_VSelect, {
                      key: 0,
                      "mobile-layout": false,
                      "model-value": __props.aiRestartSubtitlePath,
                      class: "mt-3",
                      items: __props.aiRestartSubtitleOptions,
                      label: "外挂字幕",
                      density: "comfortable",
                      hint: __props.aiRestartSubtitleOptions.length ? "使用这条外挂 SRT 作为 AI 翻译来源" : "当前集没有可用于 AI 翻译的 SRT 外挂字幕",
                      "persistent-hint": "",
                      disabled: !__props.aiRestartSubtitleOptions.length,
                      "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => _ctx.$emit("update:aiRestartSubtitlePath", $event))
                    }, {
                      selection: withCtx(({ item }) => [
                        createElementVNode("span", {
                          class: "text-truncate",
                          title: item.title
                        }, toDisplayString(item.title), 9, _hoisted_3$d)
                      ]),
                      item: withCtx(({ item, props: optionProps }) => [
                        createVNode(_component_VListItem, mergeProps(optionProps, { class: "smu-option" }), {
                          title: withCtx(() => [
                            createElementVNode("span", _hoisted_4$c, toDisplayString(item.title), 1)
                          ]),
                          _: 2
                        }, 1040)
                      ]),
                      _: 1
                    }, 8, ["model-value", "items", "hint", "disabled"])) : createCommentVNode("", true)
                  ])) : createCommentVNode("", true),
                  __props.aiDialogTasks.length ? (openBlock(), createElementBlock("div", _hoisted_5$b, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(__props.aiDialogTasks, (task) => {
                      return openBlock(), createElementBlock("div", {
                        key: task.task_id,
                        class: normalizeClass(["ai-task-row", `ai-${task.status}`])
                      }, [
                        createVNode(_component_VCheckbox, {
                          "model-value": __props.aiSelectedTaskIds,
                          value: task.task_id,
                          density: "compact",
                          "hide-details": "",
                          disabled: !__props.isAiTaskAllowed(task),
                          "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => _ctx.$emit("update:aiSelectedTaskIds", $event))
                        }, null, 8, ["model-value", "value", "disabled"]),
                        createElementVNode("div", _hoisted_6$a, [
                          createVNode(_component_VIcon, {
                            icon: __props.aiTaskIconForTask(task)
                          }, null, 8, ["icon"])
                        ]),
                        createElementVNode("div", _hoisted_7$a, [
                          createElementVNode("strong", null, [
                            createVNode(FileLabel, {
                              text: task.target_label || task.video_name || "未知视频"
                            }, null, 8, ["text"])
                          ]),
                          task.source_asset_name || task.source_subtitle_name ? (openBlock(), createElementBlock("span", _hoisted_8$a, [
                            createVNode(FileLabel, {
                              text: `字幕源：${task.source_asset_name || task.source_subtitle_name}`
                            }, null, 8, ["text"])
                          ])) : (openBlock(), createElementBlock("span", _hoisted_9$9, toDisplayString(task.resolved_source_label || task.source_policy_label), 1)),
                          task.output_name ? (openBlock(), createElementBlock("span", _hoisted_10$8, [
                            createVNode(FileLabel, {
                              text: `输出：${task.output_name}`
                            }, null, 8, ["text"])
                          ])) : createCommentVNode("", true),
                          createElementVNode("p", null, toDisplayString(__props.aiStatusText(task)), 1)
                        ]),
                        createElementVNode("div", _hoisted_11$8, [
                          createVNode(_component_VChip, {
                            size: "small",
                            variant: "tonal"
                          }, {
                            default: withCtx(() => [
                              createTextVNode(toDisplayString(task.status_label), 1)
                            ]),
                            _: 2
                          }, 1024),
                          createElementVNode("span", null, toDisplayString(task.complete_time || task.add_time || "-"), 1),
                          createVNode(_component_VBtn, {
                            size: "small",
                            variant: "tonal",
                            color: "warning",
                            disabled: !__props.isAiTaskAllowed(task),
                            loading: __props.aiSubmitting,
                            onClick: ($event) => _ctx.$emit("regenerate-single-ai-task", task)
                          }, {
                            default: withCtx(() => [..._cache[9] || (_cache[9] = [
                              createTextVNode(" 重新生成 ", -1)
                            ])]),
                            _: 1
                          }, 8, ["disabled", "loading", "onClick"])
                        ])
                      ], 2);
                    }), 128))
                  ])) : (openBlock(), createElementBlock("div", _hoisted_12$8, " 当前资源还没有 AI 字幕生成任务。可以点击单集 AI 图标，或使用上方“AI 生成”批量提交。 "))
                ]),
                _: 1
              })
            ]),
            _: 1
          }, 8, ["class", "rounded"])
        ]),
        _: 1
      }, 8, ["model-value", "fullscreen", "scrollable"]);
    };
  }
};
const AiTaskDialog = /* @__PURE__ */ _export_sfc(_sfc_main$g, [["__scopeId", "data-v-7d4fb064"]]);
const _hoisted_1$f = { class: "online-title-actions" };
const _hoisted_2$c = { class: "auto-queue-rates" };
const _hoisted_3$c = {
  key: 1,
  class: "auto-queue-list"
};
const _hoisted_4$b = { class: "auto-queue-copy" };
const _hoisted_5$a = { key: 0 };
const _hoisted_6$9 = { key: 1 };
const _hoisted_7$9 = {
  key: 0,
  class: "auto-queue-actions"
};
const _hoisted_8$9 = {
  key: 2,
  class: "empty-state compact-empty"
};
const _sfc_main$f = {
  __name: "AutoTransferQueueDialog",
  props: {
    modelValue: { type: Boolean, default: false },
    mobile: { type: Boolean, default: false },
    autoQueueSummaryText: { type: String, default: "" },
    autoTransferQueue: { type: Object, default: () => ({}) },
    autoQueueTasks: { type: Array, default: () => [] },
    autoQueueMutating: { type: Boolean, default: false },
    autoQueueActionTaskId: { type: String, default: "" }
  },
  emits: [
    "update:modelValue",
    "load-auto-transfer-queue",
    "retry-auto-transfer-task",
    "force-auto-transfer-task",
    "clear-auto-transfer-history"
  ],
  setup(__props) {
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VDivider = resolveComponent("VDivider");
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VTooltip = resolveComponent("VTooltip");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createBlock(_component_VDialog, {
        "model-value": __props.modelValue,
        fullscreen: __props.mobile,
        scrollable: __props.mobile,
        "max-width": "760",
        "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => _ctx.$emit("update:modelValue", $event))
      }, {
        default: withCtx(() => [
          createVNode(_component_VCard, {
            class: normalizeClass(["auto-queue-card", { "smu-mobile-dialog-card": __props.mobile }]),
            rounded: __props.mobile ? 0 : "xl"
          }, {
            default: withCtx(() => [
              createVNode(_component_VCardTitle, { class: "dialog-title" }, {
                default: withCtx(() => [
                  createElementVNode("div", null, [
                    _cache[4] || (_cache[4] = createElementVNode("span", null, "自动入库队列", -1)),
                    createElementVNode("p", null, toDisplayString(__props.autoQueueSummaryText), 1)
                  ]),
                  createElementVNode("div", _hoisted_1$f, [
                    __props.autoQueueTasks.some((task) => !["pending", "in_progress", "retry_wait"].includes(task.status)) ? (openBlock(), createBlock(_component_VBtn, {
                      key: 0,
                      variant: "text",
                      color: "error",
                      "prepend-icon": "svg:M15,16H19V18H15V16M15,8H22V10H15V8M15,12H21V14H15V12M11,10V18H5V10H11M13,8H3V18A2,2 0 0,0 5,20H11A2,2 0 0,0 13,18V8M14,5H11L10,4H6L5,5H2V7H14V5Z",
                      disabled: __props.autoQueueMutating,
                      onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("clear-auto-transfer-history"))
                    }, {
                      default: withCtx(() => [..._cache[5] || (_cache[5] = [
                        createTextVNode(" 清空历史 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled"])) : createCommentVNode("", true),
                    createVNode(_component_VBtn, {
                      variant: "tonal",
                      icon: "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
                      "aria-label": "刷新队列",
                      title: "刷新队列",
                      disabled: __props.autoQueueMutating,
                      onClick: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("load-auto-transfer-queue"))
                    }, null, 8, ["disabled"]),
                    createVNode(_component_VBtn, {
                      icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                      "aria-label": "关闭队列",
                      variant: "text",
                      onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("update:modelValue", false))
                    })
                  ])
                ]),
                _: 1
              }),
              createVNode(_component_VDivider),
              createVNode(_component_VCardText, null, {
                default: withCtx(() => {
                  var _a;
                  return [
                    ((_a = __props.autoTransferQueue.summary) == null ? void 0 : _a.persistence_error) ? (openBlock(), createBlock(_component_VAlert, {
                      key: 0,
                      type: "error",
                      variant: "tonal"
                    }, {
                      default: withCtx(() => [
                        createTextVNode(toDisplayString(__props.autoTransferQueue.summary.persistence_error), 1)
                      ]),
                      _: 1
                    })) : createCommentVNode("", true),
                    createElementVNode("div", _hoisted_2$c, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(__props.autoTransferQueue.rate_limits || {}, (rate, provider) => {
                        return openBlock(), createElementBlock("span", { key: provider }, toDisplayString(provider) + "：" + toDisplayString(rate.remaining) + "/" + toDisplayString(rate.limit_per_minute) + " 可用 ", 1);
                      }), 128))
                    ]),
                    __props.autoQueueTasks.length ? (openBlock(), createElementBlock("div", _hoisted_3$c, [
                      (openBlock(true), createElementBlock(Fragment, null, renderList(__props.autoQueueTasks.slice().reverse().slice(0, 12), (task) => {
                        return openBlock(), createElementBlock("div", {
                          key: task.id,
                          class: normalizeClass(["auto-queue-row", `auto-queue-${task.status}`])
                        }, [
                          createElementVNode("div", _hoisted_4$b, [
                            createElementVNode("strong", null, [
                              createVNode(FileLabel, {
                                text: task.target_label || task.title || task.id
                              }, null, 8, ["text"])
                            ]),
                            createVNode(_component_VTooltip, {
                              location: "top",
                              "max-width": "520",
                              text: task.message || task.status
                            }, {
                              activator: withCtx(({ props: tooltipProps }) => [
                                createElementVNode("span", mergeProps({ ref_for: true }, tooltipProps, { class: "auto-queue-message" }), toDisplayString(task.message || task.status), 17)
                              ]),
                              _: 2
                            }, 1032, ["text"]),
                            task.next_run_at ? (openBlock(), createElementBlock("small", _hoisted_5$a, "下次 " + toDisplayString(task.next_run_at), 1)) : createCommentVNode("", true),
                            task.auto_retry_count || task.status === "retry_wait" ? (openBlock(), createElementBlock("small", _hoisted_6$9, "已自动重试 " + toDisplayString(task.auto_retry_count || 0) + " 次", 1)) : createCommentVNode("", true)
                          ]),
                          task.can_retry ? (openBlock(), createElementBlock("div", _hoisted_7$9, [
                            task.can_force_low_confidence ? (openBlock(), createBlock(_component_VBtn, {
                              key: 0,
                              size: "small",
                              color: "warning",
                              variant: "tonal",
                              loading: __props.autoQueueActionTaskId === task.id,
                              disabled: __props.autoQueueMutating && __props.autoQueueActionTaskId !== task.id,
                              onClick: ($event) => _ctx.$emit("force-auto-transfer-task", task)
                            }, {
                              default: withCtx(() => [..._cache[6] || (_cache[6] = [
                                createTextVNode(" 强制入库 ", -1)
                              ])]),
                              _: 1
                            }, 8, ["loading", "disabled", "onClick"])) : createCommentVNode("", true),
                            createVNode(_component_VBtn, {
                              size: "small",
                              variant: "tonal",
                              loading: __props.autoQueueActionTaskId === task.id,
                              disabled: __props.autoQueueMutating && __props.autoQueueActionTaskId !== task.id,
                              onClick: ($event) => _ctx.$emit("retry-auto-transfer-task", task)
                            }, {
                              default: withCtx(() => [..._cache[7] || (_cache[7] = [
                                createTextVNode(" 重试 ", -1)
                              ])]),
                              _: 1
                            }, 8, ["loading", "disabled", "onClick"])
                          ])) : createCommentVNode("", true)
                        ], 2);
                      }), 128))
                    ])) : (openBlock(), createElementBlock("div", _hoisted_8$9, " 当前没有自动入库任务。 "))
                  ];
                }),
                _: 1
              })
            ]),
            _: 1
          }, 8, ["class", "rounded"])
        ]),
        _: 1
      }, 8, ["model-value", "fullscreen", "scrollable"]);
    };
  }
};
const AutoTransferQueueDialog = /* @__PURE__ */ _export_sfc(_sfc_main$f, [["__scopeId", "data-v-1a9647e2"]]);
const _hoisted_1$e = {
  key: 0,
  class: "media-list"
};
const _hoisted_2$b = ["onClick"];
const _hoisted_3$b = { class: "poster-frame" };
const _hoisted_4$a = ["src", "alt", "loading", "fetchpriority", "onError"];
const _hoisted_5$9 = { key: 1 };
const _hoisted_6$8 = { class: "media-copy" };
const _hoisted_7$8 = { class: "media-type" };
const _hoisted_8$8 = {
  key: 1,
  class: "pager-row"
};
const _hoisted_9$8 = {
  key: 2,
  class: "empty-state"
};
const _sfc_main$e = {
  __name: "MediaGrid",
  props: {
    rootTab: { type: String, required: true },
    medias: { type: Array, default: () => [] },
    mediaTotal: { type: Number, default: 0 },
    mediaHasMore: { type: Boolean, default: false },
    searching: { type: Boolean, default: false },
    formatMediaType: { type: Function, required: true },
    mediaLabel: { type: Function, required: true },
    mediaStat: { type: Function, required: true },
    posterImageSrc: { type: Function, required: true },
    posterLoading: { type: Function, required: true },
    posterFetchPriority: { type: Function, required: true }
  },
  emits: [
    "select-media",
    "mark-poster-failed",
    "load-more"
  ],
  setup(__props) {
    return (_ctx, _cache) => {
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VBtn = resolveComponent("VBtn");
      return openBlock(), createElementBlock(Fragment, null, [
        __props.rootTab === "match" && __props.medias.length ? (openBlock(), createElementBlock("div", _hoisted_1$e, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.medias, (media, index) => {
            return openBlock(), createElementBlock("button", {
              key: media.id,
              class: "media-card",
              onClick: ($event) => _ctx.$emit("select-media", media)
            }, [
              createElementVNode("div", _hoisted_3$b, [
                __props.posterImageSrc(media) ? (openBlock(), createElementBlock("img", {
                  key: 0,
                  src: __props.posterImageSrc(media),
                  alt: __props.mediaLabel(media),
                  loading: __props.posterLoading(index),
                  fetchpriority: __props.posterFetchPriority(index),
                  decoding: "async",
                  draggable: "false",
                  onError: ($event) => _ctx.$emit("mark-poster-failed", media)
                }, null, 40, _hoisted_4$a)) : (openBlock(), createElementBlock("span", _hoisted_5$9, toDisplayString(__props.formatMediaType(media.media_type)), 1))
              ]),
              createElementVNode("div", _hoisted_6$8, [
                createElementVNode("div", _hoisted_7$8, toDisplayString(__props.formatMediaType(media.media_type)), 1),
                createElementVNode("h3", null, toDisplayString(__props.mediaLabel(media)), 1),
                createElementVNode("p", null, toDisplayString(__props.mediaStat(media)), 1)
              ]),
              createVNode(_component_VIcon, { icon: "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" })
            ], 8, _hoisted_2$b);
          }), 128))
        ])) : createCommentVNode("", true),
        __props.rootTab === "match" && __props.medias.length ? (openBlock(), createElementBlock("div", _hoisted_8$8, [
          createElementVNode("span", null, toDisplayString(__props.medias.length) + "/" + toDisplayString(__props.mediaTotal || __props.medias.length) + " 个资源", 1),
          __props.mediaHasMore ? (openBlock(), createBlock(_component_VBtn, {
            key: 0,
            variant: "tonal",
            loading: __props.searching,
            onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("load-more"))
          }, {
            default: withCtx(() => [..._cache[1] || (_cache[1] = [
              createTextVNode(" 加载下一页 ", -1)
            ])]),
            _: 1
          }, 8, ["loading"])) : createCommentVNode("", true)
        ])) : __props.rootTab === "match" ? (openBlock(), createElementBlock("div", _hoisted_9$8, toDisplayString(__props.searching ? "正在读取本地资源..." : "暂无匹配资源，换个关键词或留空搜索最近整理的视频。"), 1)) : createCommentVNode("", true)
      ], 64);
    };
  }
};
const MediaGrid = /* @__PURE__ */ _export_sfc(_sfc_main$e, [["__scopeId", "data-v-b9bd9ee2"]]);
const _hoisted_1$d = ["onClick"];
const _hoisted_2$a = { class: "poster-frame compact" };
const _hoisted_3$a = ["src", "alt", "loading", "fetchpriority", "onError"];
const _hoisted_4$9 = { key: 1 };
const _hoisted_5$8 = { class: "media-copy" };
const _hoisted_6$7 = { class: "media-type" };
const _hoisted_7$7 = { key: 0 };
const _hoisted_8$7 = { key: 1 };
const _hoisted_9$7 = ["aria-label"];
const _hoisted_10$7 = {
  key: 0,
  class: "global-history-targets"
};
const _hoisted_11$7 = { class: "history-bulk-toolbar" };
const _hoisted_12$7 = { class: "history-bulk-copy" };
const _hoisted_13$6 = { key: 0 };
const _hoisted_14$5 = ["aria-label"];
const _hoisted_15$5 = { class: "history-bulk-actions" };
const _hoisted_16$5 = { class: "history-season-tree" };
const _hoisted_17$4 = {
  key: 0,
  class: "history-season-row"
};
const _hoisted_18$4 = ["onClick"];
const _hoisted_19$4 = { key: 0 };
const _hoisted_20$4 = { key: 1 };
const _hoisted_21$4 = ["aria-label"];
const _hoisted_22$4 = { key: 3 };
const _hoisted_23$3 = { class: "history-episode-row" };
const _hoisted_24$3 = ["onClick"];
const _hoisted_25$3 = { class: "episode-title" };
const _hoisted_26$3 = { key: 0 };
const _hoisted_27$3 = ["aria-label"];
const _hoisted_28$2 = {
  key: 0,
  class: "history-subtitle-children"
};
const _hoisted_29$1 = {
  key: 0,
  class: "episode-path"
};
const _hoisted_30$1 = {
  key: 1,
  class: "history-status compact-status"
};
const _hoisted_31$1 = { class: "subtitle-history-list compact-subtitles" };
const _hoisted_32$1 = { class: "subtitle-history-copy" };
const _hoisted_33$1 = { class: "subtitle-history-actions" };
const _hoisted_34$1 = {
  key: 0,
  class: "empty-state compact-empty"
};
const _hoisted_35 = {
  key: 1,
  class: "pager-row"
};
const _hoisted_36 = {
  key: 2,
  class: "empty-state"
};
const _sfc_main$d = {
  __name: "MatchHistoryPanel",
  props: {
    mobile: { type: Boolean, default: false },
    rootTab: { type: String, default: "match" },
    matchHistoryItems: { type: Array, default: () => [] },
    matchHistoryTotal: { type: Number, default: 0 },
    matchHistoryHasMore: { type: Boolean, default: false },
    matchHistoryLoading: { type: Boolean, default: false },
    matchHistoryRefreshing: { type: Boolean, default: false },
    clearing: { type: Boolean, default: false },
    timelineFixing: { type: Boolean, default: false },
    timelineAvailable: { type: Boolean, default: false },
    posterImageSrc: { type: Function, required: true },
    mediaLabel: { type: Function, required: true },
    posterLoading: { type: Function, required: true },
    posterFetchPriority: { type: Function, required: true },
    markPosterFailed: { type: Function, required: true },
    formatMediaType: { type: Function, required: true },
    historyMediaStat: { type: Function, required: true },
    historyExpanded: { type: Function, required: true },
    toggleHistoryExpanded: { type: Function, required: true },
    historySelectedCount: { type: Function, required: true },
    historyDeletableTargets: { type: Function, required: true },
    toggleHistoryItemTargets: { type: Function, required: true },
    allHistoryTargetsSelected: { type: Function, required: true },
    clearHistorySelectedSubtitles: { type: Function, required: true },
    historySelectedTimelineTargets: { type: Function, required: true },
    fixHistorySelectedTimeline: { type: Function, required: true },
    historySeasonGroups: { type: Function, required: true },
    historySeasonKey: { type: Function, required: true },
    allHistorySeasonTargetsSelected: { type: Function, required: true },
    historySeasonPartiallySelected: { type: Function, required: true },
    toggleHistorySeasonTargets: { type: Function, required: true },
    historySeasonExpanded: { type: Function, required: true },
    toggleHistorySeasonExpanded: { type: Function, required: true },
    historySeasonSelectedCount: { type: Function, required: true },
    historySelectedIds: { type: Function, required: true },
    toggleHistoryTarget: { type: Function, required: true },
    historyTargetExpanded: { type: Function, required: true },
    toggleHistoryTargetExpanded: { type: Function, required: true },
    compactTargetName: { type: Function, required: true },
    isTargetActionDisabled: { type: Function, required: true },
    openSingleOnlineSearch: { type: Function, required: true },
    timelineTaskText: { type: Function, required: true },
    timelineMetaItems: { type: Function, required: true },
    formatBytes: { type: Function, required: true },
    fixHistorySubtitleTimeline: { type: Function, required: true },
    isStreamTarget: { type: Function, required: true },
    deleteSubtitle: { type: Function, required: true }
  },
  emits: ["load-more-match-history"],
  setup(__props) {
    function subtitleCount(item) {
      const explicitCount = Number(item == null ? void 0 : item.subtitle_count);
      if (Number.isFinite(explicitCount) && explicitCount > 0) return explicitCount;
      return ((item == null ? void 0 : item.targets) || []).reduce((count, target) => count + (target.subtitles || []).length, 0);
    }
    function mobileHistoryMeta(item) {
      const timestamp = (item == null ? void 0 : item.latest_at) || "未知时间";
      if ((item == null ? void 0 : item.media_type) !== "tv") return timestamp;
      const episodeCount = Number((item == null ? void 0 : item.episode_count) || (item == null ? void 0 : item.target_count) || ((item == null ? void 0 : item.targets) || []).length);
      return episodeCount > 0 ? `${episodeCount} 集 · ${timestamp}` : timestamp;
    }
    return (_ctx, _cache) => {
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      return openBlock(), createElementBlock(Fragment, null, [
        __props.rootTab === "history" && __props.matchHistoryItems.length ? (openBlock(), createElementBlock("div", {
          key: 0,
          class: normalizeClass(["global-history-list", { "mobile-history-list": __props.mobile }])
        }, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.matchHistoryItems, (item, index) => {
            return openBlock(), createElementBlock("div", {
              key: item.id,
              class: "global-history-card"
            }, [
              createElementVNode("button", {
                type: "button",
                class: "global-history-head",
                onClick: ($event) => __props.toggleHistoryExpanded(item)
              }, [
                createElementVNode("div", _hoisted_2$a, [
                  __props.posterImageSrc(item) ? (openBlock(), createElementBlock("img", {
                    key: 0,
                    src: __props.posterImageSrc(item),
                    alt: __props.mediaLabel(item),
                    loading: __props.posterLoading(index),
                    fetchpriority: __props.posterFetchPriority(index),
                    decoding: "async",
                    draggable: "false",
                    onError: ($event) => __props.markPosterFailed(item)
                  }, null, 40, _hoisted_3$a)) : (openBlock(), createElementBlock("span", _hoisted_4$9, toDisplayString(__props.formatMediaType(item.media_type)), 1))
                ]),
                createElementVNode("div", _hoisted_5$8, [
                  createElementVNode("div", _hoisted_6$7, toDisplayString(__props.formatMediaType(item.media_type)), 1),
                  createElementVNode("h3", null, toDisplayString(__props.mediaLabel(item)), 1),
                  __props.mobile ? (openBlock(), createElementBlock("p", _hoisted_7$7, toDisplayString(mobileHistoryMeta(item)), 1)) : (openBlock(), createElementBlock("p", _hoisted_8$7, toDisplayString(__props.historyMediaStat(item)) + " · " + toDisplayString(item.latest_at || "未知时间"), 1))
                ]),
                __props.mobile && subtitleCount(item) ? (openBlock(), createElementBlock("span", {
                  key: 0,
                  class: "mobile-subtitle-badge",
                  "aria-label": `${subtitleCount(item)} 个外挂字幕`
                }, toDisplayString(subtitleCount(item)), 9, _hoisted_9$7)) : createCommentVNode("", true),
                createVNode(_component_VIcon, {
                  icon: __props.historyExpanded(item) ? "svg:M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z" : "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z"
                }, null, 8, ["icon"])
              ], 8, _hoisted_1$d),
              __props.historyExpanded(item) ? (openBlock(), createElementBlock("div", _hoisted_10$7, [
                createElementVNode("div", _hoisted_11$7, [
                  createElementVNode("div", _hoisted_12$7, [
                    createElementVNode("strong", null, "已选 " + toDisplayString(__props.historySelectedCount(item)) + "/" + toDisplayString(__props.historyDeletableTargets(item).length) + " 集", 1),
                    !__props.mobile ? (openBlock(), createElementBlock("span", _hoisted_13$6, toDisplayString(item.subtitle_count) + " 个外挂字幕", 1)) : subtitleCount(item) ? (openBlock(), createElementBlock("span", {
                      key: 1,
                      class: "mobile-subtitle-badge",
                      "aria-label": `${subtitleCount(item)} 个外挂字幕`
                    }, toDisplayString(subtitleCount(item)), 9, _hoisted_14$5)) : createCommentVNode("", true)
                  ]),
                  createElementVNode("div", _hoisted_15$5, [
                    createVNode(_component_VBtn, {
                      size: "small",
                      variant: "tonal",
                      "prepend-icon": "svg:M20,16V10H22V16A2,2 0 0,1 20,18H8C6.89,18 6,17.1 6,16V4C6,2.89 6.89,2 8,2H16V4H8V16H20M10.91,7.08L14,10.17L20.59,3.58L22,5L14,13L9.5,8.5L10.91,7.08M16,20V22H4A2,2 0 0,1 2,20V7H4V20H16Z",
                      disabled: !__props.historyDeletableTargets(item).length || __props.clearing,
                      onClick: withModifiers(($event) => __props.toggleHistoryItemTargets(item), ["stop"])
                    }, {
                      default: withCtx(() => [
                        createTextVNode(toDisplayString(__props.allHistoryTargetsSelected(item) ? "取消全选" : "全选"), 1)
                      ]),
                      _: 2
                    }, 1032, ["disabled", "onClick"]),
                    createVNode(_component_VBtn, {
                      size: "small",
                      color: "error",
                      variant: "tonal",
                      "prepend-icon": "svg:M15,16H19V18H15V16M15,8H22V10H15V8M15,12H21V14H15V12M3,18A2,2 0 0,0 5,20H11A2,2 0 0,0 13,18V8H3V18M14,5H11L10,4H6L5,5H2V7H14V5Z",
                      disabled: !__props.historySelectedCount(item) || __props.clearing,
                      loading: __props.clearing,
                      onClick: withModifiers(($event) => __props.clearHistorySelectedSubtitles(item), ["stop"])
                    }, {
                      default: withCtx(() => [..._cache[3] || (_cache[3] = [
                        createTextVNode(" 删除选中 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading", "onClick"]),
                    createVNode(_component_VBtn, {
                      size: "small",
                      color: "warning",
                      variant: "tonal",
                      "prepend-icon": "svg:M4 2V8H2V2H4M2 22V16H4V22H2M5 12C5 13.11 4.11 14 3 14C1.9 14 1 13.11 1 12C1 10.9 1.9 10 3 10C4.11 10 5 10.9 5 12M16 4C20.42 4 24 7.58 24 12C24 16.42 20.42 20 16 20C12.4 20 9.36 17.62 8.35 14.35L6 12L8.35 9.65C9.36 6.38 12.4 4 16 4M16 6C12.69 6 10 8.69 10 12C10 15.31 12.69 18 16 18C19.31 18 22 15.31 22 12C22 8.69 19.31 6 16 6M15 13V8H16.5V12.2L19.5 14L18.68 15.26L15 13Z",
                      disabled: !__props.historySelectedTimelineTargets(item).length || __props.timelineFixing || !__props.timelineAvailable,
                      loading: __props.timelineFixing,
                      onClick: withModifiers(($event) => __props.fixHistorySelectedTimeline(item), ["stop"])
                    }, {
                      default: withCtx(() => [..._cache[4] || (_cache[4] = [
                        createTextVNode(" 调轴选中 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading", "onClick"])
                  ])
                ]),
                createElementVNode("div", _hoisted_16$5, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(__props.historySeasonGroups(item), (season) => {
                    return openBlock(), createElementBlock("div", {
                      key: __props.historySeasonKey(item, season),
                      class: "history-season-node"
                    }, [
                      !season.direct ? (openBlock(), createElementBlock("div", _hoisted_17$4, [
                        createVNode(_component_VCheckbox, {
                          "model-value": __props.allHistorySeasonTargetsSelected(item, season),
                          indeterminate: __props.historySeasonPartiallySelected(item, season),
                          density: "compact",
                          "hide-details": "",
                          disabled: !season.targets.length || __props.clearing,
                          onClick: _cache[0] || (_cache[0] = withModifiers(() => {
                          }, ["stop"])),
                          "onUpdate:modelValue": (value) => __props.toggleHistorySeasonTargets(item, season, value)
                        }, null, 8, ["model-value", "indeterminate", "disabled", "onUpdate:modelValue"]),
                        createElementVNode("button", {
                          type: "button",
                          class: "history-season-toggle",
                          onClick: withModifiers(($event) => __props.toggleHistorySeasonExpanded(item, season), ["stop"])
                        }, [
                          createVNode(_component_VIcon, {
                            icon: __props.historySeasonExpanded(item, season) ? "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" : "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z"
                          }, null, 8, ["icon"]),
                          createElementVNode("strong", null, toDisplayString(season.label), 1),
                          !__props.mobile ? (openBlock(), createElementBlock("span", _hoisted_19$4, toDisplayString(season.targets.length) + " 集 · " + toDisplayString(season.subtitleCount) + " 个外挂字幕", 1)) : (openBlock(), createElementBlock("span", _hoisted_20$4, toDisplayString(season.targets.length) + " 集", 1)),
                          __props.mobile && season.subtitleCount ? (openBlock(), createElementBlock("span", {
                            key: 2,
                            class: "mobile-subtitle-badge",
                            "aria-label": `${season.subtitleCount} 个外挂字幕`
                          }, toDisplayString(season.subtitleCount), 9, _hoisted_21$4)) : createCommentVNode("", true),
                          __props.historySeasonSelectedCount(item, season) ? (openBlock(), createElementBlock("em", _hoisted_22$4, "已选 " + toDisplayString(__props.historySeasonSelectedCount(item, season)), 1)) : createCommentVNode("", true)
                        ], 8, _hoisted_18$4)
                      ])) : createCommentVNode("", true),
                      season.direct || __props.historySeasonExpanded(item, season) ? (openBlock(), createElementBlock("div", {
                        key: 1,
                        class: normalizeClass(["history-episode-list", { "direct-targets": season.direct }])
                      }, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(season.targets, (target) => {
                          return openBlock(), createElementBlock("div", {
                            key: `${__props.historySeasonKey(item, season)}-${target.id}`,
                            class: "history-episode-node"
                          }, [
                            createElementVNode("div", _hoisted_23$3, [
                              createVNode(_component_VCheckbox, {
                                "model-value": __props.historySelectedIds(item).includes(target.id),
                                density: "compact",
                                "hide-details": "",
                                disabled: !(target.subtitles || []).length || __props.clearing,
                                onClick: _cache[1] || (_cache[1] = withModifiers(() => {
                                }, ["stop"])),
                                "onUpdate:modelValue": (value) => __props.toggleHistoryTarget(item, target.id, value)
                              }, null, 8, ["model-value", "disabled", "onUpdate:modelValue"]),
                              createElementVNode("button", {
                                type: "button",
                                class: "history-episode-toggle",
                                onClick: withModifiers(($event) => __props.toggleHistoryTargetExpanded(target), ["stop"])
                              }, [
                                createVNode(_component_VIcon, {
                                  icon: __props.historyTargetExpanded(target) ? "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" : "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z"
                                }, null, 8, ["icon"]),
                                createElementVNode("span", _hoisted_25$3, toDisplayString(__props.compactTargetName(target)), 1),
                                !__props.mobile ? (openBlock(), createElementBlock("small", _hoisted_26$3, toDisplayString((target.subtitles || []).length) + " 个外挂字幕", 1)) : (target.subtitles || []).length ? (openBlock(), createElementBlock("span", {
                                  key: 1,
                                  class: "mobile-subtitle-badge",
                                  "aria-label": `${(target.subtitles || []).length} 个外挂字幕`
                                }, toDisplayString((target.subtitles || []).length), 9, _hoisted_27$3)) : createCommentVNode("", true)
                              ], 8, _hoisted_24$3),
                              createVNode(_component_VBtn, {
                                size: "small",
                                variant: "tonal",
                                "prepend-icon": "svg:M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
                                disabled: __props.isTargetActionDisabled(target),
                                onClick: withModifiers(($event) => __props.openSingleOnlineSearch(target), ["stop"])
                              }, {
                                default: withCtx(() => [..._cache[5] || (_cache[5] = [
                                  createTextVNode(" 重新搜索 ", -1)
                                ])]),
                                _: 1
                              }, 8, ["disabled", "onClick"])
                            ]),
                            __props.historyTargetExpanded(target) ? (openBlock(), createElementBlock("div", _hoisted_28$2, [
                              target.relative_path ? (openBlock(), createElementBlock("div", _hoisted_29$1, [
                                __props.mobile ? (openBlock(), createBlock(FileLabel, {
                                  key: 0,
                                  text: target.relative_path
                                }, null, 8, ["text"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                                  createTextVNode(toDisplayString(target.relative_path), 1)
                                ], 64))
                              ])) : createCommentVNode("", true),
                              target.timeline_task ? (openBlock(), createElementBlock("div", _hoisted_30$1, [
                                createElementVNode("span", null, "调轴：" + toDisplayString(__props.timelineTaskText(target.timeline_task)), 1),
                                (openBlock(true), createElementBlock(Fragment, null, renderList(__props.timelineMetaItems(target.timeline_task.timeline), (meta) => {
                                  return openBlock(), createElementBlock("span", {
                                    key: `${target.id}-${meta}`,
                                    class: "timeline-meta"
                                  }, toDisplayString(meta), 1);
                                }), 128))
                              ])) : createCommentVNode("", true),
                              createElementVNode("div", _hoisted_31$1, [
                                (openBlock(true), createElementBlock(Fragment, null, renderList(target.subtitles, (subtitle) => {
                                  return openBlock(), createElementBlock("div", {
                                    key: subtitle.path,
                                    class: "subtitle-history-item"
                                  }, [
                                    createElementVNode("div", _hoisted_32$1, [
                                      createElementVNode("strong", null, [
                                        __props.mobile ? (openBlock(), createBlock(FileLabel, {
                                          key: 0,
                                          text: subtitle.name
                                        }, null, 8, ["text"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                                          createTextVNode(toDisplayString(subtitle.name), 1)
                                        ], 64))
                                      ]),
                                      createElementVNode("span", null, toDisplayString(__props.formatBytes(subtitle.size)) + " · " + toDisplayString(subtitle.modified_at || "未知时间"), 1)
                                    ]),
                                    createElementVNode("div", _hoisted_33$1, [
                                      createVNode(_component_VBtn, {
                                        size: "small",
                                        variant: "tonal",
                                        color: "warning",
                                        loading: __props.timelineFixing,
                                        disabled: __props.timelineFixing || !__props.timelineAvailable || __props.isStreamTarget(target),
                                        onClick: withModifiers(($event) => __props.fixHistorySubtitleTimeline(target, subtitle), ["stop"])
                                      }, {
                                        default: withCtx(() => [..._cache[6] || (_cache[6] = [
                                          createTextVNode(" 调轴 ", -1)
                                        ])]),
                                        _: 1
                                      }, 8, ["loading", "disabled", "onClick"]),
                                      createVNode(_component_VBtn, {
                                        size: "small",
                                        variant: "tonal",
                                        color: "error",
                                        loading: __props.clearing,
                                        onClick: withModifiers(($event) => __props.deleteSubtitle(target, subtitle), ["stop"])
                                      }, {
                                        default: withCtx(() => [..._cache[7] || (_cache[7] = [
                                          createTextVNode(" 删除 ", -1)
                                        ])]),
                                        _: 1
                                      }, 8, ["loading", "onClick"])
                                    ])
                                  ]);
                                }), 128))
                              ])
                            ])) : createCommentVNode("", true)
                          ]);
                        }), 128))
                      ], 2)) : createCommentVNode("", true)
                    ]);
                  }), 128))
                ]),
                !__props.historySeasonGroups(item).length ? (openBlock(), createElementBlock("div", _hoisted_34$1, " 暂无可管理的外挂字幕 ")) : createCommentVNode("", true)
              ])) : createCommentVNode("", true)
            ]);
          }), 128))
        ], 2)) : createCommentVNode("", true),
        __props.rootTab === "history" && __props.matchHistoryItems.length ? (openBlock(), createElementBlock("div", _hoisted_35, [
          createElementVNode("span", null, toDisplayString(__props.matchHistoryItems.length) + "/" + toDisplayString(__props.matchHistoryTotal || __props.matchHistoryItems.length) + " 部资源", 1),
          __props.matchHistoryHasMore ? (openBlock(), createBlock(_component_VBtn, {
            key: 0,
            variant: "tonal",
            loading: __props.matchHistoryLoading,
            onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("load-more-match-history"))
          }, {
            default: withCtx(() => [..._cache[8] || (_cache[8] = [
              createTextVNode(" 加载下一页 ", -1)
            ])]),
            _: 1
          }, 8, ["loading"])) : createCommentVNode("", true)
        ])) : __props.rootTab === "history" ? (openBlock(), createElementBlock("div", _hoisted_36, toDisplayString(__props.matchHistoryLoading || __props.matchHistoryRefreshing ? "正在读取匹配历史..." : "还没有找到已匹配字幕记录。"), 1)) : createCommentVNode("", true)
      ], 64);
    };
  }
};
const MatchHistoryPanel = /* @__PURE__ */ _export_sfc(_sfc_main$d, [["__scopeId", "data-v-185a42a8"]]);
const _hoisted_1$c = { class: "search-head" };
const _hoisted_2$9 = { class: "section-kicker" };
const _hoisted_3$9 = { key: 0 };
const _hoisted_4$8 = { class: "search-head-actions" };
const _hoisted_5$7 = { class: "search-bar" };
const _sfc_main$c = {
  __name: "MediaSearchPanel",
  props: {
    rootTab: { type: String, required: true },
    matchHistorySummary: { type: String, required: true },
    indexSummary: { type: String, required: true },
    autoQueueSummaryText: { type: String, default: "" },
    refreshing: { type: Boolean, default: false },
    matchHistoryLoading: { type: Boolean, default: false },
    searching: { type: Boolean, default: false },
    searchKeyword: { type: String, default: "" },
    mediaType: { type: String, default: "all" }
  },
  emits: [
    "update:searchKeyword",
    "update:mediaType",
    "open-auto-queue",
    "refresh-index",
    "submit"
  ],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const searchKeywordModel = computed({
      get: () => props.searchKeyword,
      set: (value) => emit("update:searchKeyword", value || "")
    });
    const mediaTypeModel = computed({
      get: () => props.mediaType,
      set: (value) => emit("update:mediaType", value || "all")
    });
    const mediaTypeItems = [
      { title: "全部", value: "all" },
      { title: "电影", value: "movie" },
      { title: "剧集", value: "tv" }
    ];
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VTextField = resolveComponent("VTextField");
      const _component_VSelect = resolveComponent("VSelect");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      return openBlock(), createBlock(_component_VCard, {
        class: "glass-card search-card",
        rounded: "xl",
        elevation: "0"
      }, {
        default: withCtx(() => [
          createVNode(_component_VCardText, null, {
            default: withCtx(() => [
              createElementVNode("div", _hoisted_1$c, [
                createElementVNode("div", null, [
                  createElementVNode("div", _hoisted_2$9, toDisplayString(__props.rootTab === "history" ? "历史记录" : "资源选择"), 1),
                  __props.rootTab === "history" ? (openBlock(), createElementBlock("h2", _hoisted_3$9, "查看已匹配字幕")) : createCommentVNode("", true),
                  createElementVNode("p", null, toDisplayString(__props.rootTab === "history" ? __props.matchHistorySummary : `仅展示 CC 已整理到本地库的视频资源。${__props.indexSummary}`), 1)
                ]),
                createElementVNode("div", _hoisted_4$8, [
                  createVNode(_component_VBtn, {
                    variant: "text",
                    "prepend-icon": "svg:M18 5H6V7H18M6 9H18V11H6M2 12H4V17H20V12H22V17A2 2 0 0 1 20 19H4A2 2 0 0 1 2 17M18 13H6V15H18Z",
                    onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("open-auto-queue"))
                  }, {
                    default: withCtx(() => [
                      createTextVNode(" 自动入库队列 · " + toDisplayString(__props.autoQueueSummaryText), 1)
                    ]),
                    _: 1
                  }),
                  createVNode(_component_VBtn, {
                    variant: "tonal",
                    color: "primary",
                    "prepend-icon": "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
                    loading: __props.refreshing,
                    onClick: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("refresh-index"))
                  }, {
                    default: withCtx(() => [..._cache[6] || (_cache[6] = [
                      createTextVNode(" 刷新媒体库清单 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["loading"])
                ])
              ]),
              createElementVNode("div", _hoisted_5$7, [
                createVNode(_component_VTextField, {
                  modelValue: searchKeywordModel.value,
                  "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => searchKeywordModel.value = $event),
                  label: "片名、剧名或文件关键词",
                  variant: "outlined",
                  density: "comfortable",
                  "hide-details": "",
                  clearable: "",
                  onKeyup: _cache[3] || (_cache[3] = ($event) => $event.key === "Enter" && !$event.isComposing && _ctx.$emit("submit"))
                }, null, 8, ["modelValue"]),
                createVNode(_component_VSelect, {
                  modelValue: mediaTypeModel.value,
                  "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => mediaTypeModel.value = $event),
                  items: mediaTypeItems,
                  label: "类型",
                  variant: "outlined",
                  density: "comfortable",
                  "hide-details": ""
                }, null, 8, ["modelValue"]),
                createVNode(_component_VBtn, {
                  color: "primary",
                  loading: __props.rootTab === "history" ? __props.matchHistoryLoading : __props.searching,
                  onClick: _cache[5] || (_cache[5] = ($event) => _ctx.$emit("submit"))
                }, {
                  default: withCtx(() => [..._cache[7] || (_cache[7] = [
                    createTextVNode(" 搜索 ", -1)
                  ])]),
                  _: 1
                }, 8, ["loading"])
              ])
            ]),
            _: 1
          })
        ]),
        _: 1
      });
    };
  }
};
const MediaSearchPanel = /* @__PURE__ */ _export_sfc(_sfc_main$c, [["__scopeId", "data-v-972b952a"]]);
const MOBILE_QUERY = "(max-width: 899px)";
function useMobileViewport(query = MOBILE_QUERY) {
  const isMobileViewport = ref(false);
  let mediaQueryList = null;
  function syncViewport(event) {
    isMobileViewport.value = Boolean(event == null ? void 0 : event.matches);
  }
  onMounted(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    mediaQueryList = window.matchMedia(query);
    syncViewport(mediaQueryList);
    if (typeof mediaQueryList.addEventListener === "function") {
      mediaQueryList.addEventListener("change", syncViewport);
      return;
    }
    mediaQueryList.addListener(syncViewport);
  });
  onUnmounted(() => {
    if (!mediaQueryList) return;
    if (typeof mediaQueryList.removeEventListener === "function") {
      mediaQueryList.removeEventListener("change", syncViewport);
      return;
    }
    mediaQueryList.removeListener(syncViewport);
  });
  return isMobileViewport;
}
const _hoisted_1$b = ["title"];
const _sfc_main$b = {
  __name: "MultiSelect",
  props: { modelValue: { type: Array, required: true } },
  emits: ["update:modelValue"],
  setup(__props) {
    const mobile = useMobileViewport();
    return (_ctx, _cache) => {
      const _component_VSelect = resolveComponent("VSelect");
      return !unref(mobile) ? (openBlock(), createBlock(_component_VSelect, {
        key: 0,
        "model-value": __props.modelValue,
        "mobile-layout": false,
        multiple: "",
        chips: "",
        "onUpdate:modelValue": _cache[0] || (_cache[0] = ($event) => _ctx.$emit("update:modelValue", $event))
      }, null, 8, ["model-value"])) : (openBlock(), createBlock(_component_VSelect, {
        key: 1,
        "model-value": __props.modelValue,
        "mobile-layout": false,
        multiple: "",
        "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => _ctx.$emit("update:modelValue", $event))
      }, {
        selection: withCtx(({ item, index }) => [
          index === 0 ? (openBlock(), createElementBlock("span", {
            key: 0,
            class: "text-truncate",
            title: __props.modelValue.length === 1 ? item.title : void 0
          }, toDisplayString(__props.modelValue.length === 1 ? item.title : `已选 ${__props.modelValue.length} 项`), 9, _hoisted_1$b)) : createCommentVNode("", true)
        ]),
        _: 1
      }, 8, ["model-value"]));
    };
  }
};
const _hoisted_1$a = { class: "online-dialog-heading" };
const _hoisted_2$8 = { key: 0 };
const _hoisted_3$8 = { key: 1 };
const _hoisted_4$7 = { class: "online-title-actions" };
const _hoisted_5$6 = { class: "online-search-actions" };
const _hoisted_6$6 = { class: "online-layout" };
const _hoisted_7$6 = { class: "online-results-panel" };
const _hoisted_8$6 = { class: "online-panel-head" };
const _hoisted_9$6 = {
  key: 0,
  class: "section-kicker"
};
const _hoisted_10$6 = {
  key: 0,
  class: "online-mobile-filters"
};
const _hoisted_11$6 = ["title"];
const _hoisted_12$6 = ["title"];
const _hoisted_13$5 = {
  key: 2,
  class: "online-provider-progress"
};
const _hoisted_14$4 = {
  key: 3,
  class: "online-loading"
};
const _hoisted_15$4 = {
  key: 4,
  class: "online-result-list"
};
const _hoisted_16$4 = { class: "online-result-main" };
const _hoisted_17$3 = { class: "online-result-title" };
const _hoisted_18$3 = { class: "online-result-meta" };
const _hoisted_19$3 = {
  key: 0,
  class: "online-manual-badge"
};
const _hoisted_20$3 = { key: 0 };
const _hoisted_21$3 = {
  key: 1,
  class: "online-match-detail"
};
const _hoisted_22$3 = ["href"];
const _hoisted_23$2 = {
  key: 5,
  class: "empty-state"
};
const _hoisted_24$2 = { class: "manual-links-panel" };
const _hoisted_25$2 = { class: "manual-provider-head" };
const _hoisted_26$2 = { class: "manual-keywords" };
const _hoisted_27$2 = ["href"];
const _sfc_main$a = {
  __name: "OnlineSubtitleDialog",
  props: {
    modelValue: { type: Boolean, default: false },
    mobile: { type: Boolean, default: false },
    onlineTitle: { type: String, default: "" },
    onlineTargets: { type: Array, default: () => [] },
    selectedOnlineResults: { type: Array, default: () => [] },
    onlineAiDownloading: { type: Boolean, default: false },
    onlinePreviewDownloading: { type: Boolean, default: false },
    canSubmitOnlineAiTranslate: { type: Boolean, default: false },
    onlineDownloading: { type: Boolean, default: false },
    onlineKeyword: { type: String, default: "" },
    onlineSelectedProviders: { type: Array, default: () => [] },
    onlineProviderItems: { type: Array, default: () => [] },
    onlineSearching: { type: Boolean, default: false },
    onlineError: { type: String, default: "" },
    onlineMessages: { type: Array, default: () => [] },
    onlineMessageType: { type: String, default: "info" },
    hasOnlineResults: { type: Boolean, default: false },
    filteredOnlineResults: { type: Array, default: () => [] },
    onlineResults: { type: Array, default: () => [] },
    onlineLanguageFilter: { type: String, default: "all" },
    onlineLanguageFilterItems: { type: Array, default: () => [] },
    onlineProviderFilter: { type: String, default: "all" },
    onlineProviderFilterItems: { type: Array, default: () => [] },
    onlineProviderProgressItems: { type: Array, default: () => [] },
    selectedOnlineResultIds: { type: Array, default: () => [] },
    onlineManualLinks: { type: Array, default: () => [] },
    onlineAiConfirmDialog: { type: Boolean, default: false },
    onlineAiConfirmText: { type: String, default: "" },
    providerProgressColor: { type: Function, required: true },
    providerProgressText: { type: Function, required: true },
    providerName: { type: Function, required: true },
    onlineResultKey: { type: Function, required: true },
    onlineResultMeta: { type: Function, required: true },
    isOnlineResultDownloadable: { type: Function, required: true }
  },
  emits: [
    "update:modelValue",
    "update:onlineKeyword",
    "update:onlineSelectedProviders",
    "update:onlineLanguageFilter",
    "update:onlineProviderFilter",
    "update:onlineAiConfirmDialog",
    "download-online-preview",
    "request-online-ai-translate",
    "stop-online-download",
    "close-online-dialog",
    "run-online-search",
    "stop-online-search",
    "toggle-online-result",
    "confirm-online-ai-translate"
  ],
  setup(__props) {
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VDivider = resolveComponent("VDivider");
      const _component_VTextField = resolveComponent("VTextField");
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VSelect = resolveComponent("VSelect");
      const _component_VChip = resolveComponent("VChip");
      const _component_VChipGroup = resolveComponent("VChipGroup");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      const _component_VCardActions = resolveComponent("VCardActions");
      return openBlock(), createElementBlock(Fragment, null, [
        createVNode(_component_VDialog, {
          "model-value": __props.modelValue,
          fullscreen: __props.mobile,
          scrollable: __props.mobile,
          "max-width": "1080",
          "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => _ctx.$emit("update:modelValue", $event))
        }, {
          default: withCtx(() => [
            createVNode(_component_VCard, {
              class: normalizeClass(["online-dialog", { "smu-mobile-dialog-card": __props.mobile }]),
              rounded: __props.mobile ? 0 : "xl"
            }, {
              default: withCtx(() => [
                createVNode(_component_VCardTitle, {
                  class: normalizeClass(["dialog-title", { "mobile-online-dialog-title": __props.mobile }])
                }, {
                  default: withCtx(() => [
                    __props.mobile ? (openBlock(), createBlock(_component_VBtn, {
                      key: 0,
                      class: "mobile-online-back-btn",
                      icon: "svg:M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
                      variant: "text",
                      title: "退出搜索",
                      "aria-label": "退出搜索",
                      onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("close-online-dialog"))
                    })) : createCommentVNode("", true),
                    createElementVNode("div", _hoisted_1$a, [
                      createVNode(FileLabel, {
                        text: __props.onlineTitle || "在线字幕搜索"
                      }, null, 8, ["text"]),
                      __props.mobile ? (openBlock(), createElementBlock("p", _hoisted_2$8, toDisplayString(__props.onlineTargets.length) + " 个目标 · 已选 " + toDisplayString(__props.selectedOnlineResults.length) + " 条字幕", 1)) : (openBlock(), createElementBlock("p", _hoisted_3$8, toDisplayString(__props.onlineTargets.length) + " 个目标 · 下载会进入匹配预览，提交 AI 翻译会直接进入 AI 状态", 1))
                    ]),
                    createElementVNode("div", _hoisted_4$7, [
                      createVNode(_component_VBtn, {
                        color: "success",
                        disabled: !__props.selectedOnlineResults.length || __props.onlineAiDownloading,
                        loading: __props.onlinePreviewDownloading,
                        onClick: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("download-online-preview"))
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(__props.mobile ? "下载预览" : "下载并生成预览"), 1)
                        ]),
                        _: 1
                      }, 8, ["disabled", "loading"]),
                      createVNode(_component_VBtn, {
                        color: "primary",
                        variant: "tonal",
                        disabled: !__props.canSubmitOnlineAiTranslate || __props.onlinePreviewDownloading,
                        loading: __props.onlineAiDownloading,
                        onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("request-online-ai-translate"))
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(__props.mobile ? "AI 翻译" : "提交 AI 翻译"), 1)
                        ]),
                        _: 1
                      }, 8, ["disabled", "loading"]),
                      __props.onlineDownloading ? (openBlock(), createBlock(_component_VBtn, {
                        key: 0,
                        color: "warning",
                        variant: "tonal",
                        onClick: _cache[3] || (_cache[3] = ($event) => _ctx.$emit("stop-online-download"))
                      }, {
                        default: withCtx(() => [..._cache[18] || (_cache[18] = [
                          createTextVNode(" 停止等待 ", -1)
                        ])]),
                        _: 1
                      })) : createCommentVNode("", true),
                      !__props.mobile ? (openBlock(), createBlock(_component_VBtn, {
                        key: 1,
                        icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                        variant: "text",
                        onClick: _cache[4] || (_cache[4] = ($event) => _ctx.$emit("close-online-dialog"))
                      })) : createCommentVNode("", true)
                    ])
                  ]),
                  _: 1
                }, 8, ["class"]),
                createVNode(_component_VDivider),
                createVNode(_component_VCardText, { class: "online-body" }, {
                  default: withCtx(() => [
                    createElementVNode("div", _hoisted_5$6, [
                      createVNode(_component_VTextField, {
                        "model-value": __props.onlineKeyword,
                        "mobile-layout": false,
                        class: "online-keyword",
                        label: "关键词（可选）",
                        placeholder: "留空自动匹配",
                        variant: "outlined",
                        density: "comfortable",
                        "hide-details": "",
                        clearable: "",
                        "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => _ctx.$emit("update:onlineKeyword", $event)),
                        onKeyup: _cache[6] || (_cache[6] = ($event) => $event.key === "Enter" && !$event.isComposing && _ctx.$emit("run-online-search"))
                      }, null, 8, ["model-value"]),
                      createVNode(_sfc_main$b, {
                        "model-value": __props.onlineSelectedProviders,
                        items: __props.onlineProviderItems,
                        label: "字幕源",
                        variant: "outlined",
                        density: "comfortable",
                        "hide-details": "",
                        "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => _ctx.$emit("update:onlineSelectedProviders", $event))
                      }, null, 8, ["model-value", "items"]),
                      __props.onlineSearching ? (openBlock(), createBlock(_component_VBtn, {
                        key: 0,
                        color: "warning",
                        variant: "tonal",
                        onClick: _cache[8] || (_cache[8] = ($event) => _ctx.$emit("stop-online-search"))
                      }, {
                        default: withCtx(() => [..._cache[19] || (_cache[19] = [
                          createTextVNode(" 停止搜索 ", -1)
                        ])]),
                        _: 1
                      })) : (openBlock(), createBlock(_component_VBtn, {
                        key: 1,
                        color: "primary",
                        icon: __props.mobile ? "svg:M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" : false,
                        title: "搜索字幕",
                        "aria-label": "搜索字幕",
                        disabled: !__props.onlineSelectedProviders.length,
                        text: __props.mobile ? void 0 : "搜索",
                        onClick: _cache[9] || (_cache[9] = ($event) => _ctx.$emit("run-online-search"))
                      }, null, 8, ["icon", "disabled", "text"]))
                    ]),
                    __props.onlineError ? (openBlock(), createBlock(_component_VAlert, {
                      key: 0,
                      class: "mb-4",
                      type: "error",
                      variant: "tonal",
                      text: __props.onlineError
                    }, null, 8, ["text"])) : createCommentVNode("", true),
                    __props.onlineMessages.length ? (openBlock(), createBlock(_component_VAlert, {
                      key: 1,
                      class: "online-message-summary",
                      type: __props.onlineMessageType,
                      variant: "tonal",
                      density: "compact"
                    }, {
                      default: withCtx(() => [
                        createElementVNode("details", null, [
                          createElementVNode("summary", null, "字幕源" + toDisplayString(__props.onlineMessageType === "warning" ? "异常" : "提示") + " · " + toDisplayString(__props.onlineMessages.length) + " 条", 1),
                          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.onlineMessages, (entry, index) => {
                            return openBlock(), createElementBlock("p", { key: index }, toDisplayString(entry.provider ? `${__props.providerName(entry.provider)}：` : "") + toDisplayString(entry.message), 1);
                          }), 128))
                        ])
                      ]),
                      _: 1
                    }, 8, ["type"])) : createCommentVNode("", true),
                    createElementVNode("div", _hoisted_6$6, [
                      createElementVNode("section", _hoisted_7$6, [
                        createElementVNode("div", _hoisted_8$6, [
                          createElementVNode("div", null, [
                            !__props.mobile ? (openBlock(), createElementBlock("div", _hoisted_9$6, "自动搜索")) : createCommentVNode("", true),
                            createElementVNode("h3", null, toDisplayString(__props.mobile ? "搜索结果" : "选择要下载的字幕"), 1)
                          ]),
                          createElementVNode("span", null, toDisplayString(__props.hasOnlineResults ? `${__props.filteredOnlineResults.length}/${__props.onlineResults.length} 条结果` : "暂无结果"), 1)
                        ]),
                        __props.mobile && __props.hasOnlineResults ? (openBlock(), createElementBlock("div", _hoisted_10$6, [
                          createVNode(_component_VSelect, {
                            "model-value": __props.onlineLanguageFilter,
                            items: __props.onlineLanguageFilterItems,
                            "mobile-layout": false,
                            label: "语言",
                            density: "compact",
                            "hide-details": "",
                            "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => _ctx.$emit("update:onlineLanguageFilter", $event))
                          }, {
                            selection: withCtx(({ item }) => [
                              createElementVNode("span", {
                                class: "text-truncate",
                                title: item.title
                              }, toDisplayString(item.title), 9, _hoisted_11$6)
                            ]),
                            _: 1
                          }, 8, ["model-value", "items"]),
                          createVNode(_component_VSelect, {
                            "model-value": __props.onlineProviderFilter,
                            items: __props.onlineProviderFilterItems,
                            "mobile-layout": false,
                            label: "来源",
                            density: "compact",
                            "hide-details": "",
                            "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => _ctx.$emit("update:onlineProviderFilter", $event))
                          }, {
                            selection: withCtx(({ item }) => [
                              createElementVNode("span", {
                                class: "text-truncate",
                                title: item.title
                              }, toDisplayString(item.title), 9, _hoisted_12$6)
                            ]),
                            _: 1
                          }, 8, ["model-value", "items"])
                        ])) : __props.hasOnlineResults ? (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                          _cache[20] || (_cache[20] = createElementVNode("p", { class: "online-filter-hint" }, "语言、来源各选一项，同时满足；中文仅含单语，双语单独分类。", -1)),
                          createVNode(_component_VChipGroup, {
                            "model-value": __props.onlineLanguageFilter,
                            class: "online-provider-filter",
                            column: "",
                            mandatory: "",
                            "selected-class": "online-provider-filter-active",
                            "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => _ctx.$emit("update:onlineLanguageFilter", $event))
                          }, {
                            default: withCtx(() => [
                              (openBlock(true), createElementBlock(Fragment, null, renderList(__props.onlineLanguageFilterItems, (item) => {
                                return openBlock(), createBlock(_component_VChip, {
                                  key: item.value,
                                  value: item.value,
                                  size: "small",
                                  variant: "tonal"
                                }, {
                                  default: withCtx(() => [
                                    createTextVNode(toDisplayString(item.title), 1)
                                  ]),
                                  _: 2
                                }, 1032, ["value"]);
                              }), 128))
                            ]),
                            _: 1
                          }, 8, ["model-value"]),
                          createVNode(_component_VChipGroup, {
                            "model-value": __props.onlineProviderFilter,
                            class: "online-provider-filter",
                            column: "",
                            mandatory: "",
                            "selected-class": "online-provider-filter-active",
                            "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => _ctx.$emit("update:onlineProviderFilter", $event))
                          }, {
                            default: withCtx(() => [
                              (openBlock(true), createElementBlock(Fragment, null, renderList(__props.onlineProviderFilterItems, (item) => {
                                return openBlock(), createBlock(_component_VChip, {
                                  key: item.value,
                                  value: item.value,
                                  size: "small",
                                  variant: "tonal"
                                }, {
                                  default: withCtx(() => [
                                    createTextVNode(toDisplayString(item.title), 1)
                                  ]),
                                  _: 2
                                }, 1032, ["value"]);
                              }), 128))
                            ]),
                            _: 1
                          }, 8, ["model-value"])
                        ], 64)) : createCommentVNode("", true),
                        __props.onlineProviderProgressItems.length && (!__props.mobile || __props.onlineSearching) ? (openBlock(), createElementBlock("div", _hoisted_13$5, [
                          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.onlineProviderProgressItems, (item) => {
                            return openBlock(), createBlock(_component_VChip, {
                              key: item.provider,
                              size: "small",
                              variant: "tonal",
                              color: __props.providerProgressColor(item.state)
                            }, {
                              default: withCtx(() => [
                                createTextVNode(toDisplayString(__props.providerName(item.provider)) + " · " + toDisplayString(__props.providerProgressText(item.state)), 1)
                              ]),
                              _: 2
                            }, 1032, ["color"]);
                          }), 128))
                        ])) : createCommentVNode("", true),
                        __props.onlineSearching && !__props.filteredOnlineResults.length ? (openBlock(), createElementBlock("div", _hoisted_14$4, toDisplayString(__props.mobile ? "正在搜索字幕" : "正在从 API 搜索字幕，先返回的结果会先显示..."), 1)) : createCommentVNode("", true),
                        __props.filteredOnlineResults.length ? (openBlock(), createElementBlock("div", _hoisted_15$4, [
                          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.filteredOnlineResults, (item) => {
                            return openBlock(), createElementBlock("div", {
                              key: __props.onlineResultKey(item),
                              class: normalizeClass(["online-result-card", {
                                active: __props.selectedOnlineResultIds.includes(__props.onlineResultKey(item)),
                                disabled: !__props.isOnlineResultDownloadable(item)
                              }])
                            }, [
                              createVNode(_component_VCheckbox, {
                                "model-value": __props.selectedOnlineResultIds.includes(__props.onlineResultKey(item)),
                                density: "compact",
                                "hide-details": "",
                                disabled: !__props.isOnlineResultDownloadable(item),
                                "onUpdate:modelValue": (value) => _ctx.$emit("toggle-online-result", item, value)
                              }, null, 8, ["model-value", "disabled", "onUpdate:modelValue"]),
                              createElementVNode("div", _hoisted_16$4, [
                                createElementVNode("div", _hoisted_17$3, [
                                  __props.mobile ? (openBlock(), createBlock(FileLabel, {
                                    key: 0,
                                    text: item.title
                                  }, null, 8, ["text"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                                    createTextVNode(toDisplayString(item.title), 1)
                                  ], 64))
                                ]),
                                createElementVNode("div", _hoisted_18$3, [
                                  createElementVNode("span", null, toDisplayString(__props.providerName(item.provider)), 1),
                                  createElementVNode("span", null, toDisplayString(__props.onlineResultMeta(item)), 1),
                                  !__props.isOnlineResultDownloadable(item) ? (openBlock(), createElementBlock("span", _hoisted_19$3, " 需手动下载 ")) : createCommentVNode("", true)
                                ]),
                                item.note ? (openBlock(), createElementBlock("p", _hoisted_20$3, toDisplayString(item.note), 1)) : createCommentVNode("", true),
                                item.match_detail ? (openBlock(), createElementBlock("p", _hoisted_21$3, toDisplayString(item.match_detail), 1)) : createCommentVNode("", true)
                              ]),
                              item.page_url ? (openBlock(), createElementBlock("a", {
                                key: 0,
                                class: "online-open-link",
                                title: "查看原网页",
                                "aria-label": "查看原网页",
                                href: item.page_url,
                                target: "_blank",
                                rel: "noopener noreferrer"
                              }, [
                                __props.mobile ? (openBlock(), createBlock(_component_VIcon, {
                                  key: 0,
                                  icon: "svg:M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z",
                                  size: "18"
                                })) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
                                  createTextVNode("查看")
                                ], 64))
                              ], 8, _hoisted_22$3)) : createCommentVNode("", true)
                            ], 2);
                          }), 128))
                        ])) : !__props.onlineSearching ? (openBlock(), createElementBlock("div", _hoisted_23$2, toDisplayString(__props.hasOnlineResults ? "当前平台筛选下没有结果。" : __props.mobile ? "搜索无结果，请手动搜索" : "没有可自动下载的字幕结果。可以换关键词重试，或使用右侧手动搜索。"), 1)) : createCommentVNode("", true)
                      ]),
                      createElementVNode("aside", _hoisted_24$2, [
                        _cache[21] || (_cache[21] = createElementVNode("div", { class: "section-kicker" }, "手动搜索", -1)),
                        _cache[22] || (_cache[22] = createElementVNode("h3", null, "跳转字幕站", -1)),
                        _cache[23] || (_cache[23] = createElementVNode("p", null, "自动搜索失败或源站需要验证时，可打开链接下载字幕包后回到本页上传。", -1)),
                        (openBlock(true), createElementBlock(Fragment, null, renderList(__props.onlineManualLinks, (provider) => {
                          return openBlock(), createElementBlock("div", {
                            key: provider.provider,
                            class: "manual-provider"
                          }, [
                            createElementVNode("div", _hoisted_25$2, [
                              createElementVNode("strong", null, toDisplayString(provider.name), 1)
                            ]),
                            createElementVNode("div", _hoisted_26$2, [
                              (openBlock(true), createElementBlock(Fragment, null, renderList(provider.links, (link) => {
                                return openBlock(), createElementBlock("a", {
                                  key: `${provider.provider}-${link.keyword}`,
                                  href: link.url,
                                  target: "_blank",
                                  rel: "noopener noreferrer"
                                }, toDisplayString(link.keyword), 9, _hoisted_27$2);
                              }), 128))
                            ])
                          ]);
                        }), 128))
                      ])
                    ])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            }, 8, ["class", "rounded"])
          ]),
          _: 1
        }, 8, ["model-value", "fullscreen", "scrollable"]),
        createVNode(_component_VDialog, {
          "model-value": __props.onlineAiConfirmDialog,
          "max-width": "520",
          "onUpdate:modelValue": _cache[17] || (_cache[17] = ($event) => _ctx.$emit("update:onlineAiConfirmDialog", $event))
        }, {
          default: withCtx(() => [
            createVNode(_component_VCard, { rounded: "lg" }, {
              default: withCtx(() => [
                createVNode(_component_VCardTitle, { class: "dialog-title compact" }, {
                  default: withCtx(() => [
                    createElementVNode("div", null, [
                      _cache[24] || (_cache[24] = createElementVNode("span", null, "确认提交 AI 翻译", -1)),
                      createElementVNode("p", null, toDisplayString(__props.onlineAiConfirmText), 1)
                    ])
                  ]),
                  _: 1
                }),
                createVNode(_component_VDivider),
                createVNode(_component_VCardText, null, {
                  default: withCtx(() => [
                    createVNode(_component_VAlert, {
                      type: "warning",
                      variant: "tonal",
                      text: "确认后会在后台下载所选外语字幕，智能调轴后提交到 AI 字幕生成队列；不会打开匹配预览，误触后可在 AI 状态里取消。"
                    })
                  ]),
                  _: 1
                }),
                createVNode(_component_VCardActions, { class: "justify-end" }, {
                  default: withCtx(() => [
                    createVNode(_component_VBtn, {
                      variant: "text",
                      onClick: _cache[15] || (_cache[15] = ($event) => _ctx.$emit("update:onlineAiConfirmDialog", false))
                    }, {
                      default: withCtx(() => [..._cache[25] || (_cache[25] = [
                        createTextVNode("取消", -1)
                      ])]),
                      _: 1
                    }),
                    createVNode(_component_VBtn, {
                      color: "primary",
                      variant: "flat",
                      loading: __props.onlineAiDownloading,
                      onClick: _cache[16] || (_cache[16] = ($event) => _ctx.$emit("confirm-online-ai-translate"))
                    }, {
                      default: withCtx(() => [..._cache[26] || (_cache[26] = [
                        createTextVNode(" 确认提交 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["model-value"])
      ], 64);
    };
  }
};
const OnlineSubtitleDialog = /* @__PURE__ */ _export_sfc(_sfc_main$a, [["__scopeId", "data-v-d2c47bff"]]);
const _hoisted_1$9 = { class: "subtitlemanualupload-config" };
const _hoisted_2$7 = { class: "config-toolbar-sticky" };
const _hoisted_3$7 = { class: "config-shell" };
const _hoisted_4$6 = { class: "config-grid" };
const _hoisted_5$5 = {
  key: 4,
  class: "language-priority-details"
};
const _hoisted_6$5 = { class: "language-priority-summary" };
const _hoisted_7$5 = { class: "language-priority-summary-hint" };
const _hoisted_8$5 = { class: "language-priority-order" };
const _hoisted_9$5 = ["onDragover", "onDrop"];
const _hoisted_10$5 = ["aria-label", "onDragstart"];
const _hoisted_11$5 = { class: "language-priority-name" };
const _hoisted_12$5 = ["value", "aria-label", "max", "onChange"];
const _hoisted_13$4 = { class: "online-source-settings" };
const _hoisted_14$3 = { class: "config-grid two-column online-source-general" };
const _hoisted_15$3 = {
  class: "provider-settings",
  "aria-labelledby": "provider-subhd-title"
};
const _hoisted_16$3 = { class: "provider-body" };
const _hoisted_17$2 = { class: "config-grid" };
const _hoisted_18$2 = {
  class: "provider-settings",
  "aria-labelledby": "provider-subtitlecat-title"
};
const _hoisted_19$2 = { class: "provider-body" };
const _hoisted_20$2 = { class: "config-grid" };
const _hoisted_21$2 = {
  class: "provider-settings",
  "aria-labelledby": "provider-subdl-title"
};
const _hoisted_22$2 = { class: "provider-body" };
const _hoisted_23$1 = { class: "config-grid" };
const _hoisted_24$1 = {
  class: "provider-settings",
  "aria-labelledby": "provider-assrt-title"
};
const _hoisted_25$1 = { class: "provider-body" };
const _hoisted_26$1 = { class: "config-grid" };
const _hoisted_27$1 = { class: "config-grid two-column" };
const _hoisted_28$1 = {
  class: "provider-settings",
  "aria-labelledby": "provider-opensubtitles-title"
};
const _hoisted_29 = { class: "provider-body" };
const _hoisted_30 = { class: "config-grid" };
const _hoisted_31 = { class: "config-grid two-column" };
const _hoisted_32 = { class: "config-grid two-column" };
const _hoisted_33 = { class: "config-grid two-column" };
const _hoisted_34 = { class: "config-grid" };
const manualStrmPathPlaceholder = `/vol2/1000/raid/2/links2
/vol1/1000/media-strm`;
const _sfc_main$9 = {
  __name: "Config",
  props: {
    initialConfig: {
      type: Object,
      default: () => ({})
    },
    saving: { type: Boolean, default: false }
  },
  emits: ["save", "close", "change"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const configError = ref("");
    const draggingAutoLanguage = ref("");
    const dropTargetAutoLanguage = ref("");
    const localConfig = ref({
      enabled: false,
      online_providers: [...defaultOnlineProviderIds],
      online_use_proxy: false,
      traditional_to_simplified: false,
      auto_default_subtitle: false,
      emby_refresh_after_subtitle_write: false,
      auto_search_on_transfer: false,
      auto_transfer_retry_enabled: false,
      auto_transfer_retry_interval_hours: 24,
      auto_transfer_retry_max_attempts: 3,
      auto_skip_chinese_media_on_transfer: true,
      auto_transfer_subtitle_strategy: "online_then_ai_source",
      trust_transfer_history_paths: false,
      manual_strm_enabled: false,
      manual_strm_paths: "",
      auto_search_on_manual_strm: false,
      auto_multi_subtitle_mode: "best",
      auto_subtitle_language_priority: ["chi&eng", "chi&jp", "chi&kr", "other_bilingual", "chi", "cht", "eng"],
      auto_subtitle_language_strict: false,
      auto_subtitle_language_fallback: false,
      auto_subtitle_format_priority: [".ass", ".srt", ".ssa", ".vtt"],
      auto_ass_to_srt_for_ai: true,
      timeline_max_offset_seconds: 120,
      timeline_min_offset_seconds: 0.2,
      timeline_vad_mode: "webrtc",
      timeline_allow_risky_offset: false,
      subhd_url: "https://subhd.tv",
      subdl_api_key: "",
      subtitlecat_include_translations: false,
      assrt_url: "https://2.assrt.net",
      assrt_api_key: "",
      assrt_api_url: "https://api.assrt.net",
      opensubtitles_url: "https://www.opensubtitles.com",
      opensubtitles_api_key: "",
      opensubtitles_api_url: "https://api.opensubtitles.com/api/v1",
      opensubtitles_username: "",
      opensubtitles_password: "",
      ai_link_enabled: true,
      rar_dependency_mode: "none",
      rar_tool_path: "/usr/bin/unar"
    });
    const rarDependencyModes = [
      { title: "不处理，仅检测", value: "none" },
      { title: "加载插件时尝试容器内安装 unar", value: "container_install" },
      { title: "使用宿主机映射文件", value: "mapped_binary" }
    ];
    const autoStrategyItems = [
      { title: "在线匹配优先，AI 来源兜底", value: "online_then_ai_source" },
      { title: "只用在线匹配来源", value: "online_source_only" },
      { title: "只用 AI 来源生成", value: "ai_source_only" }
    ];
    const autoMultiSubtitleModes = [
      { title: "按偏好选择最佳", value: "best" },
      { title: "中文/双语全部入库", value: "chinese_all" },
      { title: "全部入库", value: "all" }
    ];
    const autoLanguageItems = [
      { title: "中英双语", value: "chi&eng" },
      { title: "中日双语", value: "chi&jp" },
      { title: "中韩双语", value: "chi&kr" },
      { title: "其他中外双语", value: "other_bilingual" },
      { title: "简中", value: "chi" },
      { title: "繁中", value: "cht" },
      { title: "英文", value: "eng" },
      { title: "日文", value: "jpn" },
      { title: "韩文", value: "kor" }
    ];
    const defaultAutoLanguages = ["chi&eng", "chi&jp", "chi&kr", "other_bilingual", "chi", "cht", "eng"];
    const autoFormatItems = [
      { title: "ASS", value: ".ass" },
      { title: "SRT", value: ".srt" },
      { title: "SSA", value: ".ssa" },
      { title: "VTT", value: ".vtt" },
      { title: "WebVTT", value: ".webvtt" },
      { title: "SBV", value: ".sbv" },
      { title: "SUB", value: ".sub" },
      { title: "SUP", value: ".sup" },
      { title: "VobSub (IDX)", value: ".idx" },
      { title: "SMI", value: ".smi" },
      { title: "SAMI", value: ".sami" },
      { title: "TTML", value: ".ttml" },
      { title: "DFXP", value: ".dfxp" }
    ];
    const timelineVadItems = [
      { title: "WebRTC VAD（推荐）", value: "webrtc" },
      { title: "RMS 能量阈值（降级）", value: "rms" }
    ];
    function normalizeProviders(value) {
      const allowed = onlineProviderItems.map((item) => item.value);
      const providers = Array.isArray(value) ? value.filter((item) => allowed.includes(item)) : [];
      return Array.isArray(value) ? Array.from(new Set(providers)) : [...defaultOnlineProviderIds];
    }
    function normalizeRootUrl(value, fallback) {
      const text = String(value || "").trim().replace(/\/+$/, "");
      return /^https?:\/\//i.test(text) ? text : fallback;
    }
    function normalizePositiveNumber(value, fallback) {
      const number = Number(value);
      return Number.isFinite(number) && number > 0 ? number : fallback;
    }
    function normalizeAutoStrategy(value) {
      const aliases = {
        search_first: "online_then_ai_source",
        search_only: "online_source_only",
        ai_only: "ai_source_only",
        ai_first: "ai_source_only"
      };
      const normalized = aliases[value] || value;
      return autoStrategyItems.some((item) => item.value === normalized) ? normalized : "online_then_ai_source";
    }
    function normalizeList(value, allowed, fallback) {
      const raw = Array.isArray(value) ? value : String(value || "").split(/[\s,，/|]+/);
      const result = [];
      raw.forEach((item) => {
        const normalized = String(item || "").trim().toLowerCase();
        if (allowed.includes(normalized) && !result.includes(normalized)) {
          result.push(normalized);
        }
      });
      fallback.forEach((item) => {
        if (!result.includes(item)) result.push(item);
      });
      return result;
    }
    function normalizeLanguages(value) {
      if (value == null) return [...defaultAutoLanguages];
      const allowed = autoLanguageItems.map((item) => item.value);
      const raw = Array.isArray(value) ? value : String(value).split(/[\s,，/|]+/);
      const result = [];
      raw.forEach((item) => {
        const key = String(item || "").trim().toLowerCase();
        const expanded = ["bilingual", "双语"].includes(key) ? defaultAutoLanguages.slice(0, 4) : [key === "cht&eng" ? "chi&eng" : key];
        expanded.forEach((language) => {
          if (allowed.includes(language) && !result.includes(language)) result.push(language);
        });
      });
      return result;
    }
    function autoLanguageTitle(value) {
      var _a;
      return ((_a = autoLanguageItems.find((item) => item.value === value)) == null ? void 0 : _a.title) || value;
    }
    function setAutoLanguageRank(language, value) {
      const priority = [...localConfig.value.auto_subtitle_language_priority];
      const currentIndex = priority.indexOf(language);
      const rank = Number(value);
      if (!Number.isInteger(rank) || rank < 1 || rank > priority.length || currentIndex < 0) return;
      priority.splice(currentIndex, 1);
      priority.splice(rank - 1, 0, language);
      localConfig.value.auto_subtitle_language_priority = priority;
    }
    function moveAutoLanguage(source, target) {
      const priority = [...localConfig.value.auto_subtitle_language_priority];
      const sourceIndex = priority.indexOf(source);
      const targetIndex = priority.indexOf(target);
      if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;
      const [language] = priority.splice(sourceIndex, 1);
      priority.splice(targetIndex, 0, language);
      localConfig.value.auto_subtitle_language_priority = priority;
    }
    function startDraggingAutoLanguage(language, event) {
      draggingAutoLanguage.value = language;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData("text/plain", language);
    }
    function finishDraggingAutoLanguage() {
      draggingAutoLanguage.value = "";
      dropTargetAutoLanguage.value = "";
    }
    function dropAutoLanguage(language, event) {
      event.preventDefault();
      moveAutoLanguage(draggingAutoLanguage.value || event.dataTransfer.getData("text/plain"), language);
      finishDraggingAutoLanguage();
    }
    function normalizeConfig(input) {
      const assrtApiKey = String((input == null ? void 0 : input.assrt_api_key) || "").trim();
      const opensubtitlesApiKey = String((input == null ? void 0 : input.opensubtitles_api_key) || "").trim();
      const opensubtitlesUsername = String((input == null ? void 0 : input.opensubtitles_username) || "").trim();
      const opensubtitlesPassword = String((input == null ? void 0 : input.opensubtitles_password) || "").trim();
      const providers = normalizeProviders(input == null ? void 0 : input.online_providers);
      const autoStrategy = normalizeAutoStrategy(input == null ? void 0 : input.auto_transfer_subtitle_strategy);
      return {
        enabled: (input == null ? void 0 : input.enabled) !== false,
        online_providers: providers,
        online_use_proxy: Boolean(input == null ? void 0 : input.online_use_proxy),
        dashboard_widget: !!(input == null ? void 0 : input.dashboard_widget),
        traditional_to_simplified: Boolean(input == null ? void 0 : input.traditional_to_simplified),
        auto_default_subtitle: (input == null ? void 0 : input.auto_default_subtitle) === true,
        emby_refresh_after_subtitle_write: Boolean(input == null ? void 0 : input.emby_refresh_after_subtitle_write),
        auto_search_on_transfer: Boolean(input == null ? void 0 : input.auto_search_on_transfer),
        auto_transfer_retry_enabled: Boolean(input == null ? void 0 : input.auto_transfer_retry_enabled),
        auto_transfer_retry_interval_hours: Number((input == null ? void 0 : input.auto_transfer_retry_interval_hours) ?? 24),
        auto_transfer_retry_max_attempts: Number((input == null ? void 0 : input.auto_transfer_retry_max_attempts) ?? 3),
        auto_skip_chinese_media_on_transfer: (input == null ? void 0 : input.auto_skip_chinese_media_on_transfer) !== false,
        auto_transfer_subtitle_strategy: autoStrategy,
        trust_transfer_history_paths: Boolean(input == null ? void 0 : input.trust_transfer_history_paths),
        manual_strm_enabled: Boolean(input == null ? void 0 : input.manual_strm_enabled),
        manual_strm_paths: Array.isArray(input == null ? void 0 : input.manual_strm_paths) ? input.manual_strm_paths.join("\n") : String((input == null ? void 0 : input.manual_strm_paths) || ""),
        auto_search_on_manual_strm: Boolean(input == null ? void 0 : input.auto_search_on_manual_strm),
        auto_multi_subtitle_mode: autoMultiSubtitleModes.some((item) => item.value === (input == null ? void 0 : input.auto_multi_subtitle_mode)) ? input.auto_multi_subtitle_mode : "best",
        auto_subtitle_language_priority: normalizeLanguages(input == null ? void 0 : input.auto_subtitle_language_priority),
        auto_subtitle_language_strict: Boolean(input == null ? void 0 : input.auto_subtitle_language_strict),
        auto_subtitle_language_fallback: Boolean(input == null ? void 0 : input.auto_subtitle_language_fallback),
        auto_subtitle_format_priority: normalizeList(
          input == null ? void 0 : input.auto_subtitle_format_priority,
          autoFormatItems.map((item) => item.value),
          [".ass", ".srt", ".ssa", ".vtt"]
        ),
        auto_ass_to_srt_for_ai: (input == null ? void 0 : input.auto_ass_to_srt_for_ai) !== false,
        timeline_max_offset_seconds: Math.min(300, Math.max(1, Math.round(normalizePositiveNumber(input == null ? void 0 : input.timeline_max_offset_seconds, 120)))),
        timeline_min_offset_seconds: normalizePositiveNumber(input == null ? void 0 : input.timeline_min_offset_seconds, 0.2),
        timeline_vad_mode: timelineVadItems.some((item) => item.value === (input == null ? void 0 : input.timeline_vad_mode)) ? input.timeline_vad_mode : "webrtc",
        timeline_allow_risky_offset: Boolean(input == null ? void 0 : input.timeline_allow_risky_offset),
        subhd_url: normalizeRootUrl(input == null ? void 0 : input.subhd_url, "https://subhd.tv"),
        subdl_api_key: String((input == null ? void 0 : input.subdl_api_key) || "").trim(),
        subtitlecat_include_translations: Boolean(input == null ? void 0 : input.subtitlecat_include_translations),
        assrt_url: normalizeRootUrl(input == null ? void 0 : input.assrt_url, "https://2.assrt.net"),
        assrt_api_key: assrtApiKey,
        assrt_api_url: normalizeRootUrl(input == null ? void 0 : input.assrt_api_url, "https://api.assrt.net"),
        opensubtitles_url: normalizeRootUrl(input == null ? void 0 : input.opensubtitles_url, "https://www.opensubtitles.com"),
        opensubtitles_api_key: opensubtitlesApiKey,
        opensubtitles_api_url: normalizeRootUrl(input == null ? void 0 : input.opensubtitles_api_url, "https://api.opensubtitles.com/api/v1"),
        opensubtitles_username: opensubtitlesUsername,
        opensubtitles_password: opensubtitlesPassword,
        ai_link_enabled: (input == null ? void 0 : input.ai_link_enabled) !== false,
        rar_dependency_mode: ["none", "container_install", "mapped_binary"].includes(input == null ? void 0 : input.rar_dependency_mode) ? input.rar_dependency_mode : "none",
        rar_tool_path: String((input == null ? void 0 : input.rar_tool_path) || "/usr/bin/unar").trim() || "/usr/bin/unar"
      };
    }
    const secrets = ["subdl_api_key", "assrt_api_key", "opensubtitles_api_key", "opensubtitles_password"];
    function draft() {
      const data = normalizeConfig(localConfig.value);
      for (const key of secrets) {
        if (props.initialConfig[key + "_configured"] && !data[key] && localConfig.value[key + "_clear"]) data[key + "_clear"] = true;
      }
      return data;
    }
    watch(localConfig, () => emit("change", draft()), { deep: true });
    function saveConfig() {
      const normalized = draft();
      if (normalized.auto_subtitle_language_strict && !normalized.auto_subtitle_language_priority.length) {
        configError.value = "仅接受所选语言时，请至少选择一种语言。";
        return;
      }
      if (!Number.isInteger(normalized.auto_transfer_retry_interval_hours) || normalized.auto_transfer_retry_interval_hours < 1 || normalized.auto_transfer_retry_interval_hours > 720 || !Number.isInteger(normalized.auto_transfer_retry_max_attempts) || normalized.auto_transfer_retry_max_attempts < 1 || normalized.auto_transfer_retry_max_attempts > 10) {
        configError.value = "重试间隔请输入 1–720 的整数，最多重试次数请输入 1–10 的整数。";
        return;
      }
      if (normalized.opensubtitles_username.includes("@")) {
        configError.value = "请输入用户名而非邮箱！";
        return;
      }
      configError.value = "";
      emit("save", normalized);
    }
    onMounted(() => {
      localConfig.value = normalizeConfig(props.initialConfig);
    });
    return (_ctx, _cache) => {
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VToolbar = resolveComponent("VToolbar");
      const _component_VDivider = resolveComponent("VDivider");
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VSwitch = resolveComponent("VSwitch");
      const _component_VTextField = resolveComponent("VTextField");
      const _component_VTextarea = resolveComponent("VTextarea");
      const _component_VSelect = resolveComponent("VSelect");
      const _component_v_icon = resolveComponent("v-icon");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      return openBlock(), createElementBlock("div", _hoisted_1$9, [
        createElementVNode("div", _hoisted_2$7, [
          createVNode(_component_VToolbar, {
            density: "comfortable",
            color: "transparent"
          }, {
            default: withCtx(() => [
              _cache[46] || (_cache[46] = createElementVNode("div", {
                class: "text-subtitle-1 ms-3 config-toolbar-title",
                title: "海拉鲁字幕大师配置"
              }, "海拉鲁字幕大师配置", -1)),
              createVNode(_component_VSpacer),
              createVNode(_component_VBtn, {
                href: "https://github.com/ifsherlock/MoviePilot-Plugins/blob/main/docs/SubtitleManualUpload%E5%8A%9F%E8%83%BD%E4%BD%BF%E7%94%A8%E6%95%99%E5%AD%A6.md",
                target: "_blank",
                rel: "noopener noreferrer",
                icon: "svg:M19 2L14 6.5V17.5L19 13V2M6.5 5C4.55 5 2.45 5.4 1 6.5V21.16C1 21.41 1.25 21.66 1.5 21.66C1.6 21.66 1.65 21.59 1.75 21.59C3.1 20.94 5.05 20.5 6.5 20.5C8.45 20.5 10.55 20.9 12 22C13.35 21.15 15.8 20.5 17.5 20.5C19.15 20.5 20.85 20.81 22.25 21.56C22.35 21.61 22.4 21.59 22.5 21.59C22.75 21.59 23 21.34 23 21.09V6.5C22.4 6.05 21.75 5.75 21 5.5V19C19.9 18.65 18.7 18.5 17.5 18.5C15.8 18.5 13.35 19.15 12 20V6.5C10.55 5.4 8.45 5 6.5 5Z",
                title: "使用教程",
                "aria-label": "使用教程",
                variant: "text",
                color: "primary"
              }),
              createVNode(_component_VBtn, {
                icon: "svg:M15,9H5V5H15M12,19A3,3 0 0,1 9,16A3,3 0 0,1 12,13A3,3 0 0,1 15,16A3,3 0 0,1 12,19M17,3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V7L17,3Z",
                variant: "text",
                color: "primary",
                loading: props.saving,
                "aria-label": "保存配置",
                onClick: saveConfig
              }, null, 8, ["loading"]),
              createVNode(_component_VBtn, {
                icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                variant: "text",
                disabled: props.saving,
                "aria-label": "关闭配置",
                onClick: _cache[0] || (_cache[0] = ($event) => emit("close"))
              }, null, 8, ["disabled"])
            ]),
            _: 1
          }),
          createVNode(_component_VDivider)
        ]),
        createElementVNode("div", _hoisted_3$7, [
          createVNode(_component_VCard, {
            rounded: "xl",
            elevation: "0",
            class: "config-card"
          }, {
            default: withCtx(() => [
              createVNode(_component_VCardText, null, {
                default: withCtx(() => [
                  configError.value ? (openBlock(), createBlock(_component_VAlert, {
                    key: 0,
                    class: "mb-4",
                    type: "error",
                    variant: "tonal",
                    density: "compact",
                    text: configError.value
                  }, null, 8, ["text"])) : createCommentVNode("", true),
                  _cache[56] || (_cache[56] = createElementVNode("div", { class: "config-section" }, [
                    createElementVNode("div", { class: "config-section-title" }, "基础设置")
                  ], -1)),
                  createElementVNode("div", _hoisted_4$6, [
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.enabled,
                      "onUpdate:modelValue": _cache[1] || (_cache[1] = ($event) => localConfig.value.enabled = $event),
                      label: "启用插件",
                      color: "primary",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.dashboard_widget,
                      "onUpdate:modelValue": _cache[2] || (_cache[2] = ($event) => localConfig.value.dashboard_widget = $event),
                      label: "在仪表盘显示字幕状态",
                      color: "primary",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.ai_link_enabled,
                      "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => localConfig.value.ai_link_enabled = $event),
                      label: "启用 AI 字幕联动",
                      color: "warning",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.traditional_to_simplified,
                      "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => localConfig.value.traditional_to_simplified = $event),
                      label: "写入前繁体转简体",
                      color: "success",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_default_subtitle,
                      "onUpdate:modelValue": _cache[5] || (_cache[5] = ($event) => localConfig.value.auto_default_subtitle = $event),
                      label: "自动写入时标记为 Emby 默认字幕",
                      color: "info",
                      hint: "每个视频只标记首选字幕，如 片名.chi.default.srt。已有默认字幕时保留原选择，手动入库仍按自定义后缀。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.emby_refresh_after_subtitle_write,
                      "onUpdate:modelValue": _cache[6] || (_cache[6] = ($event) => localConfig.value.emby_refresh_after_subtitle_write = $event),
                      label: "写入后扫描 Emby 外挂字幕",
                      color: "info",
                      hint: "优先启动神医助手外挂字幕扫描任务；未找到任务时触发 Emby 全库刷新。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_search_on_transfer,
                      "onUpdate:modelValue": _cache[7] || (_cache[7] = ($event) => localConfig.value.auto_search_on_transfer = $event),
                      label: "入库后自动搜索匹配字幕",
                      color: "info",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_transfer_retry_enabled,
                      "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => localConfig.value.auto_transfer_retry_enabled = $event),
                      label: "未成功时自动重试",
                      color: "info",
                      hint: "未找到字幕或下载失败时重试；中文资源和已有合适字幕不重试。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    localConfig.value.auto_transfer_retry_enabled ? (openBlock(), createBlock(_component_VTextField, {
                      key: 0,
                      "mobile-layout": false,
                      modelValue: localConfig.value.auto_transfer_retry_interval_hours,
                      "onUpdate:modelValue": _cache[9] || (_cache[9] = ($event) => localConfig.value.auto_transfer_retry_interval_hours = $event),
                      modelModifiers: { number: true },
                      label: "重试间隔（小时）",
                      type: "number",
                      min: "1",
                      max: "720",
                      variant: "outlined",
                      density: "comfortable",
                      "hide-details": ""
                    }, null, 8, ["modelValue"])) : createCommentVNode("", true),
                    localConfig.value.auto_transfer_retry_enabled ? (openBlock(), createBlock(_component_VTextField, {
                      key: 1,
                      "mobile-layout": false,
                      modelValue: localConfig.value.auto_transfer_retry_max_attempts,
                      "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => localConfig.value.auto_transfer_retry_max_attempts = $event),
                      modelModifiers: { number: true },
                      label: "最多重试次数",
                      type: "number",
                      min: "1",
                      max: "10",
                      hint: "不含首次处理",
                      "persistent-hint": "",
                      variant: "outlined",
                      density: "comfortable"
                    }, null, 8, ["modelValue"])) : createCommentVNode("", true),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_skip_chinese_media_on_transfer,
                      "onUpdate:modelValue": _cache[11] || (_cache[11] = ($event) => localConfig.value.auto_skip_chinese_media_on_transfer = $event),
                      label: "入库自动处理跳过中文资源",
                      color: "success",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.trust_transfer_history_paths,
                      "onUpdate:modelValue": _cache[12] || (_cache[12] = ($event) => localConfig.value.trust_transfer_history_paths = $event),
                      label: "信任整理历史路径",
                      color: "warning",
                      hint: "CD2、网盘挂载、SMB 等慢路径可开启，刷新资源清单时不逐条访问文件。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.manual_strm_enabled,
                      "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => localConfig.value.manual_strm_enabled = $event),
                      label: "监控额外 STRM 目录",
                      color: "info",
                      hint: "开启后展开目录配置，并实时监控 .strm、NFO 和同目录字幕变化。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    localConfig.value.manual_strm_enabled ? (openBlock(), createBlock(_component_VTextarea, {
                      key: 2,
                      "mobile-layout": false,
                      modelValue: localConfig.value.manual_strm_paths,
                      "onUpdate:modelValue": _cache[14] || (_cache[14] = ($event) => localConfig.value.manual_strm_paths = $event),
                      label: "额外 STRM 本地目录",
                      placeholder: manualStrmPathPlaceholder,
                      rows: "3",
                      "auto-grow": "",
                      hint: "每行一个 CC 容器内可见的绝对路径；不读取 .strm 内容。",
                      "persistent-hint": "",
                      variant: "outlined",
                      density: "comfortable",
                      class: "config-grid-wide"
                    }, null, 8, ["modelValue"])) : createCommentVNode("", true),
                    localConfig.value.manual_strm_enabled ? (openBlock(), createBlock(_component_VSwitch, {
                      key: 3,
                      modelValue: localConfig.value.auto_search_on_manual_strm,
                      "onUpdate:modelValue": _cache[15] || (_cache[15] = ($event) => localConfig.value.auto_search_on_manual_strm = $event),
                      label: "额外 STRM 实时变化后自动搜索字幕",
                      color: "success",
                      hint: "只处理新增或变更的 STRM，已处理且未变化的文件不会重复搜索。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"])) : createCommentVNode("", true),
                    createVNode(_component_VSelect, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.auto_transfer_subtitle_strategy,
                      "onUpdate:modelValue": _cache[16] || (_cache[16] = ($event) => localConfig.value.auto_transfer_subtitle_strategy = $event),
                      items: autoStrategyItems,
                      label: "入库后字幕处理策略",
                      variant: "outlined",
                      density: "comfortable",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSelect, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.auto_multi_subtitle_mode,
                      "onUpdate:modelValue": _cache[17] || (_cache[17] = ($event) => localConfig.value.auto_multi_subtitle_mode = $event),
                      items: autoMultiSubtitleModes,
                      label: "自动多字幕处理",
                      hint: localConfig.value.auto_multi_subtitle_mode === "chinese_all" ? "每种中文/双语语言保留一种优选格式；繁转简后合并重复版本；开启单语保底后还可跨包补齐所选语言。" : "",
                      "persistent-hint": localConfig.value.auto_multi_subtitle_mode === "chinese_all",
                      variant: "outlined",
                      density: "comfortable"
                    }, null, 8, ["modelValue", "hint", "persistent-hint"]),
                    createVNode(_sfc_main$b, {
                      modelValue: localConfig.value.auto_subtitle_language_priority,
                      "onUpdate:modelValue": _cache[18] || (_cache[18] = ($event) => localConfig.value.auto_subtitle_language_priority = $event),
                      items: autoLanguageItems,
                      label: "语言优先级",
                      variant: "outlined",
                      density: "comfortable",
                      hint: "选了双语，已有字幕须满足所选双语之一，否则补充搜索；多选按顺序优先，找不到时不回退单语或 AI。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    localConfig.value.auto_subtitle_language_priority.length ? (openBlock(), createElementBlock("details", _hoisted_5$5, [
                      createElementVNode("summary", null, [
                        createElementVNode("span", _hoisted_6$5, [
                          _cache[47] || (_cache[47] = createElementVNode("span", null, "调整语言顺序", -1)),
                          createElementVNode("span", _hoisted_7$5, toDisplayString(localConfig.value.auto_subtitle_language_priority.length) + " 项已选，序号 1 优先 ", 1)
                        ]),
                        createVNode(_component_v_icon, {
                          icon: "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
                          size: "18",
                          class: "language-priority-chevron",
                          "aria-hidden": "true"
                        })
                      ]),
                      createElementVNode("div", _hoisted_8$5, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(localConfig.value.auto_subtitle_language_priority, (language, index) => {
                          return openBlock(), createElementBlock("div", {
                            key: language,
                            class: normalizeClass(["language-priority-row", { "is-drop-target": dropTargetAutoLanguage.value === language, "is-dragging": draggingAutoLanguage.value === language }]),
                            onDragover: withModifiers(($event) => dropTargetAutoLanguage.value = language, ["prevent"]),
                            onDrop: ($event) => dropAutoLanguage(language, $event)
                          }, [
                            createElementVNode("button", {
                              type: "button",
                              class: "language-priority-drag-handle",
                              "aria-label": "拖动" + autoLanguageTitle(language) + "调整顺序",
                              title: "拖动调整顺序",
                              draggable: "true",
                              onDragstart: ($event) => startDraggingAutoLanguage(language, $event),
                              onDragend: finishDraggingAutoLanguage
                            }, [
                              createVNode(_component_v_icon, {
                                icon: "svg:M7,19V17H9V19H7M11,19V17H13V19H11M15,19V17H17V19H15M7,15V13H9V15H7M11,15V13H13V15H11M15,15V13H17V15H15M7,11V9H9V11H7M11,11V9H13V11H11M15,11V9H17V11H15M7,7V5H9V7H7M11,7V5H13V7H11M15,7V5H17V7H15Z",
                                size: "18",
                                "aria-hidden": "true"
                              })
                            ], 40, _hoisted_10$5),
                            createElementVNode("span", _hoisted_11$5, toDisplayString(autoLanguageTitle(language)), 1),
                            createElementVNode("input", {
                              value: index + 1,
                              "aria-label": `${autoLanguageTitle(language)}序号`,
                              type: "number",
                              min: "1",
                              max: localConfig.value.auto_subtitle_language_priority.length,
                              step: "1",
                              class: "language-priority-rank",
                              onChange: ($event) => setAutoLanguageRank(language, $event.target.value)
                            }, null, 40, _hoisted_12$5)
                          ], 42, _hoisted_9$5);
                        }), 128))
                      ])
                    ])) : createCommentVNode("", true),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_subtitle_language_strict,
                      "onUpdate:modelValue": _cache[19] || (_cache[19] = ($event) => localConfig.value.auto_subtitle_language_strict = $event),
                      label: "仅接受所选语言",
                      color: "info",
                      hint: "未选择双语时，开启此项才限制为所选语言；无匹配不回退或提交 AI 翻译。双语默认必需，单语保底须单独开启。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_subtitle_language_fallback,
                      "onUpdate:modelValue": _cache[20] || (_cache[20] = ($event) => localConfig.value.auto_subtitle_language_fallback = $event),
                      label: "允许所选单语保底",
                      color: "info",
                      hint: "默认关闭。须同时勾选双语和单语；开启后按所选顺序比较候选包，双语缺失时允许所选单语保底，严格模式也适用。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_sfc_main$b, {
                      modelValue: localConfig.value.auto_subtitle_format_priority,
                      "onUpdate:modelValue": _cache[21] || (_cache[21] = ($event) => localConfig.value.auto_subtitle_format_priority = $event),
                      items: autoFormatItems,
                      label: "格式优先级",
                      variant: "outlined",
                      density: "comfortable",
                      hint: "默认：ASS、SRT、SSA、VTT",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.auto_ass_to_srt_for_ai,
                      "onUpdate:modelValue": _cache[22] || (_cache[22] = ($event) => localConfig.value.auto_ass_to_srt_for_ai = $event),
                      label: "英文 ASS 转临时 SRT 后提交 AI",
                      color: "info",
                      "hide-details": ""
                    }, null, 8, ["modelValue"])
                  ]),
                  createVNode(_component_VDivider, { class: "my-5" }),
                  _cache[57] || (_cache[57] = createElementVNode("div", { class: "config-section" }, [
                    createElementVNode("div", null, [
                      createElementVNode("div", { class: "config-section-title" }, "在线字幕搜索"),
                      createElementVNode("p", null, "先选择启用的字幕源，再填写对应平台的设置。站点暂时不可用时，可在搜索页手动跳转。")
                    ])
                  ], -1)),
                  createElementVNode("div", _hoisted_13$4, [
                    createElementVNode("div", _hoisted_14$3, [
                      createVNode(_sfc_main$b, {
                        modelValue: localConfig.value.online_providers,
                        "onUpdate:modelValue": _cache[23] || (_cache[23] = ($event) => localConfig.value.online_providers = $event),
                        items: unref(onlineProviderItems),
                        label: "启用字幕源",
                        variant: "outlined",
                        density: "comfortable",
                        "hide-details": ""
                      }, null, 8, ["modelValue", "items"]),
                      createVNode(_component_VSelect, {
                        "mobile-layout": false,
                        modelValue: localConfig.value.online_use_proxy,
                        "onUpdate:modelValue": _cache[24] || (_cache[24] = ($event) => localConfig.value.online_use_proxy = $event),
                        items: [
                          { title: "不使用系统代理", value: false },
                          { title: "使用 CC 容器代理", value: true }
                        ],
                        label: "API 请求代理",
                        variant: "outlined",
                        density: "comfortable",
                        "hide-details": ""
                      }, null, 8, ["modelValue"])
                    ]),
                    _cache[55] || (_cache[55] = createElementVNode("p", { class: "provider-note online-source-help" }, "填写密钥后，仍需在上方“启用字幕源”中勾选对应平台，并保存设置。", -1)),
                    createElementVNode("section", _hoisted_15$3, [
                      _cache[48] || (_cache[48] = createElementVNode("div", { class: "provider-heading" }, [
                        createElementVNode("h3", { id: "provider-subhd-title" }, "SubHD"),
                        createElementVNode("p", null, "无需 API Key")
                      ], -1)),
                      createElementVNode("div", _hoisted_16$3, [
                        createElementVNode("div", _hoisted_17$2, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.subhd_url,
                            "onUpdate:modelValue": _cache[25] || (_cache[25] = ($event) => localConfig.value.subhd_url = $event),
                            label: "SubHD 站点地址",
                            placeholder: "https://subhd.tv",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ])
                      ])
                    ]),
                    createElementVNode("section", _hoisted_18$2, [
                      _cache[49] || (_cache[49] = createElementVNode("div", { class: "provider-heading" }, [
                        createElementVNode("h3", { id: "provider-subtitlecat-title" }, "SubtitleCat"),
                        createElementVNode("p", null, "无需 API Key")
                      ], -1)),
                      createElementVNode("div", _hoisted_19$2, [
                        createElementVNode("div", _hoisted_20$2, [
                          createVNode(_component_VSwitch, {
                            modelValue: localConfig.value.subtitlecat_include_translations,
                            "onUpdate:modelValue": _cache[26] || (_cache[26] = ($event) => localConfig.value.subtitlecat_include_translations = $event),
                            label: "接受已有中文站点翻译",
                            hint: "默认只搜索原字幕；开启后另列站点翻译，不会发起在线翻译任务。",
                            "persistent-hint": "",
                            color: "primary"
                          }, null, 8, ["modelValue"])
                        ])
                      ])
                    ]),
                    createElementVNode("section", _hoisted_21$2, [
                      _cache[51] || (_cache[51] = createElementVNode("div", { class: "provider-heading" }, [
                        createElementVNode("h3", { id: "provider-subdl-title" }, "SubDL"),
                        createElementVNode("p", null, "需要 API Key")
                      ], -1)),
                      createElementVNode("div", _hoisted_22$2, [
                        createElementVNode("div", _hoisted_23$1, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.subdl_api_key,
                            "onUpdate:modelValue": _cache[27] || (_cache[27] = ($event) => localConfig.value.subdl_api_key = $event),
                            label: "SubDL API Key",
                            placeholder: props.initialConfig.subdl_api_key_configured ? "已配置，留空保留" : "粘贴从 SubDL 账户获取的密钥",
                            type: "password",
                            autocomplete: "new-password",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue", "placeholder"]),
                          props.initialConfig.subdl_api_key_configured && !localConfig.value.subdl_api_key ? (openBlock(), createBlock(_component_VCheckbox, {
                            key: 0,
                            modelValue: localConfig.value.subdl_api_key_clear,
                            "onUpdate:modelValue": _cache[28] || (_cache[28] = ($event) => localConfig.value.subdl_api_key_clear = $event),
                            label: "清除已保存的凭据",
                            "hide-details": "",
                            density: "compact"
                          }, null, 8, ["modelValue"])) : createCommentVNode("", true)
                        ]),
                        _cache[50] || (_cache[50] = createElementVNode("p", { class: "provider-note" }, [
                          createElementVNode("a", {
                            href: "https://subdl.com/panel/api",
                            target: "_blank",
                            rel: "noopener noreferrer",
                            class: "provider-help-link"
                          }, "获取 API Key ↗"),
                          createElementVNode("span", null, "注册或登录 SubDL 后，在 API 管理页获取密钥。")
                        ], -1))
                      ])
                    ]),
                    createElementVNode("section", _hoisted_24$1, [
                      _cache[52] || (_cache[52] = createElementVNode("div", { class: "provider-heading" }, [
                        createElementVNode("h3", { id: "provider-assrt-title" }, "射手网（伪） / ASSRT"),
                        createElementVNode("p", null, "需要 API Key")
                      ], -1)),
                      createElementVNode("div", _hoisted_25$1, [
                        createElementVNode("div", _hoisted_26$1, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.assrt_api_key,
                            "onUpdate:modelValue": _cache[29] || (_cache[29] = ($event) => localConfig.value.assrt_api_key = $event),
                            label: "射手网(伪) API Key",
                            placeholder: props.initialConfig.assrt_api_key_configured ? "已配置，留空保留" : "未填写时默认不启用伪射手自动搜索",
                            variant: "outlined",
                            density: "comfortable",
                            type: "password",
                            autocomplete: "new-password",
                            "hide-details": ""
                          }, null, 8, ["modelValue", "placeholder"]),
                          props.initialConfig.assrt_api_key_configured && !localConfig.value.assrt_api_key ? (openBlock(), createBlock(_component_VCheckbox, {
                            key: 0,
                            modelValue: localConfig.value.assrt_api_key_clear,
                            "onUpdate:modelValue": _cache[30] || (_cache[30] = ($event) => localConfig.value.assrt_api_key_clear = $event),
                            label: "清除已保存的凭据",
                            "hide-details": "",
                            density: "compact"
                          }, null, 8, ["modelValue"])) : createCommentVNode("", true)
                        ]),
                        createElementVNode("div", _hoisted_27$1, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.assrt_api_url,
                            "onUpdate:modelValue": _cache[31] || (_cache[31] = ($event) => localConfig.value.assrt_api_url = $event),
                            label: "射手网(伪) API 地址",
                            placeholder: "https://api.assrt.net",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue"]),
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.assrt_url,
                            "onUpdate:modelValue": _cache[32] || (_cache[32] = ($event) => localConfig.value.assrt_url = $event),
                            label: "射手网(伪) 手动搜索地址",
                            placeholder: "https://2.assrt.net",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ])
                      ])
                    ]),
                    createElementVNode("section", _hoisted_28$1, [
                      _cache[54] || (_cache[54] = createElementVNode("div", { class: "provider-heading" }, [
                        createElementVNode("h3", { id: "provider-opensubtitles-title" }, "OpenSubtitles"),
                        createElementVNode("p", null, "搜索需要 API Key；下载需账号")
                      ], -1)),
                      createElementVNode("div", _hoisted_29, [
                        createElementVNode("div", _hoisted_30, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.opensubtitles_api_key,
                            "onUpdate:modelValue": _cache[33] || (_cache[33] = ($event) => localConfig.value.opensubtitles_api_key = $event),
                            label: "OpenSubtitles API Key",
                            placeholder: props.initialConfig.opensubtitles_api_key_configured ? "已配置，留空保留" : "用于搜索多语言字幕",
                            variant: "outlined",
                            density: "comfortable",
                            type: "password",
                            autocomplete: "new-password",
                            "hide-details": ""
                          }, null, 8, ["modelValue", "placeholder"]),
                          props.initialConfig.opensubtitles_api_key_configured && !localConfig.value.opensubtitles_api_key ? (openBlock(), createBlock(_component_VCheckbox, {
                            key: 0,
                            modelValue: localConfig.value.opensubtitles_api_key_clear,
                            "onUpdate:modelValue": _cache[34] || (_cache[34] = ($event) => localConfig.value.opensubtitles_api_key_clear = $event),
                            label: "清除已保存的凭据",
                            "hide-details": "",
                            density: "compact"
                          }, null, 8, ["modelValue"])) : createCommentVNode("", true)
                        ]),
                        createElementVNode("div", _hoisted_31, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.opensubtitles_username,
                            "onUpdate:modelValue": _cache[35] || (_cache[35] = ($event) => localConfig.value.opensubtitles_username = $event),
                            label: "OpenSubtitles 用户名（可选）",
                            placeholder: "下载时用于后台登录换取 token",
                            variant: "outlined",
                            density: "comfortable",
                            autocomplete: "username",
                            "hide-details": "auto",
                            error: localConfig.value.opensubtitles_username.includes("@"),
                            "error-messages": localConfig.value.opensubtitles_username.includes("@") ? "请输入用户名而非邮箱！" : ""
                          }, null, 8, ["modelValue", "error", "error-messages"]),
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.opensubtitles_password,
                            "onUpdate:modelValue": _cache[36] || (_cache[36] = ($event) => localConfig.value.opensubtitles_password = $event),
                            label: "OpenSubtitles 密码（可选）",
                            placeholder: props.initialConfig.opensubtitles_password_configured ? "已配置，留空保留" : "下载时用于后台登录换取 token",
                            variant: "outlined",
                            density: "comfortable",
                            type: "password",
                            autocomplete: "new-password",
                            "hide-details": ""
                          }, null, 8, ["modelValue", "placeholder"]),
                          props.initialConfig.opensubtitles_password_configured && !localConfig.value.opensubtitles_password ? (openBlock(), createBlock(_component_VCheckbox, {
                            key: 0,
                            modelValue: localConfig.value.opensubtitles_password_clear,
                            "onUpdate:modelValue": _cache[37] || (_cache[37] = ($event) => localConfig.value.opensubtitles_password_clear = $event),
                            label: "清除已保存的凭据",
                            "hide-details": "",
                            density: "compact"
                          }, null, 8, ["modelValue"])) : createCommentVNode("", true)
                        ]),
                        createElementVNode("div", _hoisted_32, [
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.opensubtitles_api_url,
                            "onUpdate:modelValue": _cache[38] || (_cache[38] = ($event) => localConfig.value.opensubtitles_api_url = $event),
                            label: "OpenSubtitles API 地址",
                            placeholder: "https://api.opensubtitles.com/api/v1",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue"]),
                          createVNode(_component_VTextField, {
                            "mobile-layout": false,
                            modelValue: localConfig.value.opensubtitles_url,
                            "onUpdate:modelValue": _cache[39] || (_cache[39] = ($event) => localConfig.value.opensubtitles_url = $event),
                            label: "OpenSubtitles 手动搜索地址",
                            placeholder: "https://www.opensubtitles.com",
                            variant: "outlined",
                            density: "comfortable",
                            "hide-details": ""
                          }, null, 8, ["modelValue"])
                        ]),
                        _cache[53] || (_cache[53] = createElementVNode("p", { class: "provider-note" }, "下载时使用用户名和密码登录。下载后的英文字幕，可提交给 AI 字幕生成翻译。", -1))
                      ])
                    ])
                  ]),
                  createVNode(_component_VDivider, { class: "my-5" }),
                  _cache[58] || (_cache[58] = createElementVNode("div", { class: "config-section" }, [
                    createElementVNode("div", null, [
                      createElementVNode("div", { class: "config-section-title" }, "智能调轴"),
                      createElementVNode("p", null, "控制写入前可接受的全局偏移范围；超过 120 秒通常意味着错集、错版本或整季包映射错误。")
                    ])
                  ], -1)),
                  createElementVNode("div", _hoisted_33, [
                    createVNode(_component_VTextField, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.timeline_max_offset_seconds,
                      "onUpdate:modelValue": _cache[40] || (_cache[40] = ($event) => localConfig.value.timeline_max_offset_seconds = $event),
                      modelModifiers: { number: true },
                      label: "智能调轴最大偏移秒数",
                      type: "number",
                      min: "1",
                      max: "300",
                      suffix: "秒",
                      hint: "默认 120；不建议超过 120 秒。超过 120 秒的手动操作会再次确认，自动入库不放行高风险结果。",
                      "persistent-hint": "",
                      variant: "outlined",
                      density: "comfortable"
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VTextField, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.timeline_min_offset_seconds,
                      "onUpdate:modelValue": _cache[41] || (_cache[41] = ($event) => localConfig.value.timeline_min_offset_seconds = $event),
                      modelModifiers: { number: true },
                      label: "最小应用阈值",
                      type: "number",
                      min: "0.1",
                      step: "0.1",
                      suffix: "秒",
                      hint: "低于该阈值时仅复制字幕，不做时间轴改写。",
                      "persistent-hint": "",
                      variant: "outlined",
                      density: "comfortable"
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSelect, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.timeline_vad_mode,
                      "onUpdate:modelValue": _cache[42] || (_cache[42] = ($event) => localConfig.value.timeline_vad_mode = $event),
                      items: timelineVadItems,
                      label: "音频 VAD 模式",
                      variant: "outlined",
                      density: "comfortable",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VSwitch, {
                      modelValue: localConfig.value.timeline_allow_risky_offset,
                      "onUpdate:modelValue": _cache[43] || (_cache[43] = ($event) => localConfig.value.timeline_allow_risky_offset = $event),
                      label: "全局允许高风险偏移",
                      color: "warning",
                      hint: "不建议开启。开启后后端会允许 120 秒以上结果；手动操作仍会显示风险确认。",
                      "persistent-hint": ""
                    }, null, 8, ["modelValue"])
                  ]),
                  createVNode(_component_VDivider, { class: "my-5" }),
                  _cache[59] || (_cache[59] = createElementVNode("div", { class: "config-section" }, [
                    createElementVNode("div", null, [
                      createElementVNode("div", { class: "config-section-title" }, "RAR / 7Z 解压器"),
                      createElementVNode("p", null, [
                        createTextVNode("RAR / 7Z 默认使用 CC 容器内的 "),
                        createElementVNode("code", null, "/usr/bin/unar"),
                        createTextVNode("。")
                      ])
                    ])
                  ], -1)),
                  createElementVNode("div", _hoisted_34, [
                    createVNode(_component_VSelect, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.rar_dependency_mode,
                      "onUpdate:modelValue": _cache[44] || (_cache[44] = ($event) => localConfig.value.rar_dependency_mode = $event),
                      items: rarDependencyModes,
                      label: "压缩包解压器处理方式",
                      variant: "outlined",
                      density: "comfortable",
                      "hide-details": ""
                    }, null, 8, ["modelValue"]),
                    createVNode(_component_VTextField, {
                      "mobile-layout": false,
                      modelValue: localConfig.value.rar_tool_path,
                      "onUpdate:modelValue": _cache[45] || (_cache[45] = ($event) => localConfig.value.rar_tool_path = $event),
                      label: "容器内映射路径",
                      placeholder: "/usr/bin/unar",
                      variant: "outlined",
                      density: "comfortable",
                      "hide-details": ""
                    }, null, 8, ["modelValue"])
                  ]),
                  createVNode(_component_VAlert, {
                    class: "mt-4",
                    type: "info",
                    variant: "tonal",
                    text: "当前 CC 容器内置 unar 时无需额外安装；如使用映射文件，请把 unar 映射到容器内 /usr/bin/unar。插件不会主动重启 Docker 容器。"
                  })
                ]),
                _: 1
              })
            ]),
            _: 1
          })
        ])
      ]);
    };
  }
};
const Config = /* @__PURE__ */ _export_sfc(_sfc_main$9, [["__scopeId", "data-v-7cd9b59e"]]);
const _hoisted_1$8 = {
  key: 1,
  class: "pa-6"
};
const _sfc_main$8 = {
  __name: "SettingsDialog",
  props: {
    api: { type: Object, required: true },
    pluginId: { type: String, required: true }
  },
  emits: ["close", "saved"],
  setup(__props, { emit: __emit }) {
    const props = __props;
    const emit = __emit;
    const isMobileViewport = useMobileViewport();
    const loading = ref(false);
    const saving = ref(false);
    const initialConfig = ref(null);
    const error = ref("");
    async function loadConfig() {
      loading.value = true;
      error.value = "";
      try {
        const response = await props.api.get(`plugin/form/${props.pluginId}`);
        if ((response == null ? void 0 : response.success) === false) throw new Error(response.message || "加载配置失败");
        const result = unwrapResponse(response);
        if ((result == null ? void 0 : result.render_mode) !== "vue" || !result.model || typeof result.model !== "object" || Array.isArray(result.model)) {
          throw new Error("插件配置响应无效，请升级 CC 后重试");
        }
        initialConfig.value = result.model;
      } catch (err) {
        error.value = errorMessage(err, "加载配置失败");
      } finally {
        loading.value = false;
      }
    }
    async function saveConfig(config) {
      if (saving.value) return;
      saving.value = true;
      error.value = "";
      try {
        const result = await props.api.put(`plugin/${props.pluginId}`, config);
        if ((result == null ? void 0 : result.success) !== true) {
          throw new Error((result == null ? void 0 : result.message) || "保存配置失败");
        }
        emit("saved");
      } catch (err) {
        error.value = errorMessage(err, "保存配置失败");
      } finally {
        saving.value = false;
      }
    }
    function close() {
      if (!saving.value) emit("close");
    }
    onMounted(loadConfig);
    return (_ctx, _cache) => {
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VProgressLinear = resolveComponent("VProgressLinear");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VCardActions = resolveComponent("VCardActions");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createBlock(_component_VDialog, {
        "model-value": true,
        persistent: saving.value,
        fullscreen: unref(isMobileViewport),
        "max-width": "60rem",
        scrollable: "",
        "onUpdate:modelValue": _cache[0] || (_cache[0] = (value) => {
          if (!value) close();
        })
      }, {
        default: withCtx(() => [
          createVNode(_component_VCard, { class: "smu-settings-dialog" }, {
            default: withCtx(() => [
              error.value ? (openBlock(), createBlock(_component_VAlert, {
                key: 0,
                type: "error",
                variant: "tonal",
                class: "ma-3",
                role: "alert",
                text: error.value
              }, null, 8, ["text"])) : createCommentVNode("", true),
              createVNode(_component_VCardText, { class: "pa-0" }, {
                default: withCtx(() => [
                  initialConfig.value ? (openBlock(), createBlock(Config, {
                    key: 0,
                    "initial-config": initialConfig.value,
                    saving: saving.value,
                    onSave: saveConfig,
                    onClose: close
                  }, null, 8, ["initial-config", "saving"])) : (openBlock(), createElementBlock("div", _hoisted_1$8, [
                    loading.value ? (openBlock(), createBlock(_component_VProgressLinear, {
                      key: 0,
                      indeterminate: "",
                      "aria-label": "正在加载配置"
                    })) : (openBlock(), createBlock(_component_VBtn, {
                      key: 1,
                      "prepend-icon": "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
                      variant: "tonal",
                      onClick: loadConfig
                    }, {
                      default: withCtx(() => [..._cache[1] || (_cache[1] = [
                        createTextVNode("重试", -1)
                      ])]),
                      _: 1
                    }))
                  ]))
                ]),
                _: 1
              }),
              !initialConfig.value ? (openBlock(), createBlock(_component_VCardActions, { key: 1 }, {
                default: withCtx(() => [
                  createVNode(_component_VSpacer),
                  createVNode(_component_VBtn, {
                    variant: "text",
                    onClick: close
                  }, {
                    default: withCtx(() => [..._cache[2] || (_cache[2] = [
                      createTextVNode("关闭", -1)
                    ])]),
                    _: 1
                  })
                ]),
                _: 1
              })) : createCommentVNode("", true)
            ]),
            _: 1
          })
        ]),
        _: 1
      }, 8, ["persistent", "fullscreen"]);
    };
  }
};
function isStreamTarget(target) {
  if (!target) return false;
  if (target.is_stream === true) return true;
  const text = `${target.path || ""} ${target.relative_path || ""} ${target.basename || ""}`.toLowerCase();
  return /\.strm(?:$|[\s?#])/.test(text);
}
function embeddedSubtitleLabel(target) {
  const { embedded_status: status, embedded_subtitles: tracks } = target;
  if (!status && !isStreamTarget(target)) return "";
  if (status === "missing") return "内嵌未探测 · Emby 未入库";
  if (status === "unavailable") return "内嵌未探测 · Emby 查询异常";
  if (status === "ambiguous") return "内嵌未探测 · 无法确认版本";
  if (status !== "ready" || !Array.isArray(tracks)) return "内嵌未探测";
  if (!tracks.length) return "无内嵌字幕";
  const total = `内嵌 ${tracks.length} 条`;
  const chinese = tracks.filter((track) => track.is_chinese);
  if (!chinese.length) {
    const unknown = tracks.some((track) => !track.language_suffix || track.language_suffix === "und");
    return `${total} · ${unknown ? "语言未确认" : "无中文"}`;
  }
  const pgs = chinese.filter((track) => /^(pgs|pgssub|hdmv_pgs_subtitle)$/i.test(track.codec)).length;
  if (pgs === chinese.length) return `${total} · 中文 PGS ${pgs} 条`;
  const label = `${total} · 中文 ${chinese.length} 条`;
  return pgs ? `${label}（含 PGS ${pgs} 条）` : label;
}
const _hoisted_1$7 = { class: "ai-status-orb" };
const _sfc_main$7 = {
  __name: "AiStatusStrip",
  props: {
    aiEnabled: { type: Boolean, default: false },
    aiAvailable: { type: Boolean, default: false },
    aiHasActiveTasks: { type: Boolean, default: false },
    aiTasksLoading: { type: Boolean, default: false },
    aiSummaryText: { type: String, default: "" },
    aiStatus: { type: Object, default: () => ({}) }
  },
  emits: ["open"],
  setup(__props, { expose: __expose }) {
    const props = __props;
    const stripRef = ref(null);
    const aiStatusDetail = computed(() => buildAiStatusDetail(props.aiStatus));
    __expose({
      scrollIntoView(options) {
        var _a, _b;
        (_b = (_a = stripRef.value) == null ? void 0 : _a.scrollIntoView) == null ? void 0 : _b.call(_a, options);
      },
      focus(options) {
        var _a, _b;
        (_b = (_a = stripRef.value) == null ? void 0 : _a.focus) == null ? void 0 : _b.call(_a, options);
      }
    });
    return (_ctx, _cache) => {
      const _component_VProgressCircular = resolveComponent("VProgressCircular");
      const _component_VIcon = resolveComponent("VIcon");
      return __props.aiEnabled ? (openBlock(), createElementBlock("button", {
        key: 0,
        ref_key: "stripRef",
        ref: stripRef,
        class: normalizeClass(["ai-status-strip", { unavailable: !__props.aiAvailable, active: __props.aiHasActiveTasks }]),
        type: "button",
        onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("open"))
      }, [
        createElementVNode("span", _hoisted_1$7, [
          __props.aiTasksLoading || __props.aiHasActiveTasks ? (openBlock(), createBlock(_component_VProgressCircular, {
            key: 0,
            size: "16",
            width: "2",
            indeterminate: ""
          })) : (openBlock(), createBlock(_component_VIcon, {
            key: 1,
            icon: "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z",
            size: "18"
          }))
        ]),
        createElementVNode("strong", null, toDisplayString(__props.aiSummaryText), 1),
        createElementVNode("em", null, toDisplayString(__props.aiAvailable ? "点击查看当前资源任务" : aiStatusDetail.value), 1)
      ], 2)) : createCommentVNode("", true);
    };
  }
};
const AiStatusStrip = /* @__PURE__ */ _export_sfc(_sfc_main$7, [["__scopeId", "data-v-f2a6d5c4"]]);
const _hoisted_1$6 = { class: "detail-head" };
const _hoisted_2$6 = { class: "selected-media" };
const _hoisted_3$6 = { class: "mini-poster" };
const _hoisted_4$5 = ["src", "alt"];
const _hoisted_5$4 = { key: 1 };
const _hoisted_6$4 = { class: "section-kicker" };
const _hoisted_7$4 = {
  key: 0,
  class: "season-strip"
};
const _hoisted_8$4 = ["onClick"];
const _hoisted_9$4 = { class: "match-panel" };
const _hoisted_10$4 = { class: "toolbar-row" };
const _hoisted_11$4 = {
  key: 0,
  class: "episode-list"
};
const _hoisted_12$4 = { class: "episode-index" };
const _hoisted_13$3 = { class: "episode-copy" };
const _hoisted_14$2 = { class: "episode-title" };
const _hoisted_15$2 = { class: "episode-path" };
const _hoisted_16$2 = {
  key: 0,
  class: "episode-embedded"
};
const _hoisted_17$1 = {
  key: 3,
  class: "episode-expanded"
};
const _hoisted_18$1 = { class: "history-status compact-status" };
const _hoisted_19$1 = { key: 0 };
const _hoisted_20$1 = { key: 1 };
const _hoisted_21$1 = {
  key: 0,
  class: "subtitle-history-list compact-subtitles"
};
const _hoisted_22$1 = { class: "subtitle-history-copy" };
const _hoisted_23 = { class: "subtitle-history-actions" };
const _hoisted_24 = {
  key: 1,
  class: "empty-state compact-empty"
};
const _hoisted_25 = {
  key: 1,
  class: "empty-state"
};
const _hoisted_26 = {
  key: 2,
  class: "result-panel"
};
const _hoisted_27 = { key: 0 };
const _hoisted_28 = {
  key: 0,
  class: "timeline-meta-list"
};
const _sfc_main$6 = {
  __name: "TargetDetailPanel",
  props: {
    selectedMedia: { type: Object, required: true },
    selectedSeason: { type: [String, Number], default: "all" },
    selectedTargets: { type: Array, default: () => [] },
    selectedTargetIds: { type: Array, default: () => [] },
    lockedTargetIds: { type: Array, default: () => [] },
    visibleTargets: { type: Array, default: () => [] },
    seasonCards: { type: Array, default: () => [] },
    resolving: { type: Boolean, default: false },
    aiEnabled: { type: Boolean, default: false },
    aiAvailable: { type: Boolean, default: false },
    aiHasActiveTasks: { type: Boolean, default: false },
    aiTasksLoading: { type: Boolean, default: false },
    aiSummaryText: { type: String, default: "" },
    aiStatus: { type: Object, default: () => ({}) },
    allVisibleSelected: { type: Boolean, default: false },
    unlockedVisibleTargets: { type: Array, default: () => [] },
    aiCapableBatchTargets: { type: Array, default: () => [] },
    aiSubmitting: { type: Boolean, default: false },
    aiBatchLabel: { type: String, default: "" },
    aiBatchCancelTargets: { type: Array, default: () => [] },
    aiCancelling: { type: Boolean, default: false },
    onlineSearching: { type: Boolean, default: false },
    onlineBatchLabel: { type: String, default: "" },
    batchUploadTargets: { type: Array, default: () => [] },
    clearing: { type: Boolean, default: false },
    selectedTimelineTargets: { type: Array, default: () => [] },
    timelineFixing: { type: Boolean, default: false },
    timelineAvailable: { type: Boolean, default: false },
    selectedRestorableTargets: { type: Array, default: () => [] },
    lastWritten: { type: Array, default: () => [] },
    posterImageSrc: { type: Function, required: true },
    mediaLabel: { type: Function, required: true },
    formatMediaType: { type: Function, required: true },
    compactTargetName: { type: Function, required: true },
    formatBytes: { type: Function, required: true },
    isLocked: { type: Function, required: true },
    isTargetActionDisabled: { type: Function, required: true },
    isStreamTarget: { type: Function, required: true },
    detailExpanded: { type: Function, required: true },
    detailRowForTarget: { type: Function, required: true },
    aiTaskForTarget: { type: Function, required: true },
    aiTaskStatusClass: { type: Function, required: true },
    aiTaskIcon: { type: Function, required: true },
    aiTaskColor: { type: Function, required: true },
    aiTaskTitle: { type: Function, required: true },
    aiStatusText: { type: Function, required: true },
    timelineResultForTarget: { type: Function, required: true },
    timelineMetaItems: { type: Function, required: true },
    timelineTaskForTarget: { type: Function, required: true },
    timelineResultText: { type: Function, required: true }
  },
  emits: [
    "reset-selection",
    "mark-poster-failed",
    "load-targets",
    "change-season",
    "open-ai-task-dialog",
    "toggle-select-all",
    "open-batch-upload",
    "open-batch-ai-generate",
    "cancel-batch-ai-generate",
    "open-batch-online-search",
    "clear-selected-subtitles",
    "fix-selected-detail-timeline",
    "restore-selected-backups",
    "toggle-target",
    "toggle-detail-expanded",
    "open-single-ai-generate",
    "open-single-online-search",
    "toggle-lock",
    "open-single-upload",
    "fix-history-subtitle-timeline",
    "restore-subtitle-backup",
    "delete-subtitle"
  ],
  setup(__props, { expose: __expose }) {
    const aiStatusStripRef = ref(null);
    __expose({
      scrollIntoView(options) {
        var _a, _b;
        (_b = (_a = aiStatusStripRef.value) == null ? void 0 : _a.scrollIntoView) == null ? void 0 : _b.call(_a, options);
      },
      focus(options) {
        var _a, _b;
        (_b = (_a = aiStatusStripRef.value) == null ? void 0 : _a.focus) == null ? void 0 : _b.call(_a, options);
      }
    });
    return (_ctx, _cache) => {
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VListSubheader = resolveComponent("VListSubheader");
      const _component_VListItem = resolveComponent("VListItem");
      const _component_VList = resolveComponent("VList");
      const _component_VCard = resolveComponent("VCard");
      const _component_VMenu = resolveComponent("VMenu");
      const _component_VCardText = resolveComponent("VCardText");
      return openBlock(), createBlock(_component_VCard, {
        class: "glass-card detail-card",
        rounded: "xl",
        elevation: "0"
      }, {
        default: withCtx(() => [
          createVNode(_component_VCardText, null, {
            default: withCtx(() => [
              createElementVNode("div", _hoisted_1$6, [
                createElementVNode("div", _hoisted_2$6, [
                  createElementVNode("button", {
                    class: "back-btn",
                    onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("reset-selection"))
                  }, [
                    createVNode(_component_VIcon, { icon: "svg:M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z" })
                  ]),
                  createElementVNode("div", _hoisted_3$6, [
                    __props.posterImageSrc(__props.selectedMedia) ? (openBlock(), createElementBlock("img", {
                      key: 0,
                      src: __props.posterImageSrc(__props.selectedMedia),
                      alt: __props.mediaLabel(__props.selectedMedia),
                      loading: "eager",
                      fetchpriority: "high",
                      decoding: "async",
                      draggable: "false",
                      onError: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("mark-poster-failed", __props.selectedMedia))
                    }, null, 40, _hoisted_4$5)) : (openBlock(), createElementBlock("span", _hoisted_5$4, toDisplayString(__props.formatMediaType(__props.selectedMedia.media_type)), 1))
                  ]),
                  createElementVNode("div", null, [
                    createElementVNode("div", _hoisted_6$4, toDisplayString(__props.formatMediaType(__props.selectedMedia.media_type)), 1),
                    createElementVNode("h2", null, toDisplayString(__props.mediaLabel(__props.selectedMedia)), 1),
                    createElementVNode("p", null, toDisplayString(__props.visibleTargets.length) + " 个本地目标 · " + toDisplayString(__props.selectedTargets.length) + " 个已选 · " + toDisplayString(__props.lockedTargetIds.length) + " 个锁定", 1)
                  ])
                ]),
                createVNode(_component_VBtn, {
                  variant: "tonal",
                  loading: __props.resolving,
                  onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("load-targets", __props.selectedMedia, __props.selectedSeason))
                }, {
                  default: withCtx(() => [..._cache[12] || (_cache[12] = [
                    createTextVNode(" 刷新列表 ", -1)
                  ])]),
                  _: 1
                }, 8, ["loading"])
              ]),
              __props.selectedMedia.media_type === "tv" ? (openBlock(), createElementBlock("div", _hoisted_7$4, [
                (openBlock(true), createElementBlock(Fragment, null, renderList(__props.seasonCards, (season) => {
                  return openBlock(), createElementBlock("button", {
                    key: season.value,
                    class: normalizeClass(["season-card", { active: __props.selectedSeason === season.value }]),
                    onClick: ($event) => _ctx.$emit("change-season", season.value)
                  }, [
                    createElementVNode("span", null, toDisplayString(season.title), 1),
                    createElementVNode("strong", null, toDisplayString(season.subtitle), 1)
                  ], 10, _hoisted_8$4);
                }), 128))
              ])) : createCommentVNode("", true),
              createVNode(AiStatusStrip, {
                ref_key: "aiStatusStripRef",
                ref: aiStatusStripRef,
                "ai-enabled": __props.aiEnabled,
                "ai-available": __props.aiAvailable,
                "ai-has-active-tasks": __props.aiHasActiveTasks,
                "ai-tasks-loading": __props.aiTasksLoading,
                "ai-summary-text": __props.aiSummaryText,
                "ai-status": __props.aiStatus,
                onOpen: _cache[3] || (_cache[3] = ($event) => _ctx.$emit("open-ai-task-dialog"))
              }, null, 8, ["ai-enabled", "ai-available", "ai-has-active-tasks", "ai-tasks-loading", "ai-summary-text", "ai-status"]),
              createElementVNode("div", _hoisted_9$4, [
                createElementVNode("div", _hoisted_10$4, [
                  createVNode(_component_VBtn, {
                    variant: "tonal",
                    onClick: _cache[4] || (_cache[4] = ($event) => _ctx.$emit("toggle-select-all"))
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(__props.allVisibleSelected ? "取消全选" : "全选当前列表"), 1)
                    ]),
                    _: 1
                  }),
                  createVNode(_component_VBtn, {
                    color: "primary",
                    disabled: !__props.unlockedVisibleTargets.length,
                    onClick: _cache[5] || (_cache[5] = ($event) => _ctx.$emit("open-batch-upload"))
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(__props.selectedTargets.length ? "上传选中字幕" : "批量上传整季字幕"), 1)
                    ]),
                    _: 1
                  }, 8, ["disabled"]),
                  __props.aiEnabled ? (openBlock(), createBlock(_component_VBtn, {
                    key: 0,
                    color: "warning",
                    variant: "tonal",
                    "prepend-icon": "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z",
                    disabled: !__props.aiCapableBatchTargets.length || !__props.aiAvailable,
                    loading: __props.aiSubmitting,
                    onClick: _cache[6] || (_cache[6] = ($event) => _ctx.$emit("open-batch-ai-generate"))
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(__props.aiBatchLabel), 1)
                    ]),
                    _: 1
                  }, 8, ["disabled", "loading"])) : createCommentVNode("", true),
                  __props.aiEnabled && __props.aiBatchCancelTargets.length ? (openBlock(), createBlock(_component_VBtn, {
                    key: 1,
                    color: "error",
                    variant: "tonal",
                    "prepend-icon": "svg:M12 2C17.5 2 22 6.5 22 12S17.5 22 12 22 2 17.5 2 12 6.5 2 12 2M12 4C10.1 4 8.4 4.6 7.1 5.7L18.3 16.9C19.3 15.5 20 13.8 20 12C20 7.6 16.4 4 12 4M16.9 18.3L5.7 7.1C4.6 8.4 4 10.1 4 12C4 16.4 7.6 20 12 20C13.9 20 15.6 19.4 16.9 18.3Z",
                    loading: __props.aiCancelling,
                    onClick: _cache[7] || (_cache[7] = ($event) => _ctx.$emit("cancel-batch-ai-generate"))
                  }, {
                    default: withCtx(() => [..._cache[13] || (_cache[13] = [
                      createTextVNode(" 取消 AI ", -1)
                    ])]),
                    _: 1
                  }, 8, ["loading"])) : createCommentVNode("", true),
                  createVNode(_component_VBtn, {
                    class: "online-batch-btn",
                    color: "success",
                    variant: "flat",
                    "prepend-icon": "svg:M21.86 12.5C21.1 11.63 20.15 11.13 19 11C19 9.05 18.32 7.4 16.96 6.04C15.6 4.68 13.95 4 12 4C10.42 4 9 4.47 7.75 5.43S5.67 7.62 5.25 9.15C4 9.43 2.96 10.08 2.17 11.1S1 13.28 1 14.58C1 16.09 1.54 17.38 2.61 18.43C3.69 19.5 5 20 6.5 20H18.5C19.75 20 20.81 19.56 21.69 18.69C22.56 17.81 23 16.75 23 15.5C23 14.35 22.62 13.35 21.86 12.5M20.27 17.27C19.79 17.76 19.2 18 18.5 18H6.5C5.53 18 4.71 17.66 4.03 17C3.34 16.29 3 15.47 3 14.5S3.34 12.71 4.03 12.03C4.71 11.34 5.53 11 6.5 11H7C7 9.62 7.5 8.44 8.46 7.46C9.44 6.5 10.62 6 12 6S14.56 6.5 15.54 7.46C16.5 8.44 17 9.62 17 11V13H18.5C19.2 13 19.79 13.24 20.27 13.73S21 14.8 21 15.5 20.76 16.79 20.27 17.27M16 12C16 9.79 14.21 8 12 8S8 9.79 8 12 9.79 16 12 16C12.74 16 13.43 15.79 14 15.43L16.57 18L18 16.57L15.43 14C15.79 13.43 16 12.74 16 12M12 14C10.9 14 10 13.11 10 12S10.9 10 12 10 14 10.9 14 12 13.11 14 12 14Z",
                    disabled: !__props.batchUploadTargets.length,
                    loading: __props.onlineSearching,
                    onClick: _cache[8] || (_cache[8] = ($event) => _ctx.$emit("open-batch-online-search"))
                  }, {
                    default: withCtx(() => [
                      createTextVNode(toDisplayString(__props.onlineBatchLabel), 1)
                    ]),
                    _: 1
                  }, 8, ["disabled", "loading"]),
                  createVNode(_component_VBtn, {
                    color: "error",
                    variant: "tonal",
                    disabled: !__props.selectedTargetIds.length,
                    loading: __props.clearing,
                    onClick: _cache[9] || (_cache[9] = ($event) => _ctx.$emit("clear-selected-subtitles"))
                  }, {
                    default: withCtx(() => [..._cache[14] || (_cache[14] = [
                      createTextVNode(" 清空选中外挂字幕 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["disabled", "loading"]),
                  createVNode(_component_VBtn, {
                    color: "warning",
                    variant: "tonal",
                    "prepend-icon": "svg:M4 2V8H2V2H4M2 22V16H4V22H2M5 12C5 13.11 4.11 14 3 14C1.9 14 1 13.11 1 12C1 10.9 1.9 10 3 10C4.11 10 5 10.9 5 12M16 4C20.42 4 24 7.58 24 12C24 16.42 20.42 20 16 20C12.4 20 9.36 17.62 8.35 14.35L6 12L8.35 9.65C9.36 6.38 12.4 4 16 4M15 13L19.53 15.79L20.33 14.5L16.5 12.2V7H15V13Z",
                    disabled: !__props.selectedTimelineTargets.length || __props.timelineFixing || !__props.timelineAvailable,
                    loading: __props.timelineFixing,
                    onClick: _cache[10] || (_cache[10] = ($event) => _ctx.$emit("fix-selected-detail-timeline"))
                  }, {
                    default: withCtx(() => [..._cache[15] || (_cache[15] = [
                      createTextVNode(" 批量调轴 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["disabled", "loading"]),
                  createVNode(_component_VBtn, {
                    color: "secondary",
                    variant: "tonal",
                    "prepend-icon": "svg:M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z",
                    disabled: !__props.selectedRestorableTargets.length || __props.clearing,
                    loading: __props.clearing,
                    onClick: _cache[11] || (_cache[11] = ($event) => _ctx.$emit("restore-selected-backups"))
                  }, {
                    default: withCtx(() => [..._cache[16] || (_cache[16] = [
                      createTextVNode(" 批量恢复 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["disabled", "loading"])
                ]),
                __props.visibleTargets.length ? (openBlock(), createElementBlock("div", _hoisted_11$4, [
                  (openBlock(true), createElementBlock(Fragment, null, renderList(__props.visibleTargets, (target) => {
                    var _a;
                    return openBlock(), createElementBlock("div", {
                      key: target.id,
                      class: normalizeClass(["episode-row", { locked: __props.isLocked(target.id) }])
                    }, [
                      createVNode(_component_VCheckbox, {
                        "model-value": __props.selectedTargetIds.includes(target.id),
                        density: "compact",
                        "hide-details": "",
                        "onUpdate:modelValue": (value) => _ctx.$emit("toggle-target", target.id, value)
                      }, null, 8, ["model-value", "onUpdate:modelValue"]),
                      createVNode(_component_VBtn, {
                        class: "episode-expand-btn",
                        variant: "tonal",
                        density: "comfortable",
                        icon: __props.detailExpanded(target) ? "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z" : "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z",
                        title: __props.detailExpanded(target) ? "收起外挂字幕" : "展开外挂字幕",
                        onClick: ($event) => _ctx.$emit("toggle-detail-expanded", target)
                      }, null, 8, ["icon", "title", "onClick"]),
                      createElementVNode("div", _hoisted_12$4, toDisplayString(target.media_type === "tv" ? `E${String(target.episode || 0).padStart(2, "0")}` : "MOV"), 1),
                      createElementVNode("div", _hoisted_13$3, [
                        createElementVNode("div", _hoisted_14$2, toDisplayString(__props.compactTargetName(target)), 1),
                        createElementVNode("div", _hoisted_15$2, toDisplayString(target.relative_path), 1),
                        unref(embeddedSubtitleLabel)(target) ? (openBlock(), createElementBlock("div", _hoisted_16$2, toDisplayString(unref(embeddedSubtitleLabel)(target)), 1)) : createCommentVNode("", true)
                      ]),
                      target.has_subtitle ? (openBlock(), createBlock(_component_VMenu, {
                        key: 0,
                        location: "bottom end"
                      }, {
                        activator: withCtx(({ props: menuProps }) => [
                          createVNode(_component_VBtn, mergeProps({ ref_for: true }, menuProps, {
                            class: "cc-btn has-sub",
                            variant: "text",
                            icon: "svg:M18,11H16.5V10.5H14.5V13.5H16.5V13H18V14A1,1 0 0,1 17,15H14A1,1 0 0,1 13,14V10A1,1 0 0,1 14,9H17A1,1 0 0,1 18,10M11,11H9.5V10.5H7.5V13.5H9.5V13H11V14A1,1 0 0,1 10,15H7A1,1 0 0,1 6,14V10A1,1 0 0,1 7,9H10A1,1 0 0,1 11,10M19,4H5C3.89,4 3,4.89 3,6V18A2,2 0 0,0 5,20H19A2,2 0 0,0 21,18V6C21,4.89 20.1,4 19,4Z",
                            title: `已有 ${target.subtitle_count} 个外挂字幕`
                          }), null, 16, ["title"])
                        ]),
                        default: withCtx(() => [
                          createVNode(_component_VCard, {
                            "min-width": "280",
                            rounded: "lg"
                          }, {
                            default: withCtx(() => [
                              createVNode(_component_VList, { density: "compact" }, {
                                default: withCtx(() => [
                                  createVNode(_component_VListSubheader, null, {
                                    default: withCtx(() => [..._cache[17] || (_cache[17] = [
                                      createTextVNode("已有外挂字幕", -1)
                                    ])]),
                                    _: 1
                                  }),
                                  (openBlock(true), createElementBlock(Fragment, null, renderList(target.subtitles, (subtitle) => {
                                    return openBlock(), createBlock(_component_VListItem, {
                                      key: subtitle.path,
                                      title: subtitle.name,
                                      subtitle: __props.formatBytes(subtitle.size)
                                    }, null, 8, ["title", "subtitle"]);
                                  }), 128))
                                ]),
                                _: 2
                              }, 1024)
                            ]),
                            _: 2
                          }, 1024)
                        ]),
                        _: 2
                      }, 1024)) : (openBlock(), createBlock(_component_VBtn, {
                        key: 1,
                        class: "cc-btn",
                        variant: "text",
                        icon: "svg:M5,4C4.45,4 4,4.18 3.59,4.57C3.2,4.96 3,5.44 3,6V18C3,18.56 3.2,19.04 3.59,19.43C4,19.82 4.45,20 5,20H19C19.5,20 20,19.81 20.39,19.41C20.8,19 21,18.53 21,18V6C21,5.47 20.8,5 20.39,4.59C20,4.19 19.5,4 19,4H5M4.5,5.5H19.5V18.5H4.5V5.5M7,9C6.7,9 6.47,9.09 6.28,9.28C6.09,9.47 6,9.7 6,10V14C6,14.3 6.09,14.53 6.28,14.72C6.47,14.91 6.7,15 7,15H10C10.27,15 10.5,14.91 10.71,14.72C10.91,14.53 11,14.3 11,14V13H9.5V13.5H7.5V10.5H9.5V11H11V10C11,9.7 10.91,9.47 10.71,9.28C10.5,9.09 10.27,9 10,9H7M14,9C13.73,9 13.5,9.09 13.29,9.28C13.09,9.47 13,9.7 13,10V14C13,14.3 13.09,14.53 13.29,14.72C13.5,14.91 13.73,15 14,15H17C17.3,15 17.53,14.91 17.72,14.72C17.91,14.53 18,14.3 18,14V13H16.5V13.5H14.5V10.5H16.5V11H18V10C18,9.7 17.91,9.47 17.72,9.28C17.53,9.09 17.3,9 17,9H14Z",
                        title: "暂无外挂字幕"
                      })),
                      __props.aiEnabled ? (openBlock(), createBlock(_component_VBtn, {
                        key: 2,
                        class: normalizeClass(["ai-row-btn", __props.aiTaskStatusClass(target)]),
                        variant: "text",
                        icon: __props.aiTaskIcon(target),
                        color: __props.aiTaskColor(target),
                        title: __props.aiTaskTitle(target),
                        disabled: __props.isTargetActionDisabled(target) || __props.isStreamTarget(target) || !__props.aiAvailable && !__props.aiTaskForTarget(target),
                        onClick: ($event) => _ctx.$emit("open-single-ai-generate", target)
                      }, null, 8, ["class", "icon", "color", "title", "disabled", "onClick"])) : createCommentVNode("", true),
                      createVNode(_component_VBtn, {
                        variant: "text",
                        icon: "svg:M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
                        title: "搜索此集在线字幕",
                        disabled: __props.isTargetActionDisabled(target),
                        onClick: ($event) => _ctx.$emit("open-single-online-search", target)
                      }, null, 8, ["disabled", "onClick"]),
                      createVNode(_component_VBtn, {
                        variant: "text",
                        icon: __props.isLocked(target.id) ? "svg:M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z" : "svg:M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z",
                        color: __props.isLocked(target.id) ? "warning" : void 0,
                        title: __props.isLocked(target.id) ? "解锁此集" : "锁定此集，批量上传跳过",
                        onClick: ($event) => _ctx.$emit("toggle-lock", target.id)
                      }, null, 8, ["icon", "color", "title", "onClick"]),
                      createVNode(_component_VBtn, {
                        color: "primary",
                        variant: "tonal",
                        size: "small",
                        disabled: __props.isTargetActionDisabled(target),
                        onClick: ($event) => _ctx.$emit("open-single-upload", target)
                      }, {
                        default: withCtx(() => [..._cache[18] || (_cache[18] = [
                          createTextVNode(" 单集上传 ", -1)
                        ])]),
                        _: 1
                      }, 8, ["disabled", "onClick"]),
                      __props.detailExpanded(target) ? (openBlock(), createElementBlock("div", _hoisted_17$1, [
                        createElementVNode("div", _hoisted_18$1, [
                          createElementVNode("span", null, toDisplayString((target.subtitles || []).length ? `${target.subtitles.length} 个外挂字幕` : "暂无外挂字幕"), 1),
                          __props.detailRowForTarget(target).task ? (openBlock(), createElementBlock("span", _hoisted_19$1, "AI：" + toDisplayString(__props.aiStatusText(__props.detailRowForTarget(target).task)), 1)) : createCommentVNode("", true),
                          createElementVNode("span", null, toDisplayString(__props.timelineResultForTarget(__props.detailRowForTarget(target))), 1),
                          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.timelineMetaItems((_a = __props.timelineTaskForTarget(target)) == null ? void 0 : _a.timeline), (meta) => {
                            return openBlock(), createElementBlock("span", {
                              key: `${target.id}-detail-${meta}`,
                              class: "timeline-meta"
                            }, toDisplayString(meta), 1);
                          }), 128)),
                          __props.isStreamTarget(target) ? (openBlock(), createElementBlock("span", _hoisted_20$1, "STRM 资源不启用 AI 生成和智能调轴")) : createCommentVNode("", true)
                        ]),
                        (target.subtitles || []).length ? (openBlock(), createElementBlock("div", _hoisted_21$1, [
                          (openBlock(true), createElementBlock(Fragment, null, renderList(target.subtitles, (subtitle) => {
                            return openBlock(), createElementBlock("div", {
                              key: subtitle.path,
                              class: "subtitle-history-item"
                            }, [
                              createElementVNode("div", _hoisted_22$1, [
                                createElementVNode("strong", null, toDisplayString(subtitle.name), 1),
                                createElementVNode("span", null, toDisplayString(__props.formatBytes(subtitle.size)) + " · " + toDisplayString(subtitle.modified_at || "未知时间"), 1)
                              ]),
                              createElementVNode("div", _hoisted_23, [
                                createVNode(_component_VBtn, {
                                  size: "small",
                                  variant: "tonal",
                                  color: "warning",
                                  loading: __props.timelineFixing,
                                  disabled: __props.timelineFixing || !__props.timelineAvailable || __props.isTargetActionDisabled(target) || __props.isStreamTarget(target) || subtitle.is_bitmap,
                                  title: subtitle.is_bitmap ? "图片字幕不支持文本调轴" : "调轴",
                                  onClick: withModifiers(($event) => _ctx.$emit("fix-history-subtitle-timeline", target, subtitle), ["stop"])
                                }, {
                                  default: withCtx(() => [..._cache[19] || (_cache[19] = [
                                    createTextVNode(" 调轴 ", -1)
                                  ])]),
                                  _: 1
                                }, 8, ["loading", "disabled", "title", "onClick"]),
                                createVNode(_component_VBtn, {
                                  size: "small",
                                  variant: "tonal",
                                  color: "secondary",
                                  loading: __props.clearing,
                                  disabled: !subtitle.backup_available || __props.isTargetActionDisabled(target),
                                  onClick: withModifiers(($event) => _ctx.$emit("restore-subtitle-backup", target, subtitle), ["stop"])
                                }, {
                                  default: withCtx(() => [..._cache[20] || (_cache[20] = [
                                    createTextVNode(" 恢复 ", -1)
                                  ])]),
                                  _: 1
                                }, 8, ["loading", "disabled", "onClick"]),
                                createVNode(_component_VBtn, {
                                  size: "small",
                                  variant: "tonal",
                                  color: "error",
                                  loading: __props.clearing,
                                  disabled: __props.isTargetActionDisabled(target),
                                  onClick: withModifiers(($event) => _ctx.$emit("delete-subtitle", target, subtitle), ["stop"])
                                }, {
                                  default: withCtx(() => [..._cache[21] || (_cache[21] = [
                                    createTextVNode(" 删除 ", -1)
                                  ])]),
                                  _: 1
                                }, 8, ["loading", "disabled", "onClick"])
                              ])
                            ]);
                          }), 128))
                        ])) : (openBlock(), createElementBlock("div", _hoisted_24, " 当前集暂无外挂字幕。 "))
                      ])) : createCommentVNode("", true)
                    ], 2);
                  }), 128))
                ])) : (openBlock(), createElementBlock("div", _hoisted_25, toDisplayString(__props.resolving ? "正在读取本地视频目标..." : "这个资源没有本地视频文件。"), 1)),
                __props.lastWritten.length ? (openBlock(), createElementBlock("div", _hoisted_26, [
                  _cache[22] || (_cache[22] = createElementVNode("div", { class: "section-kicker" }, "写入结果", -1)),
                  (openBlock(true), createElementBlock(Fragment, null, renderList(__props.lastWritten, (item) => {
                    return openBlock(), createElementBlock("div", {
                      key: item.output_path,
                      class: "result-row"
                    }, [
                      createElementVNode("div", null, [
                        createElementVNode("strong", null, [
                          createVNode(FileLabel, {
                            text: item.output_name
                          }, null, 8, ["text"])
                        ]),
                        item.target_label ? (openBlock(), createElementBlock("span", _hoisted_27, [
                          createVNode(FileLabel, {
                            text: item.target_label
                          }, null, 8, ["text"])
                        ])) : createCommentVNode("", true)
                      ]),
                      createElementVNode("em", null, toDisplayString(__props.timelineResultText(item)), 1),
                      __props.timelineMetaItems(item).length ? (openBlock(), createElementBlock("div", _hoisted_28, [
                        (openBlock(true), createElementBlock(Fragment, null, renderList(__props.timelineMetaItems(item), (meta) => {
                          return openBlock(), createElementBlock("span", {
                            key: `${item.output_path}-${meta}`,
                            class: "timeline-meta"
                          }, toDisplayString(meta), 1);
                        }), 128))
                      ])) : createCommentVNode("", true)
                    ]);
                  }), 128))
                ])) : createCommentVNode("", true)
              ])
            ]),
            _: 1
          })
        ]),
        _: 1
      });
    };
  }
};
const TargetDetailPanel = /* @__PURE__ */ _export_sfc(_sfc_main$6, [["__scopeId", "data-v-38369df1"]]);
const _hoisted_1$5 = {
  key: 0,
  class: "text-caption mb-2"
};
const _hoisted_2$5 = { class: "dropzone-title" };
const _hoisted_3$5 = {
  key: 3,
  class: "support-row"
};
const _hoisted_4$4 = {
  key: 4,
  class: "file-list"
};
const _hoisted_5$3 = {
  key: 5,
  class: "preview-list"
};
const _hoisted_6$3 = { class: "preview-head" };
const _hoisted_7$3 = {
  key: 0,
  class: "section-kicker"
};
const _hoisted_8$3 = { class: "batch-language" };
const _hoisted_9$3 = { class: "subtitle-source" };
const _hoisted_10$3 = { key: 0 };
const _hoisted_11$3 = ["title"];
const _hoisted_12$3 = { class: "target-option" };
const _hoisted_13$2 = { class: "output-name" };
const _sfc_main$5 = {
  __name: "UploadDialog",
  props: {
    modelValue: { type: Boolean, default: false },
    mobile: { type: Boolean, default: false },
    error: { type: String, default: "" },
    uploadTitle: { type: String, default: "" },
    hasPreviewItems: { type: Boolean, default: false },
    allSelectedPreviewTargetsAreStream: { type: Boolean, default: false },
    hasSelectedPreviewStreamTargets: { type: Boolean, default: false },
    timelineAvailable: { type: Boolean, default: false },
    applying: { type: Boolean, default: false },
    canApply: { type: Boolean, default: false },
    dragging: { type: Boolean, default: false },
    preparing: { type: Boolean, default: false },
    rarPythonAvailable: { type: Boolean, default: false },
    rarAvailable: { type: Boolean, default: false },
    archiveStatus: { type: Object, default: () => ({}) },
    rarDependencyStatus: { type: Object, default: () => ({}) },
    timelineMissing: { type: String, default: "" },
    files: { type: Array, default: () => [] },
    preview: { type: Object, default: null },
    batchLanguageSuffix: { type: String, default: "" },
    targetSelectItems: { type: Array, default: () => [] },
    uploadTargets: { type: Array, default: () => [] },
    fixTimeline: { type: Boolean, default: false },
    formatBytes: { type: Function, required: true },
    rarDependencyModeLabel: { type: Function, required: true },
    buildOutputName: { type: Function, required: true }
  },
  emits: [
    "update:modelValue",
    "update:fixTimeline",
    "update:batchLanguageSuffix",
    "reset-upload-preview",
    "apply-upload",
    "pick-files",
    "drop",
    "dragover",
    "dragleave",
    "remove-file",
    "apply-batch-language-suffix",
    "toggle-preview-item",
    "update-preview-target",
    "update-language-suffix"
  ],
  setup(__props, { emit: __emit }) {
    const emit = __emit;
    const fileInputRef = ref(null);
    const languageSuffixPresets = [
      "chi",
      "chs",
      "cht",
      "eng",
      "jp",
      "kr",
      "chi&eng",
      "chs&eng",
      "cht&eng",
      "chi&jp",
      "chs&jp",
      "cht&jp",
      "chi&kr",
      "cht&kr",
      "eng&jp",
      "und"
    ];
    function openFileDialog() {
      var _a;
      (_a = fileInputRef.value) == null ? void 0 : _a.click();
    }
    function updateBatchLanguageSuffix(value) {
      const suffix = String(value || "").trim();
      emit("update:batchLanguageSuffix", suffix);
      if (suffix) emit("apply-batch-language-suffix", suffix);
    }
    function onPickFiles(event) {
      emit("pick-files", event);
      if (event.target) {
        event.target.value = "";
      }
    }
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VDivider = resolveComponent("VDivider");
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VSwitch = resolveComponent("VSwitch");
      const _component_VTooltip = resolveComponent("VTooltip");
      const _component_VCardActions = resolveComponent("VCardActions");
      const _component_VAlert = resolveComponent("VAlert");
      const _component_VCombobox = resolveComponent("VCombobox");
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VListItem = resolveComponent("VListItem");
      const _component_VSelect = resolveComponent("VSelect");
      const _component_VTextField = resolveComponent("VTextField");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createBlock(_component_VDialog, {
        "model-value": __props.modelValue,
        fullscreen: __props.mobile,
        scrollable: __props.mobile,
        "max-width": "980",
        "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => _ctx.$emit("update:modelValue", $event))
      }, {
        default: withCtx(() => [
          createVNode(_component_VCard, {
            class: normalizeClass(["upload-dialog", { "smu-mobile-dialog-card": __props.mobile }]),
            rounded: __props.mobile ? 0 : "xl"
          }, {
            default: withCtx(() => [
              createVNode(_component_VCardTitle, { class: "dialog-title" }, {
                default: withCtx(() => [
                  createVNode(FileLabel, {
                    text: __props.uploadTitle || "上传字幕"
                  }, null, 8, ["text"]),
                  createVNode(_component_VBtn, {
                    icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                    "aria-label": "关闭上传",
                    variant: "text",
                    onClick: _cache[0] || (_cache[0] = ($event) => _ctx.$emit("update:modelValue", false))
                  })
                ]),
                _: 1
              }),
              createVNode(_component_VDivider),
              !__props.mobile || __props.hasPreviewItems ? (openBlock(), createBlock(_component_VCardActions, {
                key: 0,
                class: "dialog-actions dialog-actions-top"
              }, {
                default: withCtx(() => [
                  !__props.mobile ? (openBlock(), createBlock(_component_VBtn, {
                    key: 0,
                    variant: "text",
                    onClick: _cache[1] || (_cache[1] = ($event) => _ctx.$emit("update:modelValue", false))
                  }, {
                    default: withCtx(() => [..._cache[11] || (_cache[11] = [
                      createTextVNode("关闭", -1)
                    ])]),
                    _: 1
                  })) : createCommentVNode("", true),
                  !__props.mobile ? (openBlock(), createBlock(_component_VSpacer, { key: 1 })) : createCommentVNode("", true),
                  __props.hasPreviewItems ? (openBlock(), createBlock(_component_VBtn, {
                    key: 2,
                    variant: "tonal",
                    icon: __props.mobile ? "svg:M18 14.5C19.11 14.5 20.11 14.95 20.83 15.67L22 14.5V18.5H18L19.77 16.73C19.32 16.28 18.69 16 18 16C16.62 16 15.5 17.12 15.5 18.5C15.5 19.88 16.62 21 18 21C18.82 21 19.54 20.61 20 20H21.71C21.12 21.47 19.68 22.5 18 22.5C15.79 22.5 14 20.71 14 18.5C14 16.29 15.79 14.5 18 14.5M20 8H4V18H12L12 18.5C12 19 12.06 19.5 12.17 20H4C2.89 20 2 19.1 2 18L2 6C2 4.89 2.89 4 4 4H10L12 6H20C21.1 6 22 6.89 22 8V13C21.39 12.63 20.72 12.34 20 12.17V8Z" : false,
                    title: "重新选择文件",
                    "aria-label": "重新选择文件",
                    text: __props.mobile ? void 0 : "重新选择文件",
                    onClick: _cache[2] || (_cache[2] = ($event) => _ctx.$emit("reset-upload-preview"))
                  }, null, 8, ["icon", "text"])) : createCommentVNode("", true),
                  __props.hasPreviewItems ? (openBlock(), createBlock(_component_VTooltip, {
                    key: 3,
                    location: "top",
                    text: __props.allSelectedPreviewTargetsAreStream ? "STRM 资源暂不支持智能调轴。" : __props.hasSelectedPreviewStreamTargets ? "STRM 目标会跳过调轴，其余本地视频正常处理。" : "写入前会分析视频/字幕时间轴，可能占用 CPU 并造成短暂卡顿。"
                  }, {
                    activator: withCtx(({ props: tooltipProps }) => [
                      createElementVNode("div", mergeProps(tooltipProps, { class: "timeline-action" }), [
                        createVNode(_component_VSwitch, {
                          "mobile-layout": false,
                          "model-value": __props.fixTimeline,
                          color: "primary",
                          density: "comfortable",
                          "hide-details": "",
                          disabled: !__props.timelineAvailable || __props.allSelectedPreviewTargetsAreStream,
                          label: __props.mobile ? "调轴" : __props.hasSelectedPreviewStreamTargets ? "智能调轴（STRM跳过）" : "智能调轴",
                          "onUpdate:modelValue": _cache[3] || (_cache[3] = ($event) => _ctx.$emit("update:fixTimeline", $event))
                        }, null, 8, ["model-value", "disabled", "label"])
                      ], 16)
                    ]),
                    _: 1
                  }, 8, ["text"])) : createCommentVNode("", true),
                  __props.hasPreviewItems ? (openBlock(), createBlock(_component_VBtn, {
                    key: 4,
                    color: "success",
                    variant: "flat",
                    disabled: !__props.canApply,
                    loading: __props.applying,
                    onClick: _cache[4] || (_cache[4] = ($event) => _ctx.$emit("apply-upload"))
                  }, {
                    default: withCtx(() => [..._cache[12] || (_cache[12] = [
                      createTextVNode(" 写入字幕 ", -1)
                    ])]),
                    _: 1
                  }, 8, ["disabled", "loading"])) : createCommentVNode("", true)
                ]),
                _: 1
              })) : createCommentVNode("", true),
              createVNode(_component_VDivider),
              createVNode(_component_VCardText, { class: "upload-body" }, {
                default: withCtx(() => [
                  __props.mobile && __props.hasSelectedPreviewStreamTargets ? (openBlock(), createElementBlock("p", _hoisted_1$5, "STRM 资源会跳过智能调轴。")) : createCommentVNode("", true),
                  __props.error ? (openBlock(), createBlock(_component_VAlert, {
                    key: 1,
                    class: "mb-3",
                    type: "error",
                    variant: "tonal",
                    density: "compact",
                    text: __props.error
                  }, null, 8, ["text"])) : createCommentVNode("", true),
                  !__props.hasPreviewItems ? (openBlock(), createElementBlock("div", {
                    key: 2,
                    class: normalizeClass(["dropzone", { dragging: __props.dragging }]),
                    onDrop: _cache[5] || (_cache[5] = ($event) => _ctx.$emit("drop", $event)),
                    onDragover: _cache[6] || (_cache[6] = ($event) => _ctx.$emit("dragover", $event)),
                    onDragleave: _cache[7] || (_cache[7] = ($event) => _ctx.$emit("dragleave", $event))
                  }, [
                    _cache[14] || (_cache[14] = createElementVNode("div", { class: "dropzone-icon" }, "SRT / ASS / SUP / ZIP / RAR / 7Z", -1)),
                    createElementVNode("div", _hoisted_2$5, toDisplayString(__props.mobile ? "添加字幕或压缩包" : "把字幕或压缩包拖到这里"), 1),
                    _cache[15] || (_cache[15] = createElementVNode("div", { class: "dropzone-text" }, " 支持字幕文件、ZIP、RAR、7Z；RAR / 7Z 默认使用容器内 unar 解压。 ", -1)),
                    createVNode(_component_VBtn, {
                      color: "primary",
                      variant: "flat",
                      disabled: __props.preparing,
                      loading: __props.preparing,
                      onClick: openFileDialog
                    }, {
                      default: withCtx(() => [..._cache[13] || (_cache[13] = [
                        createTextVNode(" 选择文件 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading"]),
                    createElementVNode("input", {
                      ref_key: "fileInputRef",
                      ref: fileInputRef,
                      class: "hidden-input",
                      type: "file",
                      multiple: "",
                      accept: ".srt,.ass,.ssa,.sbv,.sub,.sup,.idx,.vtt,.webvtt,.smi,.sami,.ttml,.dfxp,.zip,.rar,.7z",
                      onChange: onPickFiles
                    }, null, 544)
                  ], 34)) : createCommentVNode("", true),
                  !__props.hasPreviewItems ? (openBlock(), createElementBlock("div", _hoisted_3$5, [
                    createElementVNode("span", {
                      class: normalizeClass({ ok: __props.rarAvailable })
                    }, "压缩包解压器：" + toDisplayString(__props.rarAvailable ? __props.archiveStatus.rar_tool || "unar 可用" : "未检测到 unar"), 3),
                    createElementVNode("span", {
                      class: normalizeClass({ ok: __props.rarPythonAvailable })
                    }, "rarfile：" + toDisplayString(__props.rarPythonAvailable ? "已安装" : "备用依赖未安装"), 3),
                    createElementVNode("span", {
                      class: normalizeClass({ ok: __props.rarDependencyStatus.state === "ready" })
                    }, " 处理方式：" + toDisplayString(__props.rarDependencyModeLabel(__props.archiveStatus.dependency_mode)), 3),
                    createElementVNode("span", {
                      class: normalizeClass({ ok: __props.timelineAvailable })
                    }, " 智能调轴：" + toDisplayString(__props.timelineAvailable ? "可用" : `缺少 ${__props.timelineMissing || "依赖"}`), 3)
                  ])) : createCommentVNode("", true),
                  !__props.hasPreviewItems && __props.files.length ? (openBlock(), createElementBlock("div", _hoisted_4$4, [
                    (openBlock(true), createElementBlock(Fragment, null, renderList(__props.files, (file) => {
                      return openBlock(), createElementBlock("div", {
                        key: `${file.name}-${file.size}`,
                        class: "file-row"
                      }, [
                        createElementVNode("div", null, [
                          createElementVNode("strong", null, [
                            createVNode(FileLabel, {
                              text: file.name
                            }, null, 8, ["text"])
                          ]),
                          createElementVNode("span", null, toDisplayString(__props.formatBytes(file.size)), 1)
                        ]),
                        createVNode(_component_VBtn, {
                          size: "small",
                          variant: "text",
                          color: "error",
                          onClick: ($event) => _ctx.$emit("remove-file", file)
                        }, {
                          default: withCtx(() => [..._cache[16] || (_cache[16] = [
                            createTextVNode("移除", -1)
                          ])]),
                          _: 1
                        }, 8, ["onClick"])
                      ]);
                    }), 128))
                  ])) : createCommentVNode("", true),
                  __props.hasPreviewItems ? (openBlock(), createElementBlock("div", _hoisted_5$3, [
                    createElementVNode("div", _hoisted_6$3, [
                      createElementVNode("div", null, [
                        !__props.mobile ? (openBlock(), createElementBlock("div", _hoisted_7$3, "海拉鲁字幕大师")) : createCommentVNode("", true),
                        _cache[17] || (_cache[17] = createElementVNode("h3", null, "确认集数与输出文件名", -1))
                      ]),
                      createElementVNode("div", _hoisted_8$3, [
                        createVNode(_component_VCombobox, {
                          "mobile-layout": false,
                          "model-value": __props.batchLanguageSuffix,
                          items: languageSuffixPresets,
                          "return-object": false,
                          label: "批量语言后缀",
                          clearable: "",
                          variant: "outlined",
                          density: "comfortable",
                          "hide-details": "",
                          "onUpdate:modelValue": updateBatchLanguageSuffix,
                          onKeyup: _cache[8] || (_cache[8] = ($event) => $event.key === "Enter" && !$event.isComposing && _ctx.$emit("apply-batch-language-suffix"))
                        }, null, 8, ["model-value"]),
                        createVNode(_component_VBtn, {
                          variant: "tonal",
                          color: "primary",
                          disabled: !__props.batchLanguageSuffix.trim(),
                          onClick: _cache[9] || (_cache[9] = ($event) => _ctx.$emit("apply-batch-language-suffix"))
                        }, {
                          default: withCtx(() => [..._cache[18] || (_cache[18] = [
                            createTextVNode(" 应用到全部 ", -1)
                          ])]),
                          _: 1
                        }, 8, ["disabled"])
                      ])
                    ]),
                    (openBlock(true), createElementBlock(Fragment, null, renderList(__props.preview.items, (item) => {
                      return openBlock(), createElementBlock("div", {
                        key: item.upload_id,
                        class: normalizeClass(["preview-row", { disabled: item.selected === false }])
                      }, [
                        createVNode(_component_VCheckbox, {
                          "model-value": item.selected !== false,
                          density: "compact",
                          "hide-details": "",
                          "onUpdate:modelValue": (value) => _ctx.$emit("toggle-preview-item", item.upload_id, value)
                        }, null, 8, ["model-value", "onUpdate:modelValue"]),
                        createElementVNode("div", _hoisted_9$3, [
                          createElementVNode("strong", null, [
                            createVNode(FileLabel, {
                              text: item.source_name
                            }, null, 8, ["text"])
                          ]),
                          item.archive_name ? (openBlock(), createElementBlock("span", _hoisted_10$3, [
                            createVNode(FileLabel, {
                              text: `来自 ${item.archive_name}`
                            }, null, 8, ["text"])
                          ])) : createCommentVNode("", true),
                          createElementVNode("span", null, toDisplayString(item.detected_label || "未知语言"), 1)
                        ]),
                        createVNode(_component_VSelect, {
                          "mobile-layout": false,
                          "model-value": item.target_id,
                          items: __props.targetSelectItems,
                          label: "对应集数",
                          variant: "outlined",
                          density: "comfortable",
                          "hide-details": "",
                          disabled: item.selected === false,
                          "onUpdate:modelValue": (value) => _ctx.$emit("update-preview-target", item.upload_id, value)
                        }, {
                          selection: withCtx(({ item: option }) => [
                            createElementVNode("span", {
                              class: "text-truncate",
                              title: option.title
                            }, toDisplayString(option.title), 9, _hoisted_11$3)
                          ]),
                          item: withCtx(({ item: option, props: optionProps }) => [
                            createVNode(_component_VListItem, mergeProps({ ref_for: true }, optionProps, { class: "smu-option" }), {
                              title: withCtx(() => [
                                createElementVNode("span", _hoisted_12$3, toDisplayString(option.title), 1)
                              ]),
                              _: 2
                            }, 1040)
                          ]),
                          _: 1
                        }, 8, ["model-value", "items", "disabled", "onUpdate:modelValue"]),
                        createVNode(_component_VTextField, {
                          "mobile-layout": false,
                          "model-value": item.language_suffix,
                          label: "语言后缀",
                          variant: "outlined",
                          density: "comfortable",
                          "hide-details": "",
                          disabled: item.selected === false,
                          "onUpdate:modelValue": (value) => _ctx.$emit("update-language-suffix", item.upload_id, value)
                        }, null, 8, ["model-value", "disabled", "onUpdate:modelValue"]),
                        createElementVNode("div", _hoisted_13$2, [
                          _cache[19] || (_cache[19] = createElementVNode("span", null, "改名为", -1)),
                          createElementVNode("strong", null, [
                            createVNode(FileLabel, {
                              text: item.output_name || __props.buildOutputName(__props.uploadTargets.find((target) => target.id === item.target_id), item) || "待选择目标"
                            }, null, 8, ["text"])
                          ])
                        ])
                      ], 2);
                    }), 128))
                  ])) : createCommentVNode("", true)
                ]),
                _: 1
              })
            ]),
            _: 1
          }, 8, ["class", "rounded"])
        ]),
        _: 1
      }, 8, ["model-value", "fullscreen", "scrollable"]);
    };
  }
};
const UploadDialog = /* @__PURE__ */ _export_sfc(_sfc_main$5, [["__scopeId", "data-v-bcea4927"]]);
const _hoisted_1$4 = { class: "mobile-target-main" };
const _hoisted_2$4 = ["aria-expanded"];
const _hoisted_3$4 = { class: "mobile-target-copy" };
const _hoisted_4$3 = {
  key: 0,
  class: "mobile-target-embedded"
};
const _hoisted_5$2 = { key: 1 };
const _hoisted_6$2 = { class: "mobile-target-actions" };
const _hoisted_7$2 = ["aria-expanded"];
const _hoisted_8$2 = {
  key: 0,
  class: "mobile-target-expanded"
};
const _hoisted_9$2 = { class: "mobile-target-meta" };
const _hoisted_10$2 = { key: 1 };
const _hoisted_11$2 = {
  key: 0,
  class: "mobile-subtitle-list"
};
const _hoisted_12$2 = { class: "mobile-subtitle-buttons" };
const _sfc_main$4 = {
  __name: "MobileTargetCard",
  props: {
    target: { type: Object, required: true },
    detail: { type: Object, required: true },
    actions: { type: Object, required: true }
  },
  setup(__props) {
    const props = __props;
    const selected = computed(() => props.detail.selectedTargetIds.includes(props.target.id));
    const expanded = computed(() => props.detail.detailExpanded(props.target));
    const disabled = computed(() => props.detail.isTargetActionDisabled(props.target));
    const subtitles = computed(() => props.target.subtitles || []);
    const embeddedLabel = computed(() => embeddedSubtitleLabel(props.target));
    const row = computed(() => props.detail.detailRowForTarget(props.target));
    const timelineTask = computed(() => props.detail.timelineTaskForTarget(props.target));
    function toggleSelection(value) {
      props.actions.toggleTarget(props.target.id, value);
    }
    return (_ctx, _cache) => {
      var _a;
      const _component_VCheckbox = resolveComponent("VCheckbox");
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VListItem = resolveComponent("VListItem");
      const _component_VList = resolveComponent("VList");
      const _component_VMenu = resolveComponent("VMenu");
      return openBlock(), createElementBlock("article", {
        class: normalizeClass(["mobile-target-card", { selected: selected.value, locked: __props.detail.isLocked(__props.target.id) }])
      }, [
        createElementVNode("div", _hoisted_1$4, [
          createVNode(_component_VCheckbox, {
            class: "mobile-target-check",
            "aria-label": `选择 ${__props.detail.compactTargetName(__props.target)}`,
            "model-value": selected.value,
            density: "compact",
            "hide-details": "",
            disabled: __props.target.writable === false,
            "onUpdate:modelValue": toggleSelection
          }, null, 8, ["aria-label", "model-value", "disabled"]),
          createElementVNode("button", {
            type: "button",
            class: "mobile-target-summary",
            "aria-expanded": expanded.value,
            onClick: _cache[0] || (_cache[0] = ($event) => __props.actions.toggleDetailExpanded(__props.target))
          }, [
            createElementVNode("span", _hoisted_3$4, [
              createElementVNode("strong", null, toDisplayString(__props.detail.compactTargetName(__props.target)), 1),
              createElementVNode("small", null, toDisplayString(__props.target.relative_path || __props.target.path || "未提供路径"), 1),
              embeddedLabel.value ? (openBlock(), createElementBlock("span", _hoisted_4$3, toDisplayString(embeddedLabel.value), 1)) : createCommentVNode("", true),
              __props.target.writable === false ? (openBlock(), createElementBlock("i", _hoisted_5$2, "不可写入")) : createCommentVNode("", true)
            ]),
            createVNode(_component_VIcon, {
              icon: expanded.value ? "svg:M7.41,15.41L12,10.83L16.59,15.41L18,14L12,8L6,14L7.41,15.41Z" : "svg:M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z"
            }, null, 8, ["icon"])
          ], 8, _hoisted_2$4)
        ]),
        createElementVNode("div", _hoisted_6$2, [
          createElementVNode("button", {
            class: "mobile-subtitle-count",
            type: "button",
            "aria-expanded": expanded.value,
            onClick: _cache[1] || (_cache[1] = ($event) => __props.actions.toggleDetailExpanded(__props.target))
          }, toDisplayString(subtitles.value.length ? `外挂字幕 ${subtitles.value.length}` : "暂无外挂字幕"), 9, _hoisted_7$2),
          createVNode(_component_VBtn, {
            icon: "svg:M21.86 12.5C21.1 11.63 20.15 11.13 19 11C19 9.05 18.32 7.4 16.96 6.04C15.6 4.68 13.95 4 12 4C10.42 4 9 4.47 7.75 5.43S5.67 7.62 5.25 9.15C4 9.43 2.96 10.08 2.17 11.1S1 13.28 1 14.58C1 16.09 1.54 17.38 2.61 18.43C3.69 19.5 5 20 6.5 20H18.5C19.75 20 20.81 19.56 21.69 18.69C22.56 17.81 23 16.75 23 15.5C23 14.35 22.62 13.35 21.86 12.5M20.27 17.27C19.79 17.76 19.2 18 18.5 18H6.5C5.53 18 4.71 17.66 4.03 17C3.34 16.29 3 15.47 3 14.5S3.34 12.71 4.03 12.03C4.71 11.34 5.53 11 6.5 11H7C7 9.62 7.5 8.44 8.46 7.46C9.44 6.5 10.62 6 12 6S14.56 6.5 15.54 7.46C16.5 8.44 17 9.62 17 11V13H18.5C19.2 13 19.79 13.24 20.27 13.73S21 14.8 21 15.5 20.76 16.79 20.27 17.27M16 12C16 9.79 14.21 8 12 8S8 9.79 8 12 9.79 16 12 16C12.74 16 13.43 15.79 14 15.43L16.57 18L18 16.57L15.43 14C15.79 13.43 16 12.74 16 12M12 14C10.9 14 10 13.11 10 12S10.9 10 12 10 14 10.9 14 12 13.11 14 12 14Z",
            title: "搜索此集在线字幕",
            "aria-label": "搜索此集在线字幕",
            color: "primary",
            variant: "tonal",
            disabled: disabled.value,
            onClick: _cache[2] || (_cache[2] = ($event) => __props.actions.openSingleOnlineSearch(__props.target))
          }, null, 8, ["disabled"]),
          createVNode(_component_VBtn, {
            icon: "svg:M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M12,12L16,16H13.5V19H10.5V16H8L12,12Z",
            title: "上传此集字幕",
            "aria-label": "上传此集字幕",
            variant: "tonal",
            disabled: disabled.value,
            onClick: _cache[3] || (_cache[3] = ($event) => __props.actions.openSingleUpload(__props.target))
          }, null, 8, ["disabled"]),
          createVNode(_component_VMenu, { location: "bottom end" }, {
            activator: withCtx(({ props: menuProps }) => [
              createVNode(_component_VBtn, mergeProps(menuProps, {
                size: "small",
                icon: "svg:M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z",
                variant: "text",
                title: "更多操作",
                "aria-label": "更多操作"
              }), null, 16)
            ]),
            default: withCtx(() => [
              createVNode(_component_VList, {
                density: "compact",
                "min-width": "200"
              }, {
                default: withCtx(() => [
                  createVNode(_component_VListItem, {
                    "prepend-icon": __props.detail.isLocked(__props.target.id) ? "svg:M18 1C15.24 1 13 3.24 13 6V8H4C2.9 8 2 8.89 2 10V20C2 21.11 2.9 22 4 22H16C17.11 22 18 21.11 18 20V10C18 8.9 17.11 8 16 8H15V6C15 4.34 16.34 3 18 3C19.66 3 21 4.34 21 6V8H23V6C23 3.24 20.76 1 18 1M10 13C11.1 13 12 13.89 12 15C12 16.11 11.11 17 10 17C8.9 17 8 16.11 8 15C8 13.9 8.9 13 10 13Z" : "svg:M12,17A2,2 0 0,0 14,15C14,13.89 13.1,13 12,13A2,2 0 0,0 10,15A2,2 0 0,0 12,17M18,8A2,2 0 0,1 20,10V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V10C4,8.89 4.9,8 6,8H7V6A5,5 0 0,1 12,1A5,5 0 0,1 17,6V8H18M12,3A3,3 0 0,0 9,6V8H15V6A3,3 0 0,0 12,3Z",
                    title: __props.detail.isLocked(__props.target.id) ? "解除锁定" : "锁定并跳过批量上传",
                    onClick: _cache[4] || (_cache[4] = ($event) => __props.actions.toggleLock(__props.target.id))
                  }, null, 8, ["prepend-icon", "title"]),
                  __props.detail.aiEnabled ? (openBlock(), createBlock(_component_VListItem, {
                    key: 0,
                    "prepend-icon": "svg:M17.5 15.5C17.5 16.61 16.61 17.5 15.5 17.5S13.5 16.61 13.5 15.5 14.4 13.5 15.5 13.5 17.5 14.4 17.5 15.5M8.5 13.5C7.4 13.5 6.5 14.4 6.5 15.5S7.4 17.5 8.5 17.5 10.5 16.61 10.5 15.5 9.61 13.5 8.5 13.5M23 15V18C23 18.55 22.55 19 22 19H21V20C21 21.11 20.11 22 19 22H5C3.9 22 3 21.11 3 20V19H2C1.45 19 1 18.55 1 18V15C1 14.45 1.45 14 2 14H3C3 10.13 6.13 7 10 7H11V5.73C10.4 5.39 10 4.74 10 4C10 2.9 10.9 2 12 2S14 2.9 14 4C14 4.74 13.6 5.39 13 5.73V7H14C17.87 7 21 10.13 21 14H22C22.55 14 23 14.45 23 15M21 16H19V14C19 11.24 16.76 9 14 9H10C7.24 9 5 11.24 5 14V16H3V17H5V20H19V17H21V16Z",
                    title: "AI 字幕生成",
                    disabled: disabled.value || __props.detail.isStreamTarget(__props.target) || !__props.detail.aiAvailable && !__props.detail.aiTaskForTarget(__props.target),
                    onClick: _cache[5] || (_cache[5] = ($event) => __props.actions.openSingleAiGenerate(__props.target))
                  }, null, 8, ["disabled"])) : createCommentVNode("", true)
                ]),
                _: 1
              })
            ]),
            _: 1
          })
        ]),
        expanded.value ? (openBlock(), createElementBlock("section", _hoisted_8$2, [
          createElementVNode("div", _hoisted_9$2, [
            __props.target.path || __props.target.relative_path || __props.target.basename ? (openBlock(), createBlock(FileLabel, {
              key: 0,
              text: __props.target.path || __props.target.relative_path || __props.target.basename
            }, null, 8, ["text"])) : createCommentVNode("", true),
            row.value.task ? (openBlock(), createElementBlock("span", _hoisted_10$2, "AI：" + toDisplayString(__props.detail.aiStatusText(row.value.task)), 1)) : createCommentVNode("", true),
            createElementVNode("span", null, toDisplayString(__props.detail.timelineResultForTarget(row.value)), 1),
            (openBlock(true), createElementBlock(Fragment, null, renderList(__props.detail.timelineMetaItems((_a = timelineTask.value) == null ? void 0 : _a.timeline), (meta) => {
              return openBlock(), createElementBlock("span", { key: meta }, toDisplayString(meta), 1);
            }), 128))
          ]),
          subtitles.value.length ? (openBlock(), createElementBlock("div", _hoisted_11$2, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(subtitles.value, (subtitle) => {
              var _a2;
              return openBlock(), createElementBlock("div", {
                key: subtitle.path,
                class: "mobile-subtitle-row"
              }, [
                createElementVNode("div", null, [
                  createElementVNode("strong", null, [
                    createVNode(FileLabel, {
                      text: subtitle.name
                    }, null, 8, ["text"])
                  ]),
                  createElementVNode("span", null, toDisplayString(__props.detail.formatBytes(subtitle.size)) + " · " + toDisplayString(((_a2 = subtitle.modified_at) == null ? void 0 : _a2.replace("T", " ").slice(0, 16)) || "未知时间"), 1)
                ]),
                createElementVNode("div", _hoisted_12$2, [
                  createVNode(_component_VBtn, {
                    icon: "svg:M4 2V8H2V2H4M2 22V16H4V22H2M5 12C5 13.11 4.11 14 3 14C1.9 14 1 13.11 1 12C1 10.9 1.9 10 3 10C4.11 10 5 10.9 5 12M16 4C20.42 4 24 7.58 24 12C24 16.42 20.42 20 16 20C12.4 20 9.36 17.62 8.35 14.35L6 12L8.35 9.65C9.36 6.38 12.4 4 16 4M16 6C12.69 6 10 8.69 10 12C10 15.31 12.69 18 16 18C19.31 18 22 15.31 22 12C22 8.69 19.31 6 16 6M15 13V8H16.5V12.2L19.5 14L18.68 15.26L15 13Z",
                    size: "small",
                    variant: "text",
                    color: "warning",
                    title: subtitle.is_bitmap ? "图片字幕不支持文本调轴" : "调轴",
                    disabled: __props.detail.timelineFixing || !__props.detail.timelineAvailable || disabled.value || __props.detail.isStreamTarget(__props.target) || subtitle.is_bitmap,
                    loading: __props.detail.timelineFixing,
                    onClick: ($event) => __props.actions.fixHistorySubtitleTimeline(__props.target, subtitle)
                  }, null, 8, ["title", "disabled", "loading", "onClick"]),
                  createVNode(_component_VBtn, {
                    icon: "svg:M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z",
                    size: "small",
                    variant: "text",
                    color: "secondary",
                    title: "恢复调轴前备份",
                    disabled: !subtitle.backup_available || disabled.value,
                    loading: __props.detail.clearing,
                    onClick: ($event) => __props.actions.restoreSubtitleBackup(__props.target, subtitle)
                  }, null, 8, ["disabled", "loading", "onClick"]),
                  createVNode(_component_VBtn, {
                    icon: "svg:M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19M8,9H16V19H8V9M15.5,4L14.5,3H9.5L8.5,4H5V6H19V4H15.5Z",
                    size: "small",
                    variant: "text",
                    color: "error",
                    title: "删除字幕",
                    disabled: disabled.value,
                    loading: __props.detail.clearing,
                    onClick: ($event) => __props.actions.deleteSubtitle(__props.target, subtitle)
                  }, null, 8, ["disabled", "loading", "onClick"])
                ])
              ]);
            }), 128))
          ])) : createCommentVNode("", true)
        ])) : createCommentVNode("", true)
      ], 2);
    };
  }
};
const MobileTargetCard = /* @__PURE__ */ _export_sfc(_sfc_main$4, [["__scopeId", "data-v-08cbc0d4"]]);
const _hoisted_1$3 = {
  class: "mobile-detail",
  "aria-label": "海拉鲁字幕大师视频详情"
};
const _hoisted_2$3 = { class: "mobile-detail-header" };
const _hoisted_3$3 = { class: "mobile-selected-media" };
const _hoisted_4$2 = { class: "mobile-detail-poster" };
const _hoisted_5$1 = ["src", "alt"];
const _hoisted_6$1 = { key: 1 };
const _hoisted_7$1 = { class: "mobile-media-kind" };
const _hoisted_8$1 = {
  key: 0,
  class: "mobile-season-strip",
  "aria-label": "选择季"
};
const _hoisted_9$1 = ["onClick"];
const _hoisted_10$1 = {
  class: "mobile-target-actions",
  "aria-label": "批量操作"
};
const _hoisted_11$1 = {
  class: "mobile-target-list",
  "aria-label": "视频目标"
};
const _hoisted_12$1 = { class: "mobile-target-list-head" };
const _hoisted_13$1 = {
  key: 0,
  class: "mobile-detail-empty"
};
const _hoisted_14$1 = {
  key: 1,
  class: "mobile-detail-empty"
};
const _hoisted_15$1 = {
  key: 1,
  class: "mobile-written-results"
};
const _hoisted_16$1 = { key: 0 };
const _sfc_main$3 = {
  __name: "MobileSubtitleDetail",
  props: {
    detail: { type: Object, required: true },
    actions: { type: Object, required: true }
  },
  setup(__props) {
    const bulkActionsOpen = ref(false);
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VProgressCircular = resolveComponent("VProgressCircular");
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createElementBlock("section", _hoisted_1$3, [
        createElementVNode("header", _hoisted_2$3, [
          createVNode(_component_VBtn, {
            icon: "svg:M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
            variant: "text",
            title: "返回资源列表",
            onClick: _cache[0] || (_cache[0] = ($event) => __props.actions.resetSelection())
          }),
          _cache[14] || (_cache[14] = createElementVNode("span", null, "资源详情", -1)),
          createVNode(_component_VBtn, {
            icon: "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
            variant: "text",
            loading: __props.detail.resolving,
            title: "刷新视频目标",
            onClick: _cache[1] || (_cache[1] = ($event) => __props.actions.loadTargets(__props.detail.selectedMedia, __props.detail.selectedSeason))
          }, null, 8, ["loading"])
        ]),
        createElementVNode("section", _hoisted_3$3, [
          createElementVNode("div", _hoisted_4$2, [
            __props.detail.posterImageSrc(__props.detail.selectedMedia) ? (openBlock(), createElementBlock("img", {
              key: 0,
              src: __props.detail.posterImageSrc(__props.detail.selectedMedia),
              alt: __props.detail.mediaLabel(__props.detail.selectedMedia),
              onError: _cache[2] || (_cache[2] = ($event) => __props.actions.markPosterFailed(__props.detail.selectedMedia))
            }, null, 40, _hoisted_5$1)) : (openBlock(), createElementBlock("span", _hoisted_6$1, toDisplayString(__props.detail.formatMediaType(__props.detail.selectedMedia.media_type)), 1))
          ]),
          createElementVNode("div", null, [
            createElementVNode("div", _hoisted_7$1, toDisplayString(__props.detail.formatMediaType(__props.detail.selectedMedia.media_type)), 1),
            createElementVNode("h1", null, toDisplayString(__props.detail.mediaLabel(__props.detail.selectedMedia)), 1),
            createElementVNode("p", null, toDisplayString(__props.detail.selectedTargets.length ? `已选择 ${__props.detail.selectedTargets.length} / ${__props.detail.visibleTargets.length}` : `${__props.detail.visibleTargets.length} 个视频目标`), 1)
          ])
        ]),
        __props.detail.seasonCards.length ? (openBlock(), createElementBlock("div", _hoisted_8$1, [
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.detail.seasonCards, (season) => {
            return openBlock(), createElementBlock("button", {
              key: season.value,
              type: "button",
              class: normalizeClass({ active: __props.detail.selectedSeason === season.value }),
              onClick: ($event) => __props.actions.changeSeason(season.value)
            }, [
              createElementVNode("span", null, toDisplayString(season.title), 1),
              createElementVNode("strong", null, toDisplayString(season.count), 1)
            ], 10, _hoisted_9$1);
          }), 128))
        ])) : createCommentVNode("", true),
        createElementVNode("section", _hoisted_10$1, [
          createVNode(_component_VBtn, {
            variant: "tonal",
            disabled: !__props.detail.visibleTargets.length,
            onClick: _cache[3] || (_cache[3] = ($event) => __props.actions.toggleSelectAll())
          }, {
            default: withCtx(() => [
              createTextVNode(toDisplayString(__props.detail.allVisibleSelected ? "取消全选" : "全选"), 1)
            ]),
            _: 1
          }, 8, ["disabled"]),
          createVNode(_component_VBtn, {
            color: "primary",
            disabled: !__props.detail.batchUploadTargets.length,
            loading: __props.detail.onlineSearching,
            icon: "svg:M21.86 12.5C21.1 11.63 20.15 11.13 19 11C19 9.05 18.32 7.4 16.96 6.04C15.6 4.68 13.95 4 12 4C10.42 4 9 4.47 7.75 5.43S5.67 7.62 5.25 9.15C4 9.43 2.96 10.08 2.17 11.1S1 13.28 1 14.58C1 16.09 1.54 17.38 2.61 18.43C3.69 19.5 5 20 6.5 20H18.5C19.75 20 20.81 19.56 21.69 18.69C22.56 17.81 23 16.75 23 15.5C23 14.35 22.62 13.35 21.86 12.5M20.27 17.27C19.79 17.76 19.2 18 18.5 18H6.5C5.53 18 4.71 17.66 4.03 17C3.34 16.29 3 15.47 3 14.5S3.34 12.71 4.03 12.03C4.71 11.34 5.53 11 6.5 11H7C7 9.62 7.5 8.44 8.46 7.46C9.44 6.5 10.62 6 12 6S14.56 6.5 15.54 7.46C16.5 8.44 17 9.62 17 11V13H18.5C19.2 13 19.79 13.24 20.27 13.73S21 14.8 21 15.5 20.76 16.79 20.27 17.27M16 12C16 9.79 14.21 8 12 8S8 9.79 8 12 9.79 16 12 16C12.74 16 13.43 15.79 14 15.43L16.57 18L18 16.57L15.43 14C15.79 13.43 16 12.74 16 12M12 14C10.9 14 10 13.11 10 12S10.9 10 12 10 14 10.9 14 12 13.11 14 12 14Z",
            title: "批量搜索在线字幕",
            "aria-label": "批量搜索在线字幕",
            onClick: _cache[4] || (_cache[4] = ($event) => __props.actions.openBatchOnlineSearch())
          }, null, 8, ["disabled", "loading"]),
          createVNode(_component_VBtn, {
            color: "primary",
            variant: "tonal",
            icon: "svg:M14,2L20,8V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2H14M18,20V9H13V4H6V20H18M12,12L16,16H13.5V19H10.5V16H8L12,12Z",
            title: "批量上传字幕",
            "aria-label": "批量上传字幕",
            disabled: !__props.detail.unlockedVisibleTargets.length,
            onClick: _cache[5] || (_cache[5] = ($event) => __props.actions.openBatchUpload())
          }, null, 8, ["disabled"]),
          createVNode(_component_VBtn, {
            icon: "svg:M16,12A2,2 0 0,1 18,10A2,2 0 0,1 20,12A2,2 0 0,1 18,14A2,2 0 0,1 16,12M10,12A2,2 0 0,1 12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12M4,12A2,2 0 0,1 6,10A2,2 0 0,1 8,12A2,2 0 0,1 6,14A2,2 0 0,1 4,12Z",
            variant: "tonal",
            title: "更多批量操作",
            "aria-label": "更多批量操作",
            onClick: _cache[6] || (_cache[6] = ($event) => bulkActionsOpen.value = true)
          })
        ]),
        createElementVNode("section", _hoisted_11$1, [
          createElementVNode("div", _hoisted_12$1, [
            _cache[15] || (_cache[15] = createElementVNode("h2", null, "视频目标", -1)),
            createElementVNode("span", null, toDisplayString(__props.detail.visibleTargets.length), 1)
          ]),
          __props.detail.resolving && !__props.detail.visibleTargets.length ? (openBlock(), createElementBlock("div", _hoisted_13$1, [
            createVNode(_component_VProgressCircular, {
              indeterminate: "",
              size: "22",
              width: "2"
            }),
            _cache[16] || (_cache[16] = createTextVNode(" 正在读取本地视频目标 ", -1))
          ])) : !__props.detail.visibleTargets.length ? (openBlock(), createElementBlock("div", _hoisted_14$1, " 当前资源没有本地可写入的视频文件。 ")) : (openBlock(true), createElementBlock(Fragment, { key: 2 }, renderList(__props.detail.visibleTargets, (target) => {
            return openBlock(), createBlock(MobileTargetCard, {
              key: target.id,
              target,
              detail: __props.detail,
              actions: __props.actions
            }, null, 8, ["target", "detail", "actions"]);
          }), 128))
        ]),
        __props.detail.lastWritten.length ? (openBlock(), createElementBlock("section", _hoisted_15$1, [
          _cache[17] || (_cache[17] = createElementVNode("div", { class: "mobile-target-list-head" }, [
            createElementVNode("h2", null, "写入结果")
          ], -1)),
          (openBlock(true), createElementBlock(Fragment, null, renderList(__props.detail.lastWritten, (item) => {
            return openBlock(), createElementBlock("div", {
              key: item.output_path,
              class: "mobile-written-row"
            }, [
              createElementVNode("strong", null, [
                createVNode(FileLabel, {
                  text: item.output_name
                }, null, 8, ["text"])
              ]),
              item.target_label ? (openBlock(), createElementBlock("span", _hoisted_16$1, [
                createVNode(FileLabel, {
                  text: item.target_label
                }, null, 8, ["text"])
              ])) : createCommentVNode("", true),
              createElementVNode("small", null, toDisplayString(__props.detail.timelineResultText(item)), 1)
            ]);
          }), 128))
        ])) : createCommentVNode("", true),
        createVNode(_component_VDialog, {
          modelValue: bulkActionsOpen.value,
          "onUpdate:modelValue": _cache[13] || (_cache[13] = ($event) => bulkActionsOpen.value = $event),
          class: "smu-bottom-dialog",
          "max-width": "580",
          transition: "dialog-bottom-transition"
        }, {
          default: withCtx(() => [
            createVNode(_component_VCard, {
              class: "mobile-bulk-sheet",
              rounded: "t-xl"
            }, {
              default: withCtx(() => [
                createVNode(_component_VCardTitle, { class: "smu-sheet-title" }, {
                  default: withCtx(() => [
                    _cache[18] || (_cache[18] = createElementVNode("span", null, "更多批量操作", -1)),
                    createVNode(_component_VSpacer),
                    createVNode(_component_VBtn, {
                      icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                      variant: "text",
                      "aria-label": "关闭更多批量操作",
                      onClick: _cache[7] || (_cache[7] = ($event) => bulkActionsOpen.value = false)
                    })
                  ]),
                  _: 1
                }),
                createVNode(_component_VCardText, { class: "mobile-bulk-actions" }, {
                  default: withCtx(() => [
                    __props.detail.aiEnabled ? (openBlock(), createBlock(_component_VBtn, {
                      key: 0,
                      block: "",
                      color: "warning",
                      variant: "tonal",
                      disabled: !__props.detail.aiCapableBatchTargets.length || !__props.detail.aiAvailable,
                      loading: __props.detail.aiSubmitting,
                      onClick: _cache[8] || (_cache[8] = ($event) => {
                        __props.actions.openBatchAiGenerate();
                        bulkActionsOpen.value = false;
                      })
                    }, {
                      default: withCtx(() => [
                        createTextVNode(toDisplayString(__props.detail.aiBatchLabel), 1)
                      ]),
                      _: 1
                    }, 8, ["disabled", "loading"])) : createCommentVNode("", true),
                    __props.detail.aiEnabled && __props.detail.aiBatchCancelTargets.length ? (openBlock(), createBlock(_component_VBtn, {
                      key: 1,
                      block: "",
                      color: "error",
                      variant: "tonal",
                      loading: __props.detail.aiCancelling,
                      onClick: _cache[9] || (_cache[9] = ($event) => {
                        __props.actions.cancelBatchAiGenerate();
                        bulkActionsOpen.value = false;
                      })
                    }, {
                      default: withCtx(() => [..._cache[19] || (_cache[19] = [
                        createTextVNode(" 取消 AI 任务 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["loading"])) : createCommentVNode("", true),
                    createVNode(_component_VBtn, {
                      block: "",
                      color: "error",
                      variant: "tonal",
                      disabled: !__props.detail.selectedTargetIds.length,
                      loading: __props.detail.clearing,
                      onClick: _cache[10] || (_cache[10] = ($event) => {
                        __props.actions.clearSelectedSubtitles();
                        bulkActionsOpen.value = false;
                      })
                    }, {
                      default: withCtx(() => [..._cache[20] || (_cache[20] = [
                        createTextVNode(" 清空选中外挂字幕 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading"]),
                    createVNode(_component_VBtn, {
                      block: "",
                      color: "warning",
                      variant: "tonal",
                      disabled: !__props.detail.selectedTimelineTargets.length || __props.detail.timelineFixing || !__props.detail.timelineAvailable,
                      loading: __props.detail.timelineFixing,
                      onClick: _cache[11] || (_cache[11] = ($event) => {
                        __props.actions.fixSelectedDetailTimeline();
                        bulkActionsOpen.value = false;
                      })
                    }, {
                      default: withCtx(() => [..._cache[21] || (_cache[21] = [
                        createTextVNode(" 批量调轴 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading"]),
                    createVNode(_component_VBtn, {
                      block: "",
                      color: "secondary",
                      variant: "tonal",
                      disabled: !__props.detail.selectedRestorableTargets.length || __props.detail.clearing,
                      loading: __props.detail.clearing,
                      onClick: _cache[12] || (_cache[12] = ($event) => {
                        __props.actions.restoreSelectedBackups();
                        bulkActionsOpen.value = false;
                      })
                    }, {
                      default: withCtx(() => [..._cache[22] || (_cache[22] = [
                        createTextVNode(" 恢复调轴前备份 ", -1)
                      ])]),
                      _: 1
                    }, 8, ["disabled", "loading"])
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"])
      ]);
    };
  }
};
const MobileSubtitleDetail = /* @__PURE__ */ _export_sfc(_sfc_main$3, [["__scopeId", "data-v-4ac654bf"]]);
const _hoisted_1$2 = {
  class: "mobile-home",
  "aria-label": "海拉鲁字幕大师首页"
};
const _hoisted_2$2 = {
  class: "mobile-overview",
  "aria-label": "运行概览"
};
const _hoisted_3$2 = { class: "mobile-overview-head" };
const _hoisted_4$1 = { class: "mobile-overview-stats" };
const _hoisted_5 = { key: 0 };
const _hoisted_6 = { key: 1 };
const _hoisted_7 = { key: 2 };
const _hoisted_8 = {
  class: "mobile-capabilities",
  "aria-label": "功能状态"
};
const _hoisted_9 = { class: "mobile-quick-actions" };
const _hoisted_10 = { class: "mobile-action-icon" };
const _hoisted_11 = { class: "mobile-action-icon" };
const _hoisted_12 = {
  class: "mobile-media-section",
  "aria-label": "搜索资源"
};
const _hoisted_13 = { class: "mobile-section-heading" };
const _hoisted_14 = { key: 0 };
const _hoisted_15 = {
  key: 0,
  class: "mobile-loading-state"
};
const _hoisted_16 = {
  key: 1,
  class: "mobile-empty-state"
};
const _hoisted_17 = {
  key: 2,
  class: "mobile-media-list"
};
const _hoisted_18 = ["onClick"];
const _hoisted_19 = { class: "mobile-poster" };
const _hoisted_20 = ["src", "alt", "loading", "fetchpriority", "onError"];
const _hoisted_21 = { key: 1 };
const _hoisted_22 = { class: "mobile-media-copy" };
const _sfc_main$2 = {
  __name: "MobileSubtitleHome",
  props: {
    home: { type: Object, required: true },
    actions: { type: Object, required: true }
  },
  setup(__props) {
    const props = __props;
    const filterOpen = ref(false);
    const mediaTypeItems = [
      { title: "全部资源", value: "all" },
      { title: "电影", value: "movie" },
      { title: "剧集", value: "tv" }
    ];
    const mediaTypeTitle = computed(() => {
      var _a;
      return ((_a = mediaTypeItems.find((item) => item.value === props.home.mediaType)) == null ? void 0 : _a.title) || "全部资源";
    });
    const status = computed(() => props.home.status || {});
    const index = computed(() => status.value.index || {});
    const archive = computed(() => status.value.archive_support || {});
    const timeline = computed(() => status.value.timeline_fixer || {});
    const ai = computed(() => status.value.ai_subtitle || {});
    function chooseMediaType(value) {
      props.actions.setMediaType(value);
      filterOpen.value = false;
      props.actions.submitSearch();
    }
    return (_ctx, _cache) => {
      const _component_VIcon = resolveComponent("VIcon");
      const _component_VProgressCircular = resolveComponent("VProgressCircular");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VTextField = resolveComponent("VTextField");
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VCardTitle = resolveComponent("VCardTitle");
      const _component_VCardText = resolveComponent("VCardText");
      const _component_VCard = resolveComponent("VCard");
      const _component_VDialog = resolveComponent("VDialog");
      return openBlock(), createElementBlock("section", _hoisted_1$2, [
        createElementVNode("section", _hoisted_2$2, [
          createElementVNode("div", _hoisted_3$2, [
            createElementVNode("div", null, [
              _cache[9] || (_cache[9] = createElementVNode("div", { class: "mobile-overview-label" }, "插件状态", -1)),
              createElementVNode("strong", null, toDisplayString(status.value.enabled ? "运行中" : "未启用"), 1)
            ]),
            createElementVNode("span", {
              class: normalizeClass(["mobile-status-dot", { active: status.value.enabled }])
            }, null, 2)
          ]),
          createElementVNode("div", _hoisted_4$1, [
            createElementVNode("span", null, [
              createElementVNode("strong", null, toDisplayString(index.value.media_count || 0), 1),
              _cache[10] || (_cache[10] = createTextVNode(" 媒体", -1))
            ]),
            createElementVNode("span", null, [
              createElementVNode("strong", null, toDisplayString(index.value.entry_count || 0), 1),
              _cache[11] || (_cache[11] = createTextVNode(" 视频", -1))
            ]),
            index.value.refreshing ? (openBlock(), createElementBlock("span", _hoisted_5, "索引刷新中")) : index.value.updated_at ? (openBlock(), createElementBlock("span", _hoisted_6, "更新于 " + toDisplayString(index.value.updated_at.replace("T", " ")), 1)) : !index.value.ready ? (openBlock(), createElementBlock("span", _hoisted_7, "媒体库清单尚未缓存")) : createCommentVNode("", true)
          ]),
          createElementVNode("div", _hoisted_8, [
            createElementVNode("span", {
              class: normalizeClass({ ready: archive.value.rar })
            }, [
              createVNode(_component_VIcon, {
                icon: archive.value.rar ? "svg:M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z" : "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"
              }, null, 8, ["icon"]),
              _cache[12] || (_cache[12] = createTextVNode("RAR", -1))
            ], 2),
            createElementVNode("span", {
              class: normalizeClass({ ready: timeline.value.available })
            }, [
              createVNode(_component_VIcon, {
                icon: timeline.value.available ? "svg:M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z" : "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"
              }, null, 8, ["icon"]),
              _cache[13] || (_cache[13] = createTextVNode("调轴", -1))
            ], 2),
            createElementVNode("span", {
              class: normalizeClass({ ready: ai.value.available })
            }, [
              createVNode(_component_VIcon, {
                icon: ai.value.available ? "svg:M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z" : "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"
              }, null, 8, ["icon"]),
              _cache[14] || (_cache[14] = createTextVNode("AI", -1))
            ], 2)
          ])
        ]),
        createElementVNode("div", _hoisted_9, [
          createElementVNode("button", {
            type: "button",
            onClick: _cache[0] || (_cache[0] = ($event) => __props.actions.setRootTab("history"))
          }, [
            createElementVNode("span", _hoisted_10, [
              createVNode(_component_VIcon, { icon: "svg:M13.5,8H12V13L16.28,15.54L17,14.33L13.5,12.25V8M13,3A9,9 0 0,0 4,12H1L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3" })
            ]),
            _cache[15] || (_cache[15] = createElementVNode("span", null, "匹配历史", -1)),
            createVNode(_component_VIcon, { icon: "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" })
          ]),
          createElementVNode("button", {
            type: "button",
            onClick: _cache[1] || (_cache[1] = ($event) => __props.actions.openAutoQueue())
          }, [
            createElementVNode("span", _hoisted_11, [
              createVNode(_component_VIcon, { icon: "svg:M18 5H6V7H18M6 9H18V11H6M2 12H4V17H20V12H22V17A2 2 0 0 1 20 19H4A2 2 0 0 1 2 17M18 13H6V15H18Z" })
            ]),
            _cache[16] || (_cache[16] = createElementVNode("span", null, "自动入库队列", -1)),
            createVNode(_component_VIcon, { icon: "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" })
          ])
        ]),
        createElementVNode("section", _hoisted_12, [
          createElementVNode("header", _hoisted_13, [
            createElementVNode("div", null, [
              _cache[17] || (_cache[17] = createElementVNode("h2", null, "搜索资源", -1)),
              createElementVNode("p", null, toDisplayString(__props.home.searchKeyword ? `“${__props.home.searchKeyword}” · ${mediaTypeTitle.value}` : `本地媒体库 · ${mediaTypeTitle.value}`), 1)
            ]),
            __props.home.medias.length ? (openBlock(), createElementBlock("span", _hoisted_14, toDisplayString(__props.home.medias.length) + "/" + toDisplayString(__props.home.mediaTotal || __props.home.medias.length), 1)) : createCommentVNode("", true)
          ]),
          __props.home.searching && !__props.home.medias.length ? (openBlock(), createElementBlock("div", _hoisted_15, [
            createVNode(_component_VProgressCircular, {
              indeterminate: "",
              size: "22",
              width: "2"
            }),
            _cache[18] || (_cache[18] = createTextVNode(" 正在搜索本地资源 ", -1))
          ])) : !__props.home.medias.length ? (openBlock(), createElementBlock("div", _hoisted_16, " 暂无资源，刷新索引或输入片名后重试。 ")) : (openBlock(), createElementBlock("div", _hoisted_17, [
            (openBlock(true), createElementBlock(Fragment, null, renderList(__props.home.medias, (media, index2) => {
              return openBlock(), createElementBlock("button", {
                key: media.id,
                type: "button",
                class: "mobile-media-row",
                onClick: ($event) => __props.actions.selectMedia(media)
              }, [
                createElementVNode("div", _hoisted_19, [
                  __props.home.posterImageSrc(media) ? (openBlock(), createElementBlock("img", {
                    key: 0,
                    src: __props.home.posterImageSrc(media),
                    alt: __props.home.mediaLabel(media),
                    loading: __props.home.posterLoading(index2),
                    fetchpriority: __props.home.posterFetchPriority(index2),
                    decoding: "async",
                    onError: ($event) => __props.actions.markPosterFailed(media)
                  }, null, 40, _hoisted_20)) : (openBlock(), createElementBlock("span", _hoisted_21, toDisplayString(__props.home.formatMediaType(media.media_type)), 1)),
                  createElementVNode("em", null, toDisplayString(__props.home.formatMediaType(media.media_type)), 1)
                ]),
                createElementVNode("span", _hoisted_22, [
                  createElementVNode("strong", null, toDisplayString(__props.home.mediaLabel(media)), 1),
                  createElementVNode("small", null, toDisplayString(media.year || "未知年份"), 1),
                  createElementVNode("i", null, toDisplayString(__props.home.mediaStat(media)), 1)
                ]),
                createVNode(_component_VIcon, { icon: "svg:M8.59,16.58L13.17,12L8.59,7.41L10,6L16,12L10,18L8.59,16.58Z" })
              ], 8, _hoisted_18);
            }), 128))
          ])),
          __props.home.mediaHasMore ? (openBlock(), createBlock(_component_VBtn, {
            key: 3,
            class: "mobile-load-more",
            block: "",
            variant: "tonal",
            loading: __props.home.searching,
            onClick: _cache[2] || (_cache[2] = ($event) => __props.actions.loadMoreMedia())
          }, {
            default: withCtx(() => [..._cache[19] || (_cache[19] = [
              createTextVNode(" 加载更多资源 ", -1)
            ])]),
            _: 1
          }, 8, ["loading"])) : createCommentVNode("", true)
        ]),
        createElementVNode("form", {
          class: "mobile-search-dock",
          onSubmit: _cache[6] || (_cache[6] = withModifiers(($event) => __props.actions.submitSearch(), ["prevent"]))
        }, [
          createVNode(_component_VBtn, {
            icon: "svg:M6,13H18V11H6M3,6V8H21V6M10,18H14V16H10V18Z",
            variant: "text",
            title: `筛选：${mediaTypeTitle.value}`,
            onClick: _cache[3] || (_cache[3] = ($event) => filterOpen.value = true)
          }, null, 8, ["title"]),
          createVNode(_component_VTextField, {
            "model-value": __props.home.searchKeyword,
            density: "compact",
            variant: "plain",
            "hide-details": "",
            clearable: "",
            "aria-label": "搜索片名、剧名或文件名",
            placeholder: "片名或文件名",
            "onUpdate:modelValue": _cache[4] || (_cache[4] = ($event) => __props.actions.setSearchKeyword($event))
          }, null, 8, ["model-value"]),
          createVNode(_component_VBtn, {
            icon: "svg:M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
            variant: "text",
            loading: __props.home.refreshing,
            title: "刷新媒体库索引",
            onClick: _cache[5] || (_cache[5] = ($event) => __props.actions.refreshIndex())
          }, null, 8, ["loading"]),
          createVNode(_component_VBtn, {
            color: "primary",
            icon: "svg:M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z",
            loading: __props.home.searching,
            title: "搜索",
            type: "submit"
          }, null, 8, ["loading"])
        ], 32),
        createVNode(_component_VDialog, {
          modelValue: filterOpen.value,
          "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => filterOpen.value = $event),
          class: "smu-bottom-dialog",
          "max-width": "580",
          transition: "dialog-bottom-transition"
        }, {
          default: withCtx(() => [
            createVNode(_component_VCard, {
              class: "mobile-filter-sheet",
              rounded: "t-xl"
            }, {
              default: withCtx(() => [
                createVNode(_component_VCardTitle, { class: "smu-sheet-title" }, {
                  default: withCtx(() => [
                    _cache[20] || (_cache[20] = createElementVNode("span", null, "资源筛选", -1)),
                    createVNode(_component_VSpacer),
                    createVNode(_component_VBtn, {
                      icon: "svg:M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
                      variant: "text",
                      "aria-label": "关闭资源筛选",
                      onClick: _cache[7] || (_cache[7] = ($event) => filterOpen.value = false)
                    })
                  ]),
                  _: 1
                }),
                createVNode(_component_VCardText, { class: "mobile-filter-options" }, {
                  default: withCtx(() => [
                    (openBlock(), createElementBlock(Fragment, null, renderList(mediaTypeItems, (item) => {
                      return createVNode(_component_VBtn, {
                        key: item.value,
                        color: __props.home.mediaType === item.value ? "primary" : void 0,
                        variant: __props.home.mediaType === item.value ? "flat" : "tonal",
                        block: "",
                        onClick: ($event) => chooseMediaType(item.value)
                      }, {
                        default: withCtx(() => [
                          createTextVNode(toDisplayString(item.title), 1)
                        ]),
                        _: 2
                      }, 1032, ["color", "variant", "onClick"]);
                    }), 64))
                  ]),
                  _: 1
                })
              ]),
              _: 1
            })
          ]),
          _: 1
        }, 8, ["modelValue"])
      ]);
    };
  }
};
const MobileSubtitleHome = /* @__PURE__ */ _export_sfc(_sfc_main$2, [["__scopeId", "data-v-d0149c25"]]);
const _hoisted_1$1 = { class: "smu-mobile-page" };
const _hoisted_2$1 = {
  key: 1,
  class: "smu-mobile-history"
};
const _hoisted_3$1 = { class: "smu-mobile-history-header" };
const _sfc_main$1 = {
  __name: "MobileSubtitlePage",
  props: {
    view: { type: Object, required: true },
    actions: { type: Object, required: true }
  },
  setup(__props) {
    return (_ctx, _cache) => {
      const _component_VBtn = resolveComponent("VBtn");
      return openBlock(), createElementBlock("main", _hoisted_1$1, [
        __props.view.detail.selectedMedia ? (openBlock(), createBlock(MobileSubtitleDetail, {
          key: 0,
          detail: __props.view.detail,
          actions: __props.actions.detail
        }, null, 8, ["detail", "actions"])) : (openBlock(), createElementBlock(Fragment, { key: 1 }, [
          __props.view.home.rootTab === "match" ? (openBlock(), createBlock(MobileSubtitleHome, {
            key: 0,
            home: __props.view.home,
            actions: __props.actions.home
          }, null, 8, ["home", "actions"])) : (openBlock(), createElementBlock("section", _hoisted_2$1, [
            createElementVNode("header", _hoisted_3$1, [
              createVNode(_component_VBtn, {
                icon: "svg:M20,11V13H8L13.5,18.5L12.08,19.92L4.16,12L12.08,4.08L13.5,5.5L8,11H20Z",
                variant: "text",
                title: "返回海拉鲁字幕大师",
                onClick: _cache[0] || (_cache[0] = ($event) => __props.actions.home.setRootTab("match"))
              }),
              _cache[3] || (_cache[3] = createElementVNode("h2", null, "匹配历史", -1)),
              createVNode(_component_VBtn, {
                icon: "svg:M18 5H6V7H18M6 9H18V11H6M2 12H4V17H20V12H22V17A2 2 0 0 1 20 19H4A2 2 0 0 1 2 17M18 13H6V15H18Z",
                variant: "text",
                title: "自动入库队列",
                onClick: _cache[1] || (_cache[1] = ($event) => __props.actions.home.openAutoQueue())
              })
            ]),
            createVNode(MatchHistoryPanel, mergeProps({ mobile: "" }, __props.view.history.panelProps, {
              onLoadMoreMatchHistory: _cache[2] || (_cache[2] = ($event) => __props.actions.history.loadMoreMatchHistory())
            }), null, 16)
          ]))
        ], 64))
      ]);
    };
  }
};
const _hoisted_1 = {
  key: 4,
  class: "subtitle-upload-page"
};
const _hoisted_2 = {
  key: 0,
  class: "root-tabs"
};
const _hoisted_3 = {
  key: 1,
  class: "media-stage"
};
const _hoisted_4 = {
  key: 2,
  class: "episode-stage"
};
const _sfc_main = {
  __name: "AppPage",
  props: {
    api: {
      type: Object,
      default: () => ({})
    },
    pluginId: {
      type: String,
      default: "SubtitleManualUpload"
    },
    navKey: {
      type: String,
      default: "main"
    },
    hideTitle: {
      type: Boolean,
      default: false
    }
  },
  setup(__props, { expose: __expose }) {
    const props = __props;
    const isMobileViewport = useMobileViewport();
    const pluginBase = computed(() => `plugin/${props.pluginId || "SubtitleManualUpload"}`);
    const pluginApi = computed(() => createSubtitleManualUploadApi(props.api, pluginBase));
    const clearing = ref(false);
    const toast = inject("moviepilot:toast", null);
    const message = ref("");
    const notice = computed(() => typeof message.value === "string" ? { type: "success", text: message.value } : message.value);
    watch(notice, ({ type, text }) => {
      if (!text || !(toast == null ? void 0 : toast[type])) return;
      toast[type](text);
      message.value = "";
    }, { flush: "sync" });
    const error = ref("");
    const settingsOpen = ref(false);
    function handleSettingsSaved() {
      settingsOpen.value = false;
      message.value = "字幕配置已保存";
      loadStatus();
    }
    const {
      resolving,
      selectedMedia,
      seasons,
      selectedSeason,
      selectedTargetIds,
      lockedTargetIds,
      visibleTargets,
      selectedTargets,
      targetById,
      unlockedVisibleTargets,
      allVisibleSelected,
      isLocked,
      lockedTargetPayload,
      isTargetActionDisabled,
      detailExpanded,
      toggleDetailExpanded,
      clearTargetState,
      loadTargets,
      selectMedia,
      changeSeason,
      resetSelection,
      toggleSelectAll,
      toggleTarget,
      toggleLock
    } = useTargets({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      clearRelatedState() {
        clearUploadPreviewState();
        resetAiTasks();
        resetTimelineTasks();
      },
      beforeLoadTargets() {
        preview.value = null;
      },
      async afterTargetsLoaded(nextTargets) {
        aiTaskScopeTargets.value = nextTargets;
        await loadAiTasks({ silent: true });
        await loadTimelineTasks({ silent: true });
      },
      runSearch: () => runSearch()
    });
    const {
      searching,
      searchKeyword,
      mediaType,
      medias,
      mediaTotal,
      mediaHasMore,
      posterImageSrc,
      markPosterFailed,
      posterLoading,
      posterFetchPriority,
      runSearch,
      loadMoreMedia
    } = useMediaSearch({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      selectedMedia,
      clearTargetState
    });
    const {
      autoTransferQueue,
      autoQueueDialog,
      autoQueueMutating,
      autoQueueActionTaskId,
      autoQueueTasks,
      autoQueueSummaryText,
      applyAutoTransferSummary,
      stopAutoQueuePolling,
      loadAutoTransferQueue,
      retryAutoTransferTask,
      clearAutoTransferHistory
    } = useAutoTransferQueue({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message
    });
    const {
      rootTab,
      matchHistoryLoading,
      matchHistoryRefreshing,
      matchHistoryItems,
      matchHistoryTotal,
      matchHistoryHasMore,
      historyExpanded,
      toggleHistoryExpanded,
      historySeasonKey,
      historySeasonExpanded,
      toggleHistorySeasonExpanded,
      historyTargetExpanded,
      toggleHistoryTargetExpanded,
      historyDeletableTargets,
      historySelectedIds,
      historySelectedCount,
      allHistoryTargetsSelected,
      toggleHistoryTarget,
      toggleHistoryItemTargets,
      historySeasonGroups,
      historySeasonSelectedCount,
      allHistorySeasonTargetsSelected,
      historySeasonPartiallySelected,
      toggleHistorySeasonTargets,
      clearHistorySelectedSubtitles,
      historySelectedTimelineTargets,
      fixHistorySelectedTimeline,
      fixHistorySubtitleTimeline,
      stopHistoryTimelinePolling,
      scheduleHistoryTimelinePolling,
      submitRootSearch,
      loadMatchHistory,
      loadMoreMatchHistory,
      setRootTab,
      matchHistorySummary
    } = useMatchHistory({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      clearing,
      searchKeyword,
      mediaType,
      selectedMedia,
      clearTargetState,
      lockedTargetPayload,
      isStreamTarget,
      seasonLabel,
      runSearch,
      fixExistingTimeline: (...args) => fixExistingTimeline(...args)
    });
    const {
      status,
      loading,
      refreshing,
      indexSummary,
      archiveStatus,
      rarAvailable,
      rarPythonAvailable,
      rarDependencyStatus,
      timelineAvailable,
      timelineConfiguredMaxOffset,
      timelineNeedsRiskyConfirm,
      timelineMissing,
      loadStatus,
      refreshIndex,
      stopIndexRefreshPolling
    } = usePluginStatus({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      rootTab,
      selectedMedia,
      selectedSeason,
      applyAiStatus(nextAiStatus) {
        aiTaskData.value = { ...aiTaskData.value, status: nextAiStatus };
      },
      applyAutoTransferSummary,
      loadAutoTransferQueue,
      loadTargets,
      loadMatchHistory,
      runSearch
    });
    const {
      preparing,
      applying,
      dragging,
      uploadDialog,
      uploadTitle,
      files,
      preview,
      fixTimeline,
      batchLanguageSuffix,
      lastWritten,
      uploadTargets,
      batchUploadTargets,
      targetSelectItems,
      canApply,
      hasPreviewItems,
      selectedPreviewTargets,
      allSelectedPreviewTargetsAreStream,
      hasSelectedPreviewStreamTargets,
      timelineEnabledForApply,
      clearUploadPreviewState,
      prepareOnlineUploadState,
      openOnlinePreview,
      openBatchUpload,
      openSingleUpload,
      onPickFiles,
      removeFile,
      handleDrop,
      handleDragOver,
      handleDragLeave,
      updatePreviewTarget,
      updateLanguageSuffix,
      togglePreviewItem,
      applyBatchLanguageSuffix,
      resetUploadPreview,
      applyUpload
    } = useUploadPreview({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      selectedTargets,
      visibleTargets,
      selectedMedia,
      selectedSeason,
      isLocked,
      lockedTargetPayload,
      loadTargets,
      timelineAvailable,
      timelineNeedsRiskyConfirm,
      confirmRiskyTimelineOffset,
      isStreamTarget,
      compactTargetName,
      seasonLabel,
      buildOutputName
    });
    const selectedSubtitleTargets = computed(() => selectedTargets.value.filter((target) => !isLocked(target.id) && (target.subtitles || []).length));
    const {
      timelineFixing,
      selectedTimelineTargets,
      applyTimelineTaskData,
      resetTimelineTasks,
      stopTimelinePolling,
      loadTimelineTasks,
      timelineTaskForTarget,
      timelineTaskText,
      fixExistingTimeline,
      fixSelectedDetailTimeline
    } = useTimelineTasks({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      visibleTargets,
      selectedSubtitleTargets,
      lockedTargetPayload,
      timelineAvailable,
      timelineNeedsRiskyConfirm,
      timelineMissing,
      confirmRiskyTimelineOffset,
      isStreamTarget,
      timelineResultText,
      loadMatchHistory,
      scheduleHistoryTimelinePolling
    });
    const {
      aiSubmitting,
      aiCancelling,
      aiTasksLoading,
      aiTaskDialog,
      aiTaskDialogTarget,
      aiTaskScopeTargets,
      aiRestartSourcePolicy,
      aiRestartSubtitlePath,
      aiSelectedTaskIds,
      aiStatusStripRef,
      aiTaskData,
      aiStatus,
      aiEnabled,
      aiAvailable,
      aiHasActiveTasks,
      aiBatchCancelTargets,
      aiCapableBatchTargets,
      aiBatchLabel,
      aiSummaryText,
      aiDialogTasks,
      aiDialogHasScopeTargets,
      aiDialogHasExistingTasks,
      aiDialogHasActiveTasks,
      aiDialogSelectedAllowedTasks,
      aiDialogActionText,
      aiDialogSourceLabel,
      aiRestartSubtitleOptions,
      applyAiTaskData,
      resetAiTasks,
      stopAiPolling,
      loadAiTasks,
      aiTaskForTarget,
      isAiTaskAllowed,
      aiTaskColor,
      aiTaskIcon,
      aiTaskTitle,
      aiTaskStatusClass,
      aiTaskIconForTask,
      aiStatusText,
      focusAiStatusStrip,
      openAiTaskDialog,
      openBatchAiGenerate,
      cancelBatchAiGenerate,
      cancelDialogAiTasks,
      regenerateDialogAiTasks,
      regenerateSingleAiTask,
      openSingleAiGenerate
    } = useAiTasks({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      status,
      visibleTargets,
      selectedMedia,
      selectedSeason,
      selectedTargets,
      batchUploadTargets,
      targetById,
      isLocked,
      lockedTargetPayload,
      isStreamTarget,
      formatBytes
    });
    const {
      onlineSearching,
      onlineDownloading,
      onlinePreviewDownloading,
      onlineAiDownloading,
      onlineError,
      onlineDialog,
      onlineAiConfirmDialog,
      onlineTitle,
      onlineKeyword,
      onlineTargets,
      onlineSelectedProviders,
      onlineResults,
      onlineLanguageFilter,
      onlineProviderFilter,
      onlineMessages,
      onlineManualLinks,
      selectedOnlineResultIds,
      hasOnlineResults,
      filteredOnlineResults,
      onlineLanguageFilterItems,
      onlineProviderFilterItems,
      selectedOnlineResults,
      canSubmitOnlineAiTranslate,
      onlineMessageType,
      onlineProviderProgressItems,
      onlineAiConfirmText,
      onlineBatchLabel,
      openBatchOnlineSearch,
      openSingleOnlineSearch,
      runOnlineSearch,
      stopOnlineSearch,
      closeOnlineDialog,
      updateOnlineDialog,
      toggleOnlineResult,
      requestOnlineAiTranslate,
      confirmOnlineAiTranslate,
      downloadOnlinePreview,
      stopOnlineDownload
    } = useOnlineSubtitles({
      pluginApi,
      unwrapResponse,
      errorMessage,
      error,
      message,
      selectedMedia,
      selectedTargets,
      selectedSeason,
      batchUploadTargets,
      isLocked,
      lockedTargetPayload,
      compactTargetName,
      aiAvailable,
      timelineNeedsRiskyConfirm,
      confirmRiskyTimelineOffset,
      prepareOnlineUploadState,
      openOnlinePreview,
      closeUploadDialog() {
        preview.value = null;
        uploadDialog.value = false;
      },
      applyAiTaskData,
      setAiTaskScopeTargets(targetsToSet) {
        aiTaskScopeTargets.value = targetsToSet;
      },
      loadAiTasks,
      focusAiStatusStrip,
      applyTimelineTaskData,
      loadTimelineTasks
    });
    const seasonCards = computed(() => {
      var _a;
      if (((_a = selectedMedia.value) == null ? void 0 : _a.media_type) !== "tv") return [];
      const total = seasons.value.reduce((sum, item) => sum + Number(item.local_count || 0), 0);
      return [
        { title: "全部季", subtitle: `${total} 集`, value: "all", count: total },
        ...seasons.value.filter((item) => item.available).map((item) => ({
          title: seasonLabel(item.season),
          subtitle: `${item.local_count || 0} 集`,
          value: item.season,
          count: item.local_count || 0
        }))
      ];
    });
    const matchHistoryRows = computed(() => visibleTargets.value.map((target) => {
      const subtitles = target.subtitles || [];
      const task = aiTaskForTarget(target);
      const timelineTask = timelineTaskForTarget(target);
      const written = (lastWritten.value || []).filter((item) => item.target_label === target.label || subtitles.some((subtitle) => subtitle.path === item.output_path || subtitle.name === item.output_name));
      return {
        target,
        subtitles,
        task,
        timelineTask,
        written,
        hasTimelineRunning: applying.value && selectedPreviewTargets.value.some((item) => item.id === target.id) && timelineEnabledForApply.value
      };
    }));
    const selectedRestorableTargets = computed(() => selectedSubtitleTargets.value.filter((target) => (target.subtitles || []).some((subtitle) => subtitle.backup_available)));
    function detailRowForTarget(target) {
      return matchHistoryRows.value.find((row) => row.target.id === (target == null ? void 0 : target.id)) || {
        target,
        subtitles: (target == null ? void 0 : target.subtitles) || [],
        task: aiTaskForTarget(target),
        timelineTask: timelineTaskForTarget(target),
        written: []
      };
    }
    async function restoreSubtitleBackup(target, subtitle) {
      if (!target || !subtitle) return;
      clearing.value = true;
      error.value = "";
      message.value = "";
      try {
        const response = await pluginApi.value.restoreSubtitleBackup({
          target_id: target.id,
          subtitle_path: subtitle.path,
          subtitle_name: subtitle.name,
          locked_target_ids: lockedTargetPayload()
        });
        message.value = (response == null ? void 0 : response.message) || `已恢复调轴前字幕：${subtitle.name}`;
        await loadTargets(selectedMedia.value, selectedSeason.value);
      } catch (err) {
        error.value = errorMessage(err, "恢复调轴前字幕失败");
      } finally {
        clearing.value = false;
      }
    }
    async function restoreSelectedBackups() {
      const items = [];
      selectedRestorableTargets.value.forEach((target) => {
        (target.subtitles || []).forEach((subtitle) => {
          if (subtitle.backup_available) items.push({ target, subtitle });
        });
      });
      if (!items.length || clearing.value) return;
      const confirmed = window.confirm(`确认恢复选中集数的 ${items.length} 个调轴前备份？`);
      if (!confirmed) return;
      clearing.value = true;
      error.value = "";
      message.value = "";
      try {
        for (const item of items) {
          await pluginApi.value.restoreSubtitleBackup({
            target_id: item.target.id,
            subtitle_path: item.subtitle.path,
            subtitle_name: item.subtitle.name,
            locked_target_ids: lockedTargetPayload()
          });
        }
        message.value = `已恢复 ${items.length} 个调轴前备份`;
        await loadTargets(selectedMedia.value, selectedSeason.value);
      } catch (err) {
        error.value = errorMessage(err, "批量恢复调轴前字幕失败");
      } finally {
        clearing.value = false;
      }
    }
    function confirmRiskyTimelineOffset(actionLabel = "智能调轴") {
      if (!timelineNeedsRiskyConfirm.value) return false;
      return window.confirm(
        `${actionLabel}当前允许最大偏移 ${timelineConfiguredMaxOffset.value}s。

超过 120s 的调轴结果通常意味着错集、错版本或整季包映射错误，不建议超过 120s。

确认后，本次请求才会允许 120-300s 的结果人工写入；自动入库不会放行高风险偏移。`
      );
    }
    function timelineResultForTarget(row) {
      if (row.timelineTask) return timelineTaskText(row.timelineTask);
      if (row.hasTimelineRunning) return "智能调轴处理中";
      const latest = [...row.written || []].reverse().find((item) => item.timeline);
      if (latest) return timelineResultText(latest);
      if (isStreamTarget(row.target)) return "STRM 资源不启用智能调轴";
      return "暂无调轴记录";
    }
    async function deleteSubtitle(target, subtitle) {
      if (!target || !subtitle) return;
      clearing.value = true;
      error.value = "";
      message.value = "";
      try {
        const response = await pluginApi.value.deleteSubtitle({
          target_id: target.id,
          subtitle_path: subtitle.path,
          subtitle_name: subtitle.name,
          locked_target_ids: lockedTargetPayload()
        });
        message.value = (response == null ? void 0 : response.message) || `已删除外挂字幕：${subtitle.name}`;
        if (selectedMedia.value) {
          await loadTargets(selectedMedia.value, selectedSeason.value);
        } else {
          await loadMatchHistory();
        }
      } catch (err) {
        error.value = errorMessage(err, "删除外挂字幕失败");
      } finally {
        clearing.value = false;
      }
    }
    async function clearSelectedSubtitles() {
      const targetIds = selectedSubtitleTargets.value.map((target) => target.id);
      if (!targetIds.length) return;
      clearing.value = true;
      error.value = "";
      try {
        const response = await pluginApi.value.clearSubtitles({
          target_ids: targetIds,
          locked_target_ids: lockedTargetPayload()
        });
        const data = unwrapResponse(response) || {};
        const successMessage = (response == null ? void 0 : response.message) || `已删除 ${data.count || 0} 个外挂字幕`;
        await loadTargets(selectedMedia.value, selectedSeason.value);
        message.value = successMessage;
      } catch (err) {
        error.value = errorMessage(err, "清空外挂字幕失败");
      } finally {
        clearing.value = false;
      }
    }
    const mobileView = reactive({
      home: {
        rootTab,
        status,
        indexSummary,
        searchKeyword,
        mediaType,
        medias,
        mediaTotal,
        mediaHasMore,
        searching,
        refreshing,
        posterImageSrc,
        posterLoading,
        posterFetchPriority,
        mediaLabel,
        mediaStat,
        formatMediaType
      },
      detail: {
        selectedMedia,
        selectedSeason,
        selectedTargets,
        selectedTargetIds,
        visibleTargets,
        seasonCards,
        resolving,
        aiEnabled,
        aiAvailable,
        aiSubmitting,
        aiCancelling,
        aiBatchLabel,
        aiBatchCancelTargets,
        aiCapableBatchTargets,
        onlineSearching,
        onlineBatchLabel,
        batchUploadTargets,
        unlockedVisibleTargets,
        allVisibleSelected,
        clearing,
        selectedTimelineTargets,
        timelineFixing,
        timelineAvailable,
        selectedRestorableTargets,
        lastWritten,
        posterImageSrc,
        mediaLabel,
        formatMediaType,
        compactTargetName,
        formatBytes,
        isLocked,
        isTargetActionDisabled,
        isStreamTarget,
        detailExpanded,
        detailRowForTarget,
        aiTaskForTarget,
        aiStatusText,
        timelineTaskForTarget,
        timelineMetaItems,
        timelineResultForTarget,
        timelineResultText
      },
      history: {
        panelProps: {
          rootTab,
          matchHistoryItems,
          matchHistoryTotal,
          matchHistoryHasMore,
          matchHistoryLoading,
          matchHistoryRefreshing,
          clearing,
          timelineFixing,
          timelineAvailable,
          posterImageSrc,
          mediaLabel,
          posterLoading,
          posterFetchPriority,
          markPosterFailed,
          formatMediaType,
          historyMediaStat,
          historyExpanded,
          toggleHistoryExpanded,
          historySelectedCount,
          historyDeletableTargets,
          toggleHistoryItemTargets,
          allHistoryTargetsSelected,
          clearHistorySelectedSubtitles,
          historySelectedTimelineTargets,
          fixHistorySelectedTimeline,
          historySeasonGroups,
          historySeasonKey,
          allHistorySeasonTargetsSelected,
          historySeasonPartiallySelected,
          toggleHistorySeasonTargets,
          historySeasonExpanded,
          toggleHistorySeasonExpanded,
          historySeasonSelectedCount,
          historySelectedIds,
          toggleHistoryTarget,
          historyTargetExpanded,
          toggleHistoryTargetExpanded,
          compactTargetName,
          isTargetActionDisabled,
          openSingleOnlineSearch,
          timelineTaskText,
          timelineMetaItems,
          formatBytes,
          fixHistorySubtitleTimeline,
          isStreamTarget,
          deleteSubtitle
        }
      }
    });
    const mobileActions = {
      home: {
        setRootTab,
        setSearchKeyword(value) {
          searchKeyword.value = value || "";
        },
        setMediaType(value) {
          mediaType.value = value || "all";
        },
        submitSearch: submitRootSearch,
        refreshIndex,
        selectMedia,
        markPosterFailed,
        loadMoreMedia,
        openAutoQueue() {
          autoQueueDialog.value = true;
        }
      },
      detail: {
        resetSelection,
        markPosterFailed,
        loadTargets,
        changeSeason,
        toggleSelectAll,
        openBatchUpload,
        openBatchAiGenerate,
        cancelBatchAiGenerate,
        openBatchOnlineSearch,
        clearSelectedSubtitles,
        fixSelectedDetailTimeline,
        restoreSelectedBackups,
        toggleTarget,
        toggleDetailExpanded,
        openSingleAiGenerate,
        openSingleOnlineSearch,
        toggleLock,
        openSingleUpload,
        fixHistorySubtitleTimeline,
        restoreSubtitleBackup,
        deleteSubtitle
      },
      history: {
        loadMoreMatchHistory
      }
    };
    onMounted(async () => {
      loadAutoTransferQueue();
      await runSearch();
      await loadStatus();
    });
    onUnmounted(() => {
      stopAiPolling();
      stopTimelinePolling();
      stopHistoryTimelinePolling();
      stopAutoQueuePolling();
      stopIndexRefreshPolling();
    });
    __expose({
      loadStatus,
      refreshIndex,
      runSearch,
      loading,
      searching,
      resolving,
      refreshing,
      preparing,
      applying,
      clearing,
      aiSubmitting,
      aiCancelling,
      aiTasksLoading,
      onlineSearching,
      onlineDownloading
    });
    return (_ctx, _cache) => {
      const _component_VSpacer = resolveComponent("VSpacer");
      const _component_VBtn = resolveComponent("VBtn");
      const _component_VTooltip = resolveComponent("VTooltip");
      const _component_VToolbar = resolveComponent("VToolbar");
      const _component_VAlert = resolveComponent("VAlert");
      return openBlock(), createElementBlock(Fragment, null, [
        !props.hideTitle ? (openBlock(), createBlock(_component_VToolbar, {
          key: 0,
          density: "comfortable",
          color: "transparent"
        }, {
          default: withCtx(() => [
            _cache[23] || (_cache[23] = createElementVNode("div", { class: "text-subtitle-1 ms-3" }, "海拉鲁字幕大师", -1)),
            createVNode(_component_VSpacer),
            createVNode(_component_VTooltip, {
              text: "插件设置",
              location: "bottom"
            }, {
              activator: withCtx(({ props: tooltipProps }) => [
                createVNode(_component_VBtn, mergeProps(tooltipProps, {
                  icon: "svg:M12,8A4,4 0 0,1 16,12A4,4 0 0,1 12,16A4,4 0 0,1 8,12A4,4 0 0,1 12,8M12,10A2,2 0 0,0 10,12A2,2 0 0,0 12,14A2,2 0 0,0 14,12A2,2 0 0,0 12,10M10,22C9.75,22 9.54,21.82 9.5,21.58L9.13,18.93C8.5,18.68 7.96,18.34 7.44,17.94L4.95,18.95C4.73,19.03 4.46,18.95 4.34,18.73L2.34,15.27C2.21,15.05 2.27,14.78 2.46,14.63L4.57,12.97L4.5,12L4.57,11L2.46,9.37C2.27,9.22 2.21,8.95 2.34,8.73L4.34,5.27C4.46,5.05 4.73,4.96 4.95,5.05L7.44,6.05C7.96,5.66 8.5,5.32 9.13,5.07L9.5,2.42C9.54,2.18 9.75,2 10,2H14C14.25,2 14.46,2.18 14.5,2.42L14.87,5.07C15.5,5.32 16.04,5.66 16.56,6.05L19.05,5.05C19.27,4.96 19.54,5.05 19.66,5.27L21.66,8.73C21.79,8.95 21.73,9.22 21.54,9.37L19.43,11L19.5,12L19.43,13L21.54,14.63C21.73,14.78 21.79,15.05 21.66,15.27L19.66,18.73C19.54,18.95 19.27,19.04 19.05,18.95L16.56,17.95C16.04,18.34 15.5,18.68 14.87,18.93L14.5,21.58C14.46,21.82 14.25,22 14,22H10M11.25,4L10.88,6.61C9.68,6.86 8.62,7.5 7.85,8.39L5.44,7.35L4.69,8.65L6.8,10.2C6.4,11.37 6.4,12.64 6.8,13.8L4.68,15.36L5.43,16.66L7.86,15.62C8.63,16.5 9.68,17.14 10.87,17.38L11.24,20H12.76L13.13,17.39C14.32,17.14 15.37,16.5 16.14,15.62L18.57,16.66L19.32,15.36L17.2,13.81C17.6,12.64 17.6,11.37 17.2,10.2L19.31,8.65L18.56,7.35L16.15,8.39C15.38,7.5 14.32,6.86 13.12,6.62L12.75,4H11.25Z",
                  variant: "text",
                  "aria-label": "插件设置",
                  onClick: _cache[0] || (_cache[0] = ($event) => settingsOpen.value = true)
                }), null, 16)
              ]),
              _: 1
            })
          ]),
          _: 1
        })) : createCommentVNode("", true),
        settingsOpen.value ? (openBlock(), createBlock(_sfc_main$8, {
          key: 1,
          api: props.api,
          "plugin-id": props.pluginId,
          onClose: _cache[1] || (_cache[1] = ($event) => settingsOpen.value = false),
          onSaved: handleSettingsSaved
        }, null, 8, ["api", "plugin-id"])) : createCommentVNode("", true),
        !unref(uploadDialog) && (error.value || notice.value.text) ? (openBlock(), createBlock(_component_VAlert, {
          key: 2,
          class: "ma-3 text-break",
          type: error.value ? "error" : notice.value.type,
          variant: "tonal",
          density: "compact",
          closable: "",
          text: error.value || notice.value.text,
          "onClick:close": _cache[2] || (_cache[2] = ($event) => {
            error.value = "";
            message.value = "";
          })
        }, null, 8, ["type", "text"])) : createCommentVNode("", true),
        unref(isMobileViewport) ? (openBlock(), createBlock(_sfc_main$1, {
          key: 3,
          view: mobileView,
          actions: mobileActions
        }, null, 8, ["view"])) : (openBlock(), createElementBlock("div", _hoisted_1, [
          !unref(selectedMedia) ? (openBlock(), createElementBlock("div", _hoisted_2, [
            createElementVNode("button", {
              type: "button",
              class: normalizeClass({ active: unref(rootTab) === "match" }),
              onClick: _cache[3] || (_cache[3] = ($event) => unref(setRootTab)("match"))
            }, " 字幕匹配 ", 2),
            createElementVNode("button", {
              type: "button",
              class: normalizeClass({ active: unref(rootTab) === "history" }),
              onClick: _cache[4] || (_cache[4] = ($event) => unref(setRootTab)("history"))
            }, " 匹配历史 ", 2)
          ])) : createCommentVNode("", true),
          !unref(selectedMedia) ? (openBlock(), createElementBlock("section", _hoisted_3, [
            createVNode(MediaSearchPanel, {
              "search-keyword": unref(searchKeyword),
              "onUpdate:searchKeyword": _cache[5] || (_cache[5] = ($event) => isRef(searchKeyword) ? searchKeyword.value = $event : null),
              "media-type": unref(mediaType),
              "onUpdate:mediaType": _cache[6] || (_cache[6] = ($event) => isRef(mediaType) ? mediaType.value = $event : null),
              "root-tab": unref(rootTab),
              "match-history-summary": unref(matchHistorySummary),
              "index-summary": unref(indexSummary),
              "auto-queue-summary-text": unref(autoQueueSummaryText),
              refreshing: unref(refreshing),
              "match-history-loading": unref(matchHistoryLoading) || unref(matchHistoryRefreshing),
              searching: unref(searching),
              onOpenAutoQueue: _cache[7] || (_cache[7] = ($event) => autoQueueDialog.value = true),
              onRefreshIndex: unref(refreshIndex),
              onSubmit: unref(submitRootSearch)
            }, null, 8, ["search-keyword", "media-type", "root-tab", "match-history-summary", "index-summary", "auto-queue-summary-text", "refreshing", "match-history-loading", "searching", "onRefreshIndex", "onSubmit"]),
            createVNode(MediaGrid, {
              "root-tab": unref(rootTab),
              medias: unref(medias),
              "media-total": unref(mediaTotal),
              "media-has-more": unref(mediaHasMore),
              searching: unref(searching),
              "format-media-type": unref(formatMediaType),
              "media-label": unref(mediaLabel),
              "media-stat": unref(mediaStat),
              "poster-image-src": unref(posterImageSrc),
              "poster-loading": unref(posterLoading),
              "poster-fetch-priority": unref(posterFetchPriority),
              onSelectMedia: unref(selectMedia),
              onMarkPosterFailed: unref(markPosterFailed),
              onLoadMore: unref(loadMoreMedia)
            }, null, 8, ["root-tab", "medias", "media-total", "media-has-more", "searching", "format-media-type", "media-label", "media-stat", "poster-image-src", "poster-loading", "poster-fetch-priority", "onSelectMedia", "onMarkPosterFailed", "onLoadMore"]),
            createVNode(MatchHistoryPanel, {
              "root-tab": unref(rootTab),
              "match-history-items": unref(matchHistoryItems),
              "match-history-total": unref(matchHistoryTotal),
              "match-history-has-more": unref(matchHistoryHasMore),
              "match-history-loading": unref(matchHistoryLoading),
              "match-history-refreshing": unref(matchHistoryRefreshing),
              clearing: clearing.value,
              "timeline-fixing": unref(timelineFixing),
              "timeline-available": unref(timelineAvailable),
              "poster-image-src": unref(posterImageSrc),
              "media-label": unref(mediaLabel),
              "poster-loading": unref(posterLoading),
              "poster-fetch-priority": unref(posterFetchPriority),
              "mark-poster-failed": unref(markPosterFailed),
              "format-media-type": unref(formatMediaType),
              "history-media-stat": unref(historyMediaStat),
              "history-expanded": unref(historyExpanded),
              "toggle-history-expanded": unref(toggleHistoryExpanded),
              "history-selected-count": unref(historySelectedCount),
              "history-deletable-targets": unref(historyDeletableTargets),
              "toggle-history-item-targets": unref(toggleHistoryItemTargets),
              "all-history-targets-selected": unref(allHistoryTargetsSelected),
              "clear-history-selected-subtitles": unref(clearHistorySelectedSubtitles),
              "history-selected-timeline-targets": unref(historySelectedTimelineTargets),
              "fix-history-selected-timeline": unref(fixHistorySelectedTimeline),
              "history-season-groups": unref(historySeasonGroups),
              "history-season-key": unref(historySeasonKey),
              "all-history-season-targets-selected": unref(allHistorySeasonTargetsSelected),
              "history-season-partially-selected": unref(historySeasonPartiallySelected),
              "toggle-history-season-targets": unref(toggleHistorySeasonTargets),
              "history-season-expanded": unref(historySeasonExpanded),
              "toggle-history-season-expanded": unref(toggleHistorySeasonExpanded),
              "history-season-selected-count": unref(historySeasonSelectedCount),
              "history-selected-ids": unref(historySelectedIds),
              "toggle-history-target": unref(toggleHistoryTarget),
              "history-target-expanded": unref(historyTargetExpanded),
              "toggle-history-target-expanded": unref(toggleHistoryTargetExpanded),
              "compact-target-name": unref(compactTargetName),
              "is-target-action-disabled": unref(isTargetActionDisabled),
              "open-single-online-search": unref(openSingleOnlineSearch),
              "timeline-task-text": unref(timelineTaskText),
              "timeline-meta-items": unref(timelineMetaItems),
              "format-bytes": unref(formatBytes),
              "fix-history-subtitle-timeline": unref(fixHistorySubtitleTimeline),
              "is-stream-target": unref(isStreamTarget),
              "delete-subtitle": deleteSubtitle,
              onLoadMoreMatchHistory: unref(loadMoreMatchHistory)
            }, null, 8, ["root-tab", "match-history-items", "match-history-total", "match-history-has-more", "match-history-loading", "match-history-refreshing", "clearing", "timeline-fixing", "timeline-available", "poster-image-src", "media-label", "poster-loading", "poster-fetch-priority", "mark-poster-failed", "format-media-type", "history-media-stat", "history-expanded", "toggle-history-expanded", "history-selected-count", "history-deletable-targets", "toggle-history-item-targets", "all-history-targets-selected", "clear-history-selected-subtitles", "history-selected-timeline-targets", "fix-history-selected-timeline", "history-season-groups", "history-season-key", "all-history-season-targets-selected", "history-season-partially-selected", "toggle-history-season-targets", "history-season-expanded", "toggle-history-season-expanded", "history-season-selected-count", "history-selected-ids", "toggle-history-target", "history-target-expanded", "toggle-history-target-expanded", "compact-target-name", "is-target-action-disabled", "open-single-online-search", "timeline-task-text", "timeline-meta-items", "format-bytes", "fix-history-subtitle-timeline", "is-stream-target", "onLoadMoreMatchHistory"])
          ])) : (openBlock(), createElementBlock("section", _hoisted_4, [
            createVNode(TargetDetailPanel, {
              ref_key: "aiStatusStripRef",
              ref: aiStatusStripRef,
              "selected-media": unref(selectedMedia),
              "selected-season": unref(selectedSeason),
              "selected-targets": unref(selectedTargets),
              "selected-target-ids": unref(selectedTargetIds),
              "locked-target-ids": unref(lockedTargetIds),
              "visible-targets": unref(visibleTargets),
              "season-cards": seasonCards.value,
              resolving: unref(resolving),
              "ai-enabled": unref(aiEnabled),
              "ai-available": unref(aiAvailable),
              "ai-has-active-tasks": unref(aiHasActiveTasks),
              "ai-tasks-loading": unref(aiTasksLoading),
              "ai-summary-text": unref(aiSummaryText),
              "ai-status": unref(aiStatus),
              "all-visible-selected": unref(allVisibleSelected),
              "unlocked-visible-targets": unref(unlockedVisibleTargets),
              "ai-capable-batch-targets": unref(aiCapableBatchTargets),
              "ai-submitting": unref(aiSubmitting),
              "ai-batch-label": unref(aiBatchLabel),
              "ai-batch-cancel-targets": unref(aiBatchCancelTargets),
              "ai-cancelling": unref(aiCancelling),
              "online-searching": unref(onlineSearching),
              "online-batch-label": unref(onlineBatchLabel),
              "batch-upload-targets": unref(batchUploadTargets),
              clearing: clearing.value,
              "selected-timeline-targets": unref(selectedTimelineTargets),
              "timeline-fixing": unref(timelineFixing),
              "timeline-available": unref(timelineAvailable),
              "selected-restorable-targets": selectedRestorableTargets.value,
              "last-written": unref(lastWritten),
              "poster-image-src": unref(posterImageSrc),
              "media-label": unref(mediaLabel),
              "format-media-type": unref(formatMediaType),
              "compact-target-name": unref(compactTargetName),
              "format-bytes": unref(formatBytes),
              "is-locked": unref(isLocked),
              "is-target-action-disabled": unref(isTargetActionDisabled),
              "is-stream-target": unref(isStreamTarget),
              "detail-expanded": unref(detailExpanded),
              "detail-row-for-target": detailRowForTarget,
              "ai-task-for-target": unref(aiTaskForTarget),
              "ai-task-status-class": unref(aiTaskStatusClass),
              "ai-task-icon": unref(aiTaskIcon),
              "ai-task-color": unref(aiTaskColor),
              "ai-task-title": unref(aiTaskTitle),
              "ai-status-text": unref(aiStatusText),
              "timeline-result-for-target": timelineResultForTarget,
              "timeline-meta-items": unref(timelineMetaItems),
              "timeline-task-for-target": unref(timelineTaskForTarget),
              "timeline-result-text": unref(timelineResultText),
              onResetSelection: unref(resetSelection),
              onMarkPosterFailed: unref(markPosterFailed),
              onLoadTargets: unref(loadTargets),
              onChangeSeason: unref(changeSeason),
              onOpenAiTaskDialog: unref(openAiTaskDialog),
              onToggleSelectAll: unref(toggleSelectAll),
              onOpenBatchUpload: unref(openBatchUpload),
              onOpenBatchAiGenerate: unref(openBatchAiGenerate),
              onCancelBatchAiGenerate: unref(cancelBatchAiGenerate),
              onOpenBatchOnlineSearch: unref(openBatchOnlineSearch),
              onClearSelectedSubtitles: clearSelectedSubtitles,
              onFixSelectedDetailTimeline: unref(fixSelectedDetailTimeline),
              onRestoreSelectedBackups: restoreSelectedBackups,
              onToggleTarget: unref(toggleTarget),
              onToggleDetailExpanded: unref(toggleDetailExpanded),
              onOpenSingleAiGenerate: unref(openSingleAiGenerate),
              onOpenSingleOnlineSearch: unref(openSingleOnlineSearch),
              onToggleLock: unref(toggleLock),
              onOpenSingleUpload: unref(openSingleUpload),
              onFixHistorySubtitleTimeline: unref(fixHistorySubtitleTimeline),
              onRestoreSubtitleBackup: restoreSubtitleBackup,
              onDeleteSubtitle: deleteSubtitle
            }, null, 8, ["selected-media", "selected-season", "selected-targets", "selected-target-ids", "locked-target-ids", "visible-targets", "season-cards", "resolving", "ai-enabled", "ai-available", "ai-has-active-tasks", "ai-tasks-loading", "ai-summary-text", "ai-status", "all-visible-selected", "unlocked-visible-targets", "ai-capable-batch-targets", "ai-submitting", "ai-batch-label", "ai-batch-cancel-targets", "ai-cancelling", "online-searching", "online-batch-label", "batch-upload-targets", "clearing", "selected-timeline-targets", "timeline-fixing", "timeline-available", "selected-restorable-targets", "last-written", "poster-image-src", "media-label", "format-media-type", "compact-target-name", "format-bytes", "is-locked", "is-target-action-disabled", "is-stream-target", "detail-expanded", "ai-task-for-target", "ai-task-status-class", "ai-task-icon", "ai-task-color", "ai-task-title", "ai-status-text", "timeline-meta-items", "timeline-task-for-target", "timeline-result-text", "onResetSelection", "onMarkPosterFailed", "onLoadTargets", "onChangeSeason", "onOpenAiTaskDialog", "onToggleSelectAll", "onOpenBatchUpload", "onOpenBatchAiGenerate", "onCancelBatchAiGenerate", "onOpenBatchOnlineSearch", "onFixSelectedDetailTimeline", "onToggleTarget", "onToggleDetailExpanded", "onOpenSingleAiGenerate", "onOpenSingleOnlineSearch", "onToggleLock", "onOpenSingleUpload", "onFixHistorySubtitleTimeline"])
          ]))
        ])),
        createVNode(AutoTransferQueueDialog, {
          modelValue: unref(autoQueueDialog),
          "onUpdate:modelValue": _cache[8] || (_cache[8] = ($event) => isRef(autoQueueDialog) ? autoQueueDialog.value = $event : null),
          mobile: unref(isMobileViewport),
          "auto-queue-summary-text": unref(autoQueueSummaryText),
          "auto-transfer-queue": unref(autoTransferQueue),
          "auto-queue-tasks": unref(autoQueueTasks),
          "auto-queue-mutating": unref(autoQueueMutating),
          "auto-queue-action-task-id": unref(autoQueueActionTaskId),
          onLoadAutoTransferQueue: unref(loadAutoTransferQueue),
          onRetryAutoTransferTask: unref(retryAutoTransferTask),
          onForceAutoTransferTask: _cache[9] || (_cache[9] = (task) => unref(retryAutoTransferTask)(task, { forceLowConfidence: true })),
          onClearAutoTransferHistory: unref(clearAutoTransferHistory)
        }, null, 8, ["modelValue", "mobile", "auto-queue-summary-text", "auto-transfer-queue", "auto-queue-tasks", "auto-queue-mutating", "auto-queue-action-task-id", "onLoadAutoTransferQueue", "onRetryAutoTransferTask", "onClearAutoTransferHistory"]),
        createVNode(AiTaskDialog, {
          modelValue: unref(aiTaskDialog),
          "onUpdate:modelValue": _cache[10] || (_cache[10] = ($event) => isRef(aiTaskDialog) ? aiTaskDialog.value = $event : null),
          mobile: unref(isMobileViewport),
          "ai-restart-source-policy": unref(aiRestartSourcePolicy),
          "onUpdate:aiRestartSourcePolicy": _cache[11] || (_cache[11] = ($event) => isRef(aiRestartSourcePolicy) ? aiRestartSourcePolicy.value = $event : null),
          "ai-restart-subtitle-path": unref(aiRestartSubtitlePath),
          "onUpdate:aiRestartSubtitlePath": _cache[12] || (_cache[12] = ($event) => isRef(aiRestartSubtitlePath) ? aiRestartSubtitlePath.value = $event : null),
          "ai-selected-task-ids": unref(aiSelectedTaskIds),
          "onUpdate:aiSelectedTaskIds": _cache[13] || (_cache[13] = ($event) => isRef(aiSelectedTaskIds) ? aiSelectedTaskIds.value = $event : null),
          "ai-task-dialog-target": unref(aiTaskDialogTarget),
          "compact-target-name": unref(compactTargetName),
          "ai-summary-text": unref(aiSummaryText),
          "ai-dialog-has-active-tasks": unref(aiDialogHasActiveTasks),
          "ai-cancelling": unref(aiCancelling),
          "ai-available": unref(aiAvailable),
          "ai-dialog-tasks": unref(aiDialogTasks),
          "ai-dialog-has-scope-targets": unref(aiDialogHasScopeTargets),
          "ai-dialog-has-existing-tasks": unref(aiDialogHasExistingTasks),
          "ai-dialog-selected-allowed-tasks": unref(aiDialogSelectedAllowedTasks),
          "ai-submitting": unref(aiSubmitting),
          "ai-dialog-action-text": unref(aiDialogActionText),
          "ai-tasks-loading": unref(aiTasksLoading),
          "ai-status": unref(aiStatus),
          "ai-restart-source-options": unref(aiRestartSourceOptions),
          "ai-dialog-source-label": unref(aiDialogSourceLabel),
          "ai-restart-subtitle-options": unref(aiRestartSubtitleOptions),
          "is-ai-task-allowed": unref(isAiTaskAllowed),
          "ai-task-icon-for-task": unref(aiTaskIconForTask),
          "ai-status-text": unref(aiStatusText),
          onCancelDialogAiTasks: unref(cancelDialogAiTasks),
          onRegenerateDialogAiTasks: unref(regenerateDialogAiTasks),
          onLoadAiTasks: unref(loadAiTasks),
          onRegenerateSingleAiTask: unref(regenerateSingleAiTask)
        }, null, 8, ["modelValue", "mobile", "ai-restart-source-policy", "ai-restart-subtitle-path", "ai-selected-task-ids", "ai-task-dialog-target", "compact-target-name", "ai-summary-text", "ai-dialog-has-active-tasks", "ai-cancelling", "ai-available", "ai-dialog-tasks", "ai-dialog-has-scope-targets", "ai-dialog-has-existing-tasks", "ai-dialog-selected-allowed-tasks", "ai-submitting", "ai-dialog-action-text", "ai-tasks-loading", "ai-status", "ai-restart-source-options", "ai-dialog-source-label", "ai-restart-subtitle-options", "is-ai-task-allowed", "ai-task-icon-for-task", "ai-status-text", "onCancelDialogAiTasks", "onRegenerateDialogAiTasks", "onLoadAiTasks", "onRegenerateSingleAiTask"]),
        createVNode(OnlineSubtitleDialog, {
          modelValue: unref(onlineDialog),
          "onUpdate:modelValue": [
            _cache[14] || (_cache[14] = ($event) => isRef(onlineDialog) ? onlineDialog.value = $event : null),
            unref(updateOnlineDialog)
          ],
          mobile: unref(isMobileViewport),
          "online-keyword": unref(onlineKeyword),
          "onUpdate:onlineKeyword": _cache[15] || (_cache[15] = ($event) => isRef(onlineKeyword) ? onlineKeyword.value = $event : null),
          "online-selected-providers": unref(onlineSelectedProviders),
          "onUpdate:onlineSelectedProviders": _cache[16] || (_cache[16] = ($event) => isRef(onlineSelectedProviders) ? onlineSelectedProviders.value = $event : null),
          "online-language-filter": unref(onlineLanguageFilter),
          "onUpdate:onlineLanguageFilter": _cache[17] || (_cache[17] = ($event) => isRef(onlineLanguageFilter) ? onlineLanguageFilter.value = $event : null),
          "online-provider-filter": unref(onlineProviderFilter),
          "onUpdate:onlineProviderFilter": _cache[18] || (_cache[18] = ($event) => isRef(onlineProviderFilter) ? onlineProviderFilter.value = $event : null),
          "online-ai-confirm-dialog": unref(onlineAiConfirmDialog),
          "onUpdate:onlineAiConfirmDialog": _cache[19] || (_cache[19] = ($event) => isRef(onlineAiConfirmDialog) ? onlineAiConfirmDialog.value = $event : null),
          "online-title": unref(onlineTitle),
          "online-targets": unref(onlineTargets),
          "selected-online-results": unref(selectedOnlineResults),
          "online-ai-downloading": unref(onlineAiDownloading),
          "online-preview-downloading": unref(onlinePreviewDownloading),
          "can-submit-online-ai-translate": unref(canSubmitOnlineAiTranslate),
          "online-downloading": unref(onlineDownloading),
          "online-provider-items": unref(onlineProviderItems),
          "online-searching": unref(onlineSearching),
          "online-error": unref(onlineError),
          "online-messages": unref(onlineMessages),
          "online-message-type": unref(onlineMessageType),
          "has-online-results": unref(hasOnlineResults),
          "filtered-online-results": unref(filteredOnlineResults),
          "online-results": unref(onlineResults),
          "online-language-filter-items": unref(onlineLanguageFilterItems),
          "online-provider-filter-items": unref(onlineProviderFilterItems),
          "online-provider-progress-items": unref(onlineProviderProgressItems),
          "selected-online-result-ids": unref(selectedOnlineResultIds),
          "online-manual-links": unref(onlineManualLinks),
          "online-ai-confirm-text": unref(onlineAiConfirmText),
          "provider-progress-color": unref(providerProgressColor),
          "provider-progress-text": unref(providerProgressText),
          "provider-name": unref(providerName),
          "online-result-key": unref(onlineResultKey),
          "online-result-meta": unref(onlineResultMeta),
          "is-online-result-downloadable": unref(isOnlineResultDownloadable),
          onDownloadOnlinePreview: unref(downloadOnlinePreview),
          onRequestOnlineAiTranslate: unref(requestOnlineAiTranslate),
          onStopOnlineDownload: unref(stopOnlineDownload),
          onCloseOnlineDialog: unref(closeOnlineDialog),
          onRunOnlineSearch: unref(runOnlineSearch),
          onStopOnlineSearch: unref(stopOnlineSearch),
          onToggleOnlineResult: unref(toggleOnlineResult),
          onConfirmOnlineAiTranslate: unref(confirmOnlineAiTranslate)
        }, null, 8, ["modelValue", "mobile", "online-keyword", "online-selected-providers", "online-language-filter", "online-provider-filter", "online-ai-confirm-dialog", "online-title", "online-targets", "selected-online-results", "online-ai-downloading", "online-preview-downloading", "can-submit-online-ai-translate", "online-downloading", "online-provider-items", "online-searching", "online-error", "online-messages", "online-message-type", "has-online-results", "filtered-online-results", "online-results", "online-language-filter-items", "online-provider-filter-items", "online-provider-progress-items", "selected-online-result-ids", "online-manual-links", "online-ai-confirm-text", "provider-progress-color", "provider-progress-text", "provider-name", "online-result-key", "online-result-meta", "is-online-result-downloadable", "onUpdate:modelValue", "onDownloadOnlinePreview", "onRequestOnlineAiTranslate", "onStopOnlineDownload", "onCloseOnlineDialog", "onRunOnlineSearch", "onStopOnlineSearch", "onToggleOnlineResult", "onConfirmOnlineAiTranslate"]),
        createVNode(UploadDialog, {
          modelValue: unref(uploadDialog),
          "onUpdate:modelValue": _cache[20] || (_cache[20] = ($event) => isRef(uploadDialog) ? uploadDialog.value = $event : null),
          error: error.value,
          mobile: unref(isMobileViewport),
          "fix-timeline": unref(fixTimeline),
          "onUpdate:fixTimeline": _cache[21] || (_cache[21] = ($event) => isRef(fixTimeline) ? fixTimeline.value = $event : null),
          "batch-language-suffix": unref(batchLanguageSuffix),
          "onUpdate:batchLanguageSuffix": _cache[22] || (_cache[22] = ($event) => isRef(batchLanguageSuffix) ? batchLanguageSuffix.value = $event : null),
          "upload-title": unref(uploadTitle),
          "has-preview-items": unref(hasPreviewItems),
          "all-selected-preview-targets-are-stream": unref(allSelectedPreviewTargetsAreStream),
          "has-selected-preview-stream-targets": unref(hasSelectedPreviewStreamTargets),
          "timeline-available": unref(timelineAvailable),
          applying: unref(applying),
          "can-apply": unref(canApply),
          dragging: unref(dragging),
          preparing: unref(preparing),
          "rar-python-available": unref(rarPythonAvailable),
          "rar-available": unref(rarAvailable),
          "archive-status": unref(archiveStatus),
          "rar-dependency-status": unref(rarDependencyStatus),
          "timeline-missing": unref(timelineMissing),
          files: unref(files),
          preview: unref(preview),
          "target-select-items": unref(targetSelectItems),
          "upload-targets": unref(uploadTargets),
          "format-bytes": unref(formatBytes),
          "rar-dependency-mode-label": unref(rarDependencyModeLabel),
          "build-output-name": unref(buildOutputName),
          onResetUploadPreview: unref(resetUploadPreview),
          onApplyUpload: unref(applyUpload),
          onPickFiles: unref(onPickFiles),
          onDrop: unref(handleDrop),
          onDragover: unref(handleDragOver),
          onDragleave: unref(handleDragLeave),
          onRemoveFile: unref(removeFile),
          onApplyBatchLanguageSuffix: unref(applyBatchLanguageSuffix),
          onTogglePreviewItem: unref(togglePreviewItem),
          onUpdatePreviewTarget: unref(updatePreviewTarget),
          onUpdateLanguageSuffix: unref(updateLanguageSuffix)
        }, null, 8, ["modelValue", "error", "mobile", "fix-timeline", "batch-language-suffix", "upload-title", "has-preview-items", "all-selected-preview-targets-are-stream", "has-selected-preview-stream-targets", "timeline-available", "applying", "can-apply", "dragging", "preparing", "rar-python-available", "rar-available", "archive-status", "rar-dependency-status", "timeline-missing", "files", "preview", "target-select-items", "upload-targets", "format-bytes", "rar-dependency-mode-label", "build-output-name", "onResetUploadPreview", "onApplyUpload", "onPickFiles", "onDrop", "onDragover", "onDragleave", "onRemoveFile", "onApplyBatchLanguageSuffix", "onTogglePreviewItem", "onUpdatePreviewTarget", "onUpdateLanguageSuffix"])
      ], 64);
    };
  }
};
const AppPage = /* @__PURE__ */ _export_sfc(_sfc_main, [["__scopeId", "data-v-7534ea68"]]);
const pluginId = "subtitlemanualupload";
const base = "/plugins/" + pluginId;
function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error);
    reader.onload = () => resolve({ name: file.name, content: reader.result.split(",")[1] });
    reader.readAsDataURL(file);
  });
}
function install(sdk) {
  const { defineComponent, h, provide, ref: ref2, onMounted: onMounted2, resolveComponent: resolveComponent2 } = sdk.vue;
  if (typeof document !== "undefined") {
    const id = "cc-hyrule-subtitles";
    const style = document.getElementById(id) || document.createElement("style");
    style.id = id;
    style.textContent = ":root{--smu-page-bg: radial-gradient(circle at 12% 12%, rgba(var(--v-theme-primary), .08), transparent 28%), radial-gradient(circle at 88% 0%, rgba(var(--v-theme-secondary), .06), transparent 32%), rgb(var(--v-theme-background));--smu-dialog-bg: radial-gradient(circle at 12% 0%, rgba(var(--v-theme-primary), .08), transparent 30%), rgba(var(--v-theme-surface), .96);--smu-dialog-bar-bg: rgba(var(--v-theme-surface), .92);--smu-card-bg: rgba(var(--v-theme-surface), .82);--smu-card-bg-strong: rgba(var(--v-theme-surface), .94);--smu-card-bg-soft: rgba(var(--v-theme-surface-variant), .22);--smu-card-bg-hover: rgba(var(--v-theme-primary), .08);--smu-card-bg-active: rgba(var(--v-theme-primary), .14);--smu-card-bg-disabled: rgba(var(--v-theme-surface-variant), .32);--smu-border: rgba(var(--v-theme-on-surface), .12);--smu-border-strong: rgba(var(--v-theme-on-surface), .18);--smu-border-active: rgba(var(--v-theme-primary), .46);--smu-text: rgba(var(--v-theme-on-surface), var(--v-high-emphasis-opacity, .87));--smu-text-muted: rgba(var(--v-theme-on-surface), var(--v-medium-emphasis-opacity, .62));--smu-text-soft: rgba(var(--v-theme-on-surface), .48);--smu-accent: rgb(var(--v-theme-primary));--smu-accent-soft: rgba(var(--v-theme-primary), .12);--smu-accent-text: rgb(var(--v-theme-on-primary));--smu-success-soft: rgba(var(--v-theme-success), .14);--smu-success-text: rgb(var(--v-theme-success));--smu-warning-soft: rgba(var(--v-theme-warning), .14);--smu-warning-text: rgb(var(--v-theme-warning));--smu-error-soft: rgba(var(--v-theme-error), .14);--smu-error-text: rgb(var(--v-theme-error));--smu-shadow: 0 18px 48px rgba(0, 0, 0, .1);--smu-poster-bg: rgba(var(--v-theme-primary), .18)}html[data-theme=dark],html[data-theme=purple],html[data-theme=transparent],body[data-theme=dark],body[data-theme=purple],body[data-theme=transparent]{--smu-page-bg: radial-gradient(circle at 12% 12%, rgba(var(--v-theme-primary), .14), transparent 28%), radial-gradient(circle at 88% 0%, rgba(var(--v-theme-secondary), .1), transparent 32%), rgb(var(--v-theme-background));--smu-dialog-bg: radial-gradient(circle at 12% 0%, rgba(var(--v-theme-primary), .1), transparent 30%), rgba(var(--v-theme-surface), .92);--smu-dialog-bar-bg: rgba(var(--v-theme-surface), .78);--smu-card-bg: rgba(var(--v-theme-surface), .68);--smu-card-bg-strong: rgba(var(--v-theme-surface), .86);--smu-card-bg-soft: rgba(var(--v-theme-surface-variant), .18);--smu-card-bg-hover: rgba(var(--v-theme-primary), .12);--smu-card-bg-active: rgba(var(--v-theme-primary), .18);--smu-card-bg-disabled: rgba(var(--v-theme-surface-variant), .22);--smu-border: rgba(var(--v-theme-on-surface), .14);--smu-border-strong: rgba(var(--v-theme-on-surface), .22);--smu-shadow: 0 22px 58px rgba(0, 0, 0, .28)}html[data-theme=transparent],body[data-theme=transparent],html[data-theme=purple],body[data-theme=purple]{color-scheme:dark}html[data-theme=transparent],body[data-theme=transparent]{--smu-page-bg: transparent;--smu-dialog-bg: radial-gradient(circle at 12% 0%, rgba(var(--v-theme-primary), .12), transparent 30%), rgba(var(--v-theme-surface), var(--transparent-opacity-heavy, .62));--smu-dialog-bar-bg: rgba(var(--v-theme-surface), var(--transparent-opacity-light, .22));--smu-card-bg: rgba(var(--v-theme-surface), var(--transparent-opacity-light, .24));--smu-card-bg-strong: rgba(var(--v-theme-surface), var(--transparent-opacity-heavy, .58));--smu-card-bg-soft: rgba(var(--v-theme-surface), var(--transparent-opacity-light, .18));--smu-card-bg-disabled: rgba(var(--v-theme-surface), var(--transparent-opacity-light, .16))}:root[data-theme=glass]{--smu-page-bg: transparent;--smu-dialog-bg: var(--app-page-surface, rgb(22 23 25 / var(--app-glass-opacity, .68)));--smu-dialog-bar-bg: rgb(22 23 25 / .38);--smu-config-surface: rgb(22 23 25 / .38);--smu-card-bg: rgb(255 255 255 / .05);--smu-card-bg-strong: rgb(255 255 255 / .06);--smu-card-bg-soft: rgb(255 255 255 / .04);--smu-border: var(--app-border, rgb(255 255 255 / .16));--smu-text: var(--app-text, #f3f5fb);--smu-text-muted: var(--app-text-secondary, #c6cddb);--smu-shadow: none}:root[data-theme=glass] .v-card.smu-settings-dialog{background:var(--smu-dialog-bg);-webkit-backdrop-filter:blur(var(--app-glass-blur, 12px));backdrop-filter:blur(var(--app-glass-blur, 12px))}:root[data-theme=glass] .subtitlemanualupload-config .v-card.config-card{background:var(--smu-card-bg-strong);color:var(--smu-text);-webkit-backdrop-filter:none;backdrop-filter:none}.smu-file-label[data-v-8379423d]{display:block;width:100%;min-width:0;font:inherit;color:inherit;text-align:start;overflow-wrap:anywhere;cursor:pointer;-webkit-user-select:text;user-select:text;white-space:pre-wrap}.smu-file-label[aria-expanded=false][data-v-8379423d]{display:flex;white-space:nowrap}.smu-file-label[aria-expanded=false] span[data-v-8379423d]{overflow:hidden;text-overflow:ellipsis}.smu-file-label span[data-v-8379423d]:nth-child(2):not(:last-child){flex:0 0 auto;max-width:max(0px,100% - 5em)}.smu-file-label span+span[data-v-8379423d]:last-child{flex:none}.ai-task-dialog[data-v-7d4fb064]{background:var(--smu-dialog-bg);color:var(--smu-text);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.dialog-title[data-v-7d4fb064]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,auto) 40px;align-items:start;gap:12px}.dialog-title>div[data-v-7d4fb064]:first-child{min-width:0}.dialog-title p[data-v-7d4fb064]{margin:4px 0 0;color:var(--smu-text-muted);font-size:12px;font-weight:400}.online-title-actions[data-v-7d4fb064]{display:flex;min-width:0;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}.dialog-close-btn[data-v-7d4fb064]{justify-self:end}.ai-task-list[data-v-7d4fb064]{display:grid;gap:10px}.ai-restart-options[data-v-7d4fb064]{margin-bottom:14px}.ai-task-row[data-v-7d4fb064]{display:grid;grid-template-columns:auto 42px minmax(0,1fr) auto;gap:12px;align-items:center;padding:12px;border:1px solid var(--smu-border);border-radius:18px;background:var(--smu-card-bg)}.ai-task-row.ai-in_progress[data-v-7d4fb064],.ai-task-row.ai-pending[data-v-7d4fb064]{border-color:rgba(var(--v-theme-warning),.32);background:var(--smu-warning-soft)}.ai-task-row.ai-completed[data-v-7d4fb064]{border-color:rgba(var(--v-theme-success),.3);background:var(--smu-success-soft)}.ai-task-row.ai-failed[data-v-7d4fb064]{border-color:rgba(var(--v-theme-error),.32);background:var(--smu-error-soft)}.ai-task-row.ai-cancelled[data-v-7d4fb064]{border-color:var(--smu-border-strong);background:var(--smu-card-bg-disabled)}.ai-task-badge[data-v-7d4fb064]{display:grid;width:42px;height:42px;place-items:center;border-radius:999px;background:var(--smu-accent);color:var(--smu-accent-text)}.ai-task-main[data-v-7d4fb064]{min-width:0}.ai-task-main strong[data-v-7d4fb064],.ai-task-main span[data-v-7d4fb064],.ai-task-main p[data-v-7d4fb064]{display:block}.ai-task-main strong[data-v-7d4fb064]{font-weight:900;word-break:break-word}.ai-task-main span[data-v-7d4fb064],.ai-task-main p[data-v-7d4fb064],.ai-task-time span[data-v-7d4fb064]{color:var(--smu-text-muted);font-size:12px}.ai-task-main p[data-v-7d4fb064]{margin:4px 0 0}.ai-task-time[data-v-7d4fb064]{display:grid;justify-items:end;gap:6px}.empty-state[data-v-7d4fb064]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}@media(max-width:900px){.dialog-title[data-v-7d4fb064]{white-space:normal;overflow-wrap:anywhere;grid-template-columns:minmax(0,1fr) 40px}.online-title-actions[data-v-7d4fb064]{grid-column:1 / -1;grid-row:2;width:100%;justify-content:flex-end}.dialog-close-btn[data-v-7d4fb064]{grid-column:2;grid-row:1}}@media(max-width:720px){.ai-task-list[data-v-7d4fb064]{grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere}.online-title-actions button[data-v-7d4fb064]:not(:last-child){flex:1 0 auto;min-width:0;padding-inline:8px;letter-spacing:normal}.ai-task-row[data-v-7d4fb064]{grid-template-columns:auto 42px minmax(0,1fr)}.ai-task-time[data-v-7d4fb064]{grid-column:1 / -1;justify-items:start}}.auto-queue-card[data-v-1a9647e2]{margin-bottom:14px;border:1px solid var(--smu-border);background:var(--smu-card-bg-strong);color:var(--smu-text)}.dialog-title[data-v-1a9647e2]{display:flex;justify-content:space-between;gap:16px;align-items:flex-start}.dialog-title p[data-v-1a9647e2]{margin:4px 0 0;color:var(--smu-text-muted);font-size:12px;font-weight:400}.online-title-actions[data-v-1a9647e2],.auto-queue-rates[data-v-1a9647e2],.auto-queue-row[data-v-1a9647e2]{display:flex;align-items:center;justify-content:space-between;gap:12px}.online-title-actions[data-v-1a9647e2]{justify-content:flex-end}.auto-queue-rates[data-v-1a9647e2]{justify-content:flex-start;flex-wrap:wrap;margin-top:10px;color:var(--smu-text-muted);font-size:.82rem}.auto-queue-list[data-v-1a9647e2]{display:grid;gap:8px;margin-top:12px}.auto-queue-row[data-v-1a9647e2]{display:grid;grid-template-columns:minmax(0,1fr) auto;border-radius:14px;padding:8px 10px;background:var(--smu-card-bg)}.auto-queue-copy[data-v-1a9647e2]{display:grid;grid-template-columns:minmax(0,1fr);min-width:0;gap:4px}.auto-queue-row span[data-v-1a9647e2],.auto-queue-row small[data-v-1a9647e2]{color:var(--smu-text-muted);font-size:.82rem}.auto-queue-message[data-v-1a9647e2]{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-height:1.45;overflow-wrap:anywhere}.auto-queue-actions[data-v-1a9647e2]{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}.auto-queue-failed[data-v-1a9647e2]{border:1px solid rgba(var(--v-theme-error),.3)}.auto-queue-retry_wait[data-v-1a9647e2],.auto-queue-in_progress[data-v-1a9647e2],.auto-queue-pending[data-v-1a9647e2]{border:1px solid rgba(var(--v-theme-warning),.3)}.empty-state[data-v-1a9647e2]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}.compact-empty[data-v-1a9647e2]{padding:16px;border-radius:16px;background:var(--smu-card-bg-soft)}@media(max-width:720px){.dialog-title[data-v-1a9647e2]{display:grid;grid-template-columns:minmax(0,1fr);white-space:normal;overflow-wrap:anywhere}.online-title-actions[data-v-1a9647e2]{flex-wrap:wrap;gap:6px;width:100%;justify-content:flex-end}.auto-queue-row[data-v-1a9647e2]{grid-template-columns:minmax(0,1fr)}.auto-queue-actions[data-v-1a9647e2]{justify-content:flex-start}}.media-list[data-v-b9bd9ee2]{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px}.media-card[data-v-b9bd9ee2]{display:grid;grid-template-columns:72px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;min-height:112px;padding:12px;border:1px solid var(--smu-border);border-radius:24px;background:var(--smu-card-bg);color:inherit;text-align:left;content-visibility:auto;contain-intrinsic-size:112px;transition:transform .18s ease,border-color .18s ease,background .18s ease}.media-card[data-v-b9bd9ee2]:hover{transform:translateY(-2px);border-color:var(--smu-border-active);background:var(--smu-card-bg-hover)}.poster-frame[data-v-b9bd9ee2]{display:grid;width:72px;height:96px;place-items:center;overflow:hidden;border-radius:16px;background:var(--smu-poster-bg);color:var(--smu-accent)}.poster-frame img[data-v-b9bd9ee2]{display:block;width:100%;height:100%;background:var(--smu-poster-bg);object-fit:cover}.media-copy[data-v-b9bd9ee2]{min-width:0}.media-copy h3[data-v-b9bd9ee2]{margin:4px 0 6px;font-size:17px;word-break:break-word}.media-copy p[data-v-b9bd9ee2]{margin:0;color:var(--smu-text-muted);font-size:13px}.media-type[data-v-b9bd9ee2]{color:var(--smu-accent);font-size:12px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}.pager-row[data-v-b9bd9ee2]{display:flex;justify-content:center;gap:12px;align-items:center;padding:4px 0 8px;color:var(--smu-text-muted);font-size:13px}.empty-state[data-v-b9bd9ee2]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}.global-history-list[data-v-185a42a8]{display:grid;gap:12px}.global-history-card[data-v-185a42a8]{border:1px solid var(--smu-border);border-radius:22px;overflow:hidden;background:var(--smu-card-bg)}.global-history-head[data-v-185a42a8]{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:14px;align-items:center;width:100%;padding:12px;border:0;background:transparent;color:inherit;text-align:left}.poster-frame[data-v-185a42a8]{position:relative;overflow:hidden;border-radius:20px;background:var(--smu-poster-bg);color:var(--smu-accent);font-weight:900}.poster-frame.compact[data-v-185a42a8]{width:54px;height:74px;border-radius:14px}.poster-frame img[data-v-185a42a8]{width:100%;height:100%;object-fit:cover}.poster-frame span[data-v-185a42a8]{position:absolute;top:0;right:0;bottom:0;left:0;display:grid;place-items:center;padding:6px;text-align:center}.media-copy[data-v-185a42a8]{min-width:0}.media-type[data-v-185a42a8]{color:var(--smu-accent);font-size:12px;font-weight:900;letter-spacing:0}.media-copy h3[data-v-185a42a8]{margin:3px 0;overflow:hidden;font-size:17px;font-weight:900;text-overflow:ellipsis;white-space:nowrap}.media-copy p[data-v-185a42a8]{margin:0;color:var(--smu-text-muted);font-size:13px}.mobile-history-list .global-history-head[data-v-185a42a8]{grid-template-columns:54px minmax(0,1fr) auto auto;align-items:start}.mobile-history-list .media-copy h3[data-v-185a42a8],.mobile-history-list .history-episode-toggle .episode-title[data-v-185a42a8]{display:-webkit-box;overflow:hidden;white-space:normal;-webkit-box-orient:vertical;-webkit-line-clamp:2}.mobile-history-list .media-copy h3[data-v-185a42a8]{line-height:1.3}.mobile-history-list .history-episode-toggle[data-v-185a42a8]{min-width:0;align-items:flex-start}.mobile-history-list .history-episode-toggle .episode-title[data-v-185a42a8]{min-width:0;flex:1 1 auto;line-height:1.35}.mobile-subtitle-badge[data-v-185a42a8]{display:inline-grid;min-width:20px;height:20px;place-items:center;padding:0 5px;border:1px solid var(--smu-border-active);border-radius:999px;background:var(--smu-accent-soft);color:var(--smu-accent);font-size:11px;font-weight:800;line-height:1}.global-history-targets[data-v-185a42a8]{display:grid;gap:10px;padding:0 12px 12px}.history-bulk-toolbar[data-v-185a42a8]{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:10px 12px;border:1px solid var(--smu-border);border-radius:16px;background:var(--smu-card-bg-soft)}.history-bulk-copy[data-v-185a42a8]{display:flex;flex-wrap:wrap;gap:8px;align-items:center;color:var(--smu-text-muted);font-size:12px}.history-bulk-copy strong[data-v-185a42a8]{color:var(--smu-text);font-size:13px}.history-bulk-actions[data-v-185a42a8]{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}.history-season-tree[data-v-185a42a8]{display:grid;gap:8px}.history-season-node[data-v-185a42a8]{overflow:hidden;border:1px solid var(--smu-border);border-radius:14px;background:var(--smu-card-bg)}.history-season-row[data-v-185a42a8],.history-episode-row[data-v-185a42a8]{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;min-height:46px;padding:6px 10px}.history-season-toggle[data-v-185a42a8],.history-episode-toggle[data-v-185a42a8]{display:flex;min-width:0;gap:8px;align-items:center;border:0;background:transparent;color:var(--smu-text);text-align:left}.history-season-toggle strong[data-v-185a42a8],.history-episode-toggle .episode-title[data-v-185a42a8]{min-width:0;overflow:hidden;font-weight:900;text-overflow:ellipsis;white-space:nowrap}.history-season-toggle span[data-v-185a42a8],.history-episode-toggle small[data-v-185a42a8]{flex:0 0 auto;color:var(--smu-text-muted);font-size:12px}.history-season-toggle em[data-v-185a42a8]{flex:0 0 auto;padding:2px 7px;border-radius:999px;background:var(--smu-accent-soft);color:var(--smu-accent);font-size:12px;font-style:normal;font-weight:800}.history-episode-list[data-v-185a42a8]{display:grid;gap:6px;padding:0 10px 10px 42px}.history-episode-list.direct-targets[data-v-185a42a8]{padding:8px 10px 10px}.history-episode-node[data-v-185a42a8]{border-radius:12px;background:var(--smu-card-bg-soft)}.history-subtitle-children[data-v-185a42a8]{display:grid;gap:8px;padding:0 10px 10px 42px}.episode-path[data-v-185a42a8]{overflow-wrap:anywhere;color:var(--smu-text-muted);font-size:12px}.history-status[data-v-185a42a8]{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.history-status span[data-v-185a42a8]{padding:3px 8px;border-radius:999px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);font-size:12px}.subtitle-history-list[data-v-185a42a8]{display:grid;grid-column:1 / -1;gap:8px}.compact-subtitles[data-v-185a42a8]{margin-top:8px}.subtitle-history-item[data-v-185a42a8]{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--smu-card-bg-soft)}.subtitle-history-copy[data-v-185a42a8]{min-width:0;flex:1 1 auto}.subtitle-history-item strong[data-v-185a42a8],.subtitle-history-item span[data-v-185a42a8]{display:block;overflow-wrap:anywhere}.subtitle-history-item span[data-v-185a42a8]{color:var(--smu-text-muted);font-size:12px}.subtitle-history-actions[data-v-185a42a8]{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:flex-end;gap:4px;padding:4px;border:1px solid var(--smu-border);border-radius:12px;background:var(--smu-card-bg)}.subtitle-history-actions button[data-v-185a42a8]{min-width:52px}.empty-state[data-v-185a42a8]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}.compact-empty[data-v-185a42a8]{padding:16px;border-radius:16px;background:var(--smu-card-bg-soft)}.pager-row[data-v-185a42a8]{display:flex;justify-content:center;gap:12px;align-items:center;padding:4px 0 8px;color:var(--smu-text-muted);font-size:13px}@media(max-width:720px){.history-season-row[data-v-185a42a8],.history-episode-row[data-v-185a42a8]{grid-template-columns:auto minmax(0,1fr)}.history-episode-row>button[data-v-185a42a8]:last-child{grid-column:2;justify-self:start}.history-episode-list[data-v-185a42a8],.history-subtitle-children[data-v-185a42a8]{padding-left:16px}.history-season-toggle[data-v-185a42a8],.history-episode-toggle[data-v-185a42a8]{flex-wrap:wrap}.subtitle-history-item[data-v-185a42a8]{align-items:flex-start;flex-direction:column}.subtitle-history-copy[data-v-185a42a8],.subtitle-history-actions[data-v-185a42a8]{width:100%}.subtitle-history-actions[data-v-185a42a8]{justify-content:flex-end}}.glass-card[data-v-972b952a]{border:1px solid var(--smu-border);background:var(--smu-card-bg-strong);box-shadow:var(--smu-shadow);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}.search-card[data-v-972b952a]{border-radius:28px}.search-head[data-v-972b952a]{display:flex;justify-content:space-between;gap:16px;margin-bottom:18px}.search-head h2[data-v-972b952a]{margin:0;letter-spacing:-.04em}.search-head p[data-v-972b952a]{margin:8px 0 0;color:var(--smu-text-muted);line-height:1.7}.search-head-actions[data-v-972b952a]{display:flex;flex:0 0 auto;flex-wrap:wrap;gap:8px;align-items:center;justify-content:flex-end}.section-kicker[data-v-972b952a]{color:var(--smu-accent);font-size:12px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}.search-bar[data-v-972b952a]{display:grid;grid-template-columns:minmax(0,1fr) 160px auto;gap:12px;align-items:center}@media(max-width:900px){.search-bar[data-v-972b952a]{grid-template-columns:1fr}.search-head[data-v-972b952a]{display:grid}.search-head-actions[data-v-972b952a]{justify-content:flex-start}}.online-dialog[data-v-d2c47bff]{background:var(--smu-dialog-bg);color:var(--smu-text);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.dialog-title[data-v-d2c47bff]{display:flex;align-items:center;justify-content:space-between;gap:12px;white-space:normal;overflow-wrap:anywhere}.online-dialog-heading[data-v-d2c47bff]{min-width:0;white-space:normal}.dialog-title p[data-v-d2c47bff]{margin:4px 0 0;color:var(--smu-text-muted);font-size:12px;font-weight:400}.online-title-actions[data-v-d2c47bff]{display:flex;flex-shrink:0;flex-wrap:wrap;align-items:center;gap:8px}.mobile-online-dialog-title[data-v-d2c47bff]{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center}.mobile-online-dialog-title .online-title-actions[data-v-d2c47bff]{grid-column:1 / -1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.mobile-online-dialog-title .online-title-actions[data-v-d2c47bff]>:nth-child(3){grid-column:1 / -1}.online-search-actions[data-v-d2c47bff]{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.7fr) auto;align-items:center;gap:12px;margin:4px 0 16px}.online-search-actions[data-v-d2c47bff]>*,.online-mobile-filters[data-v-d2c47bff]>*{min-width:0}.online-body[data-v-d2c47bff]{overflow-wrap:anywhere}.online-message-summary[data-v-d2c47bff]{margin-bottom:14px}.online-message-summary summary[data-v-d2c47bff]{cursor:pointer}.online-message-summary p[data-v-d2c47bff]{margin-top:6px;font-size:.875rem}.online-layout[data-v-d2c47bff]{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:16px}.online-results-panel[data-v-d2c47bff],.manual-links-panel[data-v-d2c47bff]{min-width:0;padding:14px;border:1px solid var(--smu-border);border-radius:22px;background:var(--smu-card-bg)}.online-panel-head[data-v-d2c47bff]{display:flex;justify-content:space-between;gap:12px;align-items:center;margin-bottom:12px}.online-panel-head h3[data-v-d2c47bff],.manual-links-panel h3[data-v-d2c47bff]{margin:4px 0 0}.online-panel-head span[data-v-d2c47bff],.manual-links-panel p[data-v-d2c47bff],.manual-provider-head span[data-v-d2c47bff],.online-result-meta[data-v-d2c47bff],.online-result-main p[data-v-d2c47bff]{color:var(--smu-text-muted);font-size:12px}.section-kicker[data-v-d2c47bff]{color:var(--smu-accent);font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}.online-provider-filter[data-v-d2c47bff]{margin:-4px 0 12px}.online-filter-hint[data-v-d2c47bff]{margin:0 0 12px;color:var(--smu-text-muted);font-size:12px;line-height:1.6}.online-provider-progress[data-v-d2c47bff]{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}.online-provider-filter-active[data-v-d2c47bff]{background:var(--smu-accent)!important;color:var(--smu-accent-text)!important}.online-loading[data-v-d2c47bff]{padding:24px;border-radius:18px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}.online-result-list[data-v-d2c47bff]{display:grid;gap:10px;max-height:520px;overflow-y:auto;padding-right:4px}.online-result-card[data-v-d2c47bff]{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:10px;align-items:center;padding:12px;border:1px solid var(--smu-border);border-radius:18px;background:var(--smu-card-bg)}.online-result-card.active[data-v-d2c47bff]{border-color:var(--smu-border-active);background:var(--smu-card-bg-active)}.online-result-card.disabled[data-v-d2c47bff]{opacity:.72;background:var(--smu-card-bg-disabled)}.online-result-main[data-v-d2c47bff]{min-width:0}.online-result-title[data-v-d2c47bff]{font-weight:900;word-break:break-word}.online-result-meta[data-v-d2c47bff]{display:flex;flex-wrap:wrap;gap:8px;margin-top:4px}.online-manual-badge[data-v-d2c47bff]{padding:1px 8px;border:1px solid var(--smu-border-active);border-radius:999px;background:var(--smu-accent-soft);color:var(--smu-accent);font-weight:800}.online-result-main p[data-v-d2c47bff]{margin:6px 0 0}.online-match-detail[data-v-d2c47bff]{color:var(--smu-accent)!important}.online-open-link[data-v-d2c47bff],.manual-keywords a[data-v-d2c47bff]{display:inline-flex;align-items:center;justify-content:center;min-height:28px;padding:4px 10px;border-radius:999px;background:var(--smu-accent-soft);color:var(--smu-accent);font-size:12px;font-weight:900;text-decoration:none}.manual-links-panel[data-v-d2c47bff]{align-self:start}.manual-links-panel p[data-v-d2c47bff]{margin:8px 0 14px;line-height:1.6}.manual-provider[data-v-d2c47bff]{display:grid;gap:8px;padding:10px 0;border-top:1px solid var(--smu-border)}.manual-provider-head[data-v-d2c47bff]{display:grid;gap:2px}.manual-keywords[data-v-d2c47bff]{display:flex;flex-wrap:wrap;gap:8px}.empty-state[data-v-d2c47bff]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}@media(max-width:900px){.online-layout[data-v-d2c47bff]{grid-template-columns:minmax(0,1fr)}.online-dialog .dialog-title[data-v-d2c47bff]:not(.mobile-online-dialog-title){flex-direction:column;align-items:stretch}.online-title-actions[data-v-d2c47bff]{justify-content:flex-end}.online-dialog .dialog-title[data-v-d2c47bff],.online-dialog .online-body[data-v-d2c47bff]{padding:12px}.mobile-online-dialog-title[data-v-d2c47bff]{font-size:1.05rem;gap:8px}.online-title-actions button[data-v-d2c47bff]{min-width:0;min-height:40px;padding-inline:8px;letter-spacing:normal}.online-search-actions[data-v-d2c47bff]{grid-template-columns:minmax(0,1fr) auto;gap:10px}.online-keyword[data-v-d2c47bff]{grid-column:1 / -1}.online-search-actions button[data-v-d2c47bff]{min-height:44px;padding-inline:16px}.online-mobile-filters[data-v-d2c47bff]{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(112px,100%),1fr));gap:8px;margin-bottom:12px}.online-result-list[data-v-d2c47bff]{max-height:none;overflow:visible;padding:0}.online-results-panel[data-v-d2c47bff],.manual-links-panel[data-v-d2c47bff]{padding:12px;border-radius:14px}.online-result-card[data-v-d2c47bff]{padding:8px;gap:6px;border-radius:10px}.online-result-title[data-v-d2c47bff]{font-size:14px;font-weight:600}.online-open-link[data-v-d2c47bff]{min-height:40px;min-width:40px;padding-inline:8px}.manual-keywords a[data-v-d2c47bff]{max-width:100%}}.config-toolbar-sticky[data-v-7cd9b59e]{position:sticky;top:0;z-index:4;-webkit-backdrop-filter:blur(var(--app-glass-blur, 12px));backdrop-filter:blur(var(--app-glass-blur, 12px));background:var(--smu-config-surface, rgb(var(--v-theme-surface)));box-shadow:0 2px 6px #00000014}.config-shell[data-v-7cd9b59e]{padding:20px}.config-card[data-v-7cd9b59e]{border:1px solid var(--smu-border);background:var(--smu-card-bg-strong);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:var(--smu-shadow)}.config-grid[data-v-7cd9b59e]{display:grid;gap:16px}.online-source-settings[data-v-7cd9b59e]{container-type:inline-size}.online-source-general[data-v-7cd9b59e]{margin-bottom:8px}.provider-settings[data-v-7cd9b59e]{display:grid;grid-template-columns:184px minmax(0,1fr);gap:24px;padding:24px 0;border-top:1px solid var(--smu-border)}.provider-settings[data-v-7cd9b59e]:last-child{padding-bottom:0}.provider-heading h3[data-v-7cd9b59e]{margin:0;color:var(--smu-text);font-size:15px;font-weight:700;line-height:1.5;overflow-wrap:anywhere}.provider-heading p[data-v-7cd9b59e],.provider-note[data-v-7cd9b59e]{margin:6px 0 0;color:var(--smu-text-muted);font-size:13px;line-height:1.6;overflow-wrap:anywhere}.online-source-help[data-v-7cd9b59e]{margin:0 0 24px}.provider-body[data-v-7cd9b59e]{display:grid;align-content:start;gap:16px;min-width:0}.provider-body .config-grid[data-v-7cd9b59e]{align-items:start}.provider-body .provider-note[data-v-7cd9b59e]{margin:-4px 0 0}.provider-help-link[data-v-7cd9b59e]{display:inline-flex;align-items:center;min-height:44px;margin-right:12px;color:rgb(var(--v-theme-primary));font-weight:600;text-decoration:underline;text-underline-offset:3px}.provider-help-link[data-v-7cd9b59e]:focus-visible{outline:2px solid currentColor;outline-offset:3px}@container (max-width: 720px){.provider-settings[data-v-7cd9b59e]{grid-template-columns:minmax(0,1fr);gap:16px}.online-source-settings .config-grid.two-column[data-v-7cd9b59e]{grid-template-columns:minmax(0,1fr)}}.language-priority-details[data-v-7cd9b59e]{border:1px solid var(--smu-border);border-radius:6px}.language-priority-details>summary[data-v-7cd9b59e]{display:grid;grid-template-columns:minmax(0,1fr) 18px;align-items:center;gap:12px;min-height:44px;padding:8px 12px;border-radius:inherit;cursor:pointer;list-style:none;font-size:13px;font-weight:600}.language-priority-details>summary[data-v-7cd9b59e]::-webkit-details-marker{display:none}.language-priority-details>summary[data-v-7cd9b59e]:hover{background:rgba(var(--v-theme-on-surface),.04)}.language-priority-details>summary[data-v-7cd9b59e]:focus-visible{outline:2px solid currentColor;outline-offset:2px}.language-priority-summary[data-v-7cd9b59e]{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px}.language-priority-details[open] .language-priority-chevron[data-v-7cd9b59e]{transform:rotate(180deg)}.language-priority-summary-hint[data-v-7cd9b59e]{color:var(--smu-text-muted);font-size:12px;font-weight:400}.language-priority-order[data-v-7cd9b59e]{display:grid;gap:8px;padding:0 12px 12px}.language-priority-row[data-v-7cd9b59e]{display:grid;grid-template-columns:28px minmax(0,1fr) 64px;align-items:center;gap:12px;min-height:48px}.language-priority-row.is-drop-target[data-v-7cd9b59e]{background:rgba(var(--v-theme-primary),.08)}.language-priority-row.is-dragging[data-v-7cd9b59e]{opacity:.48}.language-priority-drag-handle[data-v-7cd9b59e]{display:grid;width:28px;height:36px;place-items:center;border:0;border-radius:4px;background:transparent;color:var(--smu-text-muted);cursor:grab;touch-action:none}.language-priority-drag-handle[data-v-7cd9b59e]:hover{background:rgba(var(--v-theme-on-surface),.06);color:var(--smu-text)}.language-priority-drag-handle[data-v-7cd9b59e]:active{cursor:grabbing}.language-priority-drag-handle[data-v-7cd9b59e]:focus-visible{outline:2px solid currentColor;outline-offset:1px}.language-priority-name[data-v-7cd9b59e]{min-width:0;overflow-wrap:anywhere}.language-priority-row>input.language-priority-rank[data-v-7cd9b59e]{box-sizing:border-box;width:64px;height:32px;min-height:0;padding:0 6px;border:1px solid var(--smu-border);border-radius:4px;background:var(--smu-config-surface, rgb(var(--v-theme-surface)));color:var(--smu-text);font:inherit;font-size:14px;text-align:center}.language-priority-rank[data-v-7cd9b59e]:focus-visible{border-color:rgb(var(--v-theme-primary));outline:2px solid rgba(var(--v-theme-primary),.24);outline-offset:1px}.language-priority-rank[data-v-7cd9b59e]::-webkit-inner-spin-button,.language-priority-rank[data-v-7cd9b59e]::-webkit-outer-spin-button{margin:0;-webkit-appearance:none;-moz-appearance:none;appearance:none}.language-priority-rank[data-v-7cd9b59e]{-webkit-appearance:textfield;-moz-appearance:textfield;appearance:textfield}.config-grid.two-column[data-v-7cd9b59e]{grid-template-columns:repeat(2,minmax(0,1fr))}.config-section[data-v-7cd9b59e]{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:14px}.config-section-title[data-v-7cd9b59e]{color:var(--smu-text);font-size:15px;font-weight:800;letter-spacing:.04em}.config-section p[data-v-7cd9b59e]{margin:4px 0 0;color:var(--smu-text-muted);font-size:12px}.config-toolbar-title[data-v-7cd9b59e]{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dialog-title[data-v-7cd9b59e]{display:flex;align-items:center;justify-content:space-between}@media(max-width:760px){.config-toolbar-sticky button[data-v-7cd9b59e],.config-toolbar-sticky a[data-v-7cd9b59e]{width:40px;height:40px}.config-grid.two-column[data-v-7cd9b59e]{grid-template-columns:minmax(0,1fr)}.config-shell[data-v-7cd9b59e]{padding:10px;overflow-wrap:anywhere}.config-grid[data-v-7cd9b59e]>*{min-width:0}.config-section[data-v-7cd9b59e]{align-items:stretch;flex-direction:column}}.ai-status-strip[data-v-f2a6d5c4]{display:flex;width:100%;gap:10px;align-items:center;padding:10px 12px;margin-bottom:12px;border:1px solid var(--smu-border-active);border-radius:18px;background:var(--smu-accent-soft);color:var(--smu-text);text-align:left}.ai-status-strip.active[data-v-f2a6d5c4]{border-color:var(--smu-border-active);box-shadow:inset 0 0 0 1px var(--smu-accent-soft)}.ai-status-strip.unavailable[data-v-f2a6d5c4]{background:var(--smu-card-bg-soft);color:var(--smu-text-muted)}.ai-status-orb[data-v-f2a6d5c4]{display:grid;flex:0 0 auto;width:30px;height:30px;place-items:center;border-radius:999px;background:var(--smu-accent);color:var(--smu-accent-text)}.ai-status-strip strong[data-v-f2a6d5c4]{font-size:13px;font-weight:900}.ai-status-strip em[data-v-f2a6d5c4]{min-width:0;overflow:hidden;color:var(--smu-text-muted);font-size:12px;font-style:normal;text-overflow:ellipsis;white-space:nowrap}.glass-card[data-v-38369df1]{border:1px solid var(--smu-border);background:var(--smu-card-bg-strong);box-shadow:var(--smu-shadow);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}.detail-card[data-v-38369df1]{border-radius:28px}.detail-head[data-v-38369df1]{display:flex;justify-content:space-between;gap:16px;margin-bottom:16px}.detail-head h2[data-v-38369df1]{margin:0;letter-spacing:-.04em}.detail-head p[data-v-38369df1]{margin:8px 0 0;color:var(--smu-text-muted);line-height:1.7}.selected-media[data-v-38369df1]{display:grid;grid-template-columns:auto 58px minmax(0,1fr);gap:12px;align-items:center;min-width:0}.back-btn[data-v-38369df1]{display:grid;width:42px;height:42px;place-items:center;border:0;border-radius:999px;background:var(--smu-card-bg-soft);color:var(--smu-text)}.mini-poster[data-v-38369df1]{display:grid;width:58px;height:78px;place-items:center;overflow:hidden;border-radius:14px;background:var(--smu-poster-bg);color:var(--smu-accent);font-size:12px}.mini-poster img[data-v-38369df1]{display:block;width:100%;height:100%;background:var(--smu-poster-bg);object-fit:cover}.section-kicker[data-v-38369df1]{color:var(--smu-accent);font-size:12px;font-weight:800;letter-spacing:.13em;text-transform:uppercase}.season-strip[data-v-38369df1]{display:flex;gap:10px;max-width:100%;padding-bottom:12px;margin-bottom:14px;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin;-webkit-overflow-scrolling:touch}.season-card[data-v-38369df1]{display:inline-flex;flex:0 0 auto;gap:8px;align-items:center;min-width:max-content;padding:10px 16px;border:1px solid var(--smu-border);border-radius:999px;background:var(--smu-card-bg);color:inherit;text-align:left;white-space:nowrap}.season-card.active[data-v-38369df1]{border-color:var(--smu-border-active);background:var(--smu-card-bg-active);box-shadow:inset 0 -3px 0 var(--smu-accent)}.season-card span[data-v-38369df1]{font-weight:800}.season-card strong[data-v-38369df1]{color:var(--smu-text-muted);font-size:13px}.match-panel[data-v-38369df1]{min-width:0}.toolbar-row[data-v-38369df1]{display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:12px;border-radius:20px;background:var(--smu-card-bg-soft)}.online-batch-btn[data-v-38369df1]{box-shadow:0 12px 28px rgba(var(--v-theme-primary),.22);font-weight:900}.episode-list[data-v-38369df1]{display:grid;gap:10px;margin-top:14px}.episode-row[data-v-38369df1]{display:grid;grid-template-columns:auto auto 58px minmax(0,1fr) repeat(5,auto);gap:10px;align-items:center;padding:10px 12px;border:1px solid var(--smu-border);border-radius:20px;background:var(--smu-card-bg)}.episode-row.locked[data-v-38369df1]{background:var(--smu-card-bg-disabled)}.episode-expand-btn[data-v-38369df1]{min-width:34px;width:34px;height:34px;border:1px solid var(--smu-border);background:var(--smu-card-bg-soft);color:var(--smu-text-muted)}.episode-expanded[data-v-38369df1]{display:grid;grid-column:1 / -1;gap:10px;padding:10px 12px;border-radius:16px;background:var(--smu-card-bg-soft)}.episode-index[data-v-38369df1]{display:grid;min-width:48px;min-height:34px;place-items:center;border-radius:999px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);font-size:12px;font-weight:900}.episode-title[data-v-38369df1]{font-weight:900;word-break:break-word}.episode-path[data-v-38369df1]{margin-top:4px;color:var(--smu-text-muted);font-size:12px;word-break:break-all}.episode-embedded[data-v-38369df1]{color:var(--smu-text-muted);font-size:12px}.cc-btn[data-v-38369df1]{color:var(--smu-text-soft)}.cc-btn.has-sub[data-v-38369df1]{color:var(--smu-success-text)}.ai-row-btn[data-v-38369df1]{border-radius:999px}.ai-row-btn.ai-pending[data-v-38369df1],.ai-row-btn.ai-in_progress[data-v-38369df1]{background:var(--smu-warning-soft)}.ai-row-btn.ai-completed[data-v-38369df1]{background:var(--smu-success-soft)}.ai-row-btn.ai-failed[data-v-38369df1]{background:var(--smu-error-soft)}.ai-row-btn.ai-cancelled[data-v-38369df1]{background:var(--smu-card-bg-disabled)}.history-status[data-v-38369df1]{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.history-status span[data-v-38369df1]{padding:3px 8px;border-radius:999px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);font-size:12px}.compact-status[data-v-38369df1]{margin-top:0}.subtitle-history-list[data-v-38369df1]{display:grid;grid-column:1 / -1;gap:8px}.compact-subtitles[data-v-38369df1]{grid-column:1 / -1;margin-top:8px}.subtitle-history-item[data-v-38369df1]{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:10px 12px;border-radius:14px;background:var(--smu-card-bg-soft)}.subtitle-history-copy[data-v-38369df1]{min-width:0;flex:1 1 auto}.subtitle-history-item strong[data-v-38369df1],.subtitle-history-item span[data-v-38369df1]{display:block;overflow-wrap:anywhere}.subtitle-history-item span[data-v-38369df1]{color:var(--smu-text-muted);font-size:12px}.subtitle-history-actions[data-v-38369df1]{display:inline-flex;flex:0 0 auto;align-items:center;justify-content:flex-end;gap:4px;padding:4px;border:1px solid var(--smu-border);border-radius:12px;background:var(--smu-card-bg)}.subtitle-history-actions .v-btn[data-v-38369df1]{min-width:52px}.timeline-meta-list[data-v-38369df1]{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;min-width:160px}.timeline-meta[data-v-38369df1]{display:inline-flex;align-items:center;min-height:24px;padding:2px 8px;border-radius:6px;border:1px solid rgba(var(--v-theme-outline),.24);background:rgba(var(--v-theme-surface),.78);color:rgba(var(--v-theme-on-surface),.74);font-size:12px;line-height:1.35}.empty-state[data-v-38369df1]{padding:28px 18px;border-radius:22px;background:var(--smu-card-bg-soft);color:var(--smu-text-muted);text-align:center}.compact-empty[data-v-38369df1]{padding:12px;border-radius:14px}.result-panel[data-v-38369df1]{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;padding-top:18px;margin-top:18px;border-top:1px solid var(--smu-border)}.result-row[data-v-38369df1]{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px 12px;padding:10px 12px;border-radius:16px;background:var(--smu-card-bg)}.result-row div[data-v-38369df1]{grid-template-columns:minmax(0,1fr);display:grid;gap:3px}.result-row .timeline-meta-list[data-v-38369df1]{grid-column:1 / -1;display:flex;gap:6px}.result-row span[data-v-38369df1],.result-row em[data-v-38369df1]{color:var(--smu-text-muted);font-size:12px;font-style:normal}@media(max-width:900px){.detail-head[data-v-38369df1]{display:grid;grid-template-columns:1fr}.subtitle-history-item[data-v-38369df1]{grid-template-columns:1fr;align-items:flex-start;flex-direction:column}.subtitle-history-actions[data-v-38369df1]{width:100%;justify-content:flex-end}.episode-row[data-v-38369df1]{grid-template-columns:auto auto 48px minmax(0,1fr)}.episode-row>.cc-btn[data-v-38369df1],.episode-row>.v-btn[data-v-38369df1]:not(.episode-expand-btn){justify-self:start}}.upload-dialog[data-v-bcea4927]{background:var(--smu-dialog-bg);color:var(--smu-text);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.dialog-title[data-v-bcea4927]{display:flex;align-items:center;justify-content:space-between;gap:12px}.target-option[data-v-bcea4927],.upload-body[data-v-bcea4927]{white-space:normal;overflow-wrap:anywhere}.dialog-actions[data-v-bcea4927]{padding:12px 18px}.dialog-actions-top[data-v-bcea4927]{flex-wrap:wrap;gap:8px;background:var(--smu-dialog-bar-bg)}.timeline-action[data-v-bcea4927]{display:flex;align-items:center}.dropzone[data-v-bcea4927]{position:relative;display:grid;gap:10px;justify-items:center;padding:30px 18px;border:1px dashed var(--smu-border-active);border-radius:24px;background:var(--smu-card-bg-soft);text-align:center;transition:transform .18s ease,border-color .18s ease,background .18s ease}.dropzone.dragging[data-v-bcea4927]{transform:translateY(-1px);border-color:var(--smu-accent);background:var(--smu-card-bg-active)}.dropzone-icon[data-v-bcea4927]{padding:6px 10px;border-radius:999px;background:var(--smu-accent);color:var(--smu-accent-text);font-size:12px;font-weight:900}.dropzone-title[data-v-bcea4927]{font-size:18px;font-weight:900}.dropzone-text[data-v-bcea4927],.support-row[data-v-bcea4927],.file-row span[data-v-bcea4927],.subtitle-source span[data-v-bcea4927],.output-name span[data-v-bcea4927]{color:var(--smu-text-muted);font-size:12px}.hidden-input[data-v-bcea4927]{display:none}.support-row[data-v-bcea4927]{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px}.support-row span[data-v-bcea4927]{padding:5px 9px;border-radius:999px;background:var(--smu-card-bg-soft)}.support-row span.ok[data-v-bcea4927]{background:var(--smu-success-soft);color:var(--smu-success-text)}.file-list[data-v-bcea4927],.preview-list[data-v-bcea4927]{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;margin-top:16px}.file-row[data-v-bcea4927],.preview-row[data-v-bcea4927]{border:1px solid var(--smu-border);border-radius:18px;background:var(--smu-card-bg)}.file-row[data-v-bcea4927]{display:flex;justify-content:space-between;gap:12px;align-items:center;padding:10px 12px}.file-row div[data-v-bcea4927],.subtitle-source[data-v-bcea4927],.output-name[data-v-bcea4927]{display:grid;grid-template-columns:minmax(0,1fr);gap:4px;min-width:0}.preview-head[data-v-bcea4927]{display:flex;justify-content:space-between;gap:12px;align-items:center}.section-kicker[data-v-bcea4927]{color:var(--smu-accent);font-size:12px;font-weight:900;letter-spacing:.12em;text-transform:uppercase}.batch-language[data-v-bcea4927]{display:grid;grid-template-columns:minmax(180px,1fr) auto;gap:10px;align-items:center;min-width:min(100%,360px)}.preview-row[data-v-bcea4927]{display:grid;grid-template-columns:auto minmax(160px,1fr) minmax(210px,1fr) 116px minmax(180px,1fr);gap:10px;align-items:center;padding:12px}.preview-row.disabled[data-v-bcea4927]{opacity:.58}.preview-row[data-v-bcea4927]>*{min-width:0}@media(max-width:900px){.upload-dialog .dialog-title[data-v-bcea4927],.upload-dialog .upload-body[data-v-bcea4927],.upload-dialog .dialog-actions-top[data-v-bcea4927]{padding:10px 12px}.upload-dialog .dialog-title[data-v-bcea4927]{font-size:1.05rem}.preview-row[data-v-bcea4927]{grid-template-columns:auto minmax(0,1fr)}.preview-row[data-v-bcea4927]>:nth-child(n+3){grid-column:1 / -1}.preview-head[data-v-bcea4927]{display:grid;grid-template-columns:minmax(0,1fr)}.batch-language[data-v-bcea4927]{min-width:0;grid-template-columns:minmax(0,1fr) auto}.upload-dialog .dialog-actions-top[data-v-bcea4927]{justify-content:space-between}.timeline-action[data-v-bcea4927]{flex:0 0 auto}.dialog-actions-top button[data-v-bcea4927],.batch-language button[data-v-bcea4927]{padding-inline:8px;min-width:0;min-height:40px;letter-spacing:normal}}.smu-mobile-page{--smu-mobile-edge: 16px;--smu-mobile-gap: 12px;--smu-mobile-radius: 12px;min-height:100%;padding:12px var(--smu-mobile-edge) calc(120px + env(safe-area-inset-bottom));background:rgb(var(--v-theme-background));color:var(--smu-text);font-family:LXGW WenKai Screen,\"Noto Serif SC\",PingFang SC,sans-serif}.smu-mobile-history{display:grid;gap:var(--smu-mobile-gap)}.smu-mobile-history-header{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:42px}.smu-mobile-history-header h2{margin:0;font-size:18px;font-weight:700}.smu-mobile-history .global-history-list{margin-top:0}.smu-mobile-dialog-card{min-height:100dvh;border-radius:0!important}.smu-mobile-dialog-card>.dialog-title{padding-top:max(16px,env(safe-area-inset-top))}.smu-mobile-dialog-card>.online-body,.smu-mobile-dialog-card>.upload-body{padding-bottom:max(24px,env(safe-area-inset-bottom))}@media(prefers-reduced-motion:reduce){.smu-mobile-page *,.smu-mobile-page *:before,.smu-mobile-page *:after{scroll-behavior:auto!important;transition-duration:.01ms!important;animation-duration:.01ms!important}}.v-dialog.smu-bottom-dialog{align-items:flex-end}.v-dialog.smu-bottom-dialog>.v-overlay__content{width:100%;max-height:85dvh;margin:0}:root[data-theme=glass] .smu-mobile-page{background:transparent}.smu-bottom-dialog .v-card-title.smu-sheet-title{display:flex;align-items:center;justify-content:space-between}.mobile-target-card[data-v-08cbc0d4]{display:grid;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere;gap:8px;padding:9px 10px 10px;border:1px solid var(--smu-border);border-radius:var(--smu-mobile-radius);background:var(--smu-card-bg-strong)}.mobile-target-card.selected[data-v-08cbc0d4]{border-color:var(--smu-border-active);background:var(--smu-card-bg-active)}.mobile-target-card.locked[data-v-08cbc0d4]{opacity:.72}.mobile-target-main[data-v-08cbc0d4],.mobile-target-summary[data-v-08cbc0d4],.mobile-target-actions[data-v-08cbc0d4],.mobile-target-meta[data-v-08cbc0d4],.mobile-subtitle-row[data-v-08cbc0d4],.mobile-subtitle-buttons[data-v-08cbc0d4]{display:flex;align-items:center}.mobile-target-summary[data-v-08cbc0d4]{flex:1;min-width:0;gap:8px;padding:2px 0 0;color:var(--smu-text);text-align:left}.mobile-target-copy[data-v-08cbc0d4]{display:grid;min-width:0;flex:1;gap:3px}.mobile-target-copy strong[data-v-08cbc0d4],.mobile-target-copy small[data-v-08cbc0d4]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mobile-target-check[data-v-08cbc0d4]{flex:0 0 36px}.mobile-target-copy strong[data-v-08cbc0d4]{font-size:14px}.mobile-target-embedded[data-v-08cbc0d4],.mobile-target-copy small[data-v-08cbc0d4]{color:var(--smu-text-muted);font-size:11px}.mobile-target-copy i[data-v-08cbc0d4]{color:var(--smu-error-text);font-size:11px;font-style:normal}.mobile-subtitle-count[data-v-08cbc0d4]{margin-inline-end:auto;min-height:40px;color:var(--smu-accent);font-size:12px;font-weight:700}.mobile-target-actions[data-v-08cbc0d4]{flex-wrap:wrap;justify-content:flex-end;gap:6px}.mobile-target-actions button[data-v-08cbc0d4]:not(.mobile-subtitle-count),.mobile-subtitle-buttons button[data-v-08cbc0d4]{width:40px;height:40px}.mobile-target-expanded[data-v-08cbc0d4]{display:grid;grid-template-columns:minmax(0,1fr);gap:8px;padding:9px;border-radius:8px;background:var(--smu-card-bg-soft)}.mobile-target-meta[data-v-08cbc0d4]{font-size:12px;flex-wrap:wrap;gap:5px}.mobile-target-meta span[data-v-08cbc0d4]{padding:3px 6px;border-radius:5px;background:rgba(var(--v-theme-surface),.68);color:var(--smu-text-muted);font-size:11px}.mobile-subtitle-list[data-v-08cbc0d4]{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}.mobile-subtitle-row[data-v-08cbc0d4]{flex-wrap:wrap;justify-content:flex-end;gap:8px;padding:8px;border:1px solid var(--smu-border);border-radius:8px;background:var(--smu-card-bg)}.mobile-subtitle-row>div[data-v-08cbc0d4]:first-child{display:grid;grid-template-columns:minmax(0,1fr);flex:1 1 190px;min-width:0;gap:3px}.mobile-subtitle-row span[data-v-08cbc0d4]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mobile-subtitle-row strong[data-v-08cbc0d4]{font-size:13px}.mobile-subtitle-row span[data-v-08cbc0d4]{color:var(--smu-text-muted);font-size:11px}.mobile-subtitle-buttons[data-v-08cbc0d4]{flex:0 0 auto;gap:1px}.mobile-detail[data-v-4ac654bf],.mobile-target-list[data-v-4ac654bf],.mobile-written-results[data-v-4ac654bf]{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--smu-mobile-gap);overflow-wrap:anywhere}.mobile-detail-header[data-v-4ac654bf],.mobile-selected-media[data-v-4ac654bf],.mobile-target-actions[data-v-4ac654bf],.mobile-target-list-head[data-v-4ac654bf],.mobile-written-row[data-v-4ac654bf]{display:flex;align-items:center}.mobile-detail-header[data-v-4ac654bf]{justify-content:space-between;min-height:42px}.mobile-detail-header>span[data-v-4ac654bf]{font-size:16px;font-weight:700}.mobile-selected-media[data-v-4ac654bf]{gap:12px;min-width:0}.mobile-detail-poster[data-v-4ac654bf]{display:grid;flex:0 0 58px;width:58px;height:78px;overflow:hidden;place-items:center;border-radius:10px;background:var(--smu-poster-bg);color:var(--smu-accent);font-size:11px}.mobile-detail-poster img[data-v-4ac654bf]{width:100%;height:100%;object-fit:cover}.mobile-selected-media h1[data-v-4ac654bf]{margin:3px 0 0;font-size:18px;line-height:1.28}.mobile-selected-media p[data-v-4ac654bf],.mobile-media-kind[data-v-4ac654bf]{margin:3px 0 0;color:var(--smu-text-muted);font-size:12px}.mobile-media-kind[data-v-4ac654bf]{color:var(--smu-accent);font-weight:700}.mobile-season-strip[data-v-4ac654bf]{display:flex;gap:8px;padding-bottom:2px;overflow-x:auto;scrollbar-width:none}.mobile-season-strip[data-v-4ac654bf]::-webkit-scrollbar{display:none}.mobile-season-strip button[data-v-4ac654bf]{display:inline-flex;flex:0 0 auto;gap:6px;align-items:center;min-height:34px;padding:7px 11px;border:1px solid var(--smu-border);border-radius:999px;background:var(--smu-card-bg);color:var(--smu-text-muted);font-size:12px;white-space:nowrap}.mobile-season-strip button.active[data-v-4ac654bf]{border-color:var(--smu-border-active);background:var(--smu-card-bg-active);color:var(--smu-accent)}.mobile-season-strip strong[data-v-4ac654bf]{color:inherit}.mobile-target-actions[data-v-4ac654bf]{flex-wrap:wrap;gap:6px}.mobile-target-actions button[data-v-4ac654bf]:not(:first-child){width:44px;height:44px}.mobile-target-actions button[data-v-4ac654bf]:first-child{flex:1 0 auto;padding-inline:8px;min-width:0;min-height:40px;letter-spacing:normal}.mobile-target-list-head[data-v-4ac654bf]{justify-content:space-between}.mobile-target-list-head h2[data-v-4ac654bf]{margin:0;font-size:16px}.mobile-target-list-head>span[data-v-4ac654bf]{color:var(--smu-text-muted);font-size:12px}.mobile-detail-empty[data-v-4ac654bf],.mobile-written-row[data-v-4ac654bf]{border:1px solid var(--smu-border);border-radius:var(--smu-mobile-radius);background:var(--smu-card-bg-strong)}.mobile-detail-empty[data-v-4ac654bf]{display:flex;justify-content:center;gap:10px;min-height:120px;align-items:center;padding:16px;color:var(--smu-text-muted);text-align:center}.mobile-written-row[data-v-4ac654bf]{display:grid;grid-template-columns:minmax(0,1fr);gap:3px;padding:11px 12px}.mobile-written-row span[data-v-4ac654bf],.mobile-written-row small[data-v-4ac654bf]{color:var(--smu-text-muted);font-size:12px}.mobile-bulk-sheet[data-v-4ac654bf]{padding-bottom:max(12px,env(safe-area-inset-bottom))}.mobile-bulk-actions[data-v-4ac654bf]{display:grid;gap:8px}.mobile-home[data-v-d0149c25]{display:grid;grid-template-columns:minmax(0,1fr);overflow-wrap:anywhere;gap:var(--smu-mobile-gap)}.mobile-overview[data-v-d0149c25],.mobile-quick-actions button[data-v-d0149c25],.mobile-media-row[data-v-d0149c25],.mobile-empty-state[data-v-d0149c25],.mobile-loading-state[data-v-d0149c25]{border:1px solid var(--smu-border);border-radius:var(--smu-mobile-radius);background:var(--smu-card-bg-strong)}.mobile-overview[data-v-d0149c25]{display:grid;gap:12px;padding:14px}.mobile-overview-head[data-v-d0149c25],.mobile-overview-stats[data-v-d0149c25],.mobile-capabilities[data-v-d0149c25],.mobile-section-heading[data-v-d0149c25],.mobile-media-row[data-v-d0149c25],.mobile-search-dock[data-v-d0149c25]{display:flex;align-items:center}.mobile-overview-head[data-v-d0149c25],.mobile-section-heading[data-v-d0149c25]{justify-content:space-between;gap:12px}.mobile-overview-label[data-v-d0149c25],.mobile-section-heading p[data-v-d0149c25],.mobile-media-copy small[data-v-d0149c25],.mobile-media-copy i[data-v-d0149c25]{color:var(--smu-text-muted);font-size:12px}.mobile-overview-head strong[data-v-d0149c25]{font-size:19px}.mobile-status-dot[data-v-d0149c25]{width:9px;height:9px;border-radius:50%;background:rgba(var(--v-theme-on-surface),.28)}.mobile-status-dot.active[data-v-d0149c25]{background:rgb(var(--v-theme-primary));box-shadow:0 0 0 5px rgba(var(--v-theme-primary),.12)}.mobile-overview-stats[data-v-d0149c25]{flex-wrap:wrap;gap:8px;color:var(--smu-text-muted);font-size:12px}.mobile-overview-stats span[data-v-d0149c25]:not(:last-child):after{margin-left:8px;color:var(--smu-border-strong);content:\"·\"}.mobile-overview-stats strong[data-v-d0149c25]{color:var(--smu-text)}.mobile-capabilities[data-v-d0149c25]{justify-content:space-between;padding-top:10px;border-top:1px solid var(--smu-border)}.mobile-capabilities span[data-v-d0149c25]{display:inline-flex;align-items:center;gap:4px;color:var(--smu-text-soft);font-size:12px}.mobile-capabilities .ready[data-v-d0149c25]{color:var(--smu-text)}.mobile-capabilities[data-v-d0149c25] .v-icon{color:var(--smu-text-soft);font-size:15px}.mobile-capabilities .ready[data-v-d0149c25] .v-icon{color:var(--smu-accent)}.mobile-quick-actions[data-v-d0149c25]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.mobile-quick-actions button[data-v-d0149c25]{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;min-height:62px;padding:10px;color:var(--smu-text);text-align:left}.mobile-quick-actions button>span[data-v-d0149c25]:not(.mobile-action-icon){font-size:13px;font-weight:600;line-height:1.4;text-wrap:balance}.mobile-action-icon[data-v-d0149c25]{display:grid;width:34px;height:34px;place-items:center;border-radius:9px;background:var(--smu-accent-soft);color:var(--smu-accent)}.mobile-media-section[data-v-d0149c25]{display:grid;gap:8px}.mobile-section-heading h2[data-v-d0149c25]{margin:0;font-size:16px}.mobile-section-heading>div[data-v-d0149c25]{min-width:0}.mobile-section-heading p[data-v-d0149c25]{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin:3px 0 0}.mobile-section-heading>span[data-v-d0149c25]{color:var(--smu-text-muted);font-size:12px}.mobile-media-list[data-v-d0149c25]{display:grid;gap:8px}.mobile-media-row[data-v-d0149c25]{width:100%;gap:12px;padding:10px;color:var(--smu-text);text-align:left}.mobile-poster[data-v-d0149c25]{position:relative;flex:0 0 72px;width:72px;height:102px;overflow:hidden;border-radius:10px;background:var(--smu-poster-bg)}.mobile-poster img[data-v-d0149c25]{width:100%;height:100%;object-fit:cover}.mobile-poster>span[data-v-d0149c25]{display:grid;width:100%;height:100%;place-items:center;color:var(--smu-accent);font-size:11px}.mobile-poster em[data-v-d0149c25]{position:absolute;bottom:5px;left:5px;padding:2px 5px;border-radius:4px;background:#000000a3;color:#fff;font-size:10px;font-style:normal}.mobile-media-copy[data-v-d0149c25]{display:grid;min-width:0;flex:1;gap:4px}.mobile-media-copy strong[data-v-d0149c25]{display:-webkit-box;overflow:hidden;-webkit-box-orient:vertical;-webkit-line-clamp:2;font-size:15px;line-height:1.3}.mobile-media-copy i[data-v-d0149c25]{width:max-content;max-width:100%;overflow:hidden;padding:3px 6px;border-radius:6px;background:var(--smu-card-bg-soft);font-style:normal;text-overflow:ellipsis;white-space:nowrap}.mobile-media-row[data-v-d0149c25]>.v-icon{color:var(--smu-text-soft)}.mobile-empty-state[data-v-d0149c25],.mobile-loading-state[data-v-d0149c25]{display:flex;justify-content:center;gap:10px;min-height:132px;align-items:center;padding:16px;color:var(--smu-text-muted);text-align:center}.mobile-load-more[data-v-d0149c25]{margin-top:4px}.mobile-search-dock[data-v-d0149c25]{position:fixed;z-index:8;right:max(var(--smu-mobile-edge),env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));left:max(var(--smu-mobile-edge),env(safe-area-inset-left));gap:4px;min-height:52px;padding:4px 5px 4px 10px;border:1px solid rgba(var(--v-theme-on-surface),.12);border-radius:999px;background:rgba(var(--v-theme-surface),.88);box-shadow:0 10px 28px #0000002e;-webkit-backdrop-filter:blur(28px);backdrop-filter:blur(28px)}.mobile-search-dock[data-v-d0149c25]>*{min-width:0}.mobile-search-dock[data-v-d0149c25] input{text-overflow:ellipsis}.mobile-filter-sheet[data-v-d0149c25]{padding-bottom:max(12px,env(safe-area-inset-bottom))}.mobile-filter-options[data-v-d0149c25]{display:grid;gap:8px}@supports not (backdrop-filter: blur(1px)){.mobile-search-dock[data-v-d0149c25]{background:rgb(var(--v-theme-surface))}}.subtitle-upload-page[data-v-7534ea68]{min-height:100%;padding:24px;background:var(--smu-page-bg);color:var(--smu-text);font-family:LXGW WenKai Screen,\"Noto Serif SC\",PingFang SC,sans-serif}.root-tabs[data-v-7534ea68]{display:flex;gap:8px;margin-bottom:14px}.root-tabs button[data-v-7534ea68]{padding:9px 16px;border:1px solid var(--smu-border);border-radius:999px;background:var(--smu-card-bg);color:var(--smu-text-muted);font-weight:900}.root-tabs button.active[data-v-7534ea68]{border-color:var(--smu-border-active);background:var(--smu-card-bg-active);color:var(--smu-accent);box-shadow:inset 0 -3px 0 var(--smu-accent)}.media-stage[data-v-7534ea68],.episode-stage[data-v-7534ea68]{display:grid;gap:16px}@media(max-width:900px){.subtitle-upload-page[data-v-7534ea68]{padding:14px}}\n";
    if (!style.isConnected) document.head.appendChild(style);
  }
  const enabled = ref2(false);
  let changed = false;
  sdk.request("/plugins/").then((response) => {
    var _a, _b;
    const item = (_a = response.items) == null ? void 0 : _a.find((row) => row.id === pluginId);
    if (!changed) enabled.value = !!((item == null ? void 0 : item.enabled) && ((_b = item.config) == null ? void 0 : _b.dashboard_widget));
  }).catch(() => {
  });
  const toast = Object.fromEntries(["success", "error", "warning", "info"].map((tone) => [
    tone,
    (title) => sdk.ui.notify({ title, tone })
  ]));
  async function call(path, method, data) {
    var _a;
    const [route, query] = path.split("?");
    const action = route.startsWith("plugin/form/") ? "config" : route.replace(/^plugin\/[^/]+\//, "").replaceAll("/", "_");
    const options = { method };
    if (data instanceof FormData) {
      const files = data.getAll("files");
      if (files.reduce((size, file) => size + file.size, 0) > 50 * 1024 * 1024) throw new Error("上传总量超过 50 MiB");
      const parts = [];
      for (const file of files) {
        if (file.size < 256 * 1024 && files.length === 1) {
          parts.push(await encode(file));
          continue;
        }
        let upload, offset = 0;
        if (!file.size) throw new Error("上传文件为空");
        while (offset < file.size) {
          const { content } = await encode(file.slice(offset, offset + 256 * 1024));
          const next = await call("upload_chunk", "POST", { content, upload, offset });
          if (!((_a = next.data) == null ? void 0 : _a.upload) || next.data.offset <= offset) throw new Error("上传分片失败");
          ({ upload, offset } = next.data);
        }
        parts.push({ name: file.name, upload, size: file.size });
      }
      data = { target_ids: data.get("target_ids"), files: parts };
    }
    if (method === "POST") {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify({ ...data, _cc_defer: true });
    }
    let result = await sdk.request(base + "/api/" + action + (query ? "?" + query : ""), options);
    while (result == null ? void 0 : result.pending_operation) {
      await new Promise((resolve) => setTimeout(resolve, 1200));
      result = await sdk.request(base + "/api/operation_result", {
        method: "POST",
        headers: options.headers,
        body: JSON.stringify({ operation: result.pending_operation })
      });
    }
    if ((result == null ? void 0 : result.success) === false) throw new Error(result.message || "字幕操作失败");
    return result;
  }
  const api = {
    get: (path) => call(path, "GET"),
    post: (path, data) => call(path, "POST", data),
    async put(_, config) {
      const result = await sdk.request(base, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config })
      });
      if ((result == null ? void 0 : result.success) === false) throw new Error(result.message || "保存失败");
      changed = true;
      enabled.value = !!config.dashboard_widget;
      return { success: true };
    }
  };
  const component = defineComponent({
    name: "HyruleSubtitles",
    inheritAttrs: false,
    setup() {
      provide("moviepilot:toast", toast);
      const provider = resolveComponent2("VDefaultsProvider");
      const defaults = { VSwitch: { inset: false }, VSelect: { class: "" }, VTextField: { class: "" }, VTextarea: { class: "" } };
      return () => h(provider, { defaults }, { default: () => h(AppPage, { api, pluginId }) });
    }
  });
  sdk.registerContribution({ pluginId, slot: "plugin.statistics", key: "hyrule-overview", presentation: "dialog", component });
  sdk.registerEditor({
    domain: "plugin",
    key: pluginId,
    component: defineComponent({
      name: "HyruleSettings",
      inheritAttrs: false,
      props: ["modelValue", "disabled"],
      emits: ["update:modelValue"],
      setup(props, { emit }) {
        const root = ref2(null);
        const saving = ref2(false);
        const initialConfig = { ...props.modelValue };
        const close = () => {
          var _a, _b, _c;
          return (_c = (_b = (_a = root.value) == null ? void 0 : _a.closest(".standard-config-dialog")) == null ? void 0 : _b.querySelector(".standard-config-dialog-header .app-dialog-close")) == null ? void 0 : _c.click();
        };
        async function save(config) {
          if (props.disabled || saving.value) return;
          saving.value = true;
          try {
            await api.put("", config);
            toast.success("字幕配置已保存");
            close();
          } catch (error) {
            toast.error(error.message || "保存配置失败");
          } finally {
            saving.value = false;
          }
        }
        return () => h("div", { ref: root, style: "min-width:0;grid-column:1/-1" }, [
          h(Config, {
            initialConfig,
            saving: props.disabled || saving.value,
            onChange: (value) => emit("update:modelValue", value),
            onSave: save,
            onClose: close
          })
        ]);
      }
    })
  });
  sdk.registerContribution({
    pluginId,
    slot: "dashboard.widget",
    key: "hyrule-queue",
    order: 48,
    when: () => enabled.value,
    component: defineComponent({
      name: "HyruleQueueWidget",
      setup() {
        const data = ref2(null);
        const error = ref2(false);
        async function load() {
          try {
            data.value = (await api.get("status")).data;
            error.value = false;
          } catch {
            error.value = true;
          }
        }
        onMounted2(load);
        return () => {
          var _a, _b, _c, _d, _e, _f;
          return h("section", { style: "padding:16px" }, [
            h("button", { type: "button", onClick: load, title: "刷新字幕状态" }, "海拉鲁字幕大师 ↻"),
            h("div", { style: "display:flex;gap:16px;flex-wrap:wrap;margin-top:12px" }, error.value ? "加载失败，点击标题重试" : [["媒体", (_b = (_a = data.value) == null ? void 0 : _a.index) == null ? void 0 : _b.media_count], ["视频", (_d = (_c = data.value) == null ? void 0 : _c.index) == null ? void 0 : _d.entry_count], ["处理中", (_f = (_e = data.value) == null ? void 0 : _e.auto_transfer_queue) == null ? void 0 : _f.active]].map(
              ([label, value]) => h("div", {}, [h("strong", { style: "display:block;font-size:1.4rem" }, String(value ?? "–")), h("small", {}, label)])
            ))
          ]);
        };
      }
    })
  });
}
export {
  install
};
