const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const R = require('../requests');
const day = '2027-01-01';
const sample = {
  client: 'Test', organization: 'Example LLC', role: 'Staff', town: 'Testville',
  device: 'Printer or Wi-Fi', issue: 'Offline & stuck', preferred: day, backup: '',
  delivery: 'email', recipient: 'sample@example.org', mode: 'Remote', period: 'Morning'
};

test('tomorrow uses Central calendar days, including the year boundary and DST', () => {
  for (const [now, expected] of [
    ['2027-01-01T05:59Z', day], ['2027-01-01T06:00Z', '2027-01-02'],
    ['2027-03-14T08:00Z', '2027-03-15'], ['2027-11-07T06:00Z', '2027-11-08'],
    ['2028-02-28T15:00Z', '2028-02-29']
  ]) assert.equal(R.tomorrow(new Date(now)), expected);
});

test('a future preferred date and an optional distinct backup pass', () => {
  assert.deepEqual(R.errors(sample, day), {});
  assert.deepEqual(R.errors({ ...sample, backup: '2027-01-06' }, day), {});
});

test('past, duplicate, empty, malformed and invalid dates fail', () => {
  for (const preferred of ['2020-01-01', '2026-12-31', '', '2027-02-29', 'invalid']) {
    assert.ok(R.errors({ ...sample, preferred }, day).preferred);
  }
  for (const backup of [day, '2020-01-01', '2027-02-30']) {
    assert.ok(R.errors({ ...sample, backup }, day).backup);
  }
  assert.ok(R.errors(sample, '2027-01-02').preferred);
});

test('agreement delivery validates the matching channel', () => {
  for (const value of ['not-an-email', 'a@b', 'a@@b.org', 'a b@test.org', '6185550123']) {
    assert.ok(R.recipientError('email', value));
  }
  assert.equal(R.recipientError('email', 'example+job@desk.example.org'), '');
  for (const value of ['+1 (618) 555-0123', '618.555.0123', '6185550123']) {
    assert.equal(R.recipientError('text', value), '');
  }
  for (const value of ['555', '6181234567', 'a@b.com', '618-555-0123 ext 123']) {
    assert.ok(R.recipientError('text', value));
  }
});

test('personal messages cannot include company-only fields; optional fields are omitted', () => {
  assert.doesNotMatch(R.booking(sample, 'personal'), /Example LLC|Staff|Backup:/);
  assert.match(R.booking(sample, 'company'), /Example LLC · Role: Staff/);
  assert.match(R.booking(sample, 'company'), /Jan 1, 2027/);
});

test('draft bodies are encoded once and use the intended recipient', () => {
  const body = 'A&B? #1\n+ service';
  for (const [ua, separator] of [['iPhone', '&'], ['Android', '?'], ['Desktop', '?']]) {
    const url = R.sms('+16188165274', body, { userAgent: ua });
    assert.equal(url, 'sms:+16188165274' + separator + 'body=' + encodeURIComponent(body));
  }
});

test('all four routes offer four problems and four condition choices', () => {
  assert.equal(new Set(R.routes.map(r => r.code)).size, 4);
  assert.equal(R.conditions.length, 4);
  for (const r of R.routes) assert.equal(r.problems.length, 4);
});

test('static page integrity, script order and no third-party compose endpoints', () => {
  const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
  const html = read('index.html');
  assert.ok(html.trim().endsWith('</html>'));
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const [, id] of html.matchAll(/(?:href="#|aria-(?:labelledby|describedby)=")([^"]+)"/g)) {
    assert.ok(ids.includes(id), id);
  }
  assert.deepEqual([...html.matchAll(/<script defer src="([^"]+)"/g)].map(m => m[1]), ['requests.js', 'site.js']);
  assert.match(html, /form-action 'none'/);
  assert.match(html, /tel:\+16188165274/);
  assert.match(html, /mailto:founder.cassutotech@gmail.com/);
  assert.doesNotMatch(html + read('site.js') + read('requests.js'),
    /mail\.google|window\.open|innerHTML|localStorage|sessionStorage|fetch\(|sendBeacon|XMLHttpRequest|chatgpt\.site|218-7572/);
});
