const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const dotenv = require('dotenv');
const Joi = require('joi');
const bcrypt = require('bcrypt');

dotenv.config();

const app = express();
const port = process.env.PORT || 3002;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres_db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'bibliotheque',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'admin123',
});

const utilisateurSchema = Joi.object({
  nom: Joi.string().required().min(2).max(100),
  email: Joi.string().email().required(),
  type: Joi.string().valid('Etudiant', 'Professeur', 'Personnel').required(),
  adresse: Joi.string().max(200),
  telephone: Joi.string().pattern(/^[0-9+\-\s]{8,20}$/),
  mot_de_passe: Joi.string().min(6)
});

// GET /utilisateurs
app.get('/utilisateurs', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    
    const result = await pool.query(
      'SELECT id, nom, email, type, adresse, telephone, date_inscription FROM utilisateurs ORDER BY id LIMIT $1 OFFSET $2',
      [limit, offset]
    );
    const total = await pool.query('SELECT COUNT(*) FROM utilisateurs');
    
    res.json({
      utilisateurs: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(total.rows[0].count) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /utilisateurs/:id
app.get('/utilisateurs/:id', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nom, email, type, adresse, telephone, date_inscription FROM utilisateurs WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /utilisateurs/email/:email
app.get('/utilisateurs/email/:email', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nom, email, type, adresse, telephone FROM utilisateurs WHERE email = $1',
      [req.params.email]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// POST /utilisateurs
app.post('/utilisateurs', async (req, res) => {
  try {
    const { error, value } = utilisateurSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    
    const { nom, email, type, adresse, telephone, mot_de_passe } = value;
    const hashedPassword = mot_de_passe ? await bcrypt.hash(mot_de_passe, 10) : null;
    
    const result = await pool.query(
      `INSERT INTO utilisateurs (nom, email, type, adresse, telephone, mot_de_passe)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, nom, email, type, adresse, telephone, date_inscription`,
      [nom, email, type, adresse, telephone, hashedPassword]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') res.status(409).json({ error: 'Email déjà utilisé' });
    else res.status(500).json({ error: 'Erreur création' });
  }
});

// PUT /utilisateurs/:id
app.put('/utilisateurs/:id', async (req, res) => {
  try {
    const { error, value } = utilisateurSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    
    const { nom, email, type, adresse, telephone, mot_de_passe } = value;
    let query = `UPDATE utilisateurs SET nom=$1, email=$2, type=$3, adresse=$4, telephone=$5, updated_at=CURRENT_TIMESTAMP`;
    const params = [nom, email, type, adresse, telephone];
    
    if (mot_de_passe) {
      const hashedPassword = await bcrypt.hash(mot_de_passe, 10);
      query += `, mot_de_passe=$${params.length + 1}`;
      params.push(hashedPassword);
    }
    
    query += ` WHERE id=$${params.length + 1} RETURNING id, nom, email, type, adresse, telephone`;
    params.push(req.params.id);
    
    const result = await pool.query(query, params);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json(result.rows[0]);
  } catch (error) {
    if (error.code === '23505') res.status(409).json({ error: 'Email déjà utilisé' });
    else res.status(500).json({ error: 'Erreur mise à jour' });
  }
});

// DELETE /utilisateurs/:id
app.delete('/utilisateurs/:id', async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM utilisateurs WHERE id = $1 RETURNING *', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    res.json({ message: 'Utilisateur supprimé' });
  } catch (error) {
    res.status(500).json({ error: 'Erreur suppression' });
  }
});

// GET /utilisateurs/type/:type
app.get('/utilisateurs/type/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const result = await pool.query(
      'SELECT id, nom, email, type, adresse, telephone FROM utilisateurs WHERE type = $1',
      [type]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération' });
  }
});

app.listen(port, () => {
  console.log(`👥 Service Utilisateurs sur port ${port}`);
});