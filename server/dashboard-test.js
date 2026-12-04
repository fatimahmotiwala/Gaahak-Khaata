// Checks the Dashboard routes only, with numbers you can verify by hand.
//
//   node dashboard-test.js                      (server must already be running on http://localhost:5000)
//   node dashboard-test.js http://localhost:5001
//
// It registers two brand-new owners every run (random phone numbers), so you can run it again and again.
// It does NOT log in, so it never touches the login limiter.

const BASE = process.argv.find((a) => a.startsWith('http')) || process.env.BASE || 'http://localhost:5000';

let passed = 0, failed = 0;
const eq = (name, got, want) => {
  const good = JSON.stringify(got) === JSON.stringify(want);
  good ? passed++ : failed++;
  console.log(`${good ? '  PASS' : '  FAIL'}  ${name}${good ? '' : `\n          got  ${JSON.stringify(got)}\n          want ${JSON.stringify(want)}`}`);
};
const yes = (name, cond) => eq(name, !!cond, true);
const heading = (t) => console.log(`\n== ${t} ==`);

async function api(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let json = {};
  try { json = await res.json(); } catch { /* not JSON */ }
  return { status: res.status, body: json };
}

const digits = () => String(Math.floor(Math.random() * 1e9)).padStart(9, '0');

// A brand-new owner with one shop and a token that has the shop chosen
async function newShop(label) {
  const phone = '03' + digits();
  let pin = '482913';
  while (phone.includes(pin)) pin = String(Math.floor(100000 + Math.random() * 900000));
  const reg = await api('POST', '/api/auth/register', { body: { shopName: label, phone, password: pin } });
  if (reg.status !== 201) throw new Error(`could not register (${reg.status}): ${JSON.stringify(reg.body)}`);
  const sel = await api('POST', '/api/auth/select-shop', { token: reg.body.token, body: { shopId: reg.body.shops[0].id } });
  if (sel.status !== 200) throw new Error(`could not choose the shop (${sel.status})`);
  return { tokenNoShop: reg.body.token, token: sel.body.token };
}

