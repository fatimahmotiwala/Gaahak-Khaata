// Checks the share link: the 2 private routes and the public statement page.
//
//   node share-test.js                    (server must already be running on http://localhost:5000)
//   node share-test.js http://localhost:5001
//   node share-test.js --rate             (also checks the rate limit; after that, wait 1 minute before running again)
//
// Registers two brand-new owners every run. Does NOT log in, so it never touches the login limiter.

const BASE = process.argv.find((a) => a.startsWith('http')) || process.env.BASE || 'http://localhost:5000';
const CHECK_RATE = process.argv.includes('--rate');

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
  const raw = await res.text();
  let json = {};
  try { json = JSON.parse(raw); } catch { /* not JSON */ }
  return { status: res.status, body: json, raw, headers: res.headers };
}

const digits = () => String(Math.floor(Math.random() * 1e9)).padStart(9, '0');

async function newShop(label) {
  const phone = '03' + digits();
  let pin = '482913';
  while (phone.includes(pin)) pin = String(Math.floor(100000 + Math.random() * 900000));
  const reg = await api('POST', '/api/auth/register', { body: { shopName: label, phone, password: pin } });
  if (reg.status !== 201) throw new Error(`could not register (${reg.status}): ${reg.raw}`);
  const sel = await api('POST', '/api/auth/select-shop', { token: reg.body.token, body: { shopId: reg.body.shops[0].id } });
  if (sel.status !== 200) throw new Error(`could not choose the shop (${sel.status})`);
  return { token: sel.body.token, tokenNoShop: reg.body.token };
}

const TOKEN_RE = /^[0-9a-f]{48}$/;
const NOT_VALID = 'This statement link is not valid';

