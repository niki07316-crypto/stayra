const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const root=process.env.STAYRA_URL || require('node:url').pathToFileURL(require('node:path').resolve(__dirname,'..')+'/').href;
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try {
    for(const width of [1440,390,320]){
      const page=await browser.newPage({viewport:{width,height:width>600?950:844},isMobile:width<600});
      page.setDefaultTimeout(20000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.goto(root+'index.html');
      assert.equal(await page.locator('#route-list button').count(),6);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      if(process.env.STAYRA_SHOTS)await page.screenshot({path:process.env.STAYRA_SHOTS+'home-'+width+'.png'});
      await page.fill('#checkin-date','2027-01-04');
      await page.fill('#checkout-date','2027-01-08');
      await page.fill('#search-city','Мос');
      await page.press('#search-city','ArrowDown');
      await page.keyboard.press('Enter');
      assert.equal(await page.inputValue('#search-city'),'Москва');
      await page.click('#guests-trigger');
      await page.click('[aria-label="Увеличить число детей"]');
      await page.keyboard.press('Escape');
      assert.equal(await page.innerText('#guests-summary'),'3 гостя');
      await page.click('#guests-trigger');
      await page.click('[aria-label="Уменьшить число детей"]');
      await page.keyboard.press('Escape');
      await page.check('#flats-only');
      await page.check('#verified-only');
      await page.click('.go');
      await page.waitForSelector('[data-card-id=l1]');
      assert.equal(await page.inputValue('#s-city'),'Москва');
      assert.equal(await page.inputValue('#s-to'),'2027-01-08');
      assert.equal(await page.locator('#type-chips .is-active').getAttribute('data-type'),'flat');
      assert.equal(await page.locator('[data-card-id=l2]').count(),0);
      await page.goto(root+'index.html');
      await page.click('#recent-searches button:last-child');
      assert(await page.isHidden('#recent-searches'));
      await page.fill('#checkin-date','2027-01-04');
      await page.fill('#checkout-date','2027-01-08');
      const offer=page.locator('[data-offer=l1]');
      await offer.locator('button[aria-label="В избранное"]').click();
      assert(await page.evaluate(()=>JSON.parse(localStorage.stayra_favs).includes('l1')));
      await offer.press('Enter');
      await page.waitForSelector('#modal-full-link');
      const name=await page.textContent('#modal-title');
      await page.click('#modal-full-link');
      await page.waitForSelector('.l-head h1');
      assert.equal(await page.textContent('.l-head h1'),name);
      assert.equal(await page.innerText('#fav-listing-btn'),'Сохранено');
      assert.deepEqual(errors,[]);
      console.log(width,'passed');
      await page.close();
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
