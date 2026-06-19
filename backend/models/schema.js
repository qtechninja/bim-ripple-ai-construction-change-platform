function createSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'active',
      squareMetres REAL NOT NULL DEFAULT 0,
      roomCount INTEGER NOT NULL DEFAULT 0,
      systemCount INTEGER NOT NULL DEFAULT 0,
      totalBudget REAL NOT NULL DEFAULT 0,
      actualCost REAL NOT NULL DEFAULT 0,
      completionPct INTEGER NOT NULL DEFAULT 0,
      ragStatus TEXT NOT NULL DEFAULT 'green',
      createdAt TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS bim_elements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER NOT NULL,
      type TEXT NOT NULL,
      name TEXT NOT NULL,
      material TEXT,
      width REAL,
      height REAL,
      depth REAL,
      posX REAL,
      posY REAL,
      posZ REAL,
      layer TEXT NOT NULL DEFAULT 'architectural',
      unitCost REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS change_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER NOT NULL,
      changeType TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      totalCostImpact REAL NOT NULL DEFAULT 0,
      totalDaysImpact INTEGER NOT NULL DEFAULT 0,
      approvedCostImpact REAL NOT NULL DEFAULT 0,
      approvedDaysImpact INTEGER NOT NULL DEFAULT 0,
      createdAt TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS change_impacts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      changeEventId INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      costImpact REAL NOT NULL DEFAULT 0,
      daysImpact INTEGER NOT NULL DEFAULT 0,
      confidence INTEGER NOT NULL DEFAULT 80,
      status TEXT NOT NULL DEFAULT 'pending',
      FOREIGN KEY (changeEventId) REFERENCES change_events(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS boq_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT NOT NULL DEFAULT 'ea',
      unitCost REAL NOT NULL DEFAULT 0,
      totalCost REAL NOT NULL DEFAULT 0,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS procurement_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      projectId INTEGER NOT NULL,
      description TEXT NOT NULL,
      supplier TEXT,
      poNumber TEXT,
      status TEXT NOT NULL DEFAULT 'pending',
      value REAL NOT NULL DEFAULT 0,
      orderDate TEXT,
      deliveryDate TEXT,
      FOREIGN KEY (projectId) REFERENCES projects(id) ON DELETE CASCADE
    );
  `);
}

module.exports = { createSchema };
