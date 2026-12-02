import express from 'express';
import pg from 'pg';
import 'dotenv/config';

const app = express();
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.use(express.urlencoded({ extended: true }));
app.locals.studentName = 'Khiem Vo';

const dbUrl = process.env.DATABASE_URL || '';
const pool = new pg.Pool({
  connectionString: dbUrl,
  ssl: dbUrl.includes('localhost') ? false : { rejectUnauthorized: false }
});

pool.query(`SELECT setval('q_authors_author_id_seq', (SELECT MAX(author_id) FROM q_authors));
            SELECT setval('q_quotes_quote_id_seq', (SELECT MAX(quote_id) FROM q_quotes));`)
  .catch(console.error);

async function getAuthors() {
  const { rows } = await pool.query('SELECT author_id, first_name, last_name FROM q_authors ORDER BY last_name');
  return rows;
}

async function getCategories() {
  const { rows } = await pool.query('SELECT DISTINCT category FROM q_quotes ORDER BY category');
  return rows;
}

function authorValues(a) {
  return [a.first_name, a.last_name, a.dob, a.dod || null, a.sex, a.profession, a.country, a.portrait, a.biography];
}

function quoteValues(q) {
  return [q.quote, q.author_id, q.category, q.likes];
}

app.get('/', (req, res) => {
  res.redirect('/quotes');
});

app.get('/authors', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT author_id, first_name, last_name, profession, country, portrait FROM q_authors ORDER BY last_name'
  );
  res.render('authors', { authors: rows });
});

app.get('/author/new', (req, res) => {
  res.render('authorForm', { author: {}, heading: 'Add Author', action: '/author/new' });
});

app.post('/author/new', async (req, res) => {
  await pool.query(
    `INSERT INTO q_authors (first_name, last_name, dob, dod, sex, profession, country, portrait, biography)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    authorValues(req.body)
  );
  res.redirect('/authors');
});

app.get('/author/edit', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT author_id, first_name, last_name, sex, profession, country, portrait, biography,
            TO_CHAR(dob, 'YYYY-MM-DD') AS dob, TO_CHAR(dod, 'YYYY-MM-DD') AS dod
     FROM q_authors WHERE author_id = $1`,
    [req.query.id]
  );
  res.render('authorForm', { author: rows[0], heading: 'Edit Author', action: '/author/edit' });
});

app.post('/author/edit', async (req, res) => {
  await pool.query(
    `UPDATE q_authors
     SET first_name = $1, last_name = $2, dob = $3, dod = $4, sex = $5,
         profession = $6, country = $7, portrait = $8, biography = $9
     WHERE author_id = $10`,
    [...authorValues(req.body), req.body.author_id]
  );
  res.redirect('/authors');
});

app.post('/author/delete', async (req, res) => {
  await pool.query('DELETE FROM q_quotes WHERE author_id = $1', [req.body.author_id]);
  await pool.query('DELETE FROM q_authors WHERE author_id = $1', [req.body.author_id]);
  res.redirect('/authors');
});

app.get('/quotes', async (req, res) => {
  const { rows } = await pool.query(
    `SELECT q.quote_id, q.quote, q.category, q.likes, a.first_name, a.last_name
     FROM q_quotes q JOIN q_authors a ON q.author_id = a.author_id
     ORDER BY q.quote_id`
  );
  res.render('quotes', { quotes: rows });
});

app.get('/quote/new', async (req, res) => {
  res.render('quoteForm', {
    quote: {}, heading: 'Add Quote', action: '/quote/new',
    authors: await getAuthors(), categories: await getCategories()
  });
});

app.post('/quote/new', async (req, res) => {
  await pool.query(
    'INSERT INTO q_quotes (quote, author_id, category, likes) VALUES ($1, $2, $3, $4)',
    quoteValues(req.body)
  );
  res.redirect('/quotes');
});

app.get('/quote/edit', async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM q_quotes WHERE quote_id = $1', [req.query.id]);
  res.render('quoteForm', {
    quote: rows[0], heading: 'Edit Quote', action: '/quote/edit',
    authors: await getAuthors(), categories: await getCategories()
  });
});

app.post('/quote/edit', async (req, res) => {
  await pool.query(
    'UPDATE q_quotes SET quote = $1, author_id = $2, category = $3, likes = $4 WHERE quote_id = $5',
    [...quoteValues(req.body), req.body.quote_id]
  );
  res.redirect('/quotes');
});

app.post('/quote/delete', async (req, res) => {
  await pool.query('DELETE FROM q_quotes WHERE quote_id = $1', [req.body.quote_id]);
  res.redirect('/quotes');
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send('Database error');
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Express server running');
});
