function getByProject(db, projectId) {
  const events = db.prepare('SELECT * FROM change_events WHERE projectId = ? ORDER BY createdAt DESC').all(projectId);
  return events.map(e => ({
    ...e,
    impacts: db.prepare('SELECT * FROM change_impacts WHERE changeEventId = ?').all(e.id),
  }));
}

function getById(db, id) {
  const event = db.prepare('SELECT * FROM change_events WHERE id = ?').get(id);
  if (!event) return null;
  event.impacts = db.prepare('SELECT * FROM change_impacts WHERE changeEventId = ?').all(id);
  return event;
}

function create(db, projectId, data) {
  const impacts = generateImpacts(data.changeType, data.description);
  const totalCostImpact = impacts.reduce((s, i) => s + i.costImpact, 0);
  const totalDaysImpact = impacts.reduce((s, i) => s + i.daysImpact, 0);

  const stmt = db.prepare(`
    INSERT INTO change_events (projectId, changeType, description, status, totalCostImpact, totalDaysImpact)
    VALUES (?, ?, ?, 'pending', ?, ?)
  `);
  const result = stmt.run(projectId, data.changeType, data.description || '', totalCostImpact, totalDaysImpact);
  const eventId = result.lastInsertRowid;

  const insertImpact = db.prepare(`
    INSERT INTO change_impacts (changeEventId, category, description, costImpact, daysImpact, confidence, status)
    VALUES (?, ?, ?, ?, ?, ?, 'pending')
  `);
  impacts.forEach(i => insertImpact.run(eventId, i.category, i.description, i.costImpact, i.daysImpact, i.confidence));

  return getById(db, eventId);
}

function updateImpact(db, changeId, impactId, status) {
  db.prepare('UPDATE change_impacts SET status = ? WHERE id = ? AND changeEventId = ?').run(status, impactId, changeId);

  const impacts = db.prepare('SELECT * FROM change_impacts WHERE changeEventId = ?').all(changeId);
  const allResolved = impacts.every(i => i.status !== 'pending');

  if (allResolved) {
    const accepted = impacts.filter(i => i.status === 'accepted');
    const approvedCost = accepted.reduce((s, i) => s + i.costImpact, 0);
    const approvedDays = accepted.reduce((s, i) => s + i.daysImpact, 0);
    db.prepare(`UPDATE change_events SET status = 'completed', approvedCostImpact = ?, approvedDaysImpact = ? WHERE id = ?`)
      .run(approvedCost, approvedDays, changeId);
  }

  return getById(db, changeId);
}

function approveAll(db, changeId) {
  db.prepare("UPDATE change_impacts SET status = 'accepted' WHERE changeEventId = ? AND status = 'pending'").run(changeId);
  const impacts = db.prepare('SELECT * FROM change_impacts WHERE changeEventId = ?').all(changeId);
  const approvedCost = impacts.filter(i => i.status === 'accepted').reduce((s, i) => s + i.costImpact, 0);
  const approvedDays = impacts.filter(i => i.status === 'accepted').reduce((s, i) => s + i.daysImpact, 0);
  db.prepare("UPDATE change_events SET status = 'completed', approvedCostImpact = ?, approvedDaysImpact = ? WHERE id = ?")
    .run(approvedCost, approvedDays, changeId);
  return getById(db, changeId);
}

