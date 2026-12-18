const assert = require('node:assert/strict');
const {chromium} = require('playwright-core');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH ||
    (process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome')});
  try {
    for(const width of [320,390,1366]){
      const p=await browser.newPage({viewport:{width,height:800}});
      const errors=[];
      p.on('pageerror',err=>errors.push(err.message));
      p.setDefaultTimeout(5000);
      await p.route(/^https?:/,route=>route.abort());
      const base=pathToFileURL(path.resolve(__dirname,'../search.html')).href;
      await p.goto(base+'?city=Москва&map=1');
      const cards=p.locator('[data-card-id]');
      const initial=await cards.count();
      assert.ok(initial>1);
      const fits=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      await p.click('#open-adv-filters');
      await p.fill('#trip-budget','16800');
      await p.locator('#amenities').getByText('Кондиционер').click();
      await p.locator('#ratings').getByText('от 4,8').click();
      await fits();
      assert.equal(await cards.count(),1);
      assert.equal(await cards.first().getAttribute('data-card-id'),'l1');
      assert.equal(await p.locator('.price-pin').count(),1);
      assert.equal(await p.locator('#selected-options button').count(),3);
      await p.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{
        writeText:async text=>{window.copiedSearch=text;}
      }}));
      await p.click('#share-query');
      const shared=new URL(await p.evaluate(()=>window.copiedSearch));
      for(const [key,value] of Object.entries({city:'Москва',budget:'16800',rating:'4.8',amen:'ac',total:'1',guests:'2',from:'2027-01-04',to:'2027-01-08'})){
        assert.equal(shared.searchParams.get(key),value);
      }
      await p.goto(shared.href);
      await p.reload();
      assert.equal(await cards.count(),1);
      await p.click('#open-adv-filters');
      await p.click('#pin-l1');
      assert.match(await p.locator('.leaflet-popup').innerText(),/16\s*800.*за 4\s*ночи/);
      await p.fill('#trip-budget','16799');
      assert.equal(await cards.count(),0);
      assert.equal(await p.locator('.price-pin').count(),0);
      await p.reload();
      assert.equal(await cards.count(),0);
      await p.click('#relax-options');
      assert.equal(await cards.count(),initial);
      assert.equal(new URL(p.url()).searchParams.get('city'),'Москва');
      await p.click('#open-adv-filters');
      await p.locator('#amenities').getByText('Кухня').click();
      await p.locator('#amenities').getByText('Парковка').click();
      assert.equal(await cards.count(),1);
      await p.locator('#selected-options button').last().click();
      assert.ok(await cards.count()>1);
      await p.click('#reset-all-btn');
      await fits();
      assert.equal(await p.locator('#selected-options button').count(),0);
      assert.deepEqual(errors,[]);
      console.log(width,'PASS');
      await p.close();
    }
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
