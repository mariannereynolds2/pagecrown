document.querySelectorAll('#year').forEach(el => el.textContent = new Date().getFullYear());
const form = document.querySelector('#submission-form');
if (form) form.addEventListener('submit', event => { event.preventDefault(); if (!form.reportValidity()) return; const data = Object.fromEntries(new FormData(form).entries()); delete data.confirm; const entries = JSON.parse(localStorage.getItem('pagecrown_demo_submissions') || '[]'); entries.push({...data, submittedAt: new Date().toISOString(), status: 'Demo submission'}); localStorage.setItem('pagecrown_demo_submissions', JSON.stringify(entries)); const result = document.querySelector('#submission-result'); result.textContent = 'Your demo submission has been saved in this browser. It has not been sent to Pagecrown. A secure submission service will be connected before launch.'; result.classList.add('visible'); form.reset(); });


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

// Join the club (preview only, nothing is stored)
document.addEventListener('DOMContentLoaded', () => {
  const jf = document.getElementById('join-form');
  if (!jf) return;
  jf.addEventListener('submit', e => {
    e.preventDefault();
    document.getElementById('join-result').textContent = 'Thank you. This is a preview, so nothing was saved yet.';
    jf.reset();
  });
});

// Contact form (preview only)
document.addEventListener('DOMContentLoaded', () => {
  const cf = document.getElementById('contact-form');
  if (!cf) return;
  cf.addEventListener('submit', e => {
    e.preventDefault();
    const r = document.getElementById('contact-result');
    r.textContent = 'Thank you. This is a preview, so your message was not sent yet.';
    r.classList.add('visible');
    cf.reset();
  });
});
