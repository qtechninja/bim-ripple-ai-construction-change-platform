function getAll(db) {
  return db.prepare('SELECT * FROM projects ORDER BY createdAt DESC').all();
}

function getById(db, id) {
  return db.prepare('SELECT * FROM projects WHERE id = ?').get(id);
}

function create(db, data) {
  const stmt = db.prepare(`
    INSERT INTO projects (name, status, squareMetres, roomCount, systemCount, totalBudget, actualCost, completionPct, ragStatus)
    VALUES (@name, @status, @squareMetres, @roomCount, @systemCount, @totalBudget, @actualCost, @completionPct, @ragStatus)
  `);
  const result = stmt.run({
    name: data.name,
    status: data.status || 'active',
    squareMetres: data.squareMetres || 0,
    roomCount: data.roomCount || 0,
    systemCount: data.systemCount || 0,
    totalBudget: data.totalBudget || 0,
    actualCost: data.actualCost || 0,
    completionPct: data.completionPct || 0,
    ragStatus: data.ragStatus || 'green',
  });
  return getById(db, result.lastInsertRowid);
}

function update(db, id, data) {
  const fields = Object.keys(data).map(k => `${k} = @${k}`).join(', ');
  db.prepare(`UPDATE projects SET ${fields} WHERE id = @id`).run({ ...data, id });
  return getById(db, id);
}

function remove(db, id) {
  return db.prepare('DELETE FROM projects WHERE id = ?').run(id);
}

function getBudget(db, id) {
  const project = getById(db, id);
  if (!project) return null;

  const boqTotal = db.prepare('SELECT SUM(totalCost) as total FROM boq_items WHERE projectId = ?').get(id);
  const approvedChanges = db.prepare(`
    SELECT SUM(approvedCostImpact) as cost, SUM(approvedDaysImpact) as days
    FROM change_events WHERE projectId = ? AND status = 'completed'
  `).get(id);

  const byCategory = db.prepare(`
    SELECT category, SUM(totalCost) as total FROM boq_items WHERE projectId = ? GROUP BY category
  `).all(id);

  return {
    totalBudget: project.totalBudget,
    actualCost: project.actualCost,
    boqTotal: boqTotal.total || 0,
    approvedCostDelta: approvedChanges.cost || 0,
    approvedDaysDelta: approvedChanges.days || 0,
    byCategory,
    variance: project.totalBudget - (project.actualCost || 0),
    completionPct: project.completionPct,
  };
}

module.exports = { getAll, getById, create, update, remove, getBudget };
