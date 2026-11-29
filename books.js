const PAGECROWN_BOOKS = [{"slug": "blood-auction", "title": "Blood Auction", "author": "Jade Christy", "img": "blood-auction.jpeg", "desc": "A paranormal vampire romance by Jade Christy, book one of the Hotel Crave Vampire Series.", "detail": "Blood Auction is a paranormal vampire romance and the first book in the Hotel Crave Vampire Series by Jade Christy."},{"slug": "tale-of-two-ends", "title": "Tale of Two Ends", "author": "Edward M. Krauss", "img": "tale-of-two-ends.jpeg", "desc": "A novel by Edward M. Krauss.", "detail": "A novel by Edward M. Krauss. Look for it at a bookseller for the full description and available editions."},{"slug": "kenya-safari", "title": "Kenya Safari", "author": "Jim Walker", "img": "kenya-safari.jpeg", "desc": "A guide for the first-time visitor, by Jim Walker.", "detail": "Kenya Safari is a guide for the first-time visitor by Jim Walker, covering where to go, what to see and safety tips."},{"slug": "eagle-scout-picture", "title": "The Eagle Scout Picture", "author": "Gary Kidney", "img": "eagle-scout-picture.jpeg", "desc": "A historical thriller by Gary Kidney.", "detail": "The Eagle Scout Picture is a historical thriller by Gary Kidney."},{"slug": "control-raj-agrawal", "title": "Control!", "author": "Raj Agrawal", "img": "control-raj-agrawal.jpeg", "desc": "A global suspense thriller, the third book in the Not for Sale trilogy.", "detail": "Control! is a global suspense thriller by Raj Agrawal, the third book in the Not for Sale trilogy."}, {"slug": "broken-country", "title": "Broken Country", "author": "Clare Leslie Hall", "desc": "A novel by Clare Leslie Hall. Explore the book, learn about its story, and find available editions.", "detail": "A contemporary novel presented in the Pagecrown collection. Visit a bookseller to explore the full description and available editions."}, {"slug": "isola", "title": "Isola", "author": "Allegra Goodman", "desc": "A novel by bestselling author Allegra Goodman.", "detail": "A novel by Allegra Goodman. Explore the publisher’s description and available formats through a bookseller."}, {"slug": "three-lives-cate-kay", "title": "The Three Lives of Cate Kay", "author": "Kate Fagan", "desc": "A novel by Kate Fagan.", "detail": "A novel by Kate Fagan. Discover the book and explore available editions."}, {"slug": "throwback", "title": "Throwback", "author": "Maurene Goo", "desc": "A novel by Maurene Goo.", "detail": "A novel by Maurene Goo. Explore the book and find an edition that suits you."}, {"slug": "city-of-night-birds", "title": "City of Night Birds", "author": "Juhea Kim", "desc": "A novel by Juhea Kim.", "detail": "A novel by Juhea Kim. Visit a bookseller for the complete synopsis and edition information."}, {"slug": "we-will-be-jaguars", "title": "We Will Be Jaguars", "author": "Nemonte Nenquimo with Mitch Anderson", "desc": "A memoir of the Waorani people and the Amazon rainforest.", "detail": "Born into the Waorani tribe of Ecuador’s Amazon rainforest, Nemonte Nenquimo shares her upbringing, ancestral teachings and journey beyond the forest. The supplied reference describes her early life, plant medicines, oral storytelling and shamanism."}, {"slug": "society-of-lies", "title": "Society of Lies", "author": "Lauren Ling Brown", "desc": "A novel by Lauren Ling Brown.", "detail": "A novel by Lauren Ling Brown. Explore the full book description and available formats through a bookseller."}, {"slug": "looking-for-smoke", "title": "Looking for Smoke", "author": "K.A. Cobell", "desc": "A novel by K.A. Cobell.", "detail": "A novel by K.A. Cobell. Discover the story and available editions."}, {"slug": "the-fire-agent", "title": "The Fire Agent", "author": "David Baerwald", "desc": "A novel by David Baerwald, described as a spy novel, a war story and a love story.", "detail": "The supplied cover describes The Fire Agent as a spy novel, a war story and a love story, and includes praise from Graham Yost."}, {"slug": "rose-in-chains", "title": "Rose in Chains", "author": "Julie Soto", "desc": "A fantasy novel by Julie Soto.", "detail": "A fantasy novel by Julie Soto. The cover presents a dark, ornate world of roses, chains and two central figures."}, {"slug": "eva-luna", "title": "Eva Luna", "author": "Isabel Allende", "desc": "A novel by Isabel Allende.", "detail": "A novel by Isabel Allende. Explore the publisher’s description and available editions."}, {"slug": "pushing-ice", "title": "Pushing Ice", "author": "Alastair Reynolds", "desc": "A science-fiction novel by Alastair Reynolds.", "detail": "A science-fiction novel by Alastair Reynolds. The supplied cover features a vast asteroid in deep space."}, {"slug": "its-a-long-story", "title": "It’s a Long Story: My Life", "author": "Willie Nelson with David Ritz", "desc": "A memoir by Willie Nelson, written with David Ritz.", "detail": "Willie Nelson’s memoir, written with David Ritz. The supplied cover presents it as a national bestseller."}];
function bookCard(book) {
  return `<article class="book-tile">
    <a class="book-cover-link" href="book.html?book=${encodeURIComponent(book.slug)}" aria-label="View ${book.title} by ${book.author}">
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
  document.getElementById('detailTitle').textContent = book.title;
  document.getElementById('detailAuthor').textContent = `by ${book.author}`;
  document.getElementById('detailDescription').textContent = book.detail;
  const q = encodeURIComponent(`${book.title} ${book.author}`);
  document.getElementById('formatLinks').innerHTML = `
    <a class="format-link" target="_blank" rel="noopener" href="https://www.amazon.com/s?k=${q}">Find on Amazon</a>
    <a class="format-link" target="_blank" rel="noopener" href="https://books.google.com/books?q=${q}">Google Books</a>
    <a class="format-link" target="_blank" rel="noopener" href="https://www.goodreads.com/search?q=${q}">Goodreads</a>`;
}
