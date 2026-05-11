const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const dotenv = require('dotenv');
const Joi = require('joi');

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres_db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'bibliotheque',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'admin123',
});

const livreSchema = Joi.object({
  titre: Joi.string().required().min(1).max(200),
  auteur: Joi.string().required().min(1).max(100),
  isbn: Joi.string().length(13).required(),
  categorie: Joi.string().required(),
  annee_publication: Joi.number().integer().min(1900).max(2026),
  quantite: Joi.number().integer().min(0).default(1),
  editeur: Joi.string().max(100),
  description: Joi.string().max(1000)
});

// GET /livres - Liste paginée
app.get('/livres', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const result = await pool.query(
      'SELECT * FROM livres ORDER BY id LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    const total = await pool.query('SELECT COUNT(*) FROM livres');
    
    res.json({
      livres: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(total.rows[0].count) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /livres/search - Recherche
app.get('/livres/search', async (req, res) => {
  try {
    const { q, categorie } = req.query;
    let query = 'SELECT * FROM livres WHERE 1=1';
    const params = [];
    let idx = 1;
    
    if (q) {
      query += ` AND (titre ILIKE $${idx} OR auteur ILIKE $${idx} OR isbn ILIKE $${idx})`;
      params.push(`%${q}%`);
      idx++;
    }
    if (categorie) {
      query += ` AND categorie = $${idx}`;
      params.push(categorie);
      idx++;
    }
    
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur recherche' });
  }
});

// GET /livres/:id
app.get('/livres/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM livres WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Livre non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /livres
app.post('/livres', async (req, res) => {
  try {
    const { error, value } = livreSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    
    const { titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description } = value;
    const result = await pool.query(
      `INSERT INTO livres (titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
      [titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') res.status(409).json({ error: 'ISBN existe déjà' });
    else res.status(500).json({ error: 'Erreur création' });
  }
});

// PUT /livres/:id
app.put('/livres/:id', async (req, res) => {
  try {
    const { error, value } = livreSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    
    const { titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description } = value;
    const result = await pool.query(
      `UPDATE livres SET titre=$1, auteur=$2, isbn=$3, categorie=$4, annee_publication=$5, 
       quantite=$6, editeur=$7, description=$8, updated_at=CURRENT_TIMESTAMP WHERE id=$9 RETURNING *`,
      [titre, auteur, isbn, categorie, annee_publication, quantite, editeur, description, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Livre non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erreur mise à jour' });
  }
});

// DELETE /livres/:id
app.delete('/livres/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM livres WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Livre non trouvé' });
    res.json({ message: 'Livre supprimé' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur suppression' });
  }
});

// GET /livres/categories
app.get('/livres/categories', async (req, res) => {
  try {
    const result = await pool.query('SELECT DISTINCT categorie FROM livres ORDER BY categorie');
    res.json(result.rows.map(r => r.categorie));
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération catégories' });
  }
});

app.listen(port, () => {
  console.log(`📚 Service Livres sur port ${port}`);
});