import AppPage from './src/components/AppPage.vue'
import Config from './src/components/Config.vue'

const pluginId = 'subtitlemanualupload'
const base = '/plugins/' + pluginId

function encode(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(reader.error)
    reader.onload = () => resolve({name: file.name, content: reader.result.split(',')[1]})
    reader.readAsDataURL(file)
  })
}

export function install(sdk) {
  const {defineComponent, h, provide, ref, onMounted, resolveComponent} = sdk.vue
  if (typeof document !== 'undefined') {
    const id = 'cc-hyrule-subtitles'
    const style = document.getElementById(id) || document.createElement('style')
    style.id = id
    style.textContent = '__CC_CSS__'
    if (!style.isConnected) document.head.appendChild(style)
  }
  const enabled = ref(false)
  let changed = false
  sdk.request('/plugins/').then(response => {
    const item = response.items?.find(row => row.id === pluginId)
    if (!changed) enabled.value = !!(item?.enabled && item.config?.dashboard_widget)
  }).catch(() => {})
  const toast = Object.fromEntries(['success', 'error', 'warning', 'info'].map(tone => [
    tone, title => sdk.ui.notify({title, tone}),
  ]))
  async function call(path, method, data) {
    const [route, query] = path.split('?')
    const action = route.startsWith('plugin/form/') ? 'config' : route.replace(/^plugin\/[^/]+\//, '').replaceAll('/', '_')
    const options = {method}
    if (data instanceof FormData) {
      const files = data.getAll('files')
      if (files.reduce((size, file) => size + file.size, 0) > 50 * 1024 * 1024) throw new Error('上传总量超过 50 MiB')
      const parts = []
      for (const file of files) {
        if (file.size < 256 * 1024 && files.length === 1) {
          parts.push(await encode(file))
          continue
        }
        let upload, offset = 0
        if (!file.size) throw new Error('上传文件为空')
        while (offset < file.size) {
          const {content} = await encode(file.slice(offset, offset + 256 * 1024))
          const next = await call('upload_chunk', 'POST', {content, upload, offset})
          if (!next.data?.upload || next.data.offset <= offset) throw new Error('上传分片失败')
          ;({upload, offset} = next.data)
        }
        parts.push({name:file.name, upload, size:file.size})
      }
      data = {target_ids:data.get('target_ids'), files:parts}
    }
    if (method === 'POST') {
      options.headers = {'Content-Type':'application/json'}
      options.body = JSON.stringify({...data, _cc_defer:true})
    }
    let result = await sdk.request(base + '/api/' + action + (query ? '?' + query : ''), options)
    while (result?.pending_operation) {
      await new Promise(resolve => setTimeout(resolve, 1200))
      result = await sdk.request(base + '/api/operation_result', {
        method:'POST', headers:options.headers, body:JSON.stringify({operation:result.pending_operation}),
      })
    }
    if (result?.success === false) throw new Error(result.message || '字幕操作失败')
    return result
  }
  const api = {
    get: path => call(path, 'GET'),
    post: (path, data) => call(path, 'POST', data),
    async put(_, config) {
      const result = await sdk.request(base, {method:'PATCH', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({config})})
      if (result?.success === false) throw new Error(result.message || '保存失败')
      changed = true
      enabled.value = !!config.dashboard_widget
      return {success:true}
    },
  }
  const component = defineComponent({
    name:'HyruleSubtitles', inheritAttrs:false,
    setup() {
      provide('moviepilot:toast',toast)
      const provider = resolveComponent('VDefaultsProvider')
      const defaults = {VSwitch:{inset:false}, VSelect:{class:''}, VTextField:{class:''}, VTextarea:{class:''}}
      return () => h(provider,{defaults},{default:() => h(AppPage,{api,pluginId})})
    },
  })
  sdk.registerPage({pluginId, route:'plugin-' + pluginId, title:'海拉鲁字幕大师', icon:'mdi-subtitles-outline', section:'tools', order:48, component})
  sdk.registerContribution({pluginId, slot:'plugin.statistics', key:'hyrule-overview', presentation:'dialog', component})
  sdk.registerEditor({
    domain:'plugin', key:pluginId,
    component:defineComponent({
      name:'HyruleSettings', inheritAttrs:false, props:['modelValue','disabled'], emits:['update:modelValue'],
      setup(props,{emit}) {
        const root = ref(null)
        const saving = ref(false)
        const close = () => root.value?.closest('.standard-config-dialog')?.querySelector('.standard-config-dialog-header .app-dialog-close')?.click()
        async function save(config) {
          if (props.disabled || saving.value) return
          saving.value = true
          try {
            await api.put('',config)
            toast.success('字幕配置已保存')
            close()
          } catch (error) {
            toast.error(error.message || '保存配置失败')
          } finally { saving.value = false }
        }
        return () => h('div',{ref:root,style:'min-width:0;grid-column:1/-1'}, [
          h(Config,{initialConfig:props.modelValue, saving:props.disabled || saving.value,
            onChange:value => emit('update:modelValue',value),onSave:save,onClose:close}),
        ])
      },
    }),
  })
  sdk.registerContribution({
    pluginId, slot:'dashboard.widget',key:'hyrule-queue',order:48,when:() => enabled.value,
    component:defineComponent({
      name:'HyruleQueueWidget',
      setup() {
        const data=ref(null)
        const error=ref(false)
        async function load() {
          try { data.value=(await api.get('status')).data; error.value=false }
          catch { error.value=true }
        }
        onMounted(load)
        return () => h('section',{style:'padding:16px'},[
          h('button',{type:'button',onClick:load,title:'刷新字幕状态'},'海拉鲁字幕大师 ↻'),
          h('div',{style:'display:flex;gap:16px;flex-wrap:wrap;margin-top:12px'},error.value ? '加载失败，点击标题重试' :
            [['媒体',data.value?.index?.media_count],['视频',data.value?.index?.entry_count],['处理中',data.value?.auto_transfer_queue?.active]].map(
              ([label,value]) => h('div',{},[h('strong',{style:'display:block;font-size:1.4rem'},String(value ?? '–')),h('small',{},label)]))),
        ])
      },
    }),
  })
}