function generateImpacts(changeType, description) {
  const templates = {
    add_room: [
      { category: 'Architectural', description: 'Revise floor plan drawings to incorporate new room', costImpact: 12000, daysImpact: 3, confidence: 92 },
      { category: 'Structural', description: 'Assess slab loading and partition support requirements', costImpact: 3500, daysImpact: 1, confidence: 87 },
      { category: 'MEP', description: 'Extend HVAC, electrical and data services to new room', costImpact: 9800, daysImpact: 2, confidence: 90 },
      { category: 'BOQ', description: 'Add partition walls, ceiling, flooring and joinery to BOQ', costImpact: 18500, daysImpact: 1, confidence: 85 },
      { category: 'Budget', description: 'Revised budget including 15% contingency on new works', costImpact: 43800, daysImpact: 0, confidence: 83 },
      { category: 'Schedule', description: 'Construction programme extended for new room fitout', costImpact: 0, daysImpact: 8, confidence: 78 },
      { category: 'Drawings', description: 'Issue revised architectural and services drawings for approval', costImpact: 2200, daysImpact: 2, confidence: 94 },
      { category: 'Clash Detection', description: 'BIM clash detection run to confirm no service conflicts', costImpact: 800, daysImpact: 1, confidence: 96 },
      { category: 'Procurement', description: 'Source additional materials — lead time 3 weeks', costImpact: 5200, daysImpact: 3, confidence: 81 },
      { category: 'Client Comms', description: 'Issue change order documentation to client for approval', costImpact: 400, daysImpact: 1, confidence: 99 },
    ],
    add_door: [
      { category: 'Architectural', description: 'Update door schedule and floor plan with new door position', costImpact: 1800, daysImpact: 1, confidence: 95 },
      { category: 'Structural', description: 'Verify wall can accommodate new opening — lintel check', costImpact: 1200, daysImpact: 1, confidence: 88 },
      { category: 'BOQ', description: 'Supply and install door frame, leaf, hardware and architraves', costImpact: 3200, daysImpact: 1, confidence: 93 },
      { category: 'Budget', description: 'Minor cost increase for new door — within contingency', costImpact: 6200, daysImpact: 0, confidence: 90 },
      { category: 'Schedule', description: 'Door installation adds 2 days to affected partition work', costImpact: 0, daysImpact: 2, confidence: 85 },
      { category: 'Drawings', description: 'Reissue affected elevation drawings', costImpact: 600, daysImpact: 1, confidence: 97 },
      { category: 'Clash Detection', description: 'Confirm no services conflict with new door swing zone', costImpact: 200, daysImpact: 0, confidence: 98 },
      { category: 'Procurement', description: 'Order door to match existing hardware specification', costImpact: 1800, daysImpact: 2, confidence: 90 },
      { category: 'Client Comms', description: 'Issue RFI and change order to client', costImpact: 200, daysImpact: 0, confidence: 99 },
    ],
    remove_wall: [
      { category: 'Architectural', description: 'Remove wall from floor plan and update all affected drawings', costImpact: -1800, daysImpact: -1, confidence: 95 },
      { category: 'Structural', description: 'Engineer to confirm wall is non-structural and no load path affected', costImpact: 2200, daysImpact: 2, confidence: 90 },
      { category: 'MEP', description: 'Cap off and relocate any services running through removed wall', costImpact: 1500, daysImpact: 1, confidence: 82 },
      { category: 'BOQ', description: 'Credit for removed partitions — deduct wall area from BOQ', costImpact: -4800, daysImpact: -2, confidence: 94 },
      { category: 'Budget', description: 'Net saving after demolition labour and make-good', costImpact: -3100, daysImpact: 0, confidence: 86 },
      { category: 'Schedule', description: 'Demolition works can proceed ahead of adjacent activities', costImpact: 0, daysImpact: -3, confidence: 80 },
      { category: 'Drawings', description: 'Reissue floor plan and affected elevations', costImpact: 800, daysImpact: 1, confidence: 96 },
      { category: 'Clash Detection', description: 'Rerun clash detection with updated model', costImpact: 400, daysImpact: 1, confidence: 97 },
    ],
    change_material: [
      { category: 'Architectural', description: 'Update material schedule and finish board with new specification', costImpact: 1200, daysImpact: 1, confidence: 96 },
      { category: 'BOQ', description: 'Remove existing material allowance, add new material at revised rate', costImpact: 12000, daysImpact: 1, confidence: 89 },
      { category: 'Budget', description: 'Revised budget reflecting material cost differential', costImpact: 13200, daysImpact: 0, confidence: 87 },
      { category: 'Schedule', description: 'Specialist material may require additional installation time', costImpact: 0, daysImpact: 4, confidence: 75 },
      { category: 'Drawings', description: 'Reissue finishes schedule and affected detail drawings', costImpact: 600, daysImpact: 1, confidence: 98 },
      { category: 'Procurement', description: 'Source revised material — check lead time with supplier', costImpact: 2400, daysImpact: 3, confidence: 84 },
      { category: 'Client Comms', description: 'Obtain client sign-off on material sample before order', costImpact: 0, daysImpact: 2, confidence: 99 },
    ],
    change_room_purpose: [
      { category: 'Architectural', description: 'Redesign room layout for new purpose — revised floor plan', costImpact: 3200, daysImpact: 2, confidence: 91 },
      { category: 'MEP', description: 'Review and upgrade HVAC, electrical and data for new use', costImpact: 8500, daysImpact: 2, confidence: 86 },
      { category: 'BOQ', description: 'Revise fitout scope for new room purpose — new finishes and joinery', costImpact: 15000, daysImpact: 2, confidence: 83 },
      { category: 'Budget', description: 'Additional fitout cost over and above base specification', costImpact: 26700, daysImpact: 0, confidence: 80 },
      { category: 'Schedule', description: 'Extended programme for revised fitout works', costImpact: 0, daysImpact: 7, confidence: 77 },
      { category: 'Drawings', description: 'Issue new room layout drawings and services plans', costImpact: 1800, daysImpact: 2, confidence: 93 },
      { category: 'Clash Detection', description: 'Recheck MEP routing conflicts with revised room layout', costImpact: 600, daysImpact: 1, confidence: 95 },
      { category: 'Procurement', description: 'Source specialist joinery and equipment for new purpose', costImpact: 4200, daysImpact: 5, confidence: 79 },
      { category: 'Client Comms', description: 'Brief client on scope change and obtain approval', costImpact: 200, daysImpact: 1, confidence: 99 },
    ],
  };

  return templates[changeType] || templates['add_room'];
}

module.exports = { getByProject, getById, create, updateImpact, approveAll };
