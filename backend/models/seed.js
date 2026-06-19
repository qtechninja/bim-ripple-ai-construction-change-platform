function seedDatabase(db) {
  const projectCount = db.prepare('SELECT COUNT(*) as count FROM projects').get();
  if (projectCount.count > 0) return;

  // Projects
  const insertProject = db.prepare(`
    INSERT INTO projects (name, status, squareMetres, roomCount, systemCount, totalBudget, actualCost, completionPct, ragStatus, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const p1 = insertProject.run('Westfield Tower — Level 12 Fitout', 'active', 2840, 18, 42, 4200000, 2150000, 55, 'amber', '2025-11-01');
  const p2 = insertProject.run('Sydney Metro Station — Platform Level', 'active', 6120, 9, 87, 12800000, 9600000, 75, 'green', '2025-09-15');
  const p3 = insertProject.run('Barangaroo Residential — Block C', 'review', 1980, 24, 31, 3100000, 980000, 32, 'red', '2026-01-10');

  // BIM Elements — Project 1
  const insertElement = db.prepare(`
    INSERT INTO bim_elements (projectId, type, name, material, width, height, depth, posX, posY, posZ, layer, unitCost)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const p1id = p1.lastInsertRowid;
  const p2id = p2.lastInsertRowid;
  const p3id = p3.lastInsertRowid;

  const p1Elements = [
    [p1id, 'room', 'Board Room', 'Concrete', 12, 3, 9, 0, 0, 0, 'architectural', 850],
    [p1id, 'room', 'Open Plan Office A', 'Concrete', 24, 3, 18, 12, 0, 0, 'architectural', 650],
    [p1id, 'room', 'Reception', 'Marble', 8, 3, 6, 36, 0, 0, 'architectural', 1200],
    [p1id, 'room', 'Server Room', 'Raised Floor', 6, 3, 5, 0, 9, 0, 'architectural', 2100],
    [p1id, 'room', 'Meeting Room A', 'Carpet', 7, 3, 6, 6, 9, 0, 'architectural', 750],
    [p1id, 'room', 'Meeting Room B', 'Carpet', 7, 3, 6, 13, 9, 0, 'architectural', 750],
    [p1id, 'wall', 'North Facade', 'Glazing', 42, 3, 0.2, 0, 0, 0, 'architectural', 3200],
    [p1id, 'wall', 'Core Wall 1', 'Concrete', 8, 3, 0.3, 20, 0, 0, 'architectural', 420],
    [p1id, 'door', 'Entry Door', 'Aluminium', 1.2, 2.1, 0.1, 0, 0, 0, 'architectural', 1800],
    [p1id, 'hvac', 'AHU-L12-01', 'Steel', 2, 1.5, 1, 5, 5, 3, 'hvac', 8500],
    [p1id, 'hvac', 'FCU-01 — Board Room', 'Steel', 0.8, 0.3, 0.6, 6, 6, 2.7, 'hvac', 1200],
    [p1id, 'hvac', 'FCU-02 — Office A', 'Steel', 0.8, 0.3, 0.6, 18, 6, 2.7, 'hvac', 1200],
    [p1id, 'electrical', 'DB-L12-MAIN', 'Steel', 0.6, 1.8, 0.2, 2, 2, 0, 'electrical', 4500],
    [p1id, 'electrical', 'Lighting Circuit 1', 'Copper', 0, 0, 0, 0, 0, 2.7, 'electrical', 180],
    [p1id, 'fire', 'Sprinkler Head 1', 'Brass', 0.05, 0.05, 0.05, 3, 3, 2.9, 'fire', 95],
    [p1id, 'fire', 'Sprinkler Head 2', 'Brass', 0.05, 0.05, 0.05, 9, 3, 2.9, 'fire', 95],
    [p1id, 'fire', 'Fire Alarm Panel', 'Steel', 0.5, 0.8, 0.15, 1, 0, 1.5, 'fire', 2800],
  ];

  const p2Elements = [
    [p2id, 'room', 'Platform Hall', 'Concrete', 80, 8, 20, 0, 0, 0, 'architectural', 320],
    [p2id, 'room', 'Concourse Level', 'Terrazzo', 60, 4, 30, 0, 20, 0, 'architectural', 480],
    [p2id, 'room', 'Fare Control', 'Steel Panel', 12, 4, 8, 0, 50, 0, 'architectural', 920],
    [p2id, 'hvac', 'Platform HVAC Unit 1', 'Steel', 4, 2, 3, 10, 5, 7, 'hvac', 42000],
    [p2id, 'hvac', 'Platform HVAC Unit 2', 'Steel', 4, 2, 3, 50, 5, 7, 'hvac', 42000],
    [p2id, 'electrical', 'HV Switchboard', 'Steel', 2, 2.2, 0.8, 5, 55, 0, 'electrical', 85000],
    [p2id, 'fire', 'Fire Suppression Zone A', 'Various', 80, 8, 20, 0, 0, 7, 'fire', 65000],
  ];

  const p3Elements = [
    [p3id, 'room', 'Apartment 301', 'Concrete', 10, 2.7, 8, 0, 0, 0, 'architectural', 580],
    [p3id, 'room', 'Apartment 302', 'Concrete', 10, 2.7, 8, 10, 0, 0, 'architectural', 580],
    [p3id, 'room', 'Common Corridor', 'Tile', 2, 2.7, 20, 20, 0, 0, 'architectural', 280],
    [p3id, 'hvac', 'Split System 301', 'Steel', 0.9, 0.3, 0.3, 5, 5, 2.6, 'hvac', 3200],
    [p3id, 'electrical', 'DB-L3-MAIN', 'Steel', 0.4, 1.2, 0.15, 20.5, 1, 1, 'electrical', 2800],
    [p3id, 'fire', 'Sprinkler Zone L3', 'Brass', 0, 0, 0, 0, 0, 2.6, 'fire', 12000],
  ];

  [...p1Elements, ...p2Elements, ...p3Elements].forEach(e => insertElement.run(...e));

  // Change Events
  const insertChange = db.prepare(`
    INSERT INTO change_events (projectId, changeType, description, status, totalCostImpact, totalDaysImpact, approvedCostImpact, approvedDaysImpact, createdAt)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertImpact = db.prepare(`
    INSERT INTO change_impacts (changeEventId, category, description, costImpact, daysImpact, confidence, status)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const ce1 = insertChange.run(p1id, 'add_room', 'Add collaborative breakout space between Meeting Rooms A & B', 'completed', 48500, 12, 39200, 9, '2026-02-10');
  const ce2 = insertChange.run(p1id, 'change_material', 'Upgrade reception flooring from carpet to marble', 'pending', 22000, 5, 0, 0, '2026-03-01');
  const ce3 = insertChange.run(p2id, 'remove_wall', 'Remove temporary partition at eastern concourse end', 'completed', -8200, -3, -8200, -3, '2026-01-20');
  const ce4 = insertChange.run(p3id, 'change_room_purpose', 'Convert storage room 310 to home office', 'pending', 14800, 7, 0, 0, '2026-04-05');

  const ce1id = ce1.lastInsertRowid;
  const ce2id = ce2.lastInsertRowid;
  const ce3id = ce3.lastInsertRowid;
  const ce4id = ce4.lastInsertRowid;

  const impacts = [
    // CE1 impacts (completed)
    [ce1id, 'Architectural', 'Revise floor plan drawings to include new 28m² breakout space', 12000, 3, 92, 'accepted'],
    [ce1id, 'Structural', 'Verify slab loading for additional furniture load 2.5kPa', 3500, 1, 88, 'accepted'],
    [ce1id, 'MEP', 'Extend HVAC zone to cover new breakout area — add 1 FCU', 8200, 2, 95, 'accepted'],
    [ce1id, 'BOQ', 'Add 28m² carpet, 1× power module, 2× data points', 6800, 1, 90, 'rejected'],
    [ce1id, 'Budget', 'Revised project budget +$48,500 including 15% contingency', 48500, 0, 85, 'accepted'],
    [ce1id, 'Schedule', 'Programme adjusted — breakout fit-out concurrent with office A', 0, 12, 78, 'accepted'],
    [ce1id, 'Drawings', 'Issue RFI-042 to architect for approval of revised floor plan', 1200, 2, 91, 'accepted'],
    [ce1id, 'Procurement', 'Source additional Milliken carpet tiles — 35m² (10% waste)', 4200, 3, 86, 'accepted'],
    // CE2 impacts (pending)
    [ce2id, 'Architectural', 'Update material schedule — reception area marble specification', 1800, 1, 94, 'pending'],
    [ce2id, 'Structural', 'Assess subfloor prep for 20mm marble on existing slab', 4200, 2, 82, 'pending'],
    [ce2id, 'BOQ', 'Remove 45m² carpet, supply & lay 45m² Calacatta marble 20mm', 14500, 3, 91, 'pending'],
    [ce2id, 'Budget', 'Net cost increase $22,000 after carpet credit $3,200', 22000, 0, 88, 'pending'],
    [ce2id, 'Schedule', 'Marble installation requires 3-day cure — adjust programme', 0, 5, 79, 'pending'],
    // CE3 impacts (completed)
    [ce3id, 'Architectural', 'Remove partition wall from drawings — Issue Rev C', -2000, -1, 96, 'accepted'],
    [ce3id, 'Structural', 'Confirm partition was non-structural — no load path change', 0, -1, 99, 'accepted'],
    [ce3id, 'MEP', 'Relocate power outlet from removed wall to adjacent column', -800, 0, 87, 'accepted'],
    [ce3id, 'BOQ', 'Credit: remove 8 LM of 75mm steel stud partition + plasterboard', -5400, -1, 93, 'accepted'],
    // CE4 impacts (pending)
    [ce4id, 'Architectural', 'Redesign storage room 310 layout for office use — desk, shelving', 3200, 2, 89, 'pending'],
    [ce4id, 'Electrical', 'Add 4× double GPO, 2× data points, upgrade lighting to LED panel', 4800, 2, 92, 'pending'],
    [ce4id, 'MEP', 'Extend split system refrigerant pipe to storage room 310', 2900, 1, 85, 'pending'],
    [ce4id, 'Budget', 'Total change cost $14,800 including materials, labour, margin', 14800, 0, 87, 'pending'],
    [ce4id, 'Schedule', 'Works to be completed during owner vacated period — week 18', 0, 7, 81, 'pending'],
  ];

  impacts.forEach(i => insertImpact.run(...i));

  // BOQ Items
  const insertBOQ = db.prepare(`
    INSERT INTO boq_items (projectId, category, description, quantity, unit, unitCost, totalCost)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const boqItems = [
    // Project 1 BOQ
    [p1id, 'Preliminaries', 'Site establishment and project management', 1, 'sum', 185000, 185000],
    [p1id, 'Preliminaries', 'Hoarding and dust control', 1, 'sum', 22000, 22000],
    [p1id, 'Architectural', 'Demountable partitions — 13mm double-skin', 280, 'm²', 320, 89600],
    [p1id, 'Architectural', 'Carpet tiles — Interface Human Nature collection', 1850, 'm²', 85, 157250],
    [p1id, 'Architectural', 'Suspended ceiling — 600×600 Armstrong tegular', 2200, 'm²', 95, 209000],
    [p1id, 'Architectural', 'Reception joinery — custom marble-topped desk', 1, 'sum', 48000, 48000],
    [p1id, 'Architectural', 'Glazed office fronts — single glazed aluminium', 120, 'm²', 850, 102000],
    [p1id, 'Mechanical', 'Air handling unit AHU-L12-01', 1, 'ea', 48500, 48500],
    [p1id, 'Mechanical', 'Fan coil units — 600 CFM', 14, 'ea', 2800, 39200],
    [p1id, 'Mechanical', 'Ductwork supply and return', 1, 'sum', 95000, 95000],
    [p1id, 'Electrical', 'Main distribution board MDB-L12', 1, 'ea', 24000, 24000],
    [p1id, 'Electrical', 'LED linear lighting system', 2840, 'm²', 65, 184600],
    [p1id, 'Electrical', 'Power outlets — 10A double GPO', 240, 'ea', 185, 44400],
    [p1id, 'Electrical', 'Data cabling — Cat6A to each workstation', 320, 'pt', 320, 102400],
    [p1id, 'Fire Services', 'Wet pipe sprinkler system', 2840, 'm²', 32, 90880],
    [p1id, 'Fire Services', 'Fire alarm detection devices', 48, 'ea', 420, 20160],
    [p1id, 'Fire Services', 'Emergency luminaires', 36, 'ea', 580, 20880],
    // Project 2 BOQ
    [p2id, 'Preliminaries', 'Station site management and safety', 1, 'sum', 850000, 850000],
    [p2id, 'Architectural', 'Terrazzo flooring — concourse level', 1800, 'm²', 480, 864000],
    [p2id, 'Architectural', 'Glazed facade panels', 420, 'm²', 1200, 504000],
    [p2id, 'Mechanical', 'Platform ventilation HVAC units', 2, 'ea', 85000, 170000],
    [p2id, 'Electrical', 'HV switchboard and distribution', 1, 'sum', 380000, 380000],
    [p2id, 'Fire Services', 'Fire suppression system — full station', 1, 'sum', 320000, 320000],
    // Project 3 BOQ
    [p3id, 'Preliminaries', 'Project management — residential block C', 1, 'sum', 65000, 65000],
    [p3id, 'Architectural', 'Apartment fitout — L3 units (12 off)', 12, 'ea', 85000, 1020000],
    [p3id, 'Mechanical', 'Split system air conditioning per apartment', 12, 'ea', 4800, 57600],
    [p3id, 'Electrical', 'Apartment electrical fitout', 12, 'ea', 12000, 144000],
    [p3id, 'Fire Services', 'Sprinkler system — Level 3', 1, 'sum', 48000, 48000],
  ];

  boqItems.forEach(b => insertBOQ.run(...b));

  // Procurement
  const insertProcurement = db.prepare(`
    INSERT INTO procurement_items (projectId, description, supplier, poNumber, status, value, orderDate, deliveryDate)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const procurement = [
    [p1id, 'Armstrong Suspended Ceiling Tiles', 'Armstrong World Industries', 'PO-2026-0041', 'delivered', 209000, '2026-01-15', '2026-03-01'],
    [p1id, 'Interface Carpet Tiles — Human Nature', 'Interface Inc.', 'PO-2026-0042', 'po_raised', 157250, '2026-02-01', '2026-04-15'],
    [p1id, 'Daikin Fan Coil Units (14 off)', 'Daikin Australia', 'PO-2026-0043', 'installed', 39200, '2025-12-10', '2026-02-14'],
    [p1id, 'LED Linear Lighting System', 'Zumtobel Lighting', 'PO-2026-0044', 'po_raised', 184600, '2026-02-20', '2026-04-30'],
    [p1id, 'Main Distribution Board', 'Schneider Electric', 'PO-2026-0045', 'delivered', 24000, '2026-01-05', '2026-02-28'],
    [p2id, 'Platform HVAC Units (2 off)', 'Carrier HVAC', 'PO-2025-0190', 'installed', 170000, '2025-08-01', '2025-11-15'],
    [p2id, 'Terrazzo Flooring System', 'National Terrazzo', 'PO-2025-0191', 'delivered', 864000, '2025-09-01', '2026-01-30'],
    [p2id, 'HV Switchboard Package', 'ABB Australia', 'PO-2025-0192', 'installed', 380000, '2025-07-15', '2025-12-01'],
    [p3id, 'Apartment Kitchen Joinery (12 off)', 'Polytec Joinery', 'PO-2026-0101', 'pending', 240000, null, null],
    [p3id, 'Bathroom Tiles — Rectified Porcelain', 'Beaumont Tiles', 'PO-2026-0102', 'po_raised', 96000, '2026-03-15', '2026-05-30'],
    [p3id, 'Split Systems (12 off)', 'Mitsubishi Electric', 'PO-2026-0103', 'pending', 57600, null, null],
  ];

  procurement.forEach(p => insertProcurement.run(...p));

  console.log('Database seeded with sample data.');
}

module.exports = { seedDatabase };
