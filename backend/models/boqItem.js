function getByProject(db, projectId) {
  return db.prepare('SELECT * FROM boq_items WHERE projectId = ? ORDER BY category, description').all(projectId);
}

function getById(db, id) {
  return db.prepare('SELECT * FROM boq_items WHERE id = ?').get(id);
}

function create(db, data) {
  const totalCost = (data.quantity || 1) * (data.unitCost || 0);
  const stmt = db.prepare(`
    INSERT INTO boq_items (projectId, category, description, quantity, unit, unitCost, totalCost)
    VALUES (@projectId, @category, @description, @quantity, @unit, @unitCost, @totalCost)
  `);
  const result = stmt.run({
    projectId: data.projectId,
    category: data.category,
    description: data.description,
    quantity: data.quantity || 1,
    unit: data.unit || 'ea',
    unitCost: data.unitCost || 0,
    totalCost,
  });
  return getById(db, result.lastInsertRowid);
}

module.exports = { getByProject, getById, create };
