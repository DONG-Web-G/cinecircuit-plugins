// Run after building. Requires Playwright, Chrome and the Python test dependencies.
const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const {spawn} = require('node:child_process')
const {createInterface} = require('node:readline')
const script = fs.readFileSync('../../plugins/subtitlemanualupload/frontend.js','utf8')

async function test(browser,width) {
  const child = spawn('python',['bridge.py'],{stdio:['pipe','pipe','inherit']})
  const queue = []
  createInterface({input:child.stdout}).on('line',line => queue.shift()(JSON.parse(line)))
  const send = request => new Promise(resolve => {
    queue.push(resolve)
    child.stdin.write(JSON.stringify(request)+'\n')
  })
  const page=await browser.newPage({viewport:{width,height:900}})
  try {
    const errors=[]
    page.setDefaultTimeout(4000)
    page.on('pageerror', e => {errors.push(e.message); console.log(e.message)})
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())})
    await page.exposeFunction('ccRequest',send)
    await page.setContent('<div id="app"></div>')
    await page.addScriptTag({path:'node_modules/vue/dist/vue.global.prod.js'})
    await page.addScriptTag({path:'node_modules/vuetify/dist/vuetify.min.js'})
    await page.addStyleTag({path:'node_modules/vuetify/dist/vuetify.min.css'})
    await page.evaluate(async ([script,runtime])=>{
      const vue=Object.fromEntries(runtime.map(name=>[name,Vue[name]]))
      window.__CINECIRCUIT_PLUGIN_VUE_RUNTIME__=vue
      const mod=await import(URL.createObjectURL(new Blob([script],{type:'text/javascript'})))
      let root
      window.calls=[]
      mod.install({
        vue,registerPage(){throw Error('unexpected plugin page')},registerEditor(){},
        registerContribution(p){
          if(p.slot==='plugin.statistics' && p.presentation==='dialog')root=p.component
        },
        ui:{notify:msg=>calls.push(msg.title)},
        request:async(path,options={})=>{
          if (path==='/plugins/')return {items:[]}
          const url=new URL(path,'https://example.invalid')
          const method=options.method || 'GET'
          const action=method==='PATCH'?'patch':url.pathname.split('/').pop()
          calls.push(action)
          return ccRequest({method,action,query:Object.fromEntries(url.searchParams),payload:JSON.parse(options.body || '{}')})
        },
      })
      Vue.createApp({render:()=>Vue.h(Vuetify.components.VApp,{},()=>Vue.h(root))})
        .use(Vuetify.createVuetify({theme:{defaultTheme:innerWidth<600?'light':'dark'}})).mount('#app')
    },[script,require('./cc-vue.json')])
    await page.getByText(/星际旅人/).first().waitFor()
    const screenshot = name => page.screenshot({path:'/tmp/hyrule-'+name+'-'+width+'.png'})
    await page.waitForFunction(()=>calls.includes('status'))
    await page.waitForTimeout(300)
    await screenshot('home')
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
    await page.locator('[aria-label="插件设置"]').first().click()
    await page.getByText('基础设置',{exact:true}).first().waitFor()
    await page.waitForTimeout(400)
    await page.evaluate(()=>{document.documentElement.dataset.theme='glass'})
    assert.equal(await page.getByText('显示侧边栏入口').count(),0)
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.config-card')).backgroundColor.includes('0.06'))
    await screenshot('config')
    await page.evaluate(()=>{delete document.documentElement.dataset.theme})
    await page.locator('[aria-label="保存配置"]').first().click()
    await page.waitForFunction(()=>calls.includes('patch'))
    await page.locator('[aria-label="保存配置"]').first().waitFor({state:'hidden'})
    await page.getByText(/自动入库队列/).first().click()
    await page.locator('.v-dialog').first().waitFor()
    await page.locator('[aria-label="关闭队列"]').first().click()
    await page.locator('.v-dialog').first().waitFor({state:'hidden'})
    if(width===390){
      assert.equal(await page.getByText('资源筛选',{exact:true}).count(),0)
      await page.locator('[title^="筛选："]').first().click()
      await page.getByText('资源筛选',{exact:true}).waitFor()
      await page.locator('.mobile-filter-options button').first().click()
      await page.locator('.smu-bottom-dialog').waitFor({state:'hidden'})
    }
    await page.getByText(/星际旅人/).first().click()
    await page.waitForFunction(()=>calls.includes('targets'))
    await page.waitForTimeout(350)
    await screenshot('detail')
    if(width===390){
      assert.equal(await page.getByText('更多批量操作',{exact:true}).count(),0)
      await page.locator('[aria-label="更多批量操作"]').first().click()
      await page.getByText('更多批量操作',{exact:true}).waitFor()
      await page.locator('[aria-label="关闭更多批量操作"]').click()
      await page.locator('.smu-bottom-dialog').waitFor({state:'hidden'})
      await page.locator('[aria-label="批量上传字幕"]').first().click()
    }
    else await page.getByText('单集上传',{exact:true}).first().click()
    await page.locator('input[type=file]').last().setInputFiles({
      name:'Demo.chi.srt',mimeType:'application/x-subrip',
      buffer:Buffer.from('1\n00:00:01,000 --> 00:00:02,000\n示例字幕\n'),
    })
    await page.getByText('确认集数与输出文件名').waitFor()
    await page.waitForTimeout(350)
    await screenshot('preview')
    await page.getByText('写入字幕',{exact:true}).last().click()
    await page.waitForFunction(()=>calls.includes('apply_upload') && calls.filter(v=>v==='targets').length>=2)
    assert.equal((await send({action:'verify'})).length,1)
    console.log('OK',width,await page.evaluate(()=>calls))
    assert.deepEqual(errors,[])
  } catch(error) {
    console.log(await page.locator('body').innerText(),await page.evaluate(()=>window.calls))
    throw error
  } finally {child.stdin.end();await page.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true})
  try { for(const width of [1360,390]) await test(browser,width) } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
