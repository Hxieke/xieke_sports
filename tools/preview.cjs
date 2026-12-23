const {chromium}=require('playwright')
const fs=require('fs')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:825}})
  // Exercise the Android branch using the APK's exact assets and a test storage bridge.
  const root='https://appassets.androidplatform.net/'
  const errors=[]
  page.on('pageerror',e=>{if(errors.length<10) errors.push(e.message)})
  await page.route('**/*',route=>{
    const url=route.request().url()
    if(!url.startsWith(root))throw Error(url)
    return route.fulfill({path:'.build/check/assets/'+url.slice(root.length)})
  })
  await page.addInitScript(()=>{
    window.Diary={
      read:()=>localStorage.getItem('test')||'',
      write:value=>{localStorage.setItem('test',value);return true},
      backup:value=>localStorage.setItem('copy',value),
      restore:()=>window.restoreBackup(localStorage.getItem('copy'))
    }
  })
  await page.goto(root+'index.html')
  await page.waitForTimeout(700)
  fs.mkdirSync('.build/frames',{recursive:true})
  const click=a=>page.locator('[data-do="'+a+'"]').first().click({timeout:4000})
  for(let i=0;i<36;i++){
    if(i===8)await click('tab:1')
    if(i===14)await click('log:oebarbellbenchpress')
    if(i===20)await click('guide')
    await page.screenshot({path:'.build/frames/'+String(i).padStart(2,'0')+'.png'})
    await page.waitForTimeout(32)
  }
  await click('back');await click('back')
  await click('log:curl');await click('manual');await page.locator('input[data-field=kg]').fill('12.75')
  await click('addset');await click('save');await page.reload()
  await click('tab:3');await click('settings');await click('export')
  await click('back');await click('tab:2');await page.locator('.row').click()
  await click('delete');await click('confirm')
  await click('settings');await click('import');await click('restore')
  await page.reload();await click('tab:3')
  assert.match(await page.innerText('.grid'),/255/)
  assert.deepEqual(errors,[])
  console.log('OK: packaged assets; simulated native save, export and restore')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
