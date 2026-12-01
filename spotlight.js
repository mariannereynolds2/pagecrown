// Author Spotlight: editorial features written by Pagecrown.
(function () {
  const AUTHORS = [
    { slug: 'never-over', number: 1,
      intro: 'Clare Gilmore writes contemporary romance about ambition, work and second chances.',
      bio: ['Born and mostly raised in Nashville, Tennessee, Gilmore also spent about two years of her teens in Sydney, Australia, and has lived in North Carolina. She has been writing since she was fifteen.',
            'Her debut novel, Love Interest (2023), is a romantic comedy set at a Manhattan magazine publisher. Never Over and Perfect Fit are among her other books.'],
      why: ['Never Over asks a question that is easy to argue about: how much of your own heart would you risk for your art? Paige and Liam’s bargain gives a second-chance romance real stakes.',
            'It is a good fit for readers who like music, life on the road and former partners who still have things to say.'],
      questions: ['Was Paige’s request to Liam fair to either of them?', 'Does great art need heartbreak?', 'What has changed between them since the first time, and what has not?'],
      links: [['A reader-media Q&A with the author (The Nerd Daily)', 'https://thenerddaily.com/clare-gilmore-author-interview/'], ['Booklist at Fantastic Fiction', 'https://www.fantasticfiction.com/g/clare-gilmore']] },
    { slug: 'all-the-water-in-the-world', number: 2,
      intro: 'Eiren Caffall is a Chicago-based writer and musician whose work explores loss, nature, oceans and extinction.',
      bio: ['Caffall’s writing has appeared in Guernica, the Los Angeles Review of Books, Literary Hub, Al Jazeera and The Rumpus. Her honours include a 2023 Whiting Award in creative nonfiction and a Social Justice News Nexus fellowship.',
            'She published the memoir The Mourner’s Bestiary in 2024. All the Water in the World is her first novel.'],
      why: ['A flooded New York is a gripping setting, but the heart of this story is what people choose to save. A family carrying a museum’s knowledge to safety turns survival into an act of care.',
            'Readers who enjoy climate fiction with a close family focus will find plenty to talk about.'],
      questions: ['What would you carry with you if you could only save one record of the world?', 'How does Nonie’s view of events shape the story?', 'Where does the novel find hope?'],
      links: [['Publisher author page (Simon & Schuster)', 'https://www.simonandschuster.com/authors/Eiren-Caffall/222777100'], ['Author biography (BookBrowse)', 'https://bookbrowse.com/biographies/index.cfm/author_number/x19853/eiren-caffall']] },
    { slug: 'the-amur-river', number: 3,
      intro: 'Colin Thubron is a British travel writer and novelist, born in London in 1939.',
      bio: ['Educated at Eton College, Thubron has written travel books including Among the Russians, Behind the Wall, In Siberia, Shadow of the Silk Road and To a Mountain in Tibet, alongside novels such as A Cruel Madness and Night of Fire.',
            'He was appointed CBE in 2007, served as President of the Royal Society of Literature from 2009 to 2017 and received the Edward Stanford Outstanding Contribution to Travel Writing Award in 2019.'],
      why: ['Following a river that divides Russia and China, Thubron combines hard travel with history and encounters along the way. Making the journey in his eightieth year adds to its force.',
            'It suits readers who like travel writing that looks closely at borders and the people who live beside them.'],
      questions: ['How does a river work as both a border and a connection?', 'Which encounter or place changed your picture of the region?', 'How does the author’s age affect the way you read the journey?'],
      links: [['Publisher author page (Penguin)', 'https://www.penguin.co.uk/authors/168648/colin-thubron'], ['Biography (Britannica)', 'https://www.britannica.com/biography/Colin-Thubron'], ['Biography (Wikipedia)', 'https://en.wikipedia.org/wiki/Colin_Thubron']] }
  ];
  const book = slug => PAGECROWN_BOOKS.find(b => b.slug === slug);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function banner(a, b, tag) {
    return '<' + tag + ' class="spot-banner"' + (tag === 'a' ? ' href="spotlight.html?author=' + a.slug + '"' : '') + '>' +
      '<span class="spot-top"><img src="assets/pagecrown-logo.svg" alt=""><b>Behind the Crown</b><small>Spotlight ' + a.number + '</small></span>' +
      '<span class="spot-art"><span class="spot-host"><img src="assets/spotlight-host.jpg" alt="Your Pagecrown host"></span><span class="spot-cover"><img src="' + esc(b.cover) + '" alt="Cover of ' + esc(b.title) + '"></span></span>' +
      '<span class="spot-name"><strong>' + esc(b.author) + '</strong><small>Author spotlight: ' + esc(b.title) + '</small><i>Presented by your Pagecrown host</i></span></' + tag + '>';
  }
  const chosen = AUTHORS.find(a => a.slug === new URLSearchParams(location.search).get('author'));
  if (!chosen) {
    document.getElementById('spotGrid').innerHTML = AUTHORS.map(a => banner(a, book(a.slug), 'a')).join('');
    return;
  }
  const a = chosen, b = book(a.slug), p = list => list.map(t => '<p>' + esc(t) + '</p>').join('');
  const q = encodeURIComponent(b.title + ' ' + b.author);
  const links = [['Find the book on Amazon', 'https://www.amazon.com/s?k=' + q], ['Find the author’s books on Amazon', 'https://www.amazon.com/s?k=' + encodeURIComponent(b.author) + '&i=stripbooks']].concat(a.links);
  document.title = b.author + ' — Author Spotlight — Pagecrown';
  document.getElementById('spotList').hidden = true;
  const el = document.getElementById('spotDetail');
  el.hidden = false;
  el.innerHTML = '<div class="section-wrap spot-page"><p><a class="under-link" href="spotlight.html">← All spotlights</a></p>' + banner(a, b, 'div') +
    '<h1>' + esc(b.author) + '</h1><p class="spot-intro">' + esc(a.intro) + '</p>' +
    '<h2>About the author</h2>' + p(a.bio) +
    '<h2>The book</h2><div class="spot-book"><a href="book.html?book=' + b.slug + '"><img src="' + esc(b.cover) + '" alt="Cover of ' + esc(b.title) + '"></a><div><h3>' + esc(b.title) + '</h3><p>' + esc(b.detail) + '</p></div></div>' +
    '<h2>Why we picked it</h2>' + p(a.why) +
    '<h2>Questions for readers</h2><ul>' + a.questions.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' +
    '<h2>Find out more</h2><ul class="spot-links">' + links.map(l => '<li><a href="' + esc(l[1]) + '" target="_blank" rel="noopener">' + esc(l[0]) + '</a></li>').join('') + '</ul>' +
    '<p class="spot-note">This feature was prepared by Pagecrown from published sources. It is not an interview, and the author was not involved.</p></div>';
})();
