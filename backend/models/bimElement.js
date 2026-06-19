function getByProject(db, projectId) {
  return db.prepare('SELECT * FROM bim_elements WHERE projectId = ?').all(projectId);
}

function getById(db, id) {
  return db.prepare('SELECT * FROM bim_elements WHERE id = ?').get(id);
}

function create(db, data) {
  const stmt = db.prepare(`
    INSERT INTO bim_elements (projectId, type, name, material, width, height, depth, posX, posY, posZ, layer, unitCost)
    VALUES (@projectId, @type, @name, @material, @width, @height, @depth, @posX, @posY, @posZ, @layer, @unitCost)
  `);
  const result = stmt.run({
    projectId: data.projectId,
    type: data.type,
    name: data.name,
    material: data.material || null,
    width: data.width || 0,
    height: data.height || 0,
    depth: data.depth || 0,
    posX: data.posX || 0,
    posY: data.posY || 0,
    posZ: data.posZ || 0,
    layer: data.layer || 'architectural',
    unitCost: data.unitCost || 0,
  });
  return getById(db, result.lastInsertRowid);
}

module.exports = { getByProject, getById, create };
