(function () {
  const C = window.BALLOT_CONFIG;
  if (!C || typeof PAGECROWN_BOOKS === 'undefined') return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lockKey = 'pagecrown_voted_' + C.id;
  const cookieName = 'pc_voted_' + C.id + '_c';
  const started = Date.now();
  const params = new URLSearchParams(location.search);
  const preview = params.get('preview') === '1';
  const choices = {};
  const bySlug = slug => PAGECROWN_BOOKS.find(b => b.slug === slug);
  const fmt = d => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  function savedVote() {
    try { const v = localStorage.getItem(lockKey); if (v) return JSON.parse(v); } catch (e) {}
    return document.cookie.split('; ').includes(cookieName + '=1') ? {} : null;
  }
  function remember(data) {
    try { localStorage.setItem(lockKey, JSON.stringify(data)); } catch (e) {}
    document.cookie = cookieName + '=1; max-age=5184000; path=/; samesite=lax';
  }
  function phase() {
    const now = Date.now();
    if (now < Date.parse(C.opens)) return preview ? 'open' : 'soon';
    if (now > Date.parse(C.closes)) return preview ? 'open' : 'closed';
    return 'open';
  }
  function left() {
    const ms = Date.parse(C.closes) - Date.now();
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5);
    if (ms <= 0) return 'Voting has closed';
    return 'Voting closes in ' + (d ? d + (d === 1 ? ' day ' : ' days ') : '') + h + (h === 1 ? ' hour' : ' hours');
  }

  const mine = savedVote();
  let ph = phase();
  const readonly = ph !== 'open' || mine !== null;

  // ----- status banner -----
  function status() {
    let tone = 'open', title = left(), note = 'Choose your favourites below, then add your email to submit.';
    if (mine !== null) { tone = 'done'; title = 'You have already voted'; note = 'Thank you. Each browser and email can vote once, so this ballot is closed for you.'; }
    else if (ph === 'soon') { tone = 'soon'; title = 'Voting opens on ' + fmt(C.opens); note = 'Browse the nominees now. The ballot unlocks when voting opens.'; }
    else if (ph === 'closed') { tone = 'closed'; title = 'Voting has closed'; note = 'Thank you for taking part. The results will be announced soon.'; }
    $('#bStatus').innerHTML = '<div class="section-wrap bstatus-in ' + tone + '"><span class="status-dot"></span><div><strong>' + esc(title) + '</strong><small>' + esc(note) + '</small></div><span class="bstatus-title">' + esc(C.title) + '</span></div>';
  }

  // ----- categories -----
  function card(book, idx) {
        return '<label class="bcard"><input type="radio" name="g' + idx + '" value="' + esc(book.slug) + '"' + (readonly ? ' disabled' : '') + '>' +
      '<span class="bcard-cover"><img data-slug="' + esc(book.slug) + '" alt="Cover of ' + esc(book.title) + '"></span>' +
      '<span class="bcard-body"><strong>' + esc(book.title) + '</strong><small>by ' + esc(book.author) + '</small><span class="bcard-desc">' + esc(book.desc || '') + '</span>' +
      '<span class="bcard-votes" data-votes="' + esc(book.slug) + '" hidden><b></b><i><em></em></i></span></span>' +
      '<span class="bcard-tick" aria-hidden="true">\u2713</span>' +
      '<a class="bcard-more" href="book.html?book=' + encodeURIComponent(book.slug) + '" target="_blank" rel="noopener">Details</a></label>';
  }
  function categories() {
    let html = '', n = 0;
    C.categories.forEach((cat, i) => {
      const list = cat.nominees.map(bySlug).filter(Boolean);
      n++;
      html += '<fieldset class="bcat" data-genre="' + esc(cat.genre) + '"><legend><span class="bcat-num">0' + n + '</span><span class="bcat-name">' + esc(cat.genre) + '</span><small>' +
        (list.length ? 'Choose one of ' + list.length + (list.length === 1 ? ' nominee' : ' nominees') : 'Nominees announced soon') + '</small></legend>' +
        (list.length ? '<div class="bcat-grid">' + list.map(b => card(b, i)).join('') + '</div>' : '<p class="bcat-empty">The nominees for this category will appear here.</p>') + '</fieldset>';
    });
    $('#bCats').innerHTML = html;
    document.querySelectorAll('.bcard-cover img[data-slug]').forEach(img => { const bk = bySlug(img.dataset.slug); if (bk) pcCover(img, bk); });
  }

  function votable() { return C.categories.filter(c => c.nominees.map(bySlug).filter(Boolean).length); }
  function progress() {
    const total = votable().length, n = Object.keys(choices).length;
    $('#bCount').textContent = n + ' of ' + total + ' categories chosen';
    $('#bFill').style.width = (total ? n / total * 100 : 0) + '%';
    const email = $('#bEmail').value.trim();
    const ok = n > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && $('#bConsent').checked;
    $('#bSubmit').disabled = !ok;
  }
  function message(text, bad) { const m = $('#bMsg'); m.textContent = text; m.className = 'bmsg' + (bad ? ' bad' : ''); }

  function summary(data) {
    const items = Object.entries(data).map(([g, slug]) => { const b = bySlug(slug); return b ? '<li><span>' + esc(g) + '</span><strong>' + esc(b.title) + '</strong></li>' : ''; }).join('');
    return items ? '<ul class="bsummary">' + items + '</ul>' : '';
  }
  function showDone(data, title, text) {
    $('#bDone').hidden = false;
    $('#bDone').innerHTML = '<div class="bdone-in"><div class="bdone-mark">\u2713</div><h2>' + esc(title) + '</h2><p>' + esc(text) + '</p>' + summary(data) +
      '<div class="bdone-actions"><a class="button button-purple" href="books.html">Browse the bookshelf</a><a class="under-link" href="winners.html">Visit the Winners Hall</a></div></div>';
    $('#bDetails').hidden = true; $('#bProg').hidden = true;
    lockChoices(data);
  }
  // The books stay on screen after voting so everyone can follow the counts.
  function lockChoices(data) {
    const picked = Object.values(data || {});
    document.querySelectorAll('.bcard input').forEach(i => { i.checked = picked.includes(i.value); i.disabled = true; });
  }

  // ----- live vote counts -----
  let shown = { voters: 0, counts: {} };
  function showCounts(t) {
    if (!t || !t.counts) return;
    // Totals can lag by a minute, so never show a lower number than before on this visit.
    shown.voters = Math.max(shown.voters, t.voters || 0);
    Object.entries(t.counts).forEach(([slug, n]) => { shown.counts[slug] = Math.max(shown.counts[slug] || 0, n); });
    C.categories.forEach(cat => {
      const total = cat.nominees.reduce((sum, slug) => sum + (shown.counts[slug] || 0), 0);
      cat.nominees.forEach(slug => {
        const el = document.querySelector('[data-votes="' + slug + '"]');
        if (!el) return;
        const n = shown.counts[slug] || 0, pct = total ? Math.round(n / total * 100) : 0;
        el.hidden = false;
        el.querySelector('b').textContent = n + (n === 1 ? ' vote' : ' votes') + (total ? ' \u00b7 ' + pct + '%' : '');
        el.querySelector('em').style.width = pct + '%';
      });
    });
    $('#bTotal').textContent = shown.voters + (shown.voters === 1 ? ' reader has voted' : ' readers have voted');
  }
  async function loadCounts() {
    try {
      const res = await fetch(C.endpoint, { cache: 'no-store' });
      const out = await res.json();
      if (out.configured === false) { $('#bTotal').textContent = 'Vote counts are not connected yet.'; return; }
      if (out.ballot === C.id) showCounts(out);
    } catch (err) {}
  }

  // ----- init -----
  status(); categories();
  if (mine !== null) { showDone(mine, 'Thank you for voting', 'Your ballot is in. Come back when the results are announced.'); }
  loadCounts();
  setInterval(() => { if (!document.hidden) loadCounts(); }, 60000);
  if (readonly) { $('#bDetails').hidden = true; $('#bProg').hidden = true; lockChoices(mine); }
  else {
    setInterval(() => { if (phase() === 'open') status(); }, 60000);
    $('#bCats').addEventListener('change', e => {
      if (!e.target.matches('input[type=radio]')) return;
      const cat = e.target.closest('.bcat');
      choices[cat.dataset.genre] = e.target.value;
      cat.classList.add('chosen'); progress();
    });
    $('#bEmail').addEventListener('input', progress);
    $('#bConsent').addEventListener('change', progress);
    progress();
    $('#ballotForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#bSubmit'); btn.disabled = true; btn.textContent = 'Submitting\u2026'; message('');
      try {
        const res = await fetch(C.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ballot: C.id, email: $('#bEmail').value.trim(), choices, newsletter: $('#bNews').checked, company: $('#bCompany').value, elapsed: Date.now() - started }) });
        const out = await res.json().catch(() => ({}));
        if (res.ok && out.ok) { remember(choices); showDone(choices, 'Your vote is in', 'Thank you for helping choose this month\u2019s reading list. The live counts are below.'); showCounts(out.tally); loadCounts(); window.scrollTo({ top: 0, behavior: 'smooth' }); status(); return; }
        if (res.status === 409) { remember({}); showDone({}, 'You have already voted', 'This browser, device or email address has already voted in this ballot. Each person can vote once.'); return; }
        const errors = { bad_email: 'Please enter a valid, permanent email address.', no_choices: 'Choose at least one book first.', too_fast: 'That was quick. Please take a moment to look at the books and try again.', not_open: 'Voting has not opened yet.', closed: 'Voting has closed.', too_many: 'This internet connection has reached the voting limit for this ballot.', save_failed: 'Your vote could not be saved just now. Please try again later.', not_configured: 'Voting is not connected yet. Please try again soon.' };
        message(errors[out.error] || 'We could not record your vote. Please try again.', true);
      } catch (err) { message('We could not reach the voting service. Please check your connection and try again.', true); }
      btn.textContent = 'Submit my ballot'; progress();
    });
  }
})();
