// shared behaviour for all three card designs
// copy buttons, share, bottom sheets, lead form, toast
{
  // which card this is: the main one or the /health conference version
  const isHealth = location.pathname.startsWith('/health');
  // use whatever address the card was opened on, so sharing works before and after the custom domain is set up
  const CARD_URL = location.origin + (isHealth ? '/health' : '/');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // toast
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let toastTimer;
  const say = (msg) => {
    toast.textContent = msg;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 2200);
  };

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (e) {
      // old fallback for browsers that block the clipboard api
      const t = document.createElement('textarea');
      t.value = text;
      t.style.position = 'fixed';
      t.style.opacity = '0';
      document.body.append(t);
      t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) {}
      t.remove();
      return ok;
    }
  };

  $$('[data-copy]').forEach((b) =>
    b.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const ok = await copy(b.dataset.copy);
      say(ok ? 'Copied ' + (b.dataset.label || '') : 'Press and hold to copy');
      if (ok) {
        b.classList.add('done');
        setTimeout(() => b.classList.remove('done'), 1400);
      }
    })
  );

  // share the card link
  $$('[data-share]').forEach((b) =>
    b.addEventListener('click', async () => {
      const data = { title: 'Waqar Ahmed, JBW Tech', text: isHealth ? 'Waqar Ahmed, AI automation for clinics' : 'Waqar Ahmed, AI Automation Consultant at JBW Tech', url: CARD_URL };
      if (navigator.share) {
        try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
      }
      const ok = await copy(CARD_URL);
      say(ok ? 'Card link copied' : CARD_URL);
    })
  );

  // save contact: let the link do the download, just add a little feedback
  $$('[data-save]').forEach((a) =>
    a.addEventListener('click', () => {
      if (navigator.vibrate) navigator.vibrate(18);
      document.dispatchEvent(new CustomEvent('card:saved', { detail: a }));
      setTimeout(() => say('Contact card downloading'), 250);
    })
  );

  // bottom sheets using <dialog>
  const openSheet = (id) => {
    const d = document.getElementById(id);
    if (!d) return;
    d.showModal();
    requestAnimationFrame(() => d.classList.add('open'));
  };
  const closeSheet = (d) => {
    d.classList.remove('open');
    setTimeout(() => d.close(), 260);
  };
  $$('[data-sheet]').forEach((b) => b.addEventListener('click', () => openSheet(b.dataset.sheet)));
  $$('dialog.sheet').forEach((d) => {
    d.addEventListener('click', (e) => { if (e.target === d) closeSheet(d); });
    d.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(d); });
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => closeSheet(d)));
  });

  // lead form
  const form = $('#lead');
  if (form) {
    const status = $('.form-status', form);
    const sheet = form.closest('dialog');

    // big obvious thank you in place of the form, the small status line was easy to miss
    const done = document.createElement('div');
    done.className = 'done-panel';
    done.hidden = true;
    done.setAttribute('role', 'status');
    done.innerHTML = '<span class="done-check"><svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg></span><h3></h3><p>Your info is on its way to me. I\'ll reach out within a day.</p><button class="save" type="button">Done</button>';
    form.after(done);
    const showDone = (first) => {
      $('h3', done).textContent = first ? 'Thanks, ' + first + '!' : 'Thanks!';
      form.hidden = true;
      done.hidden = false;
    };
    $('button', done).addEventListener('click', () => closeSheet(sheet));
    // put the form back for the next time the sheet opens
    sheet.addEventListener('close', () => { form.hidden = false; done.hidden = true; });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      for (const k of ['name', 'phone', 'email']) f.set(k, (f.get(k) || '').trim());
      if (!f.get('name')) { status.textContent = 'Add your name first.'; return; }
      if (!f.get('phone') && !f.get('email')) { status.textContent = 'Add a phone number or an email so I can reach you.'; return; }
      // netlify forms needs the form name in the body, it injects a hidden field at deploy but add it in case
      if (!f.get('form-name')) f.set('form-name', form.getAttribute('name'));
      const btn = $('button[type=submit]', form);
      btn.disabled = true;
      status.textContent = 'Sending...';
      try {
        // netlify forms only accepts url encoded bodies, not json
        const body = new URLSearchParams(f).toString();
        const post = (url) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
          .then((r) => { if (!r.ok) throw new Error(url + ' ' + r.status); });
        // send to netlify forms (email alert) and to our own backup at the same time,
        // so a spam flag on netlify's side can't lose the lead. one getting through is enough
        const results = await Promise.allSettled([post('/'), post('/api/lead')]);
        if (!results.some((r) => r.status === 'fulfilled')) throw new Error('both failed');
        const first = (f.get('name') || '').split(' ')[0];
        form.reset();
        status.textContent = '';
        showDone(first);
        if (navigator.vibrate) navigator.vibrate(18);
        document.dispatchEvent(new CustomEvent('card:lead'));
      } catch (err) {
        status.textContent = "Couldn't send right now. Text me at (773) 786-1127 instead.";
      } finally {
        btn.disabled = false;
      }
    });
  }

  // tap counter: the nfc tag opens ?t=nfc and the qr code opens ?t=qr
  // ping once per visit, then tidy the url so a shared link stays clean
  const params = new URLSearchParams(location.search);
  const src = ['nfc', 'qr'].includes(params.get('t')) ? params.get('t') : 'direct';
  if (location.protocol === 'https:') {
    fetch('/api/hit?src=' + src + '&page=' + (isHealth ? 'health' : 'main'), { method: 'POST', keepalive: true }).catch(() => {});
  }
  if (params.has('t')) history.replaceState(null, '', location.pathname);

  // entrance: add class after first paint so css transitions run
  requestAnimationFrame(() => requestAnimationFrame(() => document.documentElement.classList.add('ready')));
}
