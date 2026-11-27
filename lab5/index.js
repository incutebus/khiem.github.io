import express from 'express';
import pg from 'pg';
import 'dotenv/config';

const app = express();
app.set('view engine', 'ejs');
app.use(express.static('public'));
app.locals.studentName = 'Khiem Vo';

const dbUrl = process.env.DATABASE_URL || '';
const pool = new pg.Pool({
  connectionString: dbUrl,
  ssl: dbUrl.includes('localhost') ? false : { rejectUnauthorized: false }
});

const quoteSql = `SELECT q.quote, q.category, q.likes, a.author_id, a.first_name, a.last_name
                  FROM q_quotes q JOIN q_authors a ON q.author_id = a.author_id`;

async function search(res, title, where, params) {
  try {
    const { rows } = await pool.query(`${quoteSql} WHERE ${where} ORDER BY q.likes DESC`, params);
    res.render('results', { quotes: rows, title });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error');
  }
}

app.get('/', async (req, res) => {
  try {
    const authors = await pool.query('SELECT author_id, first_name, last_name FROM q_authors ORDER BY last_name');
    const categories = await pool.query('SELECT DISTINCT category FROM q_quotes ORDER BY category');
    res.render('index', { authors: authors.rows, categories: categories.rows });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error');
  }
});

app.get('/searchByKeyword', (req, res) => {
  const keyword = req.query.keyword;
  search(res, `Keyword: "${keyword}"`, 'q.quote ILIKE $1', [`%${keyword}%`]);
});

app.get('/searchByCategory', (req, res) => {
  const category = req.query.category;
  search(res, `Category: ${category}`, 'q.category = $1', [category]);
});

app.get('/searchByAuthor', (req, res) => {
  search(res, 'Quotes by Author', 'q.author_id = $1', [req.query.authorId]);
});

app.get('/searchByLikes', (req, res) => {
  const { minLikes, maxLikes } = req.query;
  search(res, `Likes: ${minLikes} to ${maxLikes}`, 'q.likes BETWEEN SYMMETRIC $1 AND $2', [minLikes, maxLikes]);
});

app.get('/api/author/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT *, TO_CHAR(dob, 'FMMonth FMDD, YYYY') AS born, TO_CHAR(dod, 'FMMonth FMDD, YYYY') AS died
       FROM q_authors WHERE author_id = $1`,
      [req.params.id]
    );
    res.json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

app.listen(process.env.PORT || 3000, () => {
  console.log('Express server running');
});
