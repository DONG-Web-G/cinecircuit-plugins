<script setup>
import { inject, nextTick, onMounted, reactive, ref } from 'vue'
import { mdiAccountCogOutline, mdiClose, mdiDatabaseEyeOutline } from '@mdi/js'

defineOptions({ inheritAttrs: false })
const props = defineProps({ modelValue: Object, api: Object, disabled: Boolean })
const toast = inject('cc:toast')
const root = ref(null)
const body = ref(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const advanced = ref(false)
const options = reactive({})
let initialOptions
const policy = ref(null)
const lists = ['allowed_servers', 'whitelist', 'blacklist', 'approval_bypass_users']
let original

async function load() {
  loading.value = true
  error.value = ''
  try {
    const result = await props.api.get('config')
    if (!result?.success || !result.data) {
      error.value = result?.message || '无法读取策略，请确认插件已启用。'
      return
    }
    const { cc_options, ...draft } = result.data
    initialOptions = { ...(cc_options || props.modelValue), telegram_bot_token: '', telegram_bot_token_clear: false }
    Object.assign(options, initialOptions)
    original = { ...draft }
    for (const key of lists) draft[key] = (draft[key] || []).join(', ')
    policy.value = draft
  } catch {
    error.value = '读取策略失败，请确认插件已启用后重试。'
  } finally {
    loading.value = false
  }
}
onMounted(load)

function parseList(raw) {
  return [...new Set((raw || '').split(/[,，\n]/).map(value => value.trim()).filter(Boolean))]
}

// CC 1.6.3 gives editors a v-model but no dialog controls. Only use this editor's host.
function hostControl(selector) {
  return root.value?.closest('.standard-config-dialog')?.querySelector(selector)
}
function close() {
  const button = hostControl('.standard-config-dialog-header .app-dialog-close')
  if (!button || button.disabled) return false
  button.click()
  return true
}
async function showStatistics() {
  const card = document.querySelector('.installed-section .plugin-library-card__card-action[aria-label="查看 Emby 用户管理 数据统计"]')
  if (!card || !close()) return toast.info('请关闭配置并点击已安装的 Emby 用户管理卡片。')
  await nextTick()
  card.click()
}

async function toggleAdvanced() {
  advanced.value = !advanced.value
  await nextTick()
  body.value.scrollTop = 0
}

async function save() {
  if (saving.value || !policy.value || props.disabled) return
  const draft = { ...policy.value }
  for (const key of lists) draft[key] = parseList(draft[key])
  draft.approval_tg_chat_id = (draft.approval_tg_chat_id || '').trim()
  const changed = Object.keys(options).some(key => options[key] !== initialOptions[key])
  saving.value = true
  try {
    if (JSON.stringify(draft) !== JSON.stringify(original)) {
      const result = await props.api.post('config', draft)
      if (!result?.success) return toast.error(result?.message || '保存策略失败')
      original = result.data
      policy.value.revision = result.data.revision
      if (changed) toast.success('准入与审批策略已保存，正在保存 CC 设置')
    }
    if (changed) {
      // Keep secrets under CC's native validation, masking and clearing rules.
      await props.api.saveOptions({ ...options })
      options.telegram_bot_token = ''
    }
    toast.success('配置已保存')
    close()
  } catch {
    toast.error('保存失败，请检查配置并重试')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div ref="root" class="emby-config">
    <div class="emby-config__header">
      <div class="emby-config__title">
        <v-icon :icon="[mdiAccountCogOutline]" size="20" color="primary" />
        <span>Emby 用户管理配置</span>
      </div>
      <v-spacer />
      <v-btn size="small" variant="text" :aria-expanded="advanced" @click="toggleAdvanced">
        {{ advanced ? '收起设置' : 'CC 设置' }}
      </v-btn>
      <v-btn :icon="[mdiClose]" variant="text" size="small" rounded="lg" aria-label="关闭" :disabled="saving" @click="close" />
    </div>
    <div ref="body" class="emby-config__body" :inert="saving || disabled || undefined">
      <div v-if="loading">正在加载配置…</div>
      <div v-else-if="error" role="alert">
        {{ error }} <v-btn size="small" @click="load">重试</v-btn>
      </div>
      <template v-if="policy">
        <div class="emby-settings-group">
          <div class="emby-settings-row">
            <div class="emby-settings-row__meta">
              <div class="emby-settings-row__title">打开组件</div>
              <div class="emby-settings-row__desc">在仪表盘「插件组件」中查看准入分布、订阅和待审批申请</div>
            </div>
            <v-switch aria-label="打开组件" v-model="options.dashboard_widget" color="primary" inset density="compact" hide-details />
          </div>
        </div>
        <template v-if="advanced">
          <div class="emby-config__section-label">CC 账号权限与通知</div>
          <div class="emby-settings-group">
            <div class="emby-settings-row">
              <div class="emby-settings-row__meta">
                <div class="emby-settings-row__title">允许管理同名 CC 普通账号</div>
                <div class="emby-settings-row__desc">允许停用或删除同名账号、清理订阅。操作前请确认账号归属。</div>
              </div>
              <v-switch aria-label="允许管理同名 CC 普通账号" v-model="options.manage_cc" color="primary" inset density="compact" hide-details />
            </div>
            <div class="emby-settings-row">
              <div class="emby-settings-row__meta">
                <div class="emby-settings-row__title">允许修改 Emby 账号</div>
                <div class="emby-settings-row__desc">允许管理员创建、修改和删除 Emby 账号及权限。</div>
              </div>
              <v-switch aria-label="允许修改 Emby 账号" v-model="options.manage_emby" color="primary" inset density="compact" hide-details />
            </div>
            <div class="emby-settings-row">
              <div class="emby-settings-row__meta">允许发送审批通知</div>
              <v-switch aria-label="允许发送审批通知" v-model="options.notification_enabled" color="primary" inset density="compact" hide-details />
            </div>
          </div>
          <v-text-field v-model="options.telegram_bot_token" type="password" autocomplete="new-password"
            :disabled="options.telegram_bot_token_clear" variant="outlined" density="compact"
            :label="options.telegram_bot_token_configured ? 'Telegram 审批专用 Bot Token（已设置，留空保留）' : 'Telegram 审批专用 Bot Token'"
            hint="仅使用独立机器人，请勿复用 CC 正在收消息的 Bot。" persistent-hint />
          <v-checkbox v-if="options.telegram_bot_token_configured" v-model="options.telegram_bot_token_clear"
            label="清除已保存的 Bot Token" density="compact" hide-details
            @update:model-value="value => { if (value) options.telegram_bot_token = '' }" />
        </template>
        <div class="emby-config__section-label">准入控制</div>
        <div class="emby-settings-group">
          <div class="emby-settings-row">
            <div class="emby-settings-row__meta">
              <div class="emby-settings-row__title">启用准入控制</div>
              <div class="emby-settings-row__desc">仅校验 /emby_request 申请，不拦截 CC 原生登录或订阅</div>
            </div>
            <v-switch aria-label="启用准入控制" v-model="policy.enabled" color="primary" inset density="compact" hide-details />
          </div>
          <div class="emby-settings-row">
            <div class="emby-settings-row__meta">
              <div class="emby-settings-row__title">允许 Emby 管理员提交申请</div>
              <div class="emby-settings-row__desc">关闭后仅普通 Emby 账号可通过准入校验</div>
            </div>
            <v-switch aria-label="允许 Emby 管理员提交申请" v-model="policy.allow_emby_admin" color="primary" inset density="compact" hide-details />
          </div>
        </div>

        <v-select
          v-model="policy.allow_mode"
          :items="[
            { title: '全部允许', value: 'all' },
            { title: '白名单模式', value: 'whitelist' },
            { title: '黑名单模式', value: 'blacklist' },
          ]"
          item-title="title"
          item-value="value"
          label="准入模式"
          variant="outlined"
          density="compact"
          hide-details="auto"
        />
        <v-text-field
          v-model="policy.allowed_servers"
          label="允许申请的 Emby 实例名称（多个用逗号分隔，留空表示全部）"
          variant="outlined"
          density="compact"
          hide-details="auto"
        />
        <v-textarea
          v-model="policy.whitelist"
          label="允许申请的白名单用户名（逗号或换行分隔）"
          variant="outlined"
          rows="2"
          density="compact"
          hide-details="auto"
        />
        <v-textarea
          v-model="policy.blacklist"
          label="禁止申请的黑名单用户名（逗号或换行分隔）"
          variant="outlined"
          rows="2"
          density="compact"
          hide-details="auto"
        />

        <div class="emby-config__section-label mt-1">普通用户订阅审批</div>
        <div class="emby-settings-group">
          <div class="emby-settings-row">
            <div class="emby-settings-row__meta">
              <div class="emby-settings-row__title">开启订阅审批</div>
              <div class="emby-settings-row__desc">普通用户通过 /emby_request 申请订阅时，审批通过后才提交到 CC</div>
            </div>
            <v-switch aria-label="开启订阅审批" v-model="policy.subscribe_approval_enabled" color="primary" inset density="compact" hide-details />
          </div>
          <div class="emby-settings-row">
            <div class="emby-settings-row__meta">
              <div class="emby-settings-row__title">推送 Telegram 审批卡片</div>
              <div class="emby-settings-row__desc">发送带海报、简介与「通过并提交 CC / 标记手动入库 / 拒绝申请」按钮通知</div>
            </div>
            <v-switch aria-label="推送 Telegram 审批卡片" v-model="policy.approval_notify_telegram" color="primary" inset density="compact" hide-details />
          </div>
        </div>

        <v-text-field
          v-model="policy.approval_tg_chat_id"
          label="审批通知 Telegram Chat ID（可选，留空发给首个已绑定的可用管理员）"
          variant="outlined"
          density="compact"
          hide-details="auto"
        />
        <v-textarea
          v-model="policy.approval_bypass_users"
          label="免审批直通用户名单（逗号或换行分隔，名单内用户订阅直接提交 CC）"
          variant="outlined"
          rows="2"
          density="compact"
          hide-details="auto"
        />
      </template>
    </div>

    <div class="emby-config__footer" :inert="saving || undefined">
      <v-btn
        size="small"
        variant="outlined"
        rounded="lg"
        :prepend-icon="[mdiDatabaseEyeOutline]"
        @click="showStatistics"
      >
        查看用户与审批
      </v-btn>
      <v-spacer />
      <v-btn size="small" variant="text" color="primary" rounded="lg" @click="close">取消</v-btn>
      <v-btn size="small" color="primary" variant="flat" rounded="lg" @click="save" :loading="saving" :disabled="!policy || disabled">保存</v-btn>
    </div>
  </div>
</template>

<style scoped>
.emby-config {
  --eum-accent: #eb185e;
  --v-theme-primary: 235, 24, 94;
  flex: 1;
  min-height: 0;
  max-height: calc(100dvh - 48px);
  font-size: 13.5px;
  display: flex;
  flex-direction: column;
  color: rgb(var(--v-theme-on-surface));
  background-color: rgb(var(--v-theme-surface));
}

.emby-config :deep(.v-field) {
  border-radius: 8px;
}

.emby-config__header {
  position: sticky;
  top: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 50px;
  height: 50px;
  padding: 0 18px;
  background-color: rgb(var(--v-theme-surface));
  border-bottom: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}

.emby-config__title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 15px;
  font-weight: 600;
}

.emby-config__body {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px;
}

.emby-config__section-label {
  color: rgb(var(--v-theme-primary));
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.emby-settings-group {
  border: 1px solid rgba(var(--v-theme-on-surface), 0.085);
  border-radius: 10px;
  background: rgba(var(--v-theme-on-surface), 0.02);
  overflow: hidden;
  flex-shrink: 0;
}

.emby-settings-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 14px;
}

.emby-settings-row + .emby-settings-row {
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.065);
}

