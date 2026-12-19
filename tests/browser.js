'use strict';
const frame = document.querySelector('iframe');
const log = document.querySelector('#log');
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  frame.onload = () => {
    const w = frame.contentWindow;
    const doc = w.document;
    const $ = selector => doc.querySelector(selector);
    const check = (pass, name) => {
      log.textContent += (pass ? 'PASS ' : 'FAIL ') + name + '\n';
      if (!pass) throw Error(name);
    };
    const input = (name, value, id = 'request') => {
      const control = $('#' + id).elements.namedItem(name);
      control.value = value;
      control.dispatchEvent(new w.Event('input', { bubbles: true }));
      control.dispatchEvent(new w.Event('change', { bubbles: true }));
    };
    const fits = stage => {
      for (const width of [320, 344, 360, 375, 390, 412, 768, 820, 1024, 1366, 1920, 2560]) {
        frame.width = width;
        const root = doc.documentElement;
        const overflow = root.scrollWidth > root.clientWidth + 1;
        check(!overflow, stage + ' at ' + width + 'px');
        if (width >= 1366 && stage === 'company') {
          check($('#request').clientWidth >= 940, 'wide form at ' + width + 'px');
        }
      }
      frame.width = 344;
    };
    w.confirm = () => true;
    fits('home');
    for (let i = 0; i < 3; i++) $('#answers button').click();
    check(doc.activeElement === $('#question'), 'focus moves to question');
    input('first', 'Sample', 'details');
    input('town', 'Example', 'details');
    input('notes', '<b>Sample only</b>', 'details');
    $('#details button').click();
    check($('#diagnosis blockquote').textContent.includes('<b>') && !$('#diagnosis b'), 'plain text only');
    $('#transfer').click();
    $('[value="personal"]').click();
    const f = $('#request').elements;
    check(f.client.value === 'Sample' && f.device.value.includes('Windows'), 'guide transfer');
    input('delivery', 'email');
    input('recipient', 'not-an-email');
    input('mode', 'Remote');
    input('period', 'Morning');
    input('preferred', '2020-01-01');
    const submit = () => $('#request button').click();
    submit();
    check(!f.preferred.validity.valid && !f.recipient.validity.valid && $('#review').hidden, 'invalid request blocked');
    input('recipient', 'test@example.org');
    input('preferred', f.preferred.min);
    input('backup', f.preferred.min);
    submit();
    check(!f.backup.validity.valid && $('#review').hidden, 'duplicate day blocked');
    input('backup', '');
    submit();
    check(!$('#review').hidden && $('#draft').protocol === 'mailto:', 'email review');
    fits('review');
    $('#edit').click();
    w.confirm = () => false;
    $('[value="company"]').click();
    check($('[value="personal"]').checked && f.recipient.value === 'test@example.org', 'cancel switch');
    w.confirm = () => true;
    $('[value="company"]').click();
    check(!f.recipient.value && !f.preferred.value && !f.client.value && !f.issue.value, 'clean company path');
    fits('company');
    for (const [key, value] of Object.entries({
      client: 'Sample Name', organization: 'Example Org', role: 'Owner', town: 'Example',
      delivery: 'text', recipient: '6185550123', device: 'Printer or Wi-Fi',
      mode: 'Local visit', preferred: f.preferred.min, period: 'Flexible', issue: 'Offline'
    })) input(key, value);
    submit();
    check($('#review blockquote').textContent.includes('Example Org') &&
      !$('#review blockquote').textContent.includes('test@example.org'), 'company only');
    $('#review .reset').click();
    check(!$('#review blockquote').textContent && !$('#draft').hasAttribute('href') &&
      !$('#diagnosis blockquote').textContent && !f.organization.value, 'clear both drafts');
  };
  frame.src = '../index.html';
}
