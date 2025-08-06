// backend/server.js
const express = require('express');
const cors = require('cors');
const seedrandom = require('seedrandom');
const { Faker, en, fr, de } = require('@faker-js/faker');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Locale map
const localeMap = {
  'en_US': en,
  'fr_FR': fr,
  'de_DE': de
};

// Helper: create deterministic RNG
function createRNG(seed) {
  return seedrandom(seed.toString());
}

// Helper: fractional repeat
function timesFractional(n, fn, rng) {
  let arr = [];
  for (let i = 0; i < Math.floor(n); i++) {
    arr.push(fn());
  }
  if (rng() < (n % 1)) {
    arr.push(fn());
  }
  return arr;
}

// Generate books
function getBooks(page, count, seed, locale, likesAvg, reviewsAvg) {
  const books = [];

  // New faker instance for selected locale
  const fakerInstance = new Faker({ locale: [localeMap[locale] || en] });

  for (let i = 0; i < count; i++) {
    // Unique deterministic seed for each book
    const bookSeed = (seed * 1000) + (page * 10) + i;
    const rng = createRNG(bookSeed);

    // Seed faker instance
    fakerInstance.seed(bookSeed);

    // Generate book data
    const isbn = fakerInstance.string.uuid();
    const title = fakerInstance.commerce.productName();
    const author = fakerInstance.person.fullName();
    const publisher = fakerInstance.company.name();

    // Likes calculation (deterministic)
    const likes = Math.floor(likesAvg) + (rng() < (likesAvg % 1) ? 1 : 0);

    // Reviews calculation (deterministic)
    const reviews = timesFractional(reviewsAvg, () => {
      const reviewAuthor = fakerInstance.person.fullName();
      const reviewText = fakerInstance.lorem.sentences(
        fakerInstance.number.int({ min: 1, max: 3 })
      );
      return { author: reviewAuthor, text: reviewText };
    }, rng);

    const coverUrl = `https://picsum.photos/seed/${bookSeed}/200/300`;

    books.push({
      index: (page - 1) * count + i + 1,
      isbn,
      title,
      author,
      publisher,
      likes,
      reviews,
      coverUrl
    });
  }

  return books;
}

// API Endpoint
app.get('/api/books', (req, res) => {
  const {
    page = 1,
    count = 20,
    seed = 42,
    locale = 'en_US',
    likes = 0,
    reviews = 0
  } = req.query;

  const books = getBooks(
    parseInt(page),
    parseInt(count),
    parseInt(seed),
    locale,
    parseFloat(likes),
    parseFloat(reviews)
  );

  res.json(books);
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
});
