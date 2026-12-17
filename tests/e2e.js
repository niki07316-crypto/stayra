const { chromium } = require('playwright-core');
const path = require('path');
const root = path.resolve(__dirname, '..');
const url = f => 'file://' + root + '/' + f;
const out = process.env.STAYRA_SHOTS || root + '/screenshots-review/';
const results = [];
const ok = (n, c, extra) => { results.push((c ? 'PASS ' : 'FAIL ') + n + (extra ? ' — ' + extra : '')); };
const num = s => parseInt(String(s).replace(/[^0-9]/g, ''), 10);
(async () => {
  const browser = await chromium.launch({ executablePath: process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':'/usr/bin/google-chrome', args: ['--no-sandbox'] });
  const errors = [];
  const ctx = async (w, h, mobile) => {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: !!mobile });
    context.setDefaultTimeout(60000);
    if(process.env.STAYRA_OFFLINE) await context.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:''}));
    return context;
  };
  const watch = (p, tag) => { p.on('pageerror', e => errors.push(tag + ' pageerror ' + e.message)); p.on('console', m => { if (m.type() === 'error') errors.push(tag + ' console ' + m.text()); }); p.on('dialog', d => d.accept()); };

  // ===== Путь бронирования: помощник, проходящий бронь, и скриншоты для обоих размеров =====
  const L1 = 'listing.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2';   // Анна Соколова, «Дом» 8%, мгновенная
  const L16 = 'listing.html?id=l16&from=2027-01-04&to=2027-01-08&guests=2'; // Игорь Беляев, «Старт» 10%, мгновенная
  const L12 = 'listing.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4'; // 4–8 января заняты бронью из кабинета (prepaid) // Мария Орлова, «Дом» 8%, по запросу
  const L8 = 'listing.html?id=l8&from=2027-01-04&to=2027-01-08&guests=2';   // Ирина Лебедева, «Сеть» 7%, отель

  async function fillCheckout(p) {
    await p.fill('#g-name', 'Елена Миронова'); await p.fill('#g-phone', '+7 900 123-45-67'); await p.fill('#g-email', 'elena@example.ru');
    await p.check('#g-agree');
  }

  if (!process.env.STAYRA_NO_SHOTS) for (const [vp, w, h, m] of [['desktop', 1280, 900, false], ['mobile', 390, 844, true]]) {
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
    await p.goto(url('booking.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4')); await fillCheckout(p);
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
      // Упоминание нулевого сбора и прямое отрицание платы допустимы.
      const feeText = t
        .replace(/Никаких (?:дополнительных )?сервисных сборов|без скрытых сервисных сборов/gi, '')
        .replace(/(?<![\d.,])0\s*₽\s*(?:сервисный )?сбор (?:с гостя|для гостей)/gi, '')
        .replace(/Сервисный сбор (?:сверху — всегда|с гостя)\s*0\s*₽|Сбор площадки с гостя\s*0\s*₽/gi, '');
      if (/сбор (с гостя|гостя)(?! сверху нет)|сервисн\S* сбор|комисси\S* гостя(?! равна)/i.test(feeText)) bad.push(f + ': сбор гостя');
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

  // ===== QA 16.12.2026: баг 1 — подтверждённые даты недоступны =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'avail');
    await p.goto(url('listing.html?id=l1')); await p.evaluate(() => localStorage.clear());
    await p.goto(url('listing.html?id=l1&from=2027-01-04&to=2027-01-08&guests=2'));
    const dis = async sel => p.locator(sel).getAttribute('aria-disabled');
    ok('calendar: l1 20–22 января (бронь «Подтверждена») заблокированы', (await dis('[data-day="2027-01-20"]')) === 'true' && (await dis('[data-day="2027-01-22"]')) === 'true');
    ok('calendar: день выезда 23 января свободен', (await dis('[data-day="2027-01-23"]')) !== 'true');
    ok('calendar: 9–10 января (отмена гостем) свободны', (await dis('[data-day="2027-01-09"]')) !== 'true' && (await dis('[data-day="2027-01-10"]')) !== 'true');
    ok('calendar: 26–27 января («Незаезд») свободны', (await dis('[data-day="2027-01-26"]')) !== 'true' && (await dis('[data-day="2027-01-27"]')) !== 'true');
    await p.click('[data-cal="1"]');
    ok('calendar: февраль 10–12 (бронь «Предоплачена») заблокированы', (await dis('[data-day="2027-02-10"]')) === 'true' && (await dis('[data-day="2027-02-12"]')) === 'true');
    // ввод дат в блоке бронирования карточки
    await p.goto(url('listing.html?id=l1&from=2027-01-20&to=2027-01-22&guests=2'));
    ok('listing: подтверждённые даты → ошибка и кнопка выключена', (await p.textContent('#book-box')).includes('Эти даты уже заняли') && await p.locator('#book-go').isDisabled());
    await p.goto(url('listing.html?id=l1&from=2027-01-21&to=2027-01-23&guests=2'));
    ok('listing: пересечение с подтверждённой бронью блокируется', await p.locator('#book-go').isDisabled());
    await p.goto(url('listing.html?id=l1&from=2027-01-09&to=2027-01-11&guests=2'));
    ok('listing: даты отменённой брони доступны', !(await p.locator('#book-go').isDisabled()));
    await p.goto(url('listing.html?id=l1&from=2027-01-26&to=2027-01-28&guests=2'));
    ok('listing: даты «Незаезда» доступны', !(await p.locator('#book-go').isDisabled()));
    // booking.html
    await p.goto(url('booking.html?id=l1&from=2027-01-20&to=2027-01-22&guests=2'));
    ok('booking: подтверждённые даты → ошибка, отправка выключена', (await p.textContent('#bk-dates-err')).includes('заняли') && await p.locator('#bk-submit').isDisabled());
    await p.fill('#bk-from', '2027-01-09'); await p.fill('#bk-to', '2027-01-11'); await p.dispatchEvent('#bk-to', 'change');
    ok('booking: смена дат на свободные снимает блокировку', !(await p.locator('#bk-submit').isDisabled()) && (await p.textContent('#bk-dates-err')) === '');
    await p.fill('#bk-from', '2027-02-10'); await p.fill('#bk-to', '2027-02-12'); await p.dispatchEvent('#bk-to', 'change');
    ok('booking: выбор «Предоплачена» блокирует отправку', await p.locator('#bk-submit').isDisabled());
    // бронь, созданная через путь бронирования (localStorage)
    await p.goto(url('booking.html?id=l16&from=2027-01-04&to=2027-01-08&guests=2'));
    await fillCheckout(p); await p.click('#bk-submit'); await p.waitForURL(/booking-status/);
    await p.goto(url('listing.html?id=l16&from=2027-01-05&to=2027-01-07&guests=2'));
    ok('calendar: бронь из пути бронирования («Предоплачена») блокирует даты', (await dis('[data-day="2027-01-05"]')) === 'true' && await p.locator('#book-go').isDisabled());
    await p.goto(url('booking.html?id=l16&from=2027-01-05&to=2027-01-07&guests=2'));
    ok('booking: бронь из пути бронирования блокирует даты', await p.locator('#bk-submit').isDisabled());
    // отмена этой брони освобождает даты
    await p.goto(url('booking-status.html?b=' + (await p.evaluate(() => JSON.parse(localStorage.getItem('stayra.bookings'))[0].id))));
    await p.click('#a-cancel');
    await p.goto(url('listing.html?id=l16&from=2027-01-05&to=2027-01-07&guests=2'));
    ok('calendar: после отмены гостем даты снова свободны', (await dis('[data-day="2027-01-05"]')) !== 'true' && !(await p.locator('#book-go').isDisabled()));
    // бронь по запросу («Запрошена») даты не держит
    await p.evaluate(() => localStorage.clear());
    await p.goto(url('booking.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4'));
    await fillCheckout(p); await p.click('#bk-submit'); await p.waitForURL(/booking-status/);
    await p.goto(url('listing.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4'));
    ok('calendar: «Запрошена» (хозяин не подтвердил) даты не блокирует', (await dis('[data-day="2027-01-11"]')) !== 'true');
    await p.evaluate(() => localStorage.clear());
    await c.close();
  }

  // ===== QA 16.12.2026: баг 2 — «Забронировать снова» ведёт на объект =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'again');
    await p.goto(url('trips.html#completed'));
    const links = await p.locator('a:has-text("Забронировать снова")').evaluateAll(as => as.map(a => a.getAttribute('href')));
    ok('trips: «Забронировать снова» ведёт на listing.html?id=…', links.length === 3 && links.every(h => /^listing\.html\?id=l\d+/.test(h)), links.join(' | '));
    const want = { t3: ['l6', 'Студия на Петроградке'], t4: ['l16', 'Квартира у улицы Баумана'], t5: ['l23', 'Лофт на Большой Покровской'] };
    for (const [tid, [lid, title]] of Object.entries(want)) {
      await p.goto(url('trips.html#completed'));
      await p.click('.trip[data-trip=' + tid + '] a:has-text("Забронировать снова")');
      await p.waitForLoadState();
      ok('trips: ' + tid + ' → listing ' + lid, p.url().includes('listing.html?id=' + lid) && (await p.textContent('h1')).includes(title), p.url());
    }
    await c.close();
  }

  // ===== UI 17.12.2026 =====
  {
    const c = await ctx(1280, 900); const p = await c.newPage(); watch(p, 'ui');
    await p.goto(url('cabinet.html'));
    ok('ui: радиус карточек 24px', (await p.locator('.card').first().evaluate(e => getComputedStyle(e).borderRadius)) === '24px');
    const navBg = await p.locator('header nav a[aria-current="page"]').evaluate(e => getComputedStyle(e).backgroundColor);
    const tabBg = await p.locator('#cab-tabs .tab.is-active').evaluate(e => getComputedStyle(e).backgroundColor);
    ok('ui: активный пункт навигации и вкладка тёмно-синие', navBg === 'rgb(15, 23, 42)' && tabBg === 'rgb(15, 23, 42)', navBg + ' / ' + tabBg);
    await p.fill('#host-name', 'Денис Крылов');
    ok('ui: бейдж «Проверено» у хозяина Денис Крылов', (await p.locator('#host-tariff .badge-verified').count()) === 1);
    ok('ui: бейдж «Проверено» на объектах', (await p.locator('#cab-panel .badge-verified').count()) >= 1);
    await p.fill('#host-name', 'Игорь Беляев');
    ok('ui: у хозяина без статуса бейджа нет', (await p.locator('#host-tariff .badge-verified').count()) === 0);
    await p.goto(url('listing.html?id=l1'));
    ok('ui: бейдж «Проверено» на объекте l1', (await p.locator('.l-head .badge-verified').count()) === 1);
    await p.goto(url('listing.html?id=l17'));
    ok('ui: бейдж «Проверено» у хозяина на карточке l17', (await p.locator('.host-card .badge-verified').count()) === 1);
    await p.goto(url('search.html'));
    ok('ui: чипы фильтров на поиске, активный тёмно-синий', (await p.locator('#type-chips .fchip').count()) === 6 && (await p.locator('#type-chips .fchip.is-active').evaluate(e => getComputedStyle(e).backgroundColor)) === 'rgb(15, 23, 42)');
    await p.click('#type-chips [data-type=house]');
    ok('ui: фильтр «Дома» работает', (await p.locator('#type-chips .fchip.is-active').getAttribute('data-type')) === 'house' && (await p.locator('[data-card-id]').count()) === 3, String(await p.locator('[data-card-id]').count()));
    await c.close();
  }

  // ===== мобильная проверка =====
  {
    const m = await ctx(390, 844, true); const p = await m.newPage(); watch(p, 'mob');
    for (const f of ['index.html', 'search.html', 'cities.html', 'cabinet.html#bookings', 'cabinet.html#tariff', 'trips.html', L1, L8, 'booking.html?id=l12&from=2027-01-10&to=2027-01-13&guests=4']) {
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
