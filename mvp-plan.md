# MVP Plan: BIM Ripple — AI Construction Change Platform

## Description
Browser-based BIM change management demo where any design change (add room, remove wall, swap material) triggers an animated AI ripple effect that updates architectural elements, MEP systems, BOQ, budget, and schedule in real time — with a human-in-the-loop review panel to accept or reject each AI decision.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS + Three.js (3D viewer)
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. BIM project creation — drag-and-drop IFC/RVT upload (mock parser) that extracts and displays room count, total m², system count, and renders a colour-coded 3D floor plan via Three.js with layer toggles for Architectural, HVAC, Electrical, and Fire Protection
2. Design change toolbar — Add Room, Add Door, Remove Wall, Change Material, Change Room Purpose; each change triggers a live animated progress timeline showing 10 cascading update stages (Architectural → Structural → MEP → BOQ → Budget → Schedule → Drawings → Clash Detection → Procurement → Client Comms)
3. AI change review panel — all AI-generated updates grouped by category with per-item confidence badge, cost/time impact chip, and individual Accept / Edit / Reject buttons plus Approve All; running totals for budget delta and schedule delta update as user approves
4. Project Manager dashboard — budget vs actuals bar chart, Gantt-style schedule with critical path highlight, procurement status table (PO raised / delivered / installed), and RAG status indicators per project
5. One-click export — BOQ as Excel, Cost Estimate as PDF, and a shareable Client Portal link showing a simplified 3D walkthrough, progress percentage, and pending change-order approvals

## Pages
- Dashboard
- Upload BIM
- 3D Viewer
- Change Review
- Project Manager
- Client Portal

## API Endpoints
- GET /api/projects
- POST /api/projects
- GET /api/projects/:id
- GET /api/projects/:id/elements
- POST /api/projects/:id/changes
- GET /api/projects/:id/changes
- PUT /api/changes/:changeId
- GET /api/projects/:id/boq
- GET /api/projects/:id/budget
- POST /api/projects/:id/export

## Data Models
### Project
Fields: id, name, status, squareMetres, roomCount, systemCount, totalBudget, createdAt

### BIMElement
Fields: id, projectId, type, name, material, width, height, depth, posX, posY, posZ, unitCost

### ChangeEvent
Fields: id, projectId, changeType, status, totalCostImpact, totalDaysImpact, createdAt

### ChangeImpact
Fields: id, changeEventId, category, description, costImpact, daysImpact, confidence, status

### BOQItem
Fields: id, projectId, category, description, quantity, unit, unitCost, totalCost
