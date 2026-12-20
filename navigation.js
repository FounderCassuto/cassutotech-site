'use strict';
(() => {
  const $ = selector => document.querySelector(selector);
  let noticeTimer;
  function tell(text) {
    const notice = $('#notice');
    notice.textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.textContent = ''; }, 4500);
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

  const search = $('#filter');
  if (search) {
    search.oninput = () => {
      const words = search.value.toLowerCase().replace(/[- ]/g,'');
      const items = [...document.querySelectorAll('.directory a')];
      let count = 0;
      for (const item of items) {
        item.hidden = !(item.textContent + item.dataset.keywords).toLowerCase().replace(/[- ]/g,'').includes(words);
        if (!item.hidden) count++;
      }
      $('#matches').textContent = count ? count + (count===1 ? ' guide' : ' guides') : 'No guides match. Try a device name or clear the search.';
    };
    $('#search').hidden = false;
  }
})();
