const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const dotenv = require('dotenv');
const Joi = require('joi');
const axios = require('axios');
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();
const port = process.env.PORT || 3003;

app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres_db',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'bibliotheque',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASSWORD || 'admin123',
});

const LIVRE_SERVICE_URL = process.env.LIVRE_SERVICE_URL || 'http://livre-service:3001';
const UTILISATEUR_SERVICE_URL = process.env.UTILISATEUR_SERVICE_URL || 'http://utilisateur-service:3002';

const empruntSchema = Joi.object({
  utilisateur_id: Joi.number().integer().required(),
  livre_id: Joi.number().integer().required(),
  date_retour_prevue: Joi.date().greater('now').required()
});

// GET /emprunts
app.get('/emprunts', async (req, res) => {
  try {
    const { page = 1, limit = 20, statut } = req.query;
    const offset = (page - 1) * limit;
    
    let query = `
      SELECT e.*, u.nom as utilisateur_nom, l.titre as livre_titre 
      FROM emprunts e
      JOIN utilisateurs u ON e.utilisateur_id = u.id
      JOIN livres l ON e.livre_id = l.id
      WHERE 1=1
    `;
    const params = [];
    let idx = 1;
    
    if (statut) {
      query += ` AND e.statut = $${idx}`;
      params.push(statut);
      idx++;
    }
    
    query += ` ORDER BY e.date_emprunt DESC LIMIT $${idx} OFFSET $${idx + 1}`;
    params.push(limit, offset);
    
    const result = await pool.query(query, params);
    const total = await pool.query('SELECT COUNT(*) FROM emprunts');
    
    res.json({
      emprunts: result.rows,
      pagination: { page: parseInt(page), limit: parseInt(limit), total: parseInt(total.rows[0].count) }
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur serveur' });
  }
});

// GET /emprunts/utilisateur/:userId
app.get('/emprunts/utilisateur/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      `SELECT e.*, l.titre as livre_titre, l.auteur, l.isbn
       FROM emprunts e
       JOIN livres l ON e.livre_id = l.id
       WHERE e.utilisateur_id = $1
       ORDER BY e.date_emprunt DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération' });
  }
});

// GET /emprunts/livre/:livreId
app.get('/emprunts/livre/:livreId', async (req, res) => {
  try {
    const { livreId } = req.params;
    const result = await pool.query(
      `SELECT e.*, u.nom as utilisateur_nom, u.email
       FROM emprunts e
       JOIN utilisateurs u ON e.utilisateur_id = u.id
       WHERE e.livre_id = $1
       ORDER BY e.date_emprunt DESC`,
      [livreId]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération' });
  }
});

// POST /emprunts
app.post('/emprunts', async (req, res) => {
  try {
    const { error, value } = empruntSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });
    
    const { utilisateur_id, livre_id, date_retour_prevue } = value;
    
    // Vérifier que l'utilisateur existe
    const userCheck = await axios.get(`${UTILISATEUR_SERVICE_URL}/utilisateurs/${utilisateur_id}`);
    if (!userCheck.data) return res.status(404).json({ error: 'Utilisateur non trouvé' });
    
    // Vérifier que le livre existe et a des exemplaires disponibles
    const bookCheck = await axios.get(`${LIVRE_SERVICE_URL}/livres/${livre_id}`);
    if (!bookCheck.data) return res.status(404).json({ error: 'Livre non trouvé' });
    
    // Vérifier les emprunts actifs de l'utilisateur
    const activeLoans = await pool.query(
      'SELECT COUNT(*) FROM emprunts WHERE utilisateur_id = $1 AND statut = $2',
      [utilisateur_id, 'ACTIF']
    );
    
    const userType = userCheck.data.type;
    const maxLoans = userType === 'Etudiant' ? 3 : (userType === 'Professeur' ? 10 : 5);
    
    if (parseInt(activeLoans.rows[0].count) >= maxLoans) {
      return res.status(400).json({ error: `Maximum ${maxLoans} emprunts simultanés atteint` });
    }
    
    const result = await pool.query(
      `INSERT INTO emprunts (utilisateur_id, livre_id, date_retour_prevue, statut)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [utilisateur_id, livre_id, date_retour_prevue, 'ACTIF']
    );
    
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Erreur création emprunt' });
  }
});

// PUT /emprunts/:id/retour
app.put('/emprunts/:id/retour', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(
      `UPDATE emprunts 
       SET date_retour_effective = CURRENT_DATE, 
           statut = 'RETOURNE',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND statut = 'ACTIF'
       RETURNING *`,
      [id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Emprunt non trouvé ou déjà retourné' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: 'Erreur retour' });
  }
});

// GET /emprunts/retards
app.get('/emprunts/retards', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.*, u.nom as utilisateur_nom, u.email, u.type, l.titre as livre_titre
       FROM emprunts e
       JOIN utilisateurs u ON e.utilisateur_id = u.id
       JOIN livres l ON e.livre_id = l.id
       WHERE e.statut = 'ACTIF' AND e.date_retour_prevue < CURRENT_DATE`,
    );
    
    // Marquer comme en retard
    for (const loan of result.rows) {
      await pool.query(
        `UPDATE emprunts SET statut = 'EN_RETARD' WHERE id = $1`,
        [loan.id]
      );
    }
    
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération retards' });
  }
});

