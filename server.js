const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

const uploadDir = './uploads';
if (!fs.existsSync(uploadDir)) { fs.mkdirSync(uploadDir); }

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static('uploads'));

const storage = multer.diskStorage({
    destination: (req, file, cb) => { cb(null, uploadDir); },
    filename: (req, file, cb) => { cb(null, Date.now() + '-' + file.originalname); }
});
const upload = multer({ storage: storage });

const db = new sqlite3.Database('./viralium.db');

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS noticias (id INTEGER PRIMARY KEY AUTOINCREMENT, titulo TEXT, categoria TEXT, conteudo TEXT, capa TEXT, data TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
    db.run(`CREATE TABLE IF NOT EXISTS configuracoes (chave TEXT PRIMARY KEY, valor TEXT)`);
    db.run(`CREATE TABLE IF NOT EXISTS comentarios (id INTEGER PRIMARY KEY AUTOINCREMENT, noticia_id INTEGER, nome TEXT, email TEXT, texto TEXT, data TIMESTAMP DEFAULT CURRENT_TIMESTAMP)`);
});

// ROTAS DE NOTÍCIAS
app.post('/api/noticias', upload.single('capa'), (req, res) => {
    const { titulo, categoria, conteudo } = req.body;
    const capa = req.file ? `/uploads/${req.file.filename}` : '';
    db.run(`INSERT INTO noticias (titulo, categoria, conteudo, capa) VALUES (?, ?, ?, ?)`, [titulo, categoria, conteudo, capa], () => res.json({ success: true }));
});

app.get('/api/noticias', (req, res) => {
    const busca = req.query.q || '';
    db.all(`SELECT * FROM noticias WHERE titulo LIKE ? ORDER BY data DESC`, [`%${busca}%`], (err, rows) => res.json(rows));
});

app.get('/api/noticias/:id', (req, res) => {
    db.get(`SELECT * FROM noticias WHERE id = ?`, [req.params.id], (err, row) => res.json(row));
});

app.delete('/api/noticias/:id', (req, res) => {
    db.run(`DELETE FROM noticias WHERE id = ?`, [req.params.id], () => res.json({ success: true }));
});

// ROTAS DE CONFIG E COMENTÁRIOS
app.post('/api/config', (req, res) => {
    db.run(`INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('instagram', ?)`, [req.body.link_insta], () => res.json({ success: true }));
});

app.get('/api/config', (req, res) => {
    db.get(`SELECT valor FROM configuracoes WHERE chave = 'instagram'`, (err, row) => res.json(row || { valor: '#' }));
});

app.post('/api/comentarios', (req, res) => {
    const { noticia_id, nome, email, texto } = req.body;
    db.run(`INSERT INTO comentarios (noticia_id, nome, email, texto) VALUES (?, ?, ?, ?)`, [noticia_id, nome, email, texto], () => res.json({ success: true }));
});

app.get('/api/comentarios', (req, res) => {
    const nid = req.query.noticia_id;
    const sql = nid ? `SELECT * FROM comentarios WHERE noticia_id = ? ORDER BY data DESC` : `SELECT * FROM comentarios ORDER BY data DESC`;
    db.all(sql, nid ? [nid] : [], (err, rows) => res.json(rows));
});

app.delete('/api/comentarios/:id', (req, res) => {
    db.run(`DELETE FROM comentarios WHERE id = ?`, [req.params.id], () => res.json({ success: true }));
});

app.listen(port, () => console.log(`Servidor rodando em http://localhost:${port}`));
// Rota para salvar qualquer configuração (Instagram, AdSense, etc)
app.post('/api/config', (req, res) => {
    const { chave, valor } = req.body;
    db.run(`INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES (?, ?)`, [chave, valor], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Rota para buscar uma configuração específica
app.get('/api/config/:chave', (req, res) => {
    db.get(`SELECT valor FROM configuracoes WHERE chave = ?`, [req.params.chave], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(row || { valor: '' });
    });
});


// ROTA DE LOGIN SEGURA (A senha fica guardada aqui no servidor)


// --- ROTA DE LOGIN SEGURA ---
app.post('/api/login', (req, res) => {
    const { senha } = req.body;
    const SENHA_MESTRA = "070828gab"; // ALTERE SUA SENHA AQUI

    if (senha === SENHA_MESTRA) {
        res.json({ success: true });
    } else {
        res.status(401).json({ success: false, message: "Senha incorreta!" });
    }
});

// --- ROTA PARA SALVAR ADSENSE NO BANCO ---
app.post('/api/adsense', (req, res) => {
    const { codigoAdsense } = req.body;
    db.run(`INSERT OR REPLACE INTO configuracoes (chave, valor) VALUES ('adsense', ?)`, [codigoAdsense], (err) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ success: true });
    });
});

// Rota para buscar o AdSense (Usado pelas páginas para exibir o anúncio)
app.get('/api/adsense', (req, res) => {
    db.get(`SELECT valor FROM configuracoes WHERE chave = 'adsense'`, (err, row) => {
        res.json(row || { valor: '' });
    });
});

function abrirAba(id){

    document.querySelectorAll('.aba')
    .forEach(aba => {

        aba.classList.remove('active');

    });

    document.getElementById(id)
    .classList.add('active');

    document.querySelectorAll('.menu-btn')
    .forEach(btn => {

        btn.classList.remove('active');

    });

    event.target.classList.add('active');

}