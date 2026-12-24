import {
  mdiAccountGroupOutline, mdiAccountCheckOutline, mdiBookmarkMultipleOutline,
  mdiClipboardClockOutline, mdiClose, mdiRefresh, mdiChevronRight,
} from '@mdi/js'
import './dashboard.css'

const segments = [
  ['allowed', '准入通过', '#28bf9f'],
  ['blocked', '准入拦截', '#f3a647'],
  ['disabled', '已禁用', '#8a96ac'],
]

export function installDashboard(sdk, pluginId, api, statistics) {
  const { h, ref, defineComponent, onMounted, resolveComponent } = sdk.vue
  const enabled = ref(false)
  let revision = 0
  const apply = value => {
    revision++
    enabled.value = value === true
  }
  // Ignore a slow bootstrap read if the editor has already saved a new setting.
  api.get('widget_status').then(res => {
    if (!revision && res?.success) apply(res.data.enabled)
  }).catch(() => {}) // Keep the outlet hidden until the server confirms opt-in.

  const icon = (path, size = 16) => h('svg', {
    viewBox: '0 0 24 24', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true',
  }, [h('path', { d: path })])
  const button = (cls, label, click, children, extra = {}) => h('button', {
    type: 'button', class: cls, 'aria-label': label, onClick: click, ...extra,
  }, children)

  const component = defineComponent({
    name: 'EmbyDashboard',
    inheritAttrs: false,
    setup() {
      const dialog = resolveComponent('VDialog')
      const card = resolveComponent('VCard')
      const content = resolveComponent('VCardText')
      const summary = ref(null)
      const loading = ref(false)
      const error = ref(false)
      const target = ref('')
      const open = key => { target.value = key }
      const refresh = async () => {
        if (loading.value || !enabled.value) return
        loading.value = true
        error.value = false
        try {
          const result = await api.get('dashboard')
          if (!result?.success || !result.data) throw Error()
          summary.value = result.data
        } catch {
          error.value = true
        } finally {
          loading.value = false
        }
      }
      onMounted(refresh)
      const close = () => {
        if (!target.value) return
        target.value = ''
        refresh()
      }
      function ring(data) {
        let offset = 0
        const circles = []
        const gap = segments.filter(([key]) => data[key] > 0).length > 1 ? 1.25 : 0
        for (const [key, , color] of segments) {
          if (!data[key]) continue
          const portion = 100 * data[key] / data.total
          const length = portion - Math.min(gap, portion * 0.2)
          circles.push(h('circle', {
            key, cx: 50, cy: 50, r: 44, pathLength: 100, stroke: color,
            'stroke-dasharray': length + ' ' + (100 - length), 'stroke-dashoffset': -offset,
          }))
          offset += portion
        }
        return button('eum-ring', '查看全部用户 ' + data.total, () => open('users'), [
          h('svg', { viewBox: '0 0 100 100', fill: 'none', 'stroke-width': 8, 'aria-hidden': 'true' }, [
            h('circle', { cx: 50, cy: 50, r: 44, stroke: 'var(--eum-track)' }), ...circles,
          ]),
          h('strong', { style: { fontSize: data.total > 999 ? '17px' : '25px' } }, String(data.total)),
          h('span', {}, '全部用户'),
        ])
      }
      function metric(data, key, label, path, tab) {
        const children = [icon(path), h('span', {}, label), h('strong', {}, String(data[key]))]
        if (!tab) return h('div', { class: 'eum-metric' }, children)
        return button('eum-metric' + (key === 'pending' && data[key] ? ' eum-attention' : ''),
          label + ' ' + data[key], () => open(tab), children)
      }
      function details() {
        return h(dialog, {
          modelValue: true, width: 'min(1160px, 96vw)', scrollable: true,
          'onUpdate:modelValue': value => { if (!value) close() },
        }, () => h(card, { class: 'eum-details' }, () => [
          h('header', { class: 'eum-details-head' }, [
            h('strong', {}, 'Emby 用户管理 · 数据统计'),
            button('eum-icon-button', '关闭数据统计', close, [icon(mdiClose, 19)]),
          ]),
          h(content, {}, () => h(statistics, { navKey: target.value })),
        ]))
      }
      return () => {
        const data = summary.value
        const warn = error.value || (data && (!data.servers || data.available < data.servers))
        const status = error.value ? (data ? '刷新失败 · 上次数据' : '加载失败')
          : !data ? '加载中' : !data.servers ? '未配置实例'
          : data.available < data.servers ? '仅读取 ' + data.available + '/' + data.servers + ' 实例'
          : data.available + ' 个实例已连接'
        const compact = error.value ? '刷新失败' : !data ? '加载中' : !data.servers ? '未配置'
          : data.available + '/' + data.servers + ' 在线'
        return h('article', { class: 'eum-dashboard dw2-root', 'aria-label': 'Emby 用户管理', 'aria-busy': loading.value }, [
          h('header', { class: 'eum-head' }, [
            h('span', { class: 'eum-mark' }, [icon(mdiAccountGroupOutline, 18)]),
            h('strong', {}, 'Emby 用户管理'),
            h('span', { class: 'eum-status' + (warn ? ' eum-warn' : ''), role: 'status', title: status }, [
              h('span', { class: 'eum-status-full' }, status),
              h('span', { class: 'eum-status-compact' }, compact),
            ]),
            button('eum-icon-button', '刷新用户统计', refresh, [icon(mdiRefresh, 17)], { disabled: loading.value }),
          ]),
          ...(data ? [
            h('div', { class: 'eum-breakdown' }, [
              ring(data),
              h('div', { class: 'eum-legend' }, segments.map(([key, label, color]) =>
                button('eum-row', label + ' ' + data[key], () => open(key), [
                  h('i', { style: { background: color } }), h('span', {}, label),
                  h('strong', {}, String(data[key])), icon(mdiChevronRight, 14),
                ], { key })
              )),
            ]),
            h('div', { class: 'eum-metrics' }, [
              metric(data, 'registered', '已关联 CC', mdiAccountCheckOutline, 'registered'),
              metric(data, 'subscriptions', '订阅', mdiBookmarkMultipleOutline),
              metric(data, 'pending', '待审批', mdiClipboardClockOutline, 'approvals'),
            ]),
          ] : [h('div', { class: 'eum-empty' }, error.value
            ? [button('eum-retry', '重试', refresh, '重新加载统计')] : '正在读取用户统计…')]),
          target.value ? details() : null,
        ])
      }
    },
  })
  sdk.registerContribution({
    pluginId, slot: 'dashboard.widget', key: 'embyusermanager-dashboard-widget',
    order: 40, when: () => enabled.value, component,
  })
  return apply
}
