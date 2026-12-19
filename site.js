'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  const details = $('#details');
  const form = $('#request');
  const review = $('#review');
  const paths = $('#paths');
  const field = name => form.elements.namedItem(name);
  const phone = $('#call').getAttribute('href').slice(4);
  const mail = $('#email').getAttribute('href');
  const recipient = field('recipient');
  const choices = Array.from(paths.querySelectorAll('input'));
  let route, problem, condition, activePath, imported, step;
  let noticeTimer;

  function focus(target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }

  function tell(text) {
    const notice = $('#notice');
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
  }

  function collect(target) {
    const data = {};
    for (const input of target.elements) {
      if (!input.name || input.disabled) continue;
      const value = input.value.trim();
      data[input.name] = value;
      input.setCustomValidity(input.required && !value ? 'Please complete this field.' : '');
      if (input.maxLength > 0 && value.length > input.maxLength) {
        input.setCustomValidity('Please shorten this entry to ' + input.maxLength + ' characters.');
      }
    }
    return data;
  }

  function draft(panel, message) {
    panel.querySelector('blockquote').textContent = message;
    panel.querySelector('[data-sms]').href = Requests.sms(phone, message, navigator);
    if (panel === review) {
      $('#draft').href = mail + '?subject=CassutoTech%20service%20request&body=' + encodeURIComponent(message);
    }
  }

  function clearDraft(panel) {
    panel.hidden = true;
    panel.querySelector('blockquote').textContent = '';
    panel.querySelector('[data-sms]').removeAttribute('href');
    if (panel === review) $('#draft').removeAttribute('href');
  }

  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const source = button.dataset.copy === 'email' ? $('#email') :
        $('#' + button.dataset.copy + ' blockquote');
      const value = source.textContent;
      try {
        await navigator.clipboard.writeText(value);
        tell('Copied to clipboard.');
      } catch {
        if (!source.getClientRects().length) return;
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = window.getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        source.scrollIntoView({ block: 'center' });
        tell('Copy unavailable. Use Copy on the selected text or press Ctrl+C / ⌘C.');
      }
    });
  }

  function showStep(next, move = true) {
    step = next;
    const answers = $('#answers');
    const heading = $('#question');
    answers.textContent = '';
    $('#progress').textContent = step === 5 ? 'Draft ready' : 'Question ' + step + ' of 4';
    $('#back').hidden = step === 1;
    details.hidden = step !== 4;
    clearDraft($('#diagnosis'));
    heading.textContent = ['What needs help?', 'Which description is closest?',
      'How usable is it right now?', 'Who should I reply to?', 'Review your message.'][step - 1];
    const options = step === 1 ? Requests.routes : step === 2 ? route.problems :
      step === 3 ? Requests.conditions : [];
    $('#guide').dataset.stage = step;
    $('#meter').querySelectorAll('i').forEach((part, i) => part.classList.toggle('filled', i < step));
    options.forEach((item, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      if (item.label) button.append($('#devices').content.children[index].cloneNode(true));
      const title = document.createElement('strong');
      title.textContent = item.label || item;
      button.append(title);
      if (item.description) {
        const description = document.createElement('span');
        description.textContent = item.description;
        button.append(description);
      }
      button.addEventListener('click', () => {
        if (step === 1) route = item;
        if (step === 2) problem = item;
        if (step === 3) condition = item;
        showStep(step + 1);
      });
      answers.append(button);
    });
    if (move) focus(step === 1 ? $('#help-title') : heading);
  }

  $('#back').onclick = () => showStep(step - 1);
  details.onsubmit = event => {
    event.preventDefault();
    const d = collect(details);
    if (!details.reportValidity()) return;
    showStep(5, false);
    draft($('#diagnosis'), ['Hi Preston, this is ' + d.first + ' in ' + d.town + '.',
      route.label, problem, condition, d.notes].filter(Boolean).join('\n'));
    $('#diagnosis').hidden = false;
    focus($('#question'));
  };

  function setDelivery() {
    const method = field('delivery').value;
    const email = method === 'email';
    recipient.setCustomValidity('');
    recipient.disabled = !method;
    recipient.type = !method ? 'text' : email ? 'email' : 'tel';
    recipient.value = '';
    recipient.autocomplete = 'off';
    recipient.maxLength = email ? 254 : 24;
    recipient.placeholder = !method ? 'Choose delivery first' : email ? 'name@example.com' : '(618) 555-0123';
    $('#reach-label').textContent = !method ? 'Contact for the agreement' :
      email ? 'Agreement email' : 'Agreement phone number';
  }

  function refreshDates() {
    const minimum = Requests.tomorrow();
    for (const name of ['preferred', 'backup']) field(name).min = minimum;
    return minimum;
  }

  function clearBooking() {
    form.reset();
    form.hidden = true;
    for (const input of form.elements) input.setCustomValidity('');
    choices.forEach(input => { input.checked = false; });
    activePath = imported = null;
    $('#imported').hidden = true;
    setDelivery();
    clearDraft(review);
  }

  function changePath(path) {
    const transfer = imported;
    if (activePath && !confirm('Switching clears all current request fields. Continue?')) {
      choices.forEach(input => { input.checked = input.value === activePath; });
      choices.find(input => input.checked).focus();
      return;
    }
    clearBooking();
    activePath = path;
    choices.forEach(input => { input.checked = input.value === path; });
    const company = path === 'company';
    for (const label of form.querySelectorAll('[data-company]')) {
      label.hidden = !company;
      label.querySelector('input').disabled = !company;
    }
    $('#name-label').textContent = company ? 'Your full name' : 'First name';
    field('client').autocomplete = company ? 'name' : 'given-name';
    if (transfer) {
      for (const [name, value] of Object.entries(transfer)) field(name).value = value;
    }
    refreshDates();
    form.hidden = false;
  }

  $('#transfer').onclick = () => {
    if ((activePath || imported) && !confirm('Replace the current request, including its contact details and dates?')) return;
    const d = collect(details);
    clearBooking();
    imported = { client: d.first, town: d.town, device: route.label,
      issue: [problem, condition, d.notes].filter(Boolean).join('. ') };
    $('#imported').hidden = false;
    focus($('#booking-title'));
  };

  function resetAll(move) {
    clearBooking();
    details.reset();
    for (const input of details.elements) input.setCustomValidity('');
    route = problem = condition = null;
    showStep(1, move);
  }

  for (const button of document.querySelectorAll('.reset')) {
    button.onclick = () => {
      if (!confirm('Clear both the guide and the service request?')) return;
      const guide = button.closest('#guide');
      resetAll(Boolean(guide));
      if (!guide) focus($('#booking-title'));
      tell('Guide and request cleared.');
    };
  }

  for (const item of Requests.routes) field('device').add(new Option(item.label, item.label));
  for (const choice of choices) choice.onchange = () => changePath(choice.value);
  field('delivery').onchange = setDelivery;
  for (const target of [details, form]) {
    target.oninput = event => {
      event.target.setCustomValidity('');
      if (event.target === field('preferred')) field('backup').setCustomValidity('');
    };
  }

  function validate() {
    const data = collect(form);
    const errors = Requests.errors(data, refreshDates());
    for (const [name, error] of Object.entries(errors)) field(name).setCustomValidity(error);
    return form.reportValidity() ? data : null;
  }

  form.onsubmit = event => {
    event.preventDefault();
    const data = validate();
    if (!data) return;
    draft(review, Requests.booking(data, activePath));
    form.hidden = true;
    review.hidden = false;
    focus(review.querySelector('h3'));
  };
  function edit() {
    clearDraft(review);
    form.hidden = false;
    refreshDates();
    focus(field('client'));
  }
  $('#edit').onclick = edit;

  // A tab left open across midnight must not offer a stale draft.
  function recheck() {
    if (review.hidden) {
      refreshDates();
      return;
    }
    const minimum = refreshDates();
    if (field('preferred').value < minimum || (field('backup').value && field('backup').value < minimum)) {
      edit();
      tell('Please review your dates and contact information again.');
      validate();
    }
  }
  review.addEventListener('click', event => {
    if (!event.target.closest('a,[data-copy]')) return;
    recheck();
    if (review.hidden) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  window.addEventListener('focus', recheck);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) recheck();
  });
  setInterval(recheck, 60000);
  form.addEventListener('focusin', refreshDates);
  window.addEventListener('pageshow', event => { if (event.persisted) resetAll(false); });

  $('#privacy-link').onclick = () => { $('#privacy').open = true; };
  resetAll(false);
  $('#guide').hidden = $('#scheduler').hidden = $('#copy-email').hidden = false;
  $('#fallback').hidden = $('#offline').hidden = true;

  const toggle = $('#menu');
  const mast = $('.mast');
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    mast.classList.toggle('expanded', open);
  }
  toggle.hidden = false;
  toggle.onclick = () => setMenu(!mast.classList.contains('expanded'));
  document.addEventListener('click', event => {
    if (!toggle.contains(event.target)) setMenu(false);
  });
  mast.addEventListener('focusout', event => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) setMenu(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mast.classList.contains('expanded')) {
      setMenu(false);
      toggle.focus();
    }
  });
  const menu = Array.from(document.querySelectorAll('.mast a[href^="#"]'));
  function markSection() {
    const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    const current = atEnd ? menu.find(link => link.hash === '#contact') : menu.filter(a => $(a.hash).getBoundingClientRect().top <= 125)
      .sort((a, b) => $(b.hash).getBoundingClientRect().top - $(a.hash).getBoundingClientRect().top)[0];
    for (const link of menu) {
      if (link === current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  document.addEventListener('scroll', markSection, { passive: true });
  markSection();
})();
