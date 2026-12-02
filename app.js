document.querySelectorAll('#year').forEach(el => el.textContent = new Date().getFullYear());


// Responsive Pagecrown navigation
document.addEventListener('DOMContentLoaded', () => {
  const menu = document.querySelector('.mobile-menu');
  if (!menu) return;
  const toggle = menu.querySelector('.menu-toggle');
  const nav = menu.querySelector('.main-nav');
  if (!toggle || !nav) return;

  const mobileQuery = window.matchMedia('(max-width: 800px)');
  const setExpanded = (expanded) => {
    menu.classList.toggle('open', expanded);
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Close navigation' : 'Open navigation');
  };

  // Desktop always displays the full navigation. Mobile starts collapsed.
  setExpanded(false);
  mobileQuery.addEventListener?.('change', () => setExpanded(false));

  toggle.addEventListener('click', () => {
    if (mobileQuery.matches) setExpanded(!menu.classList.contains('open'));
  });

  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      if (mobileQuery.matches) setExpanded(false);
    });
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && mobileQuery.matches) {
      setExpanded(false);
      toggle.focus();
    }
  });
});

// ---- Forms: contact, newsletter and "Enter your book" go to the Pagecrown inbox ----
(function () {
  const started = Date.now();
  const messages = {
    bad_email: 'Please enter a valid email address.',
    missing_fields: 'Please fill in every required field.',
    bad_url: 'Please check the web links you entered. They must start with https://',
    too_fast: 'That was quick. Please check your details and try again.',
    too_many: 'Too many messages from this network today. Please try again tomorrow.',
    not_configured: 'Our form service is being finished. Please try again shortly.'
  };
  function hp(form) {
    const i = document.createElement('input');
    i.type = 'text'; i.name = 'pc_leave_blank'; i.tabIndex = -1; i.autocomplete = 'off'; i.setAttribute('aria-hidden', 'true');
    i.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
    form.appendChild(i); return i;
  }
  async function send(form, type, payload, button, out, okText) {
    const label = button.textContent; button.disabled = true; button.textContent = 'Sending\u2026';
    out.textContent = ''; out.classList.remove('visible');
    try {
      const res = await fetch('/api/forms', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.assign({ form: type, elapsed: Date.now() - started, company: payload.__hp }, payload)) });
      const j = await res.json().catch(() => ({}));
      if (res.ok && j.ok) { out.textContent = okText; out.classList.add('visible'); form.reset(); }
      else { out.textContent = (messages[j.error] || 'We could not send that just now. Please try again in a moment.') + (j.error === 'send_failed' ? ' (Error code ' + (j.detail || res.status) + ')' : (!messages[j.error] ? ' (Error code ' + res.status + ')' : '')); out.classList.add('visible'); }
    } catch (e) { out.textContent = 'We could not reach the server. Please check your connection and try again.'; out.classList.add('visible'); }
    button.disabled = false; button.textContent = label;
  }
  document.addEventListener('DOMContentLoaded', () => {
    const sub = document.querySelector('#submission-form');
    if (sub) {
      const h = hp(sub), out = document.querySelector('#submission-result');
      sub.addEventListener('submit', e => {
        e.preventDefault(); if (!sub.reportValidity()) return;
        const data = Object.fromEntries(new FormData(sub).entries()); delete data.confirm; data.__hp = h.value;
        send(sub, 'submission', data, sub.querySelector('button[type=submit]'), out, 'Thank you. Your book has been sent to the Pagecrown team. We will review it and contact you by email.');
      });
    }
    const cf = document.getElementById('contact-form');
    if (cf) {
      const h = hp(cf), out = document.getElementById('contact-result');
      cf.addEventListener('submit', e => {
        e.preventDefault(); if (!cf.reportValidity()) return;
        const d = Object.fromEntries(new FormData(cf).entries()); d.__hp = h.value;
        send(cf, 'contact', d, cf.querySelector('button[type=submit]'), out, 'Thank you. Your message has been sent. We reply within three working days.');
      });
    }
    const jf = document.getElementById('join-form');
    if (jf) {
      const h = hp(jf), out = document.getElementById('join-result');
      jf.addEventListener('submit', e => {
        e.preventDefault();
        send(jf, 'newsletter', { email: document.getElementById('join-email').value, __hp: h.value }, jf.querySelector('button[type=submit]'), out, 'Welcome to the club. Thank you for joining.');
      });
    }
  });
})();
