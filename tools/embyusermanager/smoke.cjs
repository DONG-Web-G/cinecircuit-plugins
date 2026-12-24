// Run from this directory, with playwright available in NODE_PATH.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const script = fs.readFileSync('../../plugins/embyusermanager/frontend.js', 'utf8')

async function check(browser, width) {
  const page = await browser.newPage({viewport:{width, height:850}})
  page.setDefaultTimeout(4000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await page.setContent('<div id="app"></div>')
  await page.addScriptTag({path:'node_modules/vue/dist/vue.global.prod.js'})
  await page.addScriptTag({path:'node_modules/vuetify/dist/vuetify.min.js'})
  await page.addStyleTag({path:'node_modules/vuetify/dist/vuetify.min.css'})
  await page.evaluate(async script => {
    window.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__ = Vue
    const url = URL.createObjectURL(new Blob([script], {type:'text/javascript'}))
    const mod = await import(url)
    const acc = {server:'Media',user_id:'abc',name:'Alice',enabled_folders:[],enable_all_folders:true}
    const user = {username:'Alice',user_id:8,registered_in_cc:true,emby_servers:['Media'],
      server_accounts:{Media:acc},is_active:true,access_status:'allowed',movie_sub_count:1,tv_sub_count:0}
    const overview = {config:{subscribe_approval_enabled:true},manage_cc:true,manage_emby:true,
      users:[user],servers:[{name:'Media',folders:[{name:'Films',id:'01'}],users:[{name:'Alice',id:'abc'}]}],
      stats:{cc_registered_count:1},approvals:[{id:'r1',status:'pending',username:'Alice',type:'电影',title:'Demo'}]}
    window.calls = []
    window.notes = []
    let root, editor
    overview.config = {enabled:true, allow_emby_admin:true, allow_mode:'all',
      whitelist:[], blacklist:[], allowed_servers:[], subscribe_approval_enabled:false,
      approval_notify_telegram:true, approval_tg_chat_id:'', approval_bypass_users:[], revision:3}
    mod.install({
      vue:Vue, ui:{notify:m => notes.push(m)},
      registerPage(){throw Error('standalone page is forbidden')},
      registerEditor(e){
        if(e.domain!=='plugin'||e.key!=='embyusermanager') throw Error('bad editor')
        editor=e.component
      },
      registerContribution(c){
        if(c.slot !== 'plugin.statistics' || c.presentation !== 'dialog') throw Error('bad slot')
        root=c.component
      },
      async request(url,opts) {
        const action=url.split('?')[0].split('/').pop()
        const body=opts.body && JSON.parse(opts.body)
        calls.push({action,body,url})
        if (url==='/plugins/embyusermanager' && opts.method==='PATCH') {
          window.savedOptions=body.config
          return {id:'embyusermanager'}
        }
        if (!url.startsWith('/plugins/embyusermanager/api/')) throw Error(url)
        if (action==='config') {
          if (body) overview.config={...body,revision:body.revision+1}
          const data=structuredClone(overview.config)
          if (!body) data.cc_options=window.savedOptions || Vue.toRaw(options.value)
          return {success:true,data}
        }
        if (action==='overview') return {success:true,data:overview}
        if (action==='emby_user') return {success:true,data:{username:'Alice',user_id:'abc',policy:acc}}
        if (action==='user_subscribes') return {success:true,data:[{name:'Example movie',type:'电影',id:'m1'}]}
        if (action==='emby_user_create') return {success:true,data:{username:body.username}}
        if (action==='approval_action') overview.approvals=[]
        return {success:true,data:{}}
      }
    })
    const {h,ref}=Vue
    const {VApp,VDialog,VCard,VCardText,VForm}=Vuetify.components
    const config=ref(true), stats=ref(false)
    const options=ref({manage_emby:false,manage_cc:false,notification_enabled:true,
      telegram_bot_token:'',telegram_bot_token_configured:true,telegram_bot_token_clear:false})
    Vue.createApp({render:()=>h(VApp,{},()=>[
      h('section',{class:'installed-section'},[
        h('button',{class:'plugin-library-card__card-action','aria-label':'查看 Emby 用户管理 数据统计',
          onClick:()=>stats.value=true},'数据统计'),
        h('button',{onClick:()=>config.value=true},'打开配置')
      ]),
      h(VDialog,{modelValue:config.value,width:960,scrollable:true,fullscreen:innerWidth<600,transition:false},
        ()=>h(VCard,{class:'standard-config-dialog'},()=>[
          h('header',{class:'standard-config-dialog-header'},[
            h('button',{class:'app-dialog-close',onClick:()=>config.value=false},'CC 关闭')]),
          h(VCardText,{class:'standard-config-dialog-content'},()=>h(VForm,{class:'plugin-config-form'},
            ()=>config.value ? h(editor,{modelValue:options.value,'onUpdate:modelValue':v=>options.value=v}):null)),
          h('footer',{class:'standard-config-dialog-actions'},'CC 保存'),
        ])),
      h(VDialog,{modelValue:stats.value,width:1160,scrollable:true,fullscreen:innerWidth<600,transition:false},
        ()=>h(VCard,{class:'statistics-dialog'},()=>[
          h('header','Emby 用户管理 · 数据统计'),h(VCardText,{},()=>stats.value?h(root):null)
        ]))
    ])}).use(Vuetify.createVuetify({theme:{defaultTheme:'dark'}})).mount('#app')
  },script)
  const click = text => page.getByText(text,{exact:true}).first().click()
  const dialog = page.locator('.v-dialog .emby-dialog')
  const close = async () => { await dialog.locator('.emby-dialog__header button').click(); await dialog.waitFor({state:'hidden'}) }
  const form = page.locator('.emby-config')
  const whitelist = form.locator('textarea:not([readonly])').first()
  await whitelist.waitFor()
  await page.evaluate(()=>document.fonts.ready)
  if (process.env.CC_SCREEN) await page.screenshot({path:process.env.CC_SCREEN+'config'+width+'.png'})
  assert.equal(await form.locator('.v-switch').count(),4)
  assert.equal(await page.locator('.standard-config-dialog-actions').isVisible(),false)
  assert.ok(await form.evaluate(el=>el.scrollWidth<=el.clientWidth+1 && el.querySelector('.emby-config__footer').getBoundingClientRect().bottom<=innerHeight+1))
  await whitelist.fill('do not save')
  await click('取消')
  await click('打开配置')
  await whitelist.waitFor()
  assert.equal(await whitelist.inputValue(),'')
  await whitelist.fill('Alice，Bob\nAlice')
  await form.locator('.v-switch input').nth(2).check({force:true})
  await click('保存')
  await form.waitFor({state:'hidden'})
  const saved = await page.evaluate(()=>calls.find(c=>c.action==='config' && c.body).body)
  assert.deepEqual(saved.whitelist,['Alice','Bob'])
  assert.equal(saved.revision,3)
  assert.equal(saved.subscribe_approval_enabled,true)
  assert.ok(!('telegram_bot_token' in saved) && !('cc_options' in saved))
  await click('打开配置')
  await whitelist.waitFor()
  assert.equal(await whitelist.inputValue(),'Alice, Bob')
  await click('CC 设置')
  await form.locator('.v-switch input').nth(1).check({force:true})
  await click('保存')
  await form.waitFor({state:'hidden'})
  const options = await page.evaluate(()=>savedOptions)
  assert.equal(options.manage_emby,true)
  assert.equal(options.telegram_bot_token_clear,false)
  assert.ok(!('whitelist' in options))
  await click('打开配置')
  await whitelist.waitFor()
  await click('CC 设置')
  assert.ok(await form.locator('.v-switch input').nth(1).isChecked())
  await click('查看用户与审批')
  await page.locator('.statistics-dialog .emby-page').waitFor()
  await page.getByText('Alice',{exact:true}).waitFor()
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2))
  if (process.env.CC_SCREEN) await page.screenshot({path:process.env.CC_SCREEN + width + '.png'})
  await page.locator('.emby-search input').fill('Bob')
  await page.getByText('未找到匹配的用户').waitFor()
  await page.locator('.emby-search input').fill('')
  await click('新建账号')
  await dialog.getByPlaceholder('例如：alice').fill('Test')
  await click('创建账号')
  await page.getByText('账号 Test 创建成功').waitFor()
  const initial = await dialog.locator('input[readonly]').inputValue()
  assert.match(initial,/^[0-9a-f]{32}$/)
  assert.equal(initial,await page.evaluate(() => window.calls.find(c=>c.action==='emby_user_create').body.password))
  await click('完成')
  await dialog.waitFor({state:'hidden'})
  await click('编辑')
  await click('保存修改')
  await dialog.waitFor({state:'hidden'})
  await page.locator('.emby-card__subs').click()
  await page.getByText('Example movie').waitFor()
  await close()
  await click('准入与审批策略')
  await click('保存策略')
  await dialog.waitFor({state:'hidden'})
  await click('订阅审批')
  await click('通过并提交 CC')
  await page.getByText('暂无待审批订阅申请').waitFor()
  const calls = await page.evaluate(() => window.calls)
  assert.equal(calls.find(c=>c.action==='emby_user_update').body.cc_user_id,8)
  assert.equal(calls.find(c=>c.action==='approval_action').body.request_id,'r1')
  assert.equal(calls.filter(c=>c.action==='config' && c.body).at(-1).body.revision,4)
  assert.equal((await page.evaluate(() => notes)).filter(n=>n.tone==='error').length,0)
  assert.deepEqual(errors,[])
  console.log('UI OK',width,calls.length)
  await page.close()
}

;(async () => {
  const browser = await chromium.launch({ channel: process.env.CC_BROWSER || 'chrome', headless:true })
  try { for (const width of [1320,390]) await check(browser,width) }
  finally { await browser.close() }
})().catch(e=>{console.error(e);process.exitCode=1})
