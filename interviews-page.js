(function () {
  const E = window.PAGECROWN_EPISODES || [];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const q = encodeURIComponent;
  const initials = n => n.split(' ').map(w => w[0]).slice(0, 2).join('');

  // ----- list page -----
  const grid = document.getElementById('intGrid');
  if (grid) {
    grid.innerHTML = E.slice().sort((a, b) => b.n - a.n).map(ep =>
      '<a class="int-card" href="interview.html?ep=' + ep.n + '"><span class="int-banner"><img src="' + esc(ep.banner) + '" alt="Behind the Crown, episode ' + ep.n + ': ' + esc(ep.author) + ' in conversation about ' + esc(ep.shortTitle || ep.title) + '" loading="lazy"></span>' +
      '<span class="int-meta"><small>Episode ' + ep.n + ' \u00b7 ' + esc(ep.month) + ' \u00b7 ' + esc(ep.genre) + '</small><strong>' + esc(ep.author) + '</strong><em>' + esc(ep.shortTitle || ep.title) + '</em><span>' + esc(ep.tagline) + '</span><b class="int-go">Read the notes</b></span></a>').join('');
    return;
  }

  // ----- episode page -----
  const body = document.getElementById('epBody');
  if (!body) return;
  const n = parseInt(new URLSearchParams(location.search).get('ep'), 10);
  const ep = E.find(e => e.n === n);
  if (!ep) {
    document.getElementById('epTitle').innerHTML = 'Episode not found';
    body.innerHTML = '<section class="section-wrap"><p><a class="button button-purple" href="interviews.html">See all episodes</a></p></section>';
    return;
  }
  document.title = ep.author + ' on ' + (ep.shortTitle || ep.title) + ' | Behind the Crown | Pagecrown';
  document.getElementById('epEyebrow').textContent = 'BEHIND THE CROWN \u00b7 EPISODE ' + ep.n;
  document.getElementById('epTitle').innerHTML = esc(ep.author) + '<br><em>in conversation about ' + esc(ep.shortTitle || ep.title) + '</em>';

  const known = (typeof PAGECROWN_BOOKS !== 'undefined') ? PAGECROWN_BOOKS.find(b => b.title.toLowerCase().indexOf((ep.shortTitle || ep.title).toLowerCase().slice(0, 14)) === 0) : null;
  const bookObj = known || { slug: 'ep' + ep.n, title: ep.title, author: ep.author, cover: 'https://books.google.com/books/content?vid=ISBN' + ep.isbn + '&printsec=frontcover&img=1&zoom=3', fallback: 'https://covers.openlibrary.org/b/isbn/' + ep.isbn + '-L.jpg' };
  if (known && !/ISBN\d{13}/.test(known.cover || '')) bookObj.isbnHint = ep.isbn;
  const term = q(ep.title.split(':')[0] + ' ' + ep.author);
  const links = [
    ['Buy on Bookshop.org', 'https://bookshop.org/search?keywords=' + term],
    ['Find on Amazon', 'https://www.amazon.com/s?k=' + q(ep.isbn)],
    ['See it on Goodreads', 'https://www.goodreads.com/search?q=' + q(ep.isbn)],
    ['Preview on Google Books', 'https://www.google.com/books/feeds/volumes?q=isbn:' + q(ep.isbn)]
  ];
  links[3][1] = 'https://books.google.com/books?vid=ISBN' + ep.isbn;
  const others = E.filter(e => e.n !== ep.n).sort((a, b) => b.n - a.n);
  const prev = E.find(e => e.n === ep.n - 1), next = E.find(e => e.n === ep.n + 1);

  body.innerHTML =
    '<section class="ep-banner"><div class="section-wrap"><img src="' + esc(ep.banner) + '" alt="Behind the Crown, episode ' + ep.n + ': ' + esc(ep.author) + '"></div></section>' +
    '<section class="section-wrap ep-main"><div class="ep-side">' +
      '<div class="ep-cover"><img id="epCover" alt="Cover of ' + esc(ep.title) + '"></div>' +
      '<div class="ep-author"><div class="ep-photo">' + (ep.authorPhoto ? '<img src="' + esc(ep.authorPhoto) + '" alt="' + esc(ep.author) + '">' : '<span>' + esc(initials(ep.author)) + '</span>') + '</div><div><strong>' + esc(ep.author) + '</strong><small>' + esc(ep.genre) + '</small></div></div>' +
      '<p class="ep-bio">' + esc(ep.authorBio) + '</p>' +
      '<ul class="ep-facts">' + ep.facts.map(f => '<li>' + esc(f) + '</li>').join('') + '</ul>' +
      '<div class="ep-links">' + links.map(l => '<a class="button button-purple" href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a>').join('') + (known && known.slug ? '<a class="under-link" href="book.html?book=' + encodeURIComponent(known.slug) + '">See it on our bookshelf</a>' : '') + '</div>' +
    '</div><article class="ep-text">' +
      '<p class="eyebrow">' + esc(ep.tagline.toUpperCase()) + '</p><h2>Our take</h2>' + ep.take.map(p => '<p>' + esc(p) + '</p>').join('') +
      '<div class="ep-verdict"><span>OUR VERDICT</span><p>' + esc(ep.verdict) + '</p></div>' +
      '<h3>What readers and critics said</h3><p>' + esc(ep.readers) + '</p>' +
      '<h3>Why it works for book clubs</h3><ul class="check-list-lite">' + ep.clubFit.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
      '<h3>Questions for your club</h3><ol class="ep-questions">' + ep.questions.map(c => '<li>' + esc(c) + '</li>').join('') + '</ol>' +
      '<div class="ep-listen">' + (ep.watchUrl ? '<a class="button button-gold" href="' + esc(ep.watchUrl) + '" target="_blank" rel="noopener">Watch the full conversation</a>' : '<span class="ep-soon"><b>The full conversation</b> is coming to Pagecrown soon.</span>') + '</div>' +
    '</article></section>' +
    '<section class="section-wrap ep-more"><div class="section-heading"><div><p class="eyebrow">MORE CONVERSATIONS</p><h2>Keep <em>listening.</em></h2></div></div><div class="int-grid">' +
      others.map(o => '<a class="int-card" href="interview.html?ep=' + o.n + '"><span class="int-banner"><img src="' + esc(o.banner) + '" alt="Episode ' + o.n + ': ' + esc(o.author) + '" loading="lazy"></span><span class="int-meta"><small>Episode ' + o.n + '</small><strong>' + esc(o.author) + '</strong><em>' + esc(o.shortTitle || o.title) + '</em><b class="int-go">Read the notes</b></span></a>').join('') +
    '</div><p style="margin-top:26px"><a class="under-link" href="interviews.html">All episodes</a></p></section>';

  if (typeof pcCover === 'function') pcCover(document.getElementById('epCover'), bookObj);
  else document.getElementById('epCover').src = bookObj.cover;
})();
