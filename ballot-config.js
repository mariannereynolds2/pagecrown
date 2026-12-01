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
    voters: 790,                         // at least this many people: the most-voted category (Fantasy) has 790 email votes and everyone votes once per category
    note: 'Totals include votes readers sent us by email.',
    counts: {
      'blood-auction': 98,
      'true-to-your-boots': 200,
      'wilde-type': 111,
      'control-raj-agrawal': 111,
      'eco-reign': 90,
      'the-language-of-corpses': 79,
      'tale-of-two-ends': 69,
      'eagle-scout-picture': 99,
      'indelicate-deception': 120,
      'girl-who-fell-into-myth': 300,
      'snake-wife': 210,
      'the-ashen-prophecy': 280,
      'kenya-safari': 218,
      'travelling-the-alphabet-geographically': 180,
      'uncharted-moments': 50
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
