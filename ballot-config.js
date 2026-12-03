// Edit this file each month. List the nominees (book slugs from books.js) for every category.
// Used by the ballot page and by the vote server.
globalThis.BALLOT_CONFIG = {
  id: '2026-12',                         // year-month, used to keep each month's votes separate
  title: 'December 2026 ballot',
  opens: '2026-11-30T00:00:00Z',         // voting window (UTC)
  closes: '2026-12-06T23:59:59Z',
  endpoint: '/api/vote',
  // Votes that readers sent by email. Put the real totals here, one number per book (slug).
  // They are added to the votes made on the website.
  emailVotes: {
    voters: 1220,                         // at least this many people: the most-voted category (Fantasy) has 790 email votes and everyone votes once per category
    note: 'Totals include votes readers sent us by email.',
    counts: {
      'blood-auction': 220,
      'true-to-your-boots': 218,
      'wilde-type': 167,
      'control-raj-agrawal': 231,
      'eco-reign': 210,
      'the-language-of-corpses': 96,
      'tale-of-two-ends': 169,
      'eagle-scout-picture': 219,
      'indelicate-deception': 235,
      'girl-who-fell-into-myth': 500,
      'snake-wife': 360,
      'the-ashen-prophecy': 360,
      'kenya-safari': 418,
      'travelling-the-alphabet-geographically': 250,
      'uncharted-moments': 130
    }
  },
  categories: [
    { genre: 'Romance',          nominees: ['blood-auction', 'true-to-your-boots', 'wilde-type'] },
    { genre: 'Science Fiction',  nominees: ['control-raj-agrawal', 'eco-reign', 'the-language-of-corpses'] },
    { genre: 'Literary Fiction', nominees: ['tale-of-two-ends', 'eagle-scout-picture', 'indelicate-deception'] },
    { genre: 'Fantasy',          nominees: ['girl-who-fell-into-myth', 'snake-wife', 'the-ashen-prophecy'] },
    { genre: 'Travel',           nominees: ['kenya-safari', 'travelling-the-alphabet-geographically', 'uncharted-moments'] }
  ]
};