async function main() {
  const A = await newShop('Dashboard Test A');
  const B = await newShop('Dashboard Test B');
  const dash = (path = '', token = A.token) => api('GET', '/api/dashboard' + path, { token });

  // ---------------------------------------------------------------- empty shop
  heading('A shop with nothing in it');
  eq('summary is all zeros', (await dash()).body, { totalOutstanding: 0, customerCount: 0, owingCount: 0, debtors: [] });
  eq('collected is zero', (await dash('/collected')).body, { totalCollected: 0, paymentCount: 0 });

  // ---------------------------------------------------------------- the data (all dates are in the past)
  const customer = async (name) => (await api('POST', '/api/customers', { token: A.token, body: { name } })).body.customer.id;
  const entry = async (id, type, amount, date) => (await api('POST', `/api/customers/${id}/entries`, { token: A.token, body: { type, amount, date, note: 'test' } })).body.entry.id;
  const ali = await customer('Ali'), sara = await customer('Sara'), omar = await customer('Omar');
  const zoya = await customer('Zoya'), nida = await customer('Nida'), archie = await customer('Archie');

  // Ali: March credit paid off in full, a November credit unpaid, a voided credit and a voided payment (ignored)
  await entry(ali, 'credit', 1000, '2026-03-10'); await entry(ali, 'payment', 1000, '2026-03-20'); await entry(ali, 'credit', 500, '2026-11-25');
  const aliVoidCredit = await entry(ali, 'credit', 700, '2026-01-01');
  const aliVoidPayment = await entry(ali, 'payment', 999, '2026-11-03');
  await api('POST', `/api/entries/${aliVoidCredit}/void`, { token: A.token, body: { reason: 'test' } });
  await api('POST', `/api/entries/${aliVoidPayment}/void`, { token: A.token, body: { reason: 'test' } });
  // Sara: credits 300 and 200, paid 100 -> owes 400, her oldest credit (Sept) is only partly paid
  await entry(sara, 'credit', 300, '2026-09-01'); const saraOct = await entry(sara, 'credit', 200, '2026-10-01'); await entry(sara, 'payment', 100, '2026-10-10');
  // Omar owes the most and has the oldest debt
  await entry(omar, 'credit', 700, '2026-08-15');
  // Zoya paid in advance (-150), Nida is exactly 0
  await entry(zoya, 'credit', 100, '2026-02-02'); await entry(zoya, 'payment', 250, '2026-02-03');
  await entry(nida, 'credit', 150, '2026-02-01'); await entry(nida, 'payment', 150, '2026-02-05');
  // Archie has settled up and is archived: he is not an active customer, but his payment still counts as money collected
  await entry(archie, 'credit', 40, '2026-06-01'); await entry(archie, 'payment', 40, '2026-11-02');
  eq('archiving Archie works', (await api('PATCH', `/api/customers/${archie}`, { token: A.token, body: { archived: true } })).status, 200);

  // ---------------------------------------------------------------- summary
  heading('Summary: GET /api/dashboard');
  let r = await dash();
  eq('status 200', r.status, 200);
  eq('total owed = 700 + 500 + 400 (zero and paid-in-advance customers are not counted)', r.body.totalOutstanding, 1600);
  eq('5 active customers (Archie is archived), 3 of them owe money', [r.body.customerCount, r.body.owingCount], [5, 3]);
  eq('EVERY owing customer is listed, owes most first, with the oldest UNPAID credit',
    r.body.debtors.map((d) => [d.name, d.balance, d.oldestUnpaidDate]),
    [['Omar', 700, '2026-08-15'], ['Ali', 500, '2026-11-25'], ['Sara', 400, '2026-09-01']]);
  eq('the same list can be re-sorted by oldest udhaar', [...r.body.debtors].sort((a, b) => a.oldestUnpaidDate.localeCompare(b.oldestUnpaidDate)).map((d) => d.name), ['Omar', 'Sara', 'Ali']);
  yes('each debtor has a whole number of days since the oldest unpaid credit', r.body.debtors.every((d) => Number.isInteger(d.oldestUnpaidDays) && d.oldestUnpaidDays >= 0));
  eq('a debtor row has exactly these fields', Object.keys(r.body.debtors[0]), ['id', 'name', 'balance', 'oldestUnpaidDate', 'oldestUnpaidDays']);
  yes('Ali is not "oldest March" (that credit was paid off in full)', r.body.debtors.find((d) => d.name === 'Ali').oldestUnpaidDate === '2026-11-25');
  yes('nobody with a balance of 0 or below is listed', !r.body.debtors.some((d) => ['Zoya', 'Nida'].includes(d.name)));
  const owingList = (await api('GET', '/api/customers?owing=true', { token: A.token })).body.customers;
  eq('total owed matches the customer list (owing=true) added up by hand', r.body.totalOutstanding, Math.round(owingList.reduce((s, c) => s + c.balance * 100, 0)) / 100);
  eq('owingCount matches the length of the list', [r.body.owingCount, r.body.debtors.length], [owingList.length, owingList.length]);

  // ---------------------------------------------------------------- collected
  heading('Payments collected: GET /api/dashboard/collected');
  r = await dash('/collected');
  eq('all payments (voided ones never counted)', r.body, { totalCollected: 1540, paymentCount: 5 });
  eq('inside a date range', (await dash('/collected?from=2026-10-01&to=2026-11-30')).body, { totalCollected: 140, paymentCount: 2 });
  eq('only "from"', (await dash('/collected?from=2026-11-01')).body, { totalCollected: 40, paymentCount: 1 });
  eq('only "to"', (await dash('/collected?to=2026-02-28')).body, { totalCollected: 400, paymentCount: 2 });
  eq('one single day (from = to)', (await dash('/collected?from=2026-10-10&to=2026-10-10')).body, { totalCollected: 100, paymentCount: 1 });
  eq('nothing in range -> zeros', (await dash('/collected?from=2030-01-01')).body, { totalCollected: 0, paymentCount: 0 });
  for (const bad of ['?from=2026-13-01', '?from=2026-02-31', '?to=nope', '?from=2026-11-30&to=2026-11-01']) {
    r = await dash('/collected' + bad);
    eq(`bad dates ${bad} -> 400 with a message`, [r.status, typeof r.body.message], [400, 'string']);
  }

  // ---------------------------------------------------------------- things that change the numbers
  heading('Paying, voiding');
  await entry(ali, 'payment', 500, '2026-11-30');
  r = await dash();
  eq('Ali pays in full -> he leaves the list and the total drops by 500', [r.body.debtors.map((d) => d.name), r.body.totalOutstanding, r.body.owingCount], [['Omar', 'Sara'], 1100, 2]);
  await api('POST', `/api/entries/${saraOct}/void`, { token: A.token, body: { reason: 'test' } });
  r = await dash();
  const saraRow = r.body.debtors.find((d) => d.name === 'Sara');
  eq('voiding Sara\'s 200 credit drops her balance to 200', saraRow && saraRow.balance, 200);
  eq('... and the total to 900, still owes-most first', [r.body.totalOutstanding, r.body.debtors.map((d) => d.name)], [900, ['Omar', 'Sara']]);
  await api('POST', `/api/customers/${ali}/entries`, { token: A.token, body: { type: 'credit', amount: 50, date: '2026-12-01', note: 'again' } });
  r = await dash();
  eq('Ali takes new credit -> he is back, and his oldest unpaid date is the new one', (r.body.debtors.find((d) => d.name === 'Ali') || {}).oldestUnpaidDate, '2026-12-01');

  // ---------------------------------------------------------------- safety
  heading('Safety');
  eq('shop B sees none of shop A\'s numbers', (await dash('', B.token)).body, { totalOutstanding: 0, customerCount: 0, owingCount: 0, debtors: [] });
  eq('shop B collected is zero', (await dash('/collected', B.token)).body, { totalCollected: 0, paymentCount: 0 });
  eq('not logged in -> 401 on both routes', [(await api('GET', '/api/dashboard')).status, (await api('GET', '/api/dashboard/collected')).status], [401, 401]);
  eq('logged in but no shop chosen -> 400 on both routes', [(await dash('', A.tokenNoShop)).status, (await dash('/collected', A.tokenNoShop)).status], [400, 400]);

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error('\nCould not run the test:', err.message); process.exit(1); });