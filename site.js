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
  const service = new URLSearchParams(location.search).get('service');
  const area = $('.area-form');
  const dialog = $('#decision');
  let pending = null;
  function ask(title, description, action, proceed) {
    if (dialog.open) return;
    $('#decision-title').textContent = title;
    $('#decision-description').textContent = description;
    $('#proceed').textContent = action;
    pending = proceed;
    dialog.showModal();
    $('#keep').focus();
  }
  dialog.oncancel = () => { pending = null; };
  $('#keep').onclick = () => {
    pending = null;
    dialog.close();
  };
  $('#proceed').onclick = () => {
    const proceed = pending;
    pending = null;
    dialog.close();
    if (proceed) proceed();
  };
  function removePresetUrl() {
    const url = new URL(location.href);
    if (!url.searchParams.has('service')) return;
    url.searchParams.delete('service');
    try {
      history.replaceState(history.state, '', url);
    } catch {
      // Some embedded browsers disallow history edits. Don't block the form.
    }
  }

  const devices = new Map([
    ['computer','Windows PC or laptop'], ['wifi','Wi-Fi network'], ['printer','Printer'],
    ['gaming','Gaming PC or console'], ['smart-home','Smart-home device'], ['business','Business IT']
  ]);
  const from = $('#from-service');
  let preset = devices.get(service);
  let mode = service === 'remote' ? 'Remote' : service === 'local' ? 'Local visit' : '';
  let town = '';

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


  function showStep(next, move = true) {
    step = next;
    const answers = $('#answers');
    const heading = $('#question');
    answers.textContent = '';
    $('#progress').textContent = step === 5 ? 'Draft ready' : 'Question ' + step + ' of 4';
    $('#back').hidden = step === 1;
    $('#guide-clear').hidden = step === 1;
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
    const paper = method === 'paper';
    $('#paper-note').hidden = !paper;
    $('#reach-field').hidden = paper;
    recipient.disabled = !method || paper;
    recipient.type = !method ? 'text' : email ? 'email' : 'tel';
    recipient.value = '';
    recipient.autocomplete = 'off';
    recipient.maxLength = email ? 254 : 24;
    recipient.placeholder = !method ? 'Choose delivery first' : email ? 'name@example.com' : '(618) 555-0123';
    $('#reach-label').textContent = !method ? 'Contact for the agreement' :
      email ? 'Agreement email' : 'Agreement phone number';
  }

  function syncRemote(reset = true) {
    const remote = field('mode').value === 'Remote';
    const state = field('locationState');
    state.disabled = !remote;
    $('#remote-check').hidden = !remote;
    if (!remote || reset) state.value = '';
    state.setCustomValidity('');
    field('town').setCustomValidity('');
    $('#location-error').textContent = '';
    if (remote && state.value) {
      $('#location-error').textContent = Requests.locationError(field('town').value, state.value);
    }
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
    $('#pending-clear').hidden = true;
    syncRemote();
    setDelivery();
    clearDraft(review);
  }

  function clearContext() {
    preset = mode = town = '';
    from.hidden = true;
    from.textContent = '';
    area.reset();
    removePresetUrl();
  }

  function choosePath(path) {
    if (!activePath) return changePath(path);
    if (activePath === path) return;
    choices.forEach(input => { input.checked = input.value === activePath; });
    choices.find(input => input.checked).focus({preventScroll:true});
    ask('Switch request type?', 'This clears your current request, visit preferences and guide answers. Cancel to keep them.', 'Switch type', () => {
      resetAll(false);
      changePath(path);
      focus(field('client'));
    });
  }

  function changePath(path) {
    const transfer = imported;
    clearBooking();
    activePath = path;
    choices.forEach(input => { input.checked = input.value === path; });
    const company = path === 'company';
    for (const label of form.querySelectorAll('[data-company]')) {
      label.hidden = !company;
      label.querySelector('input, select').disabled = !company;
    }
    $('#name-label').textContent = company ? 'Your full name' : 'First name';
    field('client').autocomplete = company ? 'name' : 'given-name';
    if (preset && (company || preset !== 'Business IT')) field('device').value = preset;
    const businessOption = field('device').querySelector('option[value="Business IT"]');
    businessOption.disabled = businessOption.hidden = !company;
    if (mode) field('mode').value = mode;
    if (town) field('town').value = town;
    if (transfer) {
      for (const [name, value] of Object.entries(transfer)) field(name).value = value;
    }
    from.hidden = true;
    syncRemote();
    refreshDates();
    form.hidden = false;
  }

  $('#transfer').onclick = () => {
    if (activePath || imported || preset || mode || town) {
      ask('Use guide answers?', 'This replaces the current service request, including any contact details, location and dates.', 'Replace request', transferAnswers);
    } else transferAnswers();
  };

  function transferAnswers() {
    const d = collect(details);
    clearBooking();
    clearContext();
    const device = route.id !== 'network' ? route.label :
      problem === route.problems[0] ? 'Printer' :
      problem === route.problems[1] ? 'Wi-Fi network' : 'Printer or Wi-Fi (unsure)';
    imported = { client: d.first, town: d.town, device,
      issue: [problem, condition, d.notes].filter(Boolean).join('. ') };
    $('#imported').hidden = false;
    $('#pending-clear').hidden = false;
    focus($('#booking-title'));
  };

  function resetAll(move) {
    clearContext();
    clearBooking();
    details.reset();
    for (const input of details.elements) input.setCustomValidity('');
    route = problem = condition = null;
    showStep(1, move);
  }

  for (const button of document.querySelectorAll('.reset')) {
    button.onclick = () => ask('Clear everything?', 'This removes your guide answers, location and service request from this page. Copies in other apps won’t change.', 'Clear all', () => {
      resetAll(false);
      focus(button.closest('#guide') ? $('#help-title') : button.closest('#area') ? $('#area-town') : $('#booking-title'));
      tell('Guide, location and request cleared.');
    });
  }

  function hasDraft() {
    return step > 1 || imported || (activePath && Array.from(form.elements).some(el=>el.name && el.value)) || town || $('#area-town').value ||
      $('#visit-type').selectedIndex > 0 || Array.from(details.elements).some(el=>el.name && el.value);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target === '_blank' || !hasDraft()) return;
    if (!/^https?:$/.test(link.protocol) || link.getAttribute('href').startsWith('#')) return;
    event.preventDefault();
    ask('Leave this page?', 'Your answers and unsent request won’t be saved. Cancel to keep working here.', 'Leave page', () => {
      resetAll(false);
      location.assign(link.href);
    });
  });
  for (const choice of choices) choice.onchange = () => choosePath(choice.value);
  field('delivery').onchange = setDelivery;
  field('mode').onchange = () => syncRemote();
  field('locationState').onchange = () => syncRemote(false);
  field('town').addEventListener('input', () => syncRemote());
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
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      pending = null;
      if (dialog.open) dialog.close();
      resetAll(false);
    }
  });

  $('#privacy-link').onclick = () => { $('#privacy').open = true; };
  removePresetUrl();
  clearBooking();
  details.reset();
  showStep(1, false);
  $('#guide').hidden = $('#scheduler').hidden = $('#copy-email').hidden = false;
  $('#fallback').hidden = $('#offline').hidden = true;
  for (const label of [...devices.values(), 'Printer or Wi-Fi (unsure)', 'Other or not sure']) {
    field('device').add(new Option(label, label));
  }
  if (service === 'business') changePath('company');
  if (!activePath && (preset || mode)) {
    $('#pending-clear').hidden = false;
    from.hidden = false;
    from.textContent = 'Selected: ' + (preset || mode) + '. You can change this below.';
  }
  $('.area-form').hidden = false;
  $('.area-form').onsubmit = event => {
    event.preventDefault();
    const value = $('#area-town').value.trim();
    if (!value) return $('#area-town').focus();
    const requested = $('#visit-type').value;
    const update = () => applyArea(value, requested);
    if ((activePath && (!review.hidden || field('town').value || field('mode').value)) || imported || mode || town) {
      ask('Update visit details?', 'This replaces the location and visit type in your request. You’ll be able to review the changes.', 'Update', update);
    } else update();
  };

  function applyArea(value, requested) {
    town = value;
    mode = requested;
    if (imported) Object.assign(imported, {town,mode});
    if (activePath) {
      if (!review.hidden) edit();
      field('town').value = town;
      field('mode').value = mode;
      syncRemote();
    } else $('#pending-clear').hidden = false;
    from.hidden = false;
    from.textContent = 'Location and visit type added. Preston will confirm availability.';
    focus($('#booking-title'));
  };
})();
