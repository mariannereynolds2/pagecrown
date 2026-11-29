const PAGECROWN_BOOKS = [{"slug": "blood-auction", "title": "Blood Auction", "author": "Jade Christy", "img": "blood-auction.jpeg", "desc": "A paranormal vampire romance by Jade Christy, book one of the Hotel Crave Vampire Series.", "detail": "Blood Auction is a paranormal vampire romance and the first book in the Hotel Crave Vampire Series by Jade Christy."}, {"slug": "tale-of-two-ends", "title": "Tale of Two Ends", "author": "Edward M. Krauss", "img": "tale-of-two-ends.jpeg", "desc": "A novel by Edward M. Krauss.", "detail": "A novel by Edward M. Krauss. Look for it at a bookseller for the full description and available editions."}, {"slug": "kenya-safari", "title": "Kenya Safari", "author": "Jim Walker", "img": "kenya-safari.jpeg", "desc": "A guide for the first-time visitor, by Jim Walker.", "detail": "Kenya Safari is a guide for the first-time visitor by Jim Walker, covering where to go, what to see and safety tips."}, {"slug": "eagle-scout-picture", "title": "The Eagle Scout Picture", "author": "Gary Kidney", "img": "eagle-scout-picture.jpeg", "desc": "A historical thriller by Gary Kidney.", "detail": "The Eagle Scout Picture is a historical thriller by Gary Kidney."}, {"slug": "control-raj-agrawal", "title": "Control!", "author": "Raj Agrawal", "img": "control-raj-agrawal.jpeg", "desc": "A global suspense thriller, the third book in the Not for Sale trilogy.", "detail": "Control! is a global suspense thriller by Raj Agrawal, the third book in the Not for Sale trilogy."}, {"slug": "the-fire-agent", "title": "The Fire Agent", "author": "David Baerwald", "desc": "A novel by David Baerwald, described as a spy novel, a war story and a love story.", "detail": "The supplied cover describes The Fire Agent as a spy novel, a war story and a love story, and includes praise from Graham Yost.", "pick": true}, {"slug": "rose-in-chains", "title": "Rose in Chains", "author": "Julie Soto", "desc": "A fantasy novel by Julie Soto.", "detail": "A fantasy novel by Julie Soto. The cover presents a dark, ornate world of roses, chains and two central figures.", "pick": true}, {"slug": "eva-luna", "title": "Eva Luna", "author": "Isabel Allende", "desc": "A novel by Isabel Allende.", "detail": "A novel by Isabel Allende. Explore the publisher’s description and available editions.", "pick": true}, {"slug": "pushing-ice", "title": "Pushing Ice", "author": "Alastair Reynolds", "desc": "A science-fiction novel by Alastair Reynolds.", "detail": "A science-fiction novel by Alastair Reynolds. The supplied cover features a vast asteroid in deep space.", "pick": true}, {"slug": "its-a-long-story", "title": "It’s a Long Story: My Life", "author": "Willie Nelson with David Ritz", "desc": "A memoir by Willie Nelson, written with David Ritz.", "detail": "Willie Nelson’s memoir, written with David Ritz. The supplied cover presents it as a national bestseller.", "pick": true}];
function bookCard(book) {
  return `<article class="book-tile">
    <a class="book-cover-link${book.pick ? ' badged' : ''}" href="book.html?book=${encodeURIComponent(book.slug)}" aria-label="View ${book.title} by ${book.author}">
      <img src="assets/${book.img || book.slug + '.jpg'}" alt="Cover of ${book.title}" loading="lazy">
    </a>
    <div class="book-tile-copy"><h3><a href="book.html?book=${encodeURIComponent(book.slug)}">${book.title}</a></h3>
    <p>by ${book.author}</p><a class="book-detail-link" href="book.html?book=${encodeURIComponent(book.slug)}">View book details</a></div>
  </article>`;
}
const grid = document.getElementById('booksGrid');
if (grid) {
  const search = document.getElementById('bookSearch');
  const count = document.getElementById('bookCount');
  const empty = document.getElementById('noBooks');
  function renderBooks() {
    const term = (search.value || '').toLowerCase().trim();
    const filtered = PAGECROWN_BOOKS.filter(b => `${b.title} ${b.author}`.toLowerCase().includes(term));
    grid.innerHTML = filtered.map(bookCard).join('');
    count.textContent = `${filtered.length} titles`;
    empty.hidden = filtered.length !== 0;
  }
  search.addEventListener('input', renderBooks);
  renderBooks();
}
const detail = document.getElementById('bookDetail');
if (detail) {
  const slug = new URLSearchParams(window.location.search).get('book');
  const book = PAGECROWN_BOOKS.find(b => b.slug === slug) || PAGECROWN_BOOKS[0];
  document.title = `${book.title} | Pagecrown`;
  document.getElementById('detailCover').src = `assets/${book.img || book.slug + '.jpg'}`;
  document.getElementById('detailCover').alt = `Cover of ${book.title}`;
  if (book.pick) document.getElementById('detailCover').parentElement.classList.add('badged');
  document.getElementById('detailTitle').textContent = book.title;
  document.getElementById('detailAuthor').textContent = `by ${book.author}`;
  document.getElementById('detailDescription').textContent = book.detail;
  const q = encodeURIComponent(`${book.title} ${book.author}`);
  document.getElementById('formatLinks').innerHTML = `
    <a class="format-link" target="_blank" rel="noopener" href="https://www.amazon.com/s?k=${q}">Find on Amazon</a>
    <a class="format-link" target="_blank" rel="noopener" href="https://books.google.com/books?q=${q}">Google Books</a>
    <a class="format-link" target="_blank" rel="noopener" href="https://www.goodreads.com/search?q=${q}">Goodreads</a>`;
}
