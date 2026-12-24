import Config from './Config.vue'
import AppPage from './AppPage.vue'

const pluginId = 'embyusermanager'
export function install(sdk) {
  const { defineComponent, h, provide, resolveComponent } = sdk.vue
  const styleId = 'cc-embyusermanager-styles'
  const style = document.getElementById(styleId) || document.createElement('style')
  style.id = styleId
  style.textContent = '__CC_CSS__'
  if (!style.isConnected) document.head.appendChild(style)
  const toast = Object.fromEntries(['success', 'error', 'warning', 'info'].map(tone => [
    tone, title => sdk.ui.notify({ title, tone }),
  ]))
  const endpoint = path => '/plugins/' + pluginId + '/api/' +
    path.replace(/^plugin\/[^/]+\//, '').replace(/[/-]/g, '_')
  const api = {
    saveOptions(config) {
      return sdk.request('/plugins/' + pluginId, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ config }),
      })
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
    setup() {
      provide('cc:toast', toast)
      const defaults = {
        VSwitch: { inset: false },
        VTextField: { class: '' }, VSelect: { class: '' }, VTextarea: { class: '' },
      }
      const provider = resolveComponent('VDefaultsProvider')
      return () => h(provider, { defaults }, { default: () => h(AppPage, { api, pluginId }) })
    },
  })
  sdk.registerContribution({
    pluginId, slot: 'plugin.statistics', key: 'embyusermanager-overview',
    presentation: 'dialog', component,
  })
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