.emby-settings-row__meta {
  min-width: 0;
  flex: 1 1 auto;
}

.emby-settings-row__title {
  font-size: 13.5px;
  font-weight: 500;
  line-height: 1.35;
}

.emby-settings-row__desc {
  margin-top: 2px;
  color: rgba(var(--v-theme-on-surface), 0.56);
  font-size: 12px;
  line-height: 1.4;
}

.emby-config__footer {
  flex-shrink: 0;
  position: sticky;
  bottom: 0;
  z-index: 3;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 18px 12px;
  background-color: rgb(var(--v-theme-surface));
  border-top: 1px solid rgba(var(--v-theme-on-surface), 0.08);
}
.emby-settings-row :deep(.v-switch) { flex: 0 0 auto; }
.emby-config__body > :deep(.v-input) { flex: 0 0 auto; }
.emby-config :deep(.v-field__input), .emby-config :deep(.v-field-label) { font-size: 13px; }
.emby-config :deep(.v-text-field:not(.v-textarea) .v-field) {
  --v-input-control-height: 32px;
  --v-field-input-padding-top: 4px;
  --v-field-input-padding-bottom: 4px;
}
.emby-config :deep(.v-field:not(.v-field--focused) .v-field__outline) { opacity: .36; }
.emby-config :deep(.v-field-label) { opacity: .93; }
.emby-config :deep(.text-primary) { color: var(--eum-accent) !important; }
.emby-config :deep(.bg-primary) { background: var(--eum-accent) !important; color: white !important; }
.emby-settings-row :deep(.v-switch__track) {
  height: 16px;
  min-width: 28px;
  background: #393c45;
  opacity: 1;
}
.emby-settings-row :deep(.v-selection-control--dirty .v-switch__track) { background: var(--eum-accent) !important; }
.emby-settings-row :deep(.v-switch__thumb) {
  height: 12px;
  width: 12px;
  background: #fff;
  transform: none;
}
.emby-settings-row :deep(.v-switch .v-selection-control__input) { transform: translateX(-6px); }
.emby-settings-row :deep(.v-switch .v-selection-control--dirty .v-selection-control__input) { transform: translateX(6px); }
.emby-settings-row :deep(.v-switch .v-selection-control) { min-height: 36px; }
:global(.v-theme--dark .emby-config) { --v-theme-surface: 24, 25, 29; }
:global(.v-theme--dark .emby-config .v-field) { background: #111216 !important; }
.emby-config :deep(.v-textarea .v-field) { --v-textarea-control-height: 54px; }
.emby-config :deep(.v-field) { background: rgba(var(--v-theme-on-surface), 0.025); }
.emby-config :deep(.v-btn) { text-transform: none; letter-spacing: normal; }
@media (max-width: 600px) {
  .emby-config { max-height: 100dvh; }
  .emby-settings-row { padding-inline: 12px 18px; }
  .emby-config__header, .emby-config__footer { padding-inline: 10px; gap: 2px; }
  .emby-config__body { padding: 12px; }
  .emby-config__title { gap: 4px; font-size: 14px; }
  .emby-config__footer :deep(.v-btn) { min-width: 46px; padding-inline: 8px; }
}
</style>

<style>
/* Scope host overrides to the one form containing this editor. */
.standard-config-dialog:has(.plugin-config-form .emby-config) { border-radius: 14px; }
.standard-config-dialog:has(.plugin-config-form .emby-config) > :is(
  .standard-config-dialog-header, .v-divider, .standard-config-dialog-actions
) { display: none !important; }
.standard-config-dialog:has(.plugin-config-form .emby-config) > .standard-config-dialog-content {
  padding: 0 !important;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.plugin-config-form:has(.emby-config) {
  display: flex !important;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}
</style>
