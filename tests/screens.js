const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const root=process.env.STAYRA_URL || 'http://127.0.0.1:8792/';
if(!['localhost','127.0.0.1'].includes(new URL(root).hostname))throw Error('Local demo server required');
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    for(const width of [390,1280,320]){
      const context=await browser.newContext({viewport:{width,height:width>600?950:844},isMobile:width<600});
      context.setDefaultTimeout(45000);
      await context.route('https://tile.openstreetmap.org/**',r=>r.abort());
      const p=await context.newPage(),host=await context.newPage(),errors=[];
      for(const tab of [p,host])tab.on('pageerror',e=>errors.push(e.message));
      const visit=async f=>p.goto(root+f,{waitUntil:'domcontentloaded'});
      await visit('cities.html');
      await p.fill('#city-in','2027-01-10');
      await p.fill('#city-out','2027-01-13');
      await p.locator('[data-city=sochi]').click();
      await p.waitForSelector('#s-city');
      assert.equal(await p.inputValue('#s-from'),'2027-01-10');
      assert.equal(await p.inputValue('#s-to'),'2027-01-13');
      if(width<768){
        assert(await p.isHidden('#s-form'));
        if(process.env.STAYRA_SHOTS)await p.screenshot({path:process.env.STAYRA_SHOTS+'result'+width+'.png'});
        await p.click('#query-toggle');
        assert(await p.isVisible('#s-form'));
        await p.click('#s-form button[type=submit]');
        assert(await p.isHidden('#s-form'));
      }
      await p.check('#toggle-total-price');
      await p.selectOption('#s-sort','price_desc');
      await p.click('#open-adv-filters');
      await p.click('[data-maxpct="8"]');
      await p.locator('[data-card-id=l12] a').first().click();
      await p.waitForSelector('#book-go');
      if(width<980)assert(await p.isVisible('#mobile-reserve'));
      await p.click('#back-link');
      await p.waitForSelector('#s-sort');
      assert.equal(await p.inputValue('#s-sort'),'price_desc');
      assert(await p.isChecked('#toggle-total-price'));
      assert.equal(await p.getAttribute('[data-maxpct="8"]','aria-pressed'),'true');
      await p.locator('[data-card-id=l12] a').first().click();
      await p.click('#book-go');
      await p.click('#sample-fill');
      assert(!(await p.isChecked('#g-agree')));
      await p.check('#g-agree');
      await p.click('#bk-submit');await p.waitForSelector('#host-request');
      const id=new URL(p.url()).searchParams.get('b');
      assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.STAYRA_SHOTS)await p.screenshot({path:process.env.STAYRA_SHOTS+'status'+width+'.png'});
      await visit('trips.html');
      await p.uncheck('#trip-examples');
      assert.equal(await p.locator('[data-trip]').count(),1);
      const trip=p.locator('[data-trip="'+id+'"]');
      assert((await trip.innerText()).includes('Запрошена'));
      await host.goto(root+'cabinet.html');
      await host.fill('#host-name','Мария Орлова');
      await host.click('#request-alert');
      await host.click('[data-answer=confirmed]');
      await trip.getByText('Подтверждена',{exact:true}).waitFor();
      await trip.getByText('Статус брони').click();
      p.once('dialog',d=>d.accept());
      await p.click('#a-cancel');
      await p.waitForSelector('#st-chip.chip-bad');
      await visit('trips.html#cancelled');
      assert((await trip.innerText()).includes('Отменена гостем'));
      assert.deepEqual(errors,[]);
      console.log(width,'passed');await context.close();
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
