(function () {
  const C = window.BALLOT_CONFIG;
  if (!C || typeof PAGECROWN_BOOKS === 'undefined') return;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lockKey = 'pagecrown_voted_' + C.id;
  const cookieName = 'pc_voted_' + C.id + '_c';
  const started = Date.now();
  const draftKey = 'pagecrown_draft_' + C.id;
  let skew = 0;          // difference between the server clock and this device's clock
  let offline = false;   // true when the server says votes cannot be saved
  const now = () => Date.now() + skew;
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
    const t = now();
    if (t < Date.parse(C.opens)) return preview ? 'open' : 'soon';
    if (t > Date.parse(C.closes)) return preview ? 'open' : 'closed';
    return 'open';
  }

  let mine = savedVote();
  let ph = phase();
  const readonly = ph !== 'open' || mine !== null;

  // ----- status banner with live countdown -----
  const localTime = d => new Date(d).toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
  function status() {
    let tone = 'open', title = 'Voting closes in', note = 'Choose your books, add your email, tick the box and press Submit.';
    if (ph === 'soon') { tone = 'soon'; title = 'Voting opens in'; note = 'Opens ' + localTime(C.opens) + ' (your time).'; }
    else if (ph === 'closed') { tone = 'closed'; title = 'Voting has closed'; note = 'Thank you for taking part. The results will be announced soon.'; }
    else if (mine !== null) { tone = 'done'; note = 'Your vote is recorded. Watch the live counts until voting ends.'; }
    if (offline && ph === 'open' && mine === null) { tone = 'closed'; note = 'Votes cannot be saved right now. Please come back shortly.'; }
    const clock = ph === 'closed' ? '' : '<div class="bclock" role="timer" aria-label="Time remaining">' +
      ['Days', 'Hours', 'Minutes', 'Seconds'].map(u => '<span><b id="bT' + u + '">--</b><small>' + u + '</small></span>').join('') + '</div>' +
      (ph === 'open' ? '<p class="bdeadline">Ends ' + esc(localTime(C.closes)) + ' (your time)</p>' : '');
    $('#bStatus').innerHTML = '<div class="section-wrap bcount ' + tone + '"><span class="bstatus-title">' + esc(C.title) + '</span><h2>' + esc(title) + '</h2>' + clock + '<p class="bnote">' + esc(note) + '</p></div>';
    tick();
  }
  function tick() {
    const p = phase();
    if (p !== ph) {            // the deadline passed while the page was open
      ph = p;
      if (p === 'closed') { $('#bDetails').hidden = true; $('#bProg').hidden = true; lockChoices(mine || choices); status(); }
      else location.reload();
      return;
    }
    if (!$('#bTSeconds')) return;
    const s = Math.max(0, Math.floor((Date.parse(ph === 'soon' ? C.opens : C.closes) - now()) / 1000));
    const parts = { Days: Math.floor(s / 86400), Hours: Math.floor(s % 86400 / 3600), Minutes: Math.floor(s % 3600 / 60), Seconds: s % 60 };
    for (const u in parts) $('#bT' + u).textContent = String(parts[u]).padStart(2, '0');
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
    const need = [];
    if (!n) need.push('choose at least one book');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) need.push('enter your email');
    if (!$('#bConsent').checked) need.push('tick the agreement box');
    $('#bSubmit').disabled = need.length > 0 || offline;
    $('#bHint').textContent = offline ? 'Votes cannot be saved right now.' : need.length ? 'To submit: ' + need.join(', ') + '.' : 'Ready. Press Submit my ballot to save your vote.';
    $('#bFinish').hidden = !n;
  }
  // Unsent choices survive a reload.
  function saveDraft() {
    try { localStorage.setItem(draftKey, JSON.stringify({ choices, email: $('#bEmail').value, consent: $('#bConsent').checked, news: $('#bNews').checked })); } catch (e) {}
  }
  function restoreDraft() {
    let d;
    try { d = JSON.parse(localStorage.getItem(draftKey)); } catch (e) {}
    if (!d) return;
    document.querySelectorAll('.bcard input').forEach(input => {
      const cat = input.closest('.bcat');
      if (d.choices && d.choices[cat.dataset.genre] === input.value) { input.checked = true; choices[cat.dataset.genre] = input.value; cat.classList.add('chosen'); }
    });
    $('#bEmail').value = d.email || ''; $('#bConsent').checked = !!d.consent; $('#bNews').checked = !!d.news;
    if (Object.keys(choices).length) message('Your choices are kept, but not submitted yet.');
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
  let refresh = 15, timer;
  function showCounts(t) {
    if (!t || !t.counts) return;
    // With the slower store a new total can briefly lag, so don't step backwards there.
    if (t.store === 'database') shown = { voters: t.voters || 0, counts: Object.assign({}, t.counts) };
    else {
      shown.voters = Math.max(shown.voters, t.voters || 0);
      Object.entries(t.counts).forEach(([slug, n]) => { shown.counts[slug] = Math.max(shown.counts[slug] || 0, n); });
    }
    const em = C.emailVotes || {}, emCounts = em.counts || {};
    const emTotal = Object.values(emCounts).reduce((s, n) => s + n, 0);
    C.categories.forEach(cat => {
      const total = cat.nominees.reduce((sum, slug) => sum + (shown.counts[slug] || 0) + (emCounts[slug] || 0), 0);
      cat.nominees.forEach(slug => {
        const el = document.querySelector('[data-votes="' + slug + '"]');
        if (!el) return;
        const n = (shown.counts[slug] || 0) + (emCounts[slug] || 0), pct = total ? Math.round(n / total * 100) : 0;
        el.hidden = false;
        el.querySelector('b').textContent = n + (n === 1 ? ' vote' : ' votes') + (total ? ' \u00b7 ' + pct + '%' : '');
        el.querySelector('em').style.width = pct + '%';
      });
    });
    const people = shown.voters + (em.voters || 0);
    $('#bTotal').textContent = people + (people === 1 ? ' reader has voted' : ' readers have voted');
    if (emTotal > 0 && !document.getElementById('bEmailNote')) $('#bTotal').insertAdjacentHTML('afterend', '<small id="bEmailNote" class="bvotes-note">' + esc(em.note || 'Totals include votes readers sent us by email.') + '</small>');
  }
  function setOffline(value) {
    if (offline === value) return;
    offline = value;
    status();
    if (!readonly && ph === 'open' && mine === null) progress();
  }
  async function loadCounts() {
    let res;
    try { res = await fetch(C.endpoint, { cache: 'no-store' }); } catch (err) { return; }
    const server = Date.parse(res.headers.get('date'));
    if (server && Math.abs(server - Date.now()) > 5000) skew = server - Date.now();
    const out = await res.json().catch(() => null);
    // No readable answer on a missing page, or no vote store: nothing can be saved.
    if ((!out && res.status < 500) || (out && out.configured === false)) {
      setOffline(true);
      $('#bTotal').textContent = out ? 'Voting is not connected yet (vote store missing).' : 'Voting is not connected yet (vote service missing).';
      return;
    }
    if (out && out.configured) setOffline(false);
    if (out && out.refresh) refresh = out.refresh;
    if (out && out.ballot === C.id) showCounts(out);
  }

  // ----- init -----
  status(); categories();
  if (mine !== null) { showDone(mine, 'Thank you for voting', 'Your ballot is in. Come back when the results are announced.'); }
  // Keep totals current while the page is open, and straight away when someone returns to it.
  async function poll() {
    clearTimeout(timer);
    if (!document.hidden) await loadCounts();
    timer = setTimeout(poll, refresh * 1000);
  }
  poll();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
  setInterval(tick, 1000);
  if (readonly) { $('#bDetails').hidden = true; $('#bProg').hidden = true; lockChoices(mine); }
  else {
    $('#bFinish').addEventListener('click', () => { $('#bDetails').scrollIntoView({ behavior: 'smooth' }); });
    restoreDraft();
    $('#bCats').addEventListener('change', e => {
      if (!e.target.matches('input[type=radio]')) return;
      const cat = e.target.closest('.bcat');
      choices[cat.dataset.genre] = e.target.value;
      cat.classList.add('chosen'); message(''); progress(); saveDraft();
    });
    $('#bEmail').addEventListener('input', () => { progress(); saveDraft(); });
    $('#bConsent').addEventListener('change', () => { progress(); saveDraft(); });
    $('#bNews').addEventListener('change', saveDraft);
    progress();
    $('#ballotForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('#bSubmit'); btn.disabled = true; btn.textContent = 'Submitting\u2026'; message('');
      try {
        const res = await fetch(C.endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ballot: C.id, email: $('#bEmail').value.trim(), choices, newsletter: $('#bNews').checked, company: $('#bCompany').value, elapsed: Date.now() - started }) });
        const out = await res.json().catch(() => ({}));
        if (res.ok && out.ok) { mine = Object.assign({}, choices); remember(choices); try { localStorage.removeItem(draftKey); } catch (err) {} showDone(choices, 'Your vote is in', 'Thank you for helping choose this month\u2019s five category winners. The live counts are below.'); showCounts(out.tally); loadCounts(); window.scrollTo({ top: 0, behavior: 'smooth' }); status(); return; }
        if (res.status === 409) { mine = {}; remember({}); status(); showDone({}, 'You have already voted', 'This browser, device or email address has already voted in this ballot. Each person can vote once.'); return; }
        const errors = { bad_email: 'Please enter a valid, permanent email address.', no_choices: 'Choose at least one book first.', too_fast: 'That was quick. Please take a moment to look at the books and try again.', not_open: 'Voting has not opened yet.', closed: 'Voting has closed.', too_many: 'This internet connection has reached the voting limit for this ballot.', save_failed: 'Your vote could not be saved just now. Please try again later.', not_configured: 'Voting is not connected yet. Please try again soon.' };
        const reason = out.detail ? ' Reason (' + out.store + '): ' + out.detail : '';
        message('Not saved. ' + (errors[out.error] || 'We could not record your vote (error ' + res.status + '). Please try again.') + reason, true);
      } catch (err) { message('Not saved. We could not reach the voting service. Please check your connection and try again.', true); }
      btn.textContent = 'Submit my ballot'; progress();
    });
  }
})();
