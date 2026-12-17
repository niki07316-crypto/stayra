const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const root=process.env.STAYRA_URL || pathToFileURL(require('node:path').resolve(__dirname,'..')+'/').href;

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const width of [1280,390,320]){
      const ctx=await browser.newContext({viewport:{width,height:width>600?1020:844},locale:'ru-RU',isMobile:width<600});
      await ctx.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
      ctx.setDefaultTimeout(7500);
      const guest=await ctx.newPage(),host=await ctx.newPage(),errors=[];
      for(const page of [guest,host])page.on('pageerror',err=>errors.push(err.message));
      async function request(name){
        const p=await ctx.newPage();
        await p.goto(root+'booking.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4');
        await p.fill('#g-name',name);
        await p.fill('#g-phone','+7 000 000-00-00');
        await p.fill('#g-email','demo@example.invalid');
        await p.check('#g-agree');
        await p.click('#bk-submit');await p.waitForURL(/booking-status/);
        return p;
      }
      const one=await request('Анна Примерова');
      const two=await request('Иван Тестов');
      await guest.goto(one.url());
      await host.goto(new URL(await one.getAttribute('#host-request','href'),one.url()).href);
      assert.equal(await host.inputValue('#host-name'),'Мария Орлова');
      assert.equal(await host.locator('[data-wait]').count(),2);
      assert(await host.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      assert(!(await host.innerText('#cab-panel')).includes('example.invalid'));
      await host.fill('#host-name','Анна Соколова');
      assert.equal(await host.locator('[data-request]').count(),0);
      await host.fill('#host-name','Мария Орлова');
      await host.locator('[data-answer=confirmed]').first().focus();
      assert(await host.evaluate(()=>document.activeElement.matches(':focus-visible')));
      if(process.env.STAYRA_SHOTS){
        await host.evaluate(()=>window.scrollTo(0,0));
        await host.screenshot({path:process.env.STAYRA_SHOTS+'requests-'+width+'.png',fullPage:true});
      }
      await host.keyboard.press('Enter');
      await guest.getByText('Подтверждена',{exact:true}).first().waitFor();
      assert.equal((await guest.textContent('#st-chip')).trim(),'Подтверждена');
      assert(await host.locator('[data-answer=confirmed]').isDisabled());
      host.once('dialog',d=>d.accept());
      await host.click('[data-answer=cancelled_host]');
      await two.locator('#st-chip').filter({hasText:'Отменена хозяином'}).waitFor();
      await host.reload();
      assert.equal(await host.locator('[data-answer]').count(),0);
      assert.equal(await host.locator('[data-request]').count(),2);
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await ctx.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
