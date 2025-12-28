const express = require('express');
const cors = require('cors');
const pool = require('./database');
const path = require('path');
const axios = require('axios'); 

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

async function fetchGamingNews() {
    try {
        console.log('🔄 Sedang mengambil berita game terbaru dari internet...');
        
        const apiKey = '1c09633b1a5147c4923d81db4b38d115'; 
        const url = `https://newsapi.org/v2/everything?q=esports OR gaming&language=en&sortBy=publishedAt&pageSize=10&apiKey=${apiKey}`;
        
        const response = await axios.get(url);
        const articles = response.data.articles;

        for (const article of articles) {
            const check = await pool.query('SELECT * FROM news WHERE title = $1', [article.title]);
            
            if (check.rows.length === 0 && article.urlToImage) {
                await pool.query(
                    'INSERT INTO news (title, description, url, image_url, source_name) VALUES ($1, $2, $3, $4, $5)',
                    [article.title, article.description, article.url, article.urlToImage, article.source.name]
                );
            }
        }
        console.log('✅ Berita berhasil di-update ke Database!');
    } catch (err) {
        console.error('❌ Gagal ambil berita:', err.message);
    }
}

app.get('/api/news', async (req, res) => {
    try {
        const { search, category } = req.query;
        
        let query = 'SELECT * FROM news';
        let conditions = [];
        let params = [];
        let paramIndex = 1;

        if (category) {
            if (category === 'esports') {
                conditions.push(`(title ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`);
                params.push('%esport%');
                paramIndex++;
            } else if (category === 'review') {
                conditions.push(`title ILIKE $${paramIndex}`);
                params.push('%review%');
                paramIndex++;
            } else if (category === 'konsol') {
                // Cari kata kunci: Console, PS5, Xbox, Nintendo
                conditions.push(`(title ILIKE $${paramIndex} OR title ILIKE $${paramIndex+1} OR title ILIKE $${paramIndex+2})`);
                params.push('%console%', '%ps5%', '%xbox%');
                paramIndex += 3;
            }
        }

        if (search) {
            conditions.push(`(title ILIKE $${paramIndex} OR description ILIKE $${paramIndex})`);
            params.push(`%${search}%`);
            paramIndex++;
        }

        if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
        }

        query += ' ORDER BY published_at DESC LIMIT 20';

        const result = await pool.query(query, params);
        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});
app.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!password || password.length < 6) return res.status(400).json({ message: 'Password min 6 karakter!' });
        
        const newUser = await pool.query(
            'INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING *',
            [name, email, password]
        );
        res.json({ message: 'Registrasi berhasil!', user: newUser.rows[0] });
    } catch (err) {
        if (err.code === '23505') return res.status(400).json({ message: 'Email sudah terdaftar!' });
        res.status(500).json({ message: 'Server error' });
    }
});

app.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
        if (user.rows.length === 0) return res.status(401).json({ message: 'Email tidak ditemukan!' });
        if (password !== user.rows[0].password) return res.status(401).json({ message: 'Password salah!' });
        res.json({ message: 'Login berhasil!', user: user.rows[0] });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

app.listen(PORT, async () => {
    console.log(`🚀 Game Journey berjalan di http://localhost:${PORT}`);
    
    await fetchGamingNews();
});