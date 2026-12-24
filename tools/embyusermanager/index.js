import { installDashboard } from './dashboard.js'
import Config from './Config.vue'
import AppPage from './AppPage.vue'

const pluginId = 'embyusermanager'
export function install(sdk) {
  const { defineComponent, h, provide, resolveComponent } = sdk.vue
  if (typeof document !== 'undefined') {
    const styleId = 'cc-embyusermanager-styles'
    const style = document.getElementById(styleId) || document.createElement('style')
    style.id = styleId
    style.textContent = '__CC_CSS__'
    if (!style.isConnected) document.head.appendChild(style)
  }
  const toast = Object.fromEntries(['success', 'error', 'warning', 'info'].map(tone => [
    tone, title => sdk.ui.notify({ title, tone }),
  ]))
  const endpoint = path => '/plugins/' + pluginId + '/api/' +
    path.replace(/^plugin\/[^/]+\//, '').replace(/[/-]/g, '_')
  const api = {
    async saveOptions(config) {
      await sdk.request('/plugins/' + pluginId, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ config }),
      })
      setWidgetEnabled(config.dashboard_widget)
    },
    get(path, { params } = {}) {
      return sdk.request(endpoint(path) + (params ? '?' + new URLSearchParams(params) : ''), { method: 'GET' })
    },
    post(path, data) {
      return sdk.request(endpoint(path), {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      })
    },
  }
  const component = defineComponent({
    name: 'EmbyUsersPage',
    props: { navKey: String },
    inheritAttrs: false,
    setup(props) {
      provide('cc:toast', toast)
      const defaults = {
        VSwitch: { inset: false },
        VTextField: { class: '' }, VSelect: { class: '' }, VTextarea: { class: '' },
      }
      const provider = resolveComponent('VDefaultsProvider')
      return () => h(provider, { defaults }, { default: () => h(AppPage, { api, pluginId, navKey: props.navKey }) })
    },
  })
  sdk.registerContribution({
    pluginId, slot: 'plugin.statistics', key: 'embyusermanager-overview',
    presentation: 'dialog', component,
  })
  const setWidgetEnabled = installDashboard(sdk, pluginId, api, component)
  sdk.registerEditor({
    domain: 'plugin', key: pluginId,
    component: defineComponent({
      name: 'EmbyConfigEditor',
      inheritAttrs: false,
      setup(_, { attrs }) {
        provide('cc:toast', toast)
        return () => h(Config, { ...attrs, api })
      },
    }),
  })
}
