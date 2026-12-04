// End-to-end check of the whole API, in the order a real user would use it.
//
//   node smoke.js                      (server must already be running on http://localhost:5000)
//   node smoke.js http://localhost:5001
//   node smoke.js --limiter            (also tests the login limiter; this LOCKS your login for 15 min)
//
// It creates two brand-new owners every run (random phone numbers), so you can run it again and again.
 
const BASE = process.argv.find((a) => a.startsWith('http')) || process.env.BASE || 'http://localhost:5000';
const WITH_LIMITER = process.argv.includes('--limiter');
 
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
const phoneA = '03' + digits();      // 11 digits
const phoneB = '03' + digits();
const password = '482913';        // a PIN: 6 to 10 digits, and not part of the phone number
 
async function main() {
  // ---------------------------------------------------------------- AUTH
  heading('Auth: register and login');
  let r = await api('POST', '/api/auth/register', { body: { shopName: 'Al Madina Store', phone: phoneA, password } });
  eq('register -> 201', r.status, 201);
  yes('register returns a token', typeof r.body.token === 'string' && r.body.token.length > 20);
  eq('register returns the phone', r.body.phone, phoneA);
  eq('register creates one shop', (r.body.shops || []).map((s) => s.name), ['Al Madina Store']);
  const tokenA1 = r.body.token;
  const shopA1 = r.body.shops && r.body.shops[0] && r.body.shops[0].id;
 
  eq('same phone again -> 409', (await api('POST', '/api/auth/register', { body: { shopName: 'X', phone: phoneA, password } })).status, 409);
  const reg = (b) => api('POST', '/api/auth/register', { body: { shopName: 'X', phone: '03' + digits(), password, ...b } });
  eq('PIN too short (5 digits) -> 400', (await reg({ password: '48291' })).status, 400);
  eq('PIN too long (11 digits) -> 400', (await reg({ password: '48291375601' })).status, 400);
  eq('PIN with letters -> 400', (await reg({ password: 'goodpassword1' })).status, 400);
  eq('PIN of 6 and of 10 digits are fine', [(await reg({ password: '482913' })).status, (await reg({ password: '4829137560' })).status], [201, 201]);
  const pinPhone = '03' + digits();
  eq('PIN that is the end of the phone number -> 400', (await reg({ phone: pinPhone, password: pinPhone.slice(-6) })).status, 400);
  eq('bad phone -> 400', (await reg({ phone: '12345' })).status, 400);
  eq('phone not starting with 03 -> 400', (await reg({ phone: '04' + digits() })).status, 400);
  eq('no shop name -> 400', (await reg({ shopName: '' })).status, 400);
  eq('shop name of 76 characters -> 400', (await reg({ shopName: 'a'.repeat(76) })).status, 400);
  eq('shop name of 75 characters -> 201', (await reg({ shopName: 'a'.repeat(75) })).status, 201);
 
  r = await api('POST', '/api/auth/login', { body: { phone: phoneA, password: 'wrongpassword1' } });
  eq('wrong password -> 401, clear message', [r.status, r.body.message], [401, 'Wrong phone or password']);
  r = await api('POST', '/api/auth/login', { body: { phone: phoneA, password } });
  eq('right password -> 200', r.status, 200);
  yes('login returns a token and the shop list', r.body.token && Array.isArray(r.body.shops) && r.body.shops.length === 1);
  const dashed = phoneA.slice(0, 4) + '-' + phoneA.slice(4);
  eq('login works with a dash in the phone', (await api('POST', '/api/auth/login', { body: { phone: dashed, password } })).status, 200);
 
  // ---------------------------------------------------------------- TOKENS AND SHOP CHOICE
  heading('Two-stage token: owner first, then shop');
  eq('me with no token -> 401', (await api('GET', '/api/auth/me')).status, 401);
  eq('me with a made-up token -> 401', (await api('GET', '/api/auth/me', { token: 'abc123' })).status, 401);
  r = await api('GET', '/api/auth/me', { token: tokenA1 });
  eq('me before choosing: phone, 1 shop, shop is null', [r.body.phone, (r.body.shops || []).length, r.body.shop], [phoneA, 1, null]);
  r = await api('GET', '/api/customers', { token: tokenA1 });
  eq('customers before choosing a shop -> 400 "Choose a shop first"', [r.status, r.body.message], [400, 'Choose a shop first']);
  eq('customers with no token -> 401', (await api('GET', '/api/customers')).status, 401);
 
  eq('select a nonsense shop -> 404', (await api('POST', '/api/auth/select-shop', { token: tokenA1, body: { shopId: 'nonsense' } })).status, 404);
  r = await api('POST', '/api/auth/select-shop', { token: tokenA1, body: { shopId: shopA1 } });
  eq('select own shop -> 200', r.status, 200);
  eq('select-shop returns the shop', r.body.shop && r.body.shop.name, 'Al Madina Store');
  const tokenA2 = r.body.token;
  yes('new token differs from the owner-only token', tokenA2 && tokenA2 !== tokenA1);
  r = await api('GET', '/api/auth/me', { token: tokenA2 });
  eq('me after choosing: current shop is set', r.body.shop && r.body.shop.name, 'Al Madina Store');
  eq('customers after choosing -> empty list', (await api('GET', '/api/customers', { token: tokenA2 })).body.customers, []);
 
  r = await api('POST', '/api/shops', { token: tokenA2, body: { name: 'Second Store' } });
  eq('add a second shop -> 201', [r.status, r.body.shop && r.body.shop.name], [201, 'Second Store']);
  const shopA2 = r.body.shop && r.body.shop.id;
  eq('add shop with empty name -> 400', (await api('POST', '/api/shops', { token: tokenA2, body: { name: '' } })).status, 400);
  eq('add shop with a 76-character name -> 400', (await api('POST', '/api/shops', { token: tokenA2, body: { name: 'a'.repeat(76) } })).status, 400);
  eq('add shop with no token -> 401', (await api('POST', '/api/shops', { body: { name: 'X' } })).status, 401);
  r = await api('GET', '/api/auth/me', { token: tokenA2 });
  eq('me now lists both shops', (r.body.shops || []).map((s) => s.name), ['Al Madina Store', 'Second Store']);
 
  // ---------------------------------------------------------------- CUSTOMERS
  heading('Customers');
  r = await api('POST', '/api/customers', { token: tokenA2, body: { name: 'Ali Raza', phone: '03001111111', notes: '' } });
  eq('add customer -> 201, totals zero', [r.status, r.body.customer && r.body.customer.balance], [201, 0]);
  const cust = r.body.customer && r.body.customer.id;
  eq('customer name of 51 characters -> 400', (await api('POST', '/api/customers', { token: tokenA2, body: { name: 'n'.repeat(51) } })).status, 400);
  eq('customer notes of 301 characters -> 400', (await api('POST', '/api/customers', { token: tokenA2, body: { name: 'N', notes: 'n'.repeat(301) } })).status, 400);
  eq('customer phone not starting with 03 -> 400', (await api('POST', '/api/customers', { token: tokenA2, body: { name: 'N', phone: '04001111111' } })).status, 400);
  eq('add customer with an empty name -> 400', (await api('POST', '/api/customers', { token: tokenA2, body: { name: '  ' } })).status, 400);
  r = await api('GET', '/api/customers', { token: tokenA2 });
  eq('list shows him', (r.body.customers || []).map((c) => c.name), ['Ali Raza']);
  eq('list items have exactly the agreed fields', Object.keys(r.body.customers[0] || {}).sort(),
    ['archived', 'balance', 'id', 'name', 'notes', 'phone', 'totalCredit', 'totalPaid']);
  eq('search by part of the name', (await api('GET', '/api/customers?search=ali', { token: tokenA2 })).body.customers.length, 1);
  eq('search by part of the phone', (await api('GET', '/api/customers?search=1111', { token: tokenA2 })).body.customers.length, 1);
  eq('search with no match -> empty list', (await api('GET', '/api/customers?search=zzz', { token: tokenA2 })).body.customers, []);
  eq('search with regex characters does not crash', (await api('GET', '/api/customers?search=(.*', { token: tokenA2 })).status, 200);
  eq('a nonsense customer id -> 404 (no crash)', (await api('GET', '/api/customers/abc', { token: tokenA2 })).status, 404);
 
  // ---------------------------------------------------------------- LEDGER (guide 10.2, rupees.paisa)
  heading('Ledger: the guide\'s hand test');
  const add = (body, token = tokenA2) => api('POST', `/api/customers/${cust}/entries`, { token, body });
  const balance = async () => ((await api('GET', `/api/customers/${cust}`, { token: tokenA2 })).body.totals || {}).balance;
 
  r = await add({ type: 'credit', amount: 500.5, date: '2026-10-01', note: 'ration' });
  eq('step 1: credit 500.50 -> 201', r.status, 201);
  eq('step 1: balance 500.5', await balance(), 500.5);
  await add({ type: 'credit', amount: 300.25, date: '2026-10-05', note: 'dawa' });
  eq('step 2: balance 800.75', await balance(), 800.75);
  await add({ type: 'payment', amount: 200.1, date: '2026-10-06' });
  eq('step 3: payment 200.10 -> balance 600.65', await balance(), 600.65);
  const oops = ((await add({ type: 'credit', amount: 100, date: '2026-10-07', note: 'oops' })).body.entry || {}).id;
  r = await api('POST', `/api/entries/${oops}/void`, { token: tokenA2, body: { reason: 'wrong customer' } });
  eq('step 4: void -> 200 and marked voided', [r.status, r.body.entry && r.body.entry.voided], [200, true]);
  eq('step 4: the void changes nothing, balance 600.65', await balance(), 600.65);
  for (const [label, body] of [
    ['amount 0', { type: 'credit', amount: 0, date: '2026-10-08', note: 'x' }],
    ['amount 0.001', { type: 'credit', amount: 0.001, date: '2026-10-08', note: 'x' }],
    ['a negative amount', { type: 'credit', amount: -5, date: '2026-10-08', note: 'x' }],
    ['amount sent as text', { type: 'credit', amount: '12.5', date: '2026-10-08', note: 'x' }],
    ['a credit with no reason', { type: 'credit', amount: 50, date: '2026-10-08' }],
    ['an impossible date (31 Feb)', { type: 'credit', amount: 50, date: '2026-02-31', note: 'x' }],
    ['a dd-mm-yyyy date', { type: 'credit', amount: 50, date: '08-10-2026', note: 'x' }],
    ['a date in the future', { type: 'credit', amount: 50, date: '2999-01-01', note: 'x' }],
    ['a wrong type', { type: 'debit', amount: 50, date: '2026-10-08', note: 'x' }]
  ]) eq(`step 5: ${label} is rejected`, (await add(body)).status, 400);
  eq('step 5: balance still 600.65', await balance(), 600.65);
 
  const full = (await api('GET', `/api/customers/${cust}`, { token: tokenA2 })).body;
  eq('step 6: totals', full.totals, { totalCredit: 800.75, totalPaid: 200.1, balance: 600.65 });
  eq('step 6: the voided entry is still in the history', (full.entries || []).filter((e) => e.voided).map((e) => e.voidReason), ['wrong customer']);
  eq('step 6: running balances', (full.entries || []).map((e) => e.runningBalance), [500.5, 800.75, 600.65, 600.65]);
  eq('step 6: history is oldest first', (full.entries || []).map((e) => e.date), ['2026-10-01', '2026-10-05', '2026-10-06', '2026-10-07']);
  r = await api('POST', `/api/entries/${oops}/void`, { token: tokenA2, body: { reason: 'again' } });
  eq('step 7: voiding it again -> 400', [r.status, r.body.message], [400, 'This entry is already voided']);
  eq('void reason of 101 characters -> 400', (await api('POST', `/api/entries/${oops}/void`, { token: tokenA2, body: { reason: 'r'.repeat(101) } })).status, 400);
  eq('void with no reason -> 400', (await api('POST', `/api/entries/${oops}/void`, { token: tokenA2, body: {} })).status, 400);
  eq('list shows the customer owing 600.65', (await api('GET', '/api/customers?owing=true', { token: tokenA2 })).body.customers.map((c) => c.balance), [600.65]);
 
  await add({ type: 'payment', amount: 1000, date: '2026-10-10' });
  eq('paying more than owed gives a negative balance (advance)', await balance(), -399.35);
  eq('owing=true no longer lists him', (await api('GET', '/api/customers?owing=true', { token: tokenA2 })).body.customers, []);
 
  r = await api('PATCH', `/api/customers/${cust}`, { token: tokenA2, body: { archived: true } });
  eq('archive -> 200', [r.status, r.body.customer && r.body.customer.archived], [200, true]);
  eq('archived customer is hidden from the normal list', (await api('GET', '/api/customers', { token: tokenA2 })).body.customers, []);
  eq('archived list shows him', (await api('GET', '/api/customers?archived=true', { token: tokenA2 })).body.customers.length, 1);
  eq('new entry for an archived customer -> 400', (await add({ type: 'payment', amount: 5, date: '2026-10-11' })).status, 400);
  eq('unarchive -> 200', (await api('PATCH', `/api/customers/${cust}`, { token: tokenA2, body: { archived: false } })).status, 200);
  eq('edit the name', (await api('PATCH', `/api/customers/${cust}`, { token: tokenA2, body: { name: 'Ali R.' } })).body.customer.name, 'Ali R.');
  eq('edit with an empty name -> 400', (await api('PATCH', `/api/customers/${cust}`, { token: tokenA2, body: { name: '' } })).status, 400);
  eq('there is no delete route for entries', (await api('DELETE', `/api/entries/${oops}`, { token: tokenA2 })).status, 404);
  eq('there is no delete route for customers', (await api('DELETE', `/api/customers/${cust}`, { token: tokenA2 })).status, 404);
 
  // ---------------------------------------------------------------- customer phone cleaning
  heading('Customer phone is saved clean');
  r = await api('POST', '/api/customers', { token: tokenA2, body: { name: 'Dashed', phone: '0300-222 2222', notes: 'n'.repeat(300) } });
  eq('customer phone is saved without dashes or spaces (notes of 300 are fine)', [r.status, r.body.customer && r.body.customer.phone], [201, '03002222222']);
  const dashedId = r.body.customer && r.body.customer.id;
  eq('PATCH: a bad phone -> 400', (await api('PATCH', `/api/customers/${dashedId}`, { token: tokenA2, body: { phone: '12345' } })).status, 400);
  eq('PATCH: a dashed phone is cleaned', (await api('PATCH', `/api/customers/${dashedId}`, { token: tokenA2, body: { phone: '0311-3333333' } })).body.customer.phone, '03113333333');
  eq('PATCH: notes of 301 -> 400', (await api('PATCH', `/api/customers/${dashedId}`, { token: tokenA2, body: { notes: 'n'.repeat(301) } })).status, 400);

  // ---------------------------------------------------------------- ISOLATION
  heading('Isolation: nobody sees anybody else\'s data');
  r = await api('GET', '/api/auth/me', { token: tokenA2 });
  const tokenA2b = (await api('POST', '/api/auth/select-shop', { token: tokenA1, body: { shopId: shopA2 } })).body.token;
  eq('same owner, second shop: customer list is empty', (await api('GET', '/api/customers', { token: tokenA2b })).body.customers, []);
  eq('same owner, second shop: cannot open the first shop\'s customer -> 404', (await api('GET', `/api/customers/${cust}`, { token: tokenA2b })).status, 404);
  eq('same owner, second shop: cannot add to it -> 404', (await add({ type: 'payment', amount: 10, date: '2026-10-12' }, tokenA2b)).status, 404);
  eq('same owner, second shop: cannot void its entry -> 404', (await api('POST', `/api/entries/${oops}/void`, { token: tokenA2b, body: { reason: 'x' } })).status, 404);
 
  r = await api('POST', '/api/auth/register', { body: { shopName: 'B Store', phone: phoneB, password } });
  eq('register a second owner -> 201', r.status, 201);
  const tokenB1 = r.body.token, shopB = r.body.shops && r.body.shops[0] && r.body.shops[0].id;
  eq('owner B cannot select owner A\'s shop -> 404', (await api('POST', '/api/auth/select-shop', { token: tokenB1, body: { shopId: shopA1 } })).status, 404);
  const tokenB2 = (await api('POST', '/api/auth/select-shop', { token: tokenB1, body: { shopId: shopB } })).body.token;
  eq('owner B sees no customers', (await api('GET', '/api/customers', { token: tokenB2 })).body.customers, []);
  eq('owner B cannot open A\'s customer -> 404', (await api('GET', `/api/customers/${cust}`, { token: tokenB2 })).status, 404);
  eq('owner B cannot archive A\'s customer -> 404', (await api('PATCH', `/api/customers/${cust}`, { token: tokenB2, body: { archived: true } })).status, 404);
  eq('owner B cannot add an entry to A\'s customer -> 404', (await add({ type: 'payment', amount: 10, date: '2026-10-12' }, tokenB2)).status, 404);
  r = await api('POST', `/api/entries/${oops}/void`, { token: tokenB2, body: { reason: 'sneaky' } });
  eq('owner B cannot void A\'s entry -> 404 "Entry not found"', [r.status, r.body.message], [404, 'Entry not found']);
  eq('A\'s numbers are untouched afterwards', await balance(), -399.35);
 
  // ---------------------------------------------------------------- LIMITER (opt-in)
  if (WITH_LIMITER) {
    heading('Login limiter (this locks your login for 15 minutes)');
    const codes = [];
    for (let i = 0; i < 12; i++) codes.push((await api('POST', '/api/auth/login', { body: { phone: phoneA, password: 'wrongwrong1' } })).status);
    yes('a 429 "too many attempts" appears within 11 wrong tries', codes.slice(0, 11).includes(429));
  } else {
    console.log('\n(Login limiter test skipped. Run "node smoke.js --limiter" to include it. It locks your login for 15 minutes.)');
  }
 
  console.log(`\n${failed ? 'SOME CHECKS FAILED' : 'ALL GOOD'}: ${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}
 
main().catch((err) => {
  if (err instanceof TypeError && /fetch failed/i.test(err.message)) {
    console.error(`\nCannot reach the server at ${BASE}.\nIs "npm run dev" running in another terminal, on the same port?`);
  } else {
    console.error('\nThe smoke test crashed:', err);
  }
  process.exit(2);
});
