const express = require('express');
const router = express.Router();
const projectModel = require('../models/project');
const bimModel = require('../models/bimElement');
const changeModel = require('../models/changeEvent');
const boqModel = require('../models/boqItem');

// GET /api/projects
router.get('/', (req, res) => {
  try {
    const projects = projectModel.getAll(req.app.locals.db);
    res.json({ data: projects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// POST /api/projects
router.post('/', (req, res) => {
  try {
    const { name, squareMetres, roomCount, systemCount, totalBudget } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ error: 'Project name is required' });
    const project = projectModel.create(req.app.locals.db, {
      name: name.trim(),
      squareMetres: squareMetres || 0,
      roomCount: roomCount || 0,
      systemCount: systemCount || 0,
      totalBudget: totalBudget || 0,
    });
    res.status(201).json({ data: project });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// GET /api/projects/:id
router.get('/:id', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    res.json({ data: project });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// PUT /api/projects/:id
router.put('/:id', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const allowed = ['name', 'status', 'squareMetres', 'roomCount', 'systemCount', 'totalBudget', 'actualCost', 'completionPct', 'ragStatus'];
    const data = {};
    allowed.forEach(k => { if (req.body[k] !== undefined) data[k] = req.body[k]; });
    const updated = projectModel.update(req.app.locals.db, req.params.id, data);
    res.json({ data: updated });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update project' });
  }
});

// GET /api/projects/:id/elements
router.get('/:id/elements', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const elements = bimModel.getByProject(req.app.locals.db, req.params.id);
    res.json({ data: elements });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch elements' });
  }
});

// POST /api/projects/:id/changes
router.post('/:id/changes', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const { changeType, description } = req.body;
    const validTypes = ['add_room', 'add_door', 'remove_wall', 'change_material', 'change_room_purpose'];
    if (!changeType || !validTypes.includes(changeType)) {
      return res.status(400).json({ error: `changeType must be one of: ${validTypes.join(', ')}` });
    }
    const event = changeModel.create(req.app.locals.db, req.params.id, { changeType, description });
    res.status(201).json({ data: event });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to create change event' });
  }
});

// GET /api/projects/:id/changes
router.get('/:id/changes', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const changes = changeModel.getByProject(req.app.locals.db, req.params.id);
    res.json({ data: changes });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch changes' });
  }
});

// GET /api/projects/:id/boq
router.get('/:id/boq', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const items = boqModel.getByProject(req.app.locals.db, req.params.id);
    res.json({ data: items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch BOQ' });
  }
});

// GET /api/projects/:id/budget
router.get('/:id/budget', (req, res) => {
  try {
    const budget = projectModel.getBudget(req.app.locals.db, req.params.id);
    if (!budget) return res.status(404).json({ error: 'Project not found' });
    res.json({ data: budget });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch budget' });
  }
});

// GET /api/projects/:id/procurement
router.get('/:id/procurement', (req, res) => {
  try {
    const items = req.app.locals.db.prepare('SELECT * FROM procurement_items WHERE projectId = ? ORDER BY status').all(req.params.id);
    res.json({ data: items });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch procurement' });
  }
});

// POST /api/projects/:id/export
router.post('/:id/export', (req, res) => {
  try {
    const project = projectModel.getById(req.app.locals.db, req.params.id);
    if (!project) return res.status(404).json({ error: 'Project not found' });
    const { type } = req.body;
    const exportUrl = `https://bimripple.app/exports/${req.params.id}/${type || 'boq'}`;
    res.json({
      data: {
        type: type || 'boq',
        url: exportUrl,
        generatedAt: new Date().toISOString(),
        projectName: project.name,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to generate export' });
  }
});

module.exports = router;
