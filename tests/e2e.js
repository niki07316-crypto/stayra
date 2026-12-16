const { chromium } = require('playwright-core');
const path = require('path');
const root = path.resolve(__dirname, '..');
const url = f => 'file://' + root + '/' + f;
const out = root + '/screenshots-review/';
const results = [];
const ok = (n, c, extra) => { results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? ' — ' + extra : '')); };
const num = s => parseInt(String(s).replace(/[^0-9]/g, ''), 10);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  const ctx = (w, h, mobile) => browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: !!mobile });
  const watch = (p, tag) => { p.on('pageerror', e => errors.push(tag + ' pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console ' + m.text()); }); p.on('dialog', d => d.accept()); };

  // ===== Путь бронирования: помощник, проходящий бронь, и скриншоты для обоих размеров =====
  const L1 = 'listing.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2';   // Анна Соколова, «Дом» 8%, мгновенная
  const L16 = 'listing.html?id=l16&from=2027-01-04&to=2027-01-08&guests=2'; // Игорь Беляев, «Старт» 10%, мгновенная
  const L12 = 'listing.html?id=l12&from=2027-01-04&to=2027-01-08&guests=4'; // Мария Орлова, «Дом» 8%, по запросу
  const L8 = 'listing.html?id=l8&from=2027-01-04&to=2027-01-08&guests=2';   // Ирина Лебедева, «Сеть» 7%, отель

  async function fillCheckout(p) {
    await p.fill('#g-name', 'Елена Миронова'); await p.fill('#g-phone', '+7 900 123-45-67'); await p.fill('#g-email', 'elena@example.ru');
    await p.check('#g-agree');
  }

  for (const [vp, w, h, m] of [['desktop', 1280, 900, false], ['mobile', 390, 844, true]]) {
    const c = await ctx(w, h, m); const p = await c.newPage(); watch(p, vp);
    for (const [name, f] of [['index', 'index.html'], ['search', 'search.html'], ['cities', 'cities.html'], ['cabinet-objects', 'cabinet.html#objects'], ['cabinet-bookings', 'cabinet.html#bookings'], ['cabinet-calendar', 'cabinet.html#calendar'], ['cabinet-messages', 'cabinet.html#messages'], ['cabinet-tariff', 'cabinet.html#tariff'], ['trips-upcoming', 'trips.html#upcoming'], ['trips-completed', 'trips.html#completed'], ['trips-cancelled', 'trips.html#cancelled'], ['listing-instant', L1], ['listing-hotel', L8], ['booking-checkout', 'booking.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2']]) {
      await p.goto(url(f)); await p.waitForTimeout(500);
      await p.screenshot({ path: out + name + '-' + vp + '.png', fullPage: true });
    }
    // пройти мгновенную бронь и сделать скриншот статуса
    await p.goto(url('booking.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2')); await fillCheckout(p);
    await p.click('#bk-submit'); await p.waitForURL(/booking-status/); await p.waitForTimeout(300);
    await p.screenshot({ path: out + 'booking-status-prepaid-' + vp + '.png', fullPage: true });
    // по запросу
    await p.goto(url('booking.html?id=l12&from=2027-01-04&to=2027-01-08&guests=4')); await fillCheckout(p);
    await p.click('#bk-submit'); await p.waitForURL(/booking-status/); await p.waitForTimeout(300);
    await p.screenshot({ path: out + 'booking-status-requested-' + vp + '.png', fullPage: true });
    await c.close();
  }

  // ===== Функциональные проверки: тарифы и копирайт =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'tariff');
    await p.goto(url('cabinet.html#tariff'));
    const txt = await p.locator('#cab-panel').innerText();
    ok('tariff copy: «Старт» — 1 объект', /Старт[\s\S]*10%[\s\S]*1 объект/.test(txt));
    ok('tariff copy: «Дом» — от 3 объектов или статус «Проверено»', txt.includes('от 3 объектов или статус «Проверено»'));
    ok('tariff copy: «Сеть» — от 10 объектов', txt.includes('от 10 объектов'));
    ok('tariff copy: числа 10/8/7 на месте', /10%/.test(txt) && /8%/.test(txt) && /7%/.test(txt));
    const pages = ['index.html', 'cabinet.html', 'cities.html', 'trips.html', 'search.html', L1, 'booking.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2'];
    let bad = [];
    for (const f of pages) { await p.goto(url(f)); await p.waitForTimeout(150); const t = await p.locator('body').innerText();
      if (/платн\S* продвижен|реклам|топ-?\d|поднять в выдаче/i.test(t)) bad.push(f + ': продвижение');
      if (/сбор (с гостя|гостя)(?! сверху нет)|сервисн\S* сбор|комисси\S* гостя(?! равна)/i.test(t)) bad.push(f + ': сбор гостя');
    }
    ok('audit: нет платного продвижения и сбора с гостя', bad.length === 0, bad.join('; '));
    // для каждого хозяина тариф соответствует числу объектов
    await p.goto(url('cabinet.html#objects'));
    const cases = [['Анна Соколова', 'Дом', '8%', 3], ['Мария Орлова', 'Дом', '8%', 3], ['Игорь Беляев', 'Старт', '10%', 1], ['Денис Крылов', 'Дом', '8%', 2], ['Ирина Лебедева', 'Сеть', '7%', 10]];
    for (const [name, tn, pct, n] of cases) {
      await p.fill('#host-name', name);
      const chip = await p.textContent('#host-tariff'); const cnt = await p.locator('#cab-panel .obj').count();
      ok('cabinet: ' + name + ' → «' + tn + '» ' + pct + ', объектов ' + n, chip.includes('«' + tn + '»') && chip.includes(pct) && cnt === n, chip.trim().slice(0, 60) + ' / ' + cnt);
    }
    await c.close();
  }

  // ===== Кабинет: фильтр «Только мои» =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'cab');
    await p.goto(url('cabinet.html#objects'));
    const cnt = async () => p.locator('#cab-panel .obj').count();
    ok('cabinet: default name', (await p.inputValue('#host-name')) === 'Анна Соколова');
    ok('cabinet: only mine ON → 3 objects', (await cnt()) === 3);
    await p.fill('#host-name', 'мария орлова');
    ok('cabinet: case-insensitive name', (await cnt()) === 3 && await p.locator('#cab-panel .obj').evaluateAll(e => e.every(x => x.dataset.host === 'Мария Орлова')));
    await p.fill('#host-name', 'Пётр Неизвестный');
    ok('cabinet: unknown name → empty state', (await p.locator('#cab-panel .empty').count()) === 1 && (await cnt()) === 0);
    await p.screenshot({ path: out + 'cabinet-empty-desktop.png', fullPage: true });
    await p.click('#only-mine', { force: true });
    ok('cabinet: toggle OFF → all 19', (await cnt()) === 19, String(await cnt()));
    await p.click('#only-mine', { force: true });
    ok('cabinet: toggle ON → empty', (await cnt()) === 0);
    await p.click('[data-action=show-all]');
    ok('cabinet: «Показать всех» turns filter off', !(await p.isChecked('#only-mine')) && (await cnt()) === 19);
    await p.fill('#host-name', 'Игорь Беляев'); await p.click('#only-mine', { force: true });
    await p.click('[data-tab=bookings]');
    ok('cabinet: bookings filtered (Игорь: 2) with 10%', (await p.locator('#cab-panel tbody tr').count()) === 2 && (await p.textContent('#cab-panel tbody')).includes('10%'));
    await p.reload();
    ok('cabinet: name persisted', (await p.inputValue('#host-name')) === 'Игорь Беляев');
    for (const t of ['calendar', 'messages', 'tariff']) { await p.click('[data-tab=' + t + ']'); ok('cabinet: tab ' + t, (await p.locator('.tab.is-active').getAttribute('data-tab')) === t && (await p.locator('#cab-panel').innerText()).length > 20); }
    await c.close();
  }

  // ===== Города =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'cities');
    await p.goto(url('cities.html')); await p.waitForTimeout(500);
    ok('cities: 6 cards, photos loaded', (await p.locator('.city').count()) === 6 && (await p.locator('.city img').evaluateAll(e => e.every(i => i.complete && i.naturalWidth > 0))));
    await p.fill('#city-q', 'каз'); ok('cities: search', (await p.locator('.city').count()) === 1);
    await p.fill('#city-q', 'zzz'); ok('cities: empty', (await p.locator('#city-empty .empty').count()) === 1);
    await c.close();
  }

  // ===== Поездки и отзыв =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'trips');
    await p.goto(url('trips.html')); await p.evaluate(() => localStorage.clear()); await p.reload();
    ok('trips: upcoming 2', (await p.locator('.trip').count()) === 2);
    await p.click('[data-tab=completed]'); await p.click('.trip[data-trip=t3] [data-review]');
    await p.click('#rv-submit'); ok('trips: validation', (await p.textContent('#err-overall')).length > 0);
    await p.click('[data-name=overall] button[data-v="5"]'); await p.fill('#rv-text', 'Коротко'); await p.click('#rv-submit');
    ok('trips: short text rejected', (await p.textContent('#err-text')).includes('30'));
    await p.fill('#rv-text', 'Очень уютная студия, чисто и тепло, хозяйка встретила и всё показала. Рядом метро и парк.'); await p.click('#rv-submit');
    ok('trips: success', await p.locator('#rv-success').isVisible()); await p.click('#rv-done');
    ok('trips: review on card', (await p.textContent('.trip[data-trip=t3] .review-box')).includes('Очень уютная студия'));
    await c.close();
  }

  // ===== ПУТЬ БРОНИРОВАНИЯ =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'book');
    // 1. карточка: расчёт «предоплата = комиссия», «Дом» 8%
    await p.goto(url(L1));
    ok('listing: заголовок и тип', (await p.textContent('h1')).includes('Светлая квартира'));
    const total = num(await p.locator('#bk-lines .ln').first().locator('b').textContent());
    const pre = num(await p.textContent('#bk-prepay')), rest = num(await p.textContent('#bk-rest'));
    ok('listing: 4 ночи × 4 200 = 16 800', total === 16800, String(total));
    ok('listing: предоплата 8% = 1 344, остаток 15 456', pre === 1344 && rest === 15456, pre + '/' + rest);
    ok('listing: предоплата + остаток = проживание, сбора сверху нет', pre + rest === total && (await p.textContent('#book-box')).includes('Сборов сверху нет'));
    ok('listing: кнопка «Забронировать» (мгновенная)', (await p.textContent('#book-go')).trim() === 'Забронировать');
    // занятые даты
    await p.fill('#b-from', '2026-12-21'); await p.fill('#b-to', '2026-12-23');
    await p.dispatchEvent('#b-to', 'change');
    ok('listing: занятые даты → ошибка, кнопка выключена', (await p.textContent('#book-box')).includes('Эти даты уже заняли') && await p.locator('#book-go').isDisabled());
    // календарь: выбор диапазона кликом
    await p.goto(url(L1));
    await p.click('[data-day="2027-01-05"]'); await p.click('[data-day="2027-01-07"]');
    ok('listing: выбор дат кликом пересчитывает цену', num(await p.locator('#bk-lines .ln').first().locator('b').textContent()) === 8400);
    // старт 10%
    await p.goto(url(L16));
    ok('listing: «Старт» 10% (Игорь, 1 объект): 11 600 → 1 160', num(await p.textContent('#bk-prepay')) === 1160, await p.textContent('#bk-prepay'));
    // отель «Сеть» 7%
    await p.goto(url(L8));
    ok('listing: отель, «Сеть» 7%: 4 × 4 800 = 19 200 → 1 344', num(await p.textContent('#bk-prepay')) === 1344, await p.textContent('#bk-prepay'));
    await p.check('input[name=room][value=imp]');
    ok('listing: смена типа номера пересчитывает цену', num(await p.textContent('#bk-prepay')) !== 1344 && (await p.textContent('#bk-lines')).includes('Улучшенный'));
    // 2. запрос на бронь, валидация
    await p.goto(url(L1)); await p.click('#book-go'); await p.waitForURL(/booking\.html/);
    ok('booking: сводка совпадает с карточкой', (await p.textContent('#bk-sum')).replace(/\u00a0/g, ' ').includes('1 344') && (await p.textContent('#bk-sum')).replace(/\u00a0/g, ' ').includes('15 456'));
    await p.click('#bk-submit');
    ok('booking: валидация пустой формы', (await p.textContent('#e-name')).length > 0 && (await p.textContent('#e-phone')).length > 0 && (await p.textContent('#e-email')).length > 0 && (await p.textContent('#e-agree')).length > 0);
    await fillCheckout(p);
    await p.click('#bk-submit'); await p.waitForURL(/booking-status/);
    // 3. статус: мгновенная бронь → «Предоплачена», контакты открыты
    ok('status: мгновенная → «Предоплачена»', (await p.textContent('#st-chip')).trim() === 'Предоплачена');
    ok('status: контакты хозяина открыты после предоплаты', (await p.textContent('#host-contact')).includes('+7 900'));
    ok('status: в истории «Подтверждена» и «Предоплачена»', (await p.locator('#st-timeline li').count()) === 2);
    ok('status: остаток хозяину при заезде 15 456', (await p.textContent('#st-side')).replace(/\u00a0/g, ' ').includes('15 456') && (await p.textContent('#st-side')).includes('при заезде'));
    // демо-переход заехал → завершена
    await p.click('[data-to=checkedin]'); ok('status: «Заехал»', (await p.textContent('#st-chip')).trim() === 'Заехал');
    await p.click('[data-to=completed]'); ok('status: «Завершена»', (await p.textContent('#st-chip')).trim() === 'Завершена');
    // отмена гостем на другой брони: возврат без выдуманных условий
    await p.goto(url(L16)); await p.click('#book-go'); await fillCheckout(p); await p.click('#bk-submit'); await p.waitForURL(/booking-status/);
    await p.click('#a-cancel');
    ok('status: «Отменена гостем», возврат — «уточняются»', (await p.textContent('#st-chip')).trim() === 'Отменена гостем' && (await p.textContent('#st-timeline')).includes('уточняются'));
    ok('status: нельзя перейти дальше из отмены', (await p.locator('#st-demo [data-to]').count()) === 0);
    // 4. бронь по запросу
    await p.goto(url(L12)); ok('listing: по запросу → «Отправить запрос»', (await p.textContent('#book-go')).trim() === 'Отправить запрос');
    await p.click('#book-go'); await fillCheckout(p); await p.click('#bk-submit'); await p.waitForURL(/booking-status/);
    ok('status: по запросу → «Запрошена», контакты закрыты', (await p.textContent('#st-chip')).trim() === 'Запрошена' && (await p.textContent('#host-contact')).includes('откроются после предоплаты'));
    await p.click('[data-to=confirmed]');
    ok('status: «Подтверждена» → кнопка оплаты предоплаты', (await p.textContent('#st-chip')).trim() === 'Подтверждена' && await p.locator('#a-pay').isVisible());
    await p.click('#a-pay');
    ok('status: после оплаты «Предоплачена», контакты открыты', (await p.textContent('#st-chip')).trim() === 'Предоплачена' && (await p.textContent('#host-contact')).includes('+7 900'));
    await p.click('[data-to=noshow]'); ok('status: «Незаезд»', (await p.textContent('#st-chip')).trim() === 'Незаезд');
    await p.reload(); ok('status: сохраняется после перезагрузки', (await p.textContent('#st-chip')).trim() === 'Незаезд');
    // несуществующие данные
    await p.goto(url('booking-status.html?b=NOPE')); ok('status: несуществующая бронь → пустое состояние', await p.locator('#st-missing .empty').isVisible());
    await p.goto(url('listing.html?id=zzz')); ok('listing: несуществующий id → пустое состояние', await p.locator('#l-notfound .empty').isVisible());
    await c.close();
  }

  // ===== мобильная проверка =====
  {
    const m = await ctx(390, 844, true); const p = await m.newPage(); watch(p, 'mob');
    for (const f of ['index.html', 'search.html', 'cities.html', 'cabinet.html#bookings', 'cabinet.html#tariff', 'trips.html', L1, L8, 'booking.html?id=l12&from=2027-01-04&to=2027-01-08&guests=4']) {
      await p.goto(url(f)); await p.waitForTimeout(250);
      const ov = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      ok('mobile no overflow ' + f.split('?')[0], ov <= 0, String(ov));
    }
    await m.close();
  }
  console.log(results.join('\n')); console.log('PASS:', results.filter(r => r.startsWith('PASS')).length, 'FAIL:', results.filter(r => r.startsWith('FAIL')).length);
  console.log('ERRORS:', errors.length ? errors.join('\n') : 'none');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