async function main() {
  const A = await newShop('Share Test Shop A');
  const B = await newShop('Share Test Shop B');
  const mk = (path, method = 'GET', who = A) => api(method, path, { token: who.token });
  const pub = (token) => api('GET', `/api/statements/${token}`);   // no login on purpose

  // ---- the data: two credits and one payment (the guide's own FIFO example) -------------------------
  const created = await api('POST', '/api/customers', { token: A.token, body: { name: 'Ali Khan', phone: '0300-111 2233', notes: 'SECRET-NOTE-do-not-share' } });
  const cid = created.body.customer.id;
  const entry = async (type, amount, date, note) =>
    (await api('POST', `/api/customers/${cid}/entries`, { token: A.token, body: { type, amount, date, note } })).body.entry.id;
  await entry('credit', 500, '2026-10-01', 'ration');
  const dawa = await entry('credit', 300, '2026-10-05', 'dawa');
  await entry('payment', 400, '2026-10-20', 'PAYMENT-NOTE-do-not-share');

  // ---------------------------------------------------------------- before any link
  heading('Before a link exists');
  let r = await mk(`/api/customers/${cid}`);
  eq('customer page shows shareToken: null', r.body.customer.shareToken, null);

  // ---------------------------------------------------------------- create
  heading('Create the link: POST /api/customers/:id/share');
  r = await mk(`/api/customers/${cid}/share`, 'POST');
  eq('status 200', r.status, 200);
  const token1 = r.body.shareToken;
  yes('token is exactly 48 hex characters', TOKEN_RE.test(token1));
  eq('reply has only shareToken', Object.keys(r.body), ['shareToken']);
  eq('customer page now shows the same token', (await mk(`/api/customers/${cid}`)).body.customer.shareToken, token1);

  heading('The token is not leaked anywhere else');
  const list = await mk('/api/customers');
  yes('customer list has no shareToken on any row', !list.raw.includes('shareToken') && !list.raw.includes(token1));
  const patched = await api('PATCH', `/api/customers/${cid}`, { token: A.token, body: { notes: 'SECRET-NOTE-do-not-share' } });
  yes('PATCH reply does not contain it', !patched.raw.includes(token1));
  const added = await api('POST', `/api/customers/${cid}/entries`, { token: A.token, body: { type: 'payment', amount: 1, date: '2026-10-21' } });
  yes('add-entry reply does not contain it', !added.raw.includes(token1));
  await api('POST', `/api/entries/${added.body.entry.id}/void`, { token: A.token, body: { reason: 'test' } });   // take that Rs 1 back out

  // ---------------------------------------------------------------- public page
  heading('Public page: GET /api/statements/:token (no login)');
  r = await pub(token1);
  eq('status 200 without any login', r.status, 200);
  yes('Cache-Control: no-store', /no-store/.test(r.headers.get('cache-control') || ''));
  eq('exactly these top-level fields', Object.keys(r.body), ['shopName', 'customerName', 'date', 'unpaid', 'payments', 'totalOwed', 'advance']);
  eq('shop and customer name', [r.body.shopName, r.body.customerName], ['Share Test Shop A', 'Ali Khan']);
  yes('date is today as YYYY-MM-DD', /^\d{4}-\d{2}-\d{2}$/.test(r.body.date));
  eq('unpaid list matches FIFO (500 has 100 left, 300 untouched), oldest first', r.body.unpaid,
    [{ date: '2026-10-01', note: 'ration', amount: 500, remaining: 100 }, { date: '2026-10-05', note: 'dawa', amount: 300, remaining: 300 }]);
  eq('payments: date and amount only', r.body.payments, [{ date: '2026-10-20', amount: 400 }]);
  eq('total owed 400, no advance', [r.body.totalOwed, r.body.advance], [400, 0]);
  yes('nothing private in the reply: no phone, no notes, no ids',
    !/0300|111 2233|SECRET-NOTE|PAYMENT-NOTE|"_id"|"id"|"shop"|"customer"/.test(r.raw) && !r.raw.includes(cid));

  // ---------------------------------------------------------------- bad links
  heading('Wrong links');
  const flipped = token1.slice(0, -1) + (token1.endsWith('a') ? 'b' : 'a');
  for (const [label, t] of [
    ['one character changed', flipped],
    ['too short', token1.slice(0, 47)],
    ['too long', token1 + '0'],
    ['48 characters but not hex', 'z'.repeat(48)],
    ['upper-case version of a real token', token1.toUpperCase().replace(/[^0-9A-F]/g, 'A')],
    ['48 valid hex characters nobody has', '0'.repeat(48)],
    ['something silly', 'hello']
  ]) {
    r = await pub(t);
    eq(`${label} -> 404 with the "not valid" message`, [r.status, r.body.message], [404, NOT_VALID]);
  }

  // ---------------------------------------------------------------- voiding
  heading('Voided entries disappear');
  await api('POST', `/api/entries/${dawa}/void`, { token: A.token, body: { reason: 'wrong customer' } });
  r = await pub(token1);
  eq('the voided credit is gone and the total drops to 100', [r.body.unpaid.map((u) => u.note), r.body.totalOwed], [['ration'], 100]);

  // ---------------------------------------------------------------- advance
  heading('Paid in advance');
  await entry('payment', 300, '2026-11-01');
  r = await pub(token1);
  eq('balance -200: nothing unpaid, advance 200, owed 0', [r.body.unpaid, r.body.totalOwed, r.body.advance], [[], 0, 200]);
  eq('payments are newest first', r.body.payments.map((p) => p.date), ['2026-11-01', '2026-10-20']);

  // ---------------------------------------------------------------- new link / archived
  heading('New link replaces the old one');
  r = await mk(`/api/customers/${cid}/share`, 'POST');
  const token2 = r.body.shareToken;
  yes('a different 48-character token', TOKEN_RE.test(token2) && token2 !== token1);
  eq('old link now fails', (await pub(token1)).status, 404);
  eq('new link works', (await pub(token2)).status, 200);

  heading('Archived customer');
  await api('PATCH', `/api/customers/${cid}`, { token: A.token, body: { archived: true } });
  eq('the link still works for an archived customer', (await pub(token2)).status, 200);
  eq('and a new link can still be made', (await mk(`/api/customers/${cid}/share`, 'POST')).status, 200);
  const token3 = (await mk(`/api/customers/${cid}`)).body.customer.shareToken;

  // ---------------------------------------------------------------- other shop
  heading('Another shop cannot touch it');
  eq('shop B cannot create a link on shop A\'s customer', (await mk(`/api/customers/${cid}/share`, 'POST', B)).status, 404);
  eq('shop B cannot turn it off', (await mk(`/api/customers/${cid}/share`, 'DELETE', B)).status, 404);
  eq('shop B cannot read the token off the customer page', (await mk(`/api/customers/${cid}`, 'GET', B)).status, 404);
  eq('shop A\'s link still works after that', (await pub(token3)).status, 200);
  eq('a made-up customer id -> 404', (await mk('/api/customers/nonsense/share', 'POST')).status, 404);

  heading('Login needed for the private routes');
  eq('POST without login -> 401', (await api('POST', `/api/customers/${cid}/share`)).status, 401);
  eq('DELETE without login -> 401', (await api('DELETE', `/api/customers/${cid}/share`)).status, 401);
  eq('POST with no shop chosen -> 400', (await api('POST', `/api/customers/${cid}/share`, { token: A.tokenNoShop })).status, 400);

  // ---------------------------------------------------------------- turn off
  heading('Turn off: DELETE /api/customers/:id/share');
  r = await mk(`/api/customers/${cid}/share`, 'DELETE');
  eq('status 200 and shareToken null', [r.status, r.body], [200, { shareToken: null }]);
  eq('the link stops working', (await pub(token3)).status, 404);
  eq('customer page shows null again', (await mk(`/api/customers/${cid}`)).body.customer.shareToken, null);
  eq('turning off twice is fine', (await mk(`/api/customers/${cid}/share`, 'DELETE')).body, { shareToken: null });
  eq('a link can be made again afterwards', TOKEN_RE.test((await mk(`/api/customers/${cid}/share`, 'POST')).body.shareToken), true);

  // two customers with a link each: the unique index must not mind customers WITHOUT one
  heading('Several customers');
  const c2 = (await api('POST', '/api/customers', { token: A.token, body: { name: 'Sara' } })).body.customer.id;
  const c3 = (await api('POST', '/api/customers', { token: A.token, body: { name: 'Omar' } })).body.customer.id;
  eq('a customer with no link and another with no link: fine', [(await mk(`/api/customers/${c2}`)).status, (await mk(`/api/customers/${c3}`)).status], [200, 200]);
  const t2 = (await mk(`/api/customers/${c2}/share`, 'POST')).body.shareToken;
  const t3 = (await mk(`/api/customers/${c3}/share`, 'POST')).body.shareToken;
  eq('each link shows its own customer, and an empty account says so',
    [(await pub(t2)).body.customerName, (await pub(t3)).body.customerName, (await pub(t2)).body.totalOwed, (await pub(t2)).body.unpaid], ['Sara', 'Omar', 0, []]);
  await mk(`/api/customers/${c2}/share`, 'DELETE'); await mk(`/api/customers/${c3}/share`, 'DELETE');
  eq('turning two links off (no token on either) does not clash', [(await pub(t2)).status, (await pub(t3)).status], [404, 404]);

  // ---------------------------------------------------------------- rate limit (optional)
  if (CHECK_RATE) {
    heading('Rate limit (60 a minute)');
    let hit = 0;
    for (let i = 0; i < 80 && !hit; i++) if ((await pub('0'.repeat(48))).status === 429) hit = i + 1;
    yes(`gets 429 "too many requests" after about 60 requests (stopped at request ${hit})`, hit > 0 && hit <= 70);
    console.log('  (wait one minute before running this file again)');
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
}

main().catch((err) => { console.error('\nCould not run the test:', err.message); process.exit(1); });