// GET /emprunts/historique/:userId
app.get('/emprunts/historique/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      `SELECT e.*, l.titre, l.auteur, l.categorie
       FROM emprunts e
       JOIN livres l ON e.livre_id = l.id
       WHERE e.utilisateur_id = $1
       ORDER BY e.date_emprunt DESC`,
      [userId]
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: 'Erreur récupération historique' });
  }
});

// GET /emprunts/export/csv
app.get('/emprunts/export/csv', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT e.id, e.utilisateur_id, e.livre_id, e.date_emprunt, e.date_retour_prevue, 
              e.date_retour_effective, e.statut, u.nom, u.type, l.titre, l.auteur, l.categorie
       FROM emprunts e
       JOIN utilisateurs u ON e.utilisateur_id = u.id
       JOIN livres l ON e.livre_id = l.id
       ORDER BY e.date_emprunt`
    );
    
    const csvPath = path.join('/data', 'loans_export.csv');
    const createCsvWriter = require('csv-writer').createObjectCsvWriter;
    const csvWriter = createCsvWriter({
      path: csvPath,
      header: Object.keys(result.rows[0] || {}).map(key => ({ id: key, title: key }))
    });
    
    await csvWriter.writeRecords(result.rows);
    res.json({ message: 'Export réussi', path: csvPath, count: result.rows.length });
  } catch (error) {
    res.status(500).json({ error: 'Erreur export' });
  }
});

// GET /emprunts/statistiques
app.get('/emprunts/statistiques', async (req, res) => {
  try {
    const total = await pool.query('SELECT COUNT(*) FROM emprunts');
    const actifs = await pool.query("SELECT COUNT(*) FROM emprunts WHERE statut = 'ACTIF'");
    const retards = await pool.query("SELECT COUNT(*) FROM emprunts WHERE statut = 'EN_RETARD'");
    const retournes = await pool.query("SELECT COUNT(*) FROM emprunts WHERE statut = 'RETOURNE'");
    
    const parMois = await pool.query(`
      SELECT DATE_TRUNC('month', date_emprunt) as mois, COUNT(*) as total
      FROM emprunts
      GROUP BY mois
      ORDER BY mois DESC
      LIMIT 12
    `);
    
    res.json({
      total: parseInt(total.rows[0].count),
      actifs: parseInt(actifs.rows[0].count),
      retards: parseInt(retards.rows[0].count),
      retournes: parseInt(retournes.rows[0].count),
      par_mois: parMois.rows
    });
  } catch (error) {
    res.status(500).json({ error: 'Erreur statistiques' });
  }
});

app.listen(port, () => {
  console.log(`📖 Service Emprunts sur port ${port}`);
});