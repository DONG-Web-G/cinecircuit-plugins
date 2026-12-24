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
    let root
    mod.install({
      vue:Vue, ui:{notify:m => notes.push(m)},
      registerPage(p){root=p.component},
      registerContribution(c){if (c.slot !== 'plugin.statistics') throw Error('bad slot')},
      async request(url,opts) {
        const action=url.split('?')[0].split('/').pop()
        const body=opts.body && JSON.parse(opts.body)
        calls.push({action,body,url})
        if (!url.startsWith('/plugins/embyusermanager/api/')) throw Error(url)
        if (action==='overview') return {success:true,data:overview}
        if (action==='emby_user') return {success:true,data:{username:'Alice',user_id:'abc',policy:acc}}
        if (action==='user_subscribes') return {success:true,data:[{name:'Example movie',type:'电影',id:'m1'}]}
        if (action==='emby_user_create') return {success:true,data:{username:body.username}}
        if (action==='approval_action') overview.approvals=[]
        return {success:true,data:{}}
      }
    })
    Vue.createApp({render:()=>Vue.h(Vuetify.components.VApp,{},()=>Vue.h(root))})
      .use(Vuetify.createVuetify()).mount('#app')
  },script)
  const click = text => page.getByText(text,{exact:true}).first().click()
  const dialog = page.locator('.v-dialog .v-card')
  const close = async () => { await dialog.locator('.emby-dialog__header button').click(); await dialog.waitFor({state:'hidden'}) }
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
  assert.equal(calls.find(c=>c.action==='config').body.subscribe_approval_enabled,true)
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
