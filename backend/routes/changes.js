const express = require('express');
const router = express.Router();
const changeModel = require('../models/changeEvent');

// PUT /api/changes/:changeId — approve-all or update impact status
router.put('/:changeId', (req, res) => {
  try {
    const { action, impactId, status } = req.body;

    if (action === 'approve_all') {
      const event = changeModel.approveAll(req.app.locals.db, req.params.changeId);
      if (!event) return res.status(404).json({ error: 'Change event not found' });
      return res.json({ data: event });
    }

    if (impactId && status) {
      const valid = ['accepted', 'rejected', 'pending'];
      if (!valid.includes(status)) return res.status(400).json({ error: `status must be one of: ${valid.join(', ')}` });
      const event = changeModel.updateImpact(req.app.locals.db, req.params.changeId, impactId, status);
      if (!event) return res.status(404).json({ error: 'Change event not found' });
      return res.json({ data: event });
    }

    res.status(400).json({ error: 'Provide action=approve_all or impactId+status' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to update change' });
  }
});

// GET /api/changes/:changeId
router.get('/:changeId', (req, res) => {
  try {
    const event = changeModel.getById(req.app.locals.db, req.params.changeId);
    if (!event) return res.status(404).json({ error: 'Change event not found' });
    res.json({ data: event });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch change' });
  }
});

module.exports = router;
