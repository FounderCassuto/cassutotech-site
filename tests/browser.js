'use strict';
const frame = document.querySelector('iframe');
const log = document.querySelector('#log');
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  const names = ['business','printer','remote','computer','smart-home','wifi','gaming'];
  const urls = ['../index.html', ...names.map(n=>'../index.html?service='+n+'#booking'),...['services','business','remote','pricing','slow','resources','support','accessibility','404','computer','printer','wifi','smart-home','gaming','about','privacy','drops','offline','scams','buying','prep'].map(n=>'../'+n+'.html')];
  let i=0;
  function next(){if(++i<urls.length) frame.src=urls[i]; else log.textContent+='ALL DONE';}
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
    if(i>0) {
      fits(urls[i]);
      if(i<=7){
        check(!w.location.search.includes('service='),'consumed preset '+i);
        if(i!==1) $('[value="personal"]').click();
        const form=$('#request').elements;
        const expected=['Business IT','Printer','Remote','Windows PC or laptop','Smart-home device','Wi-Fi network','Gaming PC or console'][i-1];
        check(form[i===3?'mode':'device'].value===expected,'request prefill '+expected);
        if(i===1)check(!form.organization.disabled,'organization field enabled');
      }
      if($('#filter')){
        $('#filter').value='wifi';
        $('#filter').dispatchEvent(new w.Event('input'));
        check($('.directory a[href="drops.html"]').hidden===false && $('.directory a[href="offline.html"]').hidden===true,'search');
      }
      $('#menu').click();
      check($('#sections').getBoundingClientRect().height>0 && $('#menu').getAttribute('aria-expanded')==='true','mobile menu opens');
      $('#menu').click();
      next();return;
    }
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
    input('locationState','IL');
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
    const decide=(yes,title)=>{
      check($('#decision').open && $('#decision-title').textContent.includes(title),'opens '+title);
      $(yes?'#proceed':'#keep').click();
      check(!$('#decision').open,'closes '+title);
    };
    $('[value="company"]').click();
    decide(false,'Switch');
    check($('[value="personal"]').checked && f.recipient.value === 'test@example.org', 'cancel switch');
    $('[value="company"]').click();
    decide(true,'Switch');
    check(!f.mode.value && !f.locationState.value && !f.device.value && !f.town.value,'fresh switch');
    check(!f.recipient.value && !f.preferred.value && !f.client.value && !f.issue.value, 'clean company path');
    fits('company');
    for (const [key, value] of Object.entries({
      client: 'Sample Name', organization: 'Example Org', role: 'Owner', businessType:'Enterprise', town: 'Example',
      delivery: 'text', recipient: '6185550123', device: 'Printer',
      mode: 'Local visit', preferred: f.preferred.min, period: 'Flexible', issue: 'Offline'
    })) input(key, value);
    submit();
    check($('#review blockquote').textContent.includes('Example Org') &&
      !$('#review blockquote').textContent.includes('test@example.org'), 'company only');
    $('#review .reset').click();
    decide(false,'Clear');
    check($('#review blockquote').textContent.includes('Enterprise'),'cancel preserves review');
    $('#review .reset').click();
    decide(true,'Clear');
    check(!$('#review blockquote').textContent && !$('#draft').hasAttribute('href') &&
      !$('#diagnosis blockquote').textContent && !f.organization.value, 'clear both drafts');
    $('#area-town').value='Example Town';
    $('#visit-type').value='Remote';
    $('.area-form button').click();
    $('[value="personal"]').click();
    check(f.town.value==='Example Town' && f.mode.value==='Remote','area transfer');
    $('[value="company"]').click();
    decide(true,'Switch');
    check(!f.mode.value && !f.town.value && !$('#area-town').value,'area not inherited');
    $('#request .reset').click();
    decide(true,'Clear');
    $('#area-town').value='Tester';
    $('.area-form button').click();
    check(!$('#pending-clear').hidden,'pending clear available');
    $('#pending-clear').click();
    decide(true,'Clear');
    check(!$('#area-town').value && $('#from-service').hidden,'location reset');
    $('#answers button:nth-child(2)').click();
    $('#answers button:nth-child(4)').click();
    $('#answers button:nth-child(4)').click();
    input('first','Tester','details');
    input('town','St Louis MO','details');
    $('#details button').click();
    $('#transfer').click();
    $('[value="personal"]').click();
    check(f.device.value.includes('Printer or Wi-Fi'),'preserved network context');
    input('delivery','paper');
    input('mode','Remote');
    input('preferred',f.preferred.min);
    input('period','Flexible');
    submit();
    check($('#review').hidden && !f.locationState.validity.valid,'unconfirmed location blocked');
    input('locationState','outside');
    submit();
    check($('#review').hidden && !f.locationState.validity.valid,'out of state blocked');
    input('locationState','IL');
    submit();
    check($('#review').hidden && !f.town.validity.valid,'contradictory town blocked');
    input('town','62959');
    input('locationState','IL');
    submit();
    check(!$('#review').hidden && $('#review blockquote').textContent.includes('paper agreement') &&
      !$('#review blockquote').textContent.includes('undefined'),'paper draft');
    $('#guide-clear').click();
    decide(true,'Clear');
    check(!$('#draft').hasAttribute('href') && !$('#diagnosis [data-sms]').hasAttribute('href') &&
      !$('#review [data-sms]').hasAttribute('href') && !$('#details input').value && !f.locationState.value,'guide reset removes all drafts');
    for(let j=1;j<=3;j++){
      for(let k=0;k<j;k++) $('#answers button').click();
      $('#guide-clear').click();
      decide(true,'Clear');
      check($('#guide').dataset.stage==='1','guide step '+(j+1)+' reset');
    }
    next();
  };
  frame.src = '../index.html';
}
