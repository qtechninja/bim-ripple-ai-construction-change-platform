import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Share2, Download, FileText, Table, ExternalLink, CheckCircle, Clock, AlertTriangle, Building2 } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

function fmt(n) {
  if (!n) return '$0';
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
  return `$${n}`;
}

function Walkthrough3D({ elements }) {
  const rooms = elements.filter(e => e.type === 'room');
  return (
    <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 to-slate-900 h-56">
      <svg width="100%" height="100%" viewBox="0 0 500 224" preserveAspectRatio="xMidYMid meet">
        {/* Isometric grid base */}
        <defs>
          <linearGradient id="floorGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>
        </defs>
        <rect width="500" height="224" fill="url(#floorGrad)" />

        {/* Isometric room boxes */}
        {rooms.slice(0, 6).map((room, i) => {
          const col = i % 3;
          const row = Math.floor(i / 3);
          const bx = 80 + col * 120;
          const by = 60 + row * 80;
          const w = 90;
          const h = 50;
          const depth = 18;
          const hue = [210, 160, 280, 30, 180, 340][i % 6];
          const top = `hsl(${hue},60%,55%)`;
          const side = `hsl(${hue},50%,40%)`;
          const front = `hsl(${hue},55%,35%)`;

          return (
            <g key={room.id}>
              {/* Top face */}
              <polygon
                points={`${bx},${by} ${bx + w},${by} ${bx + w},${by + h} ${bx},${by + h}`}
                fill={top}
                fillOpacity="0.85"
              />
              {/* Right face */}
              <polygon
                points={`${bx + w},${by} ${bx + w + depth},${by - depth / 2} ${bx + w + depth},${by + h - depth / 2} ${bx + w},${by + h}`}
                fill={side}
                fillOpacity="0.85"
              />
              {/* Bottom face */}
              <polygon
                points={`${bx},${by + h} ${bx + w},${by + h} ${bx + w + depth},${by + h - depth / 2} ${bx + depth},${by + h + depth / 2}`}
                fill={front}
                fillOpacity="0.85"
              />
              {/* Room label */}
              <text x={bx + w / 2} y={by + h / 2} textAnchor="middle" dominantBaseline="middle" fontSize="8" fill="white" fontWeight="600" opacity="0.9">
                {room.name.length > 10 ? room.name.slice(0, 9) + '…' : room.name}
              </text>
            </g>
          );
        })}

        {/* Overlay text */}
        <text x="12" y="210" fontSize="9" fill="rgba(255,255,255,0.4)">Simplified 3D Walkthrough — Client View</text>
      </svg>

      <div className="absolute top-3 right-3">
        <span className="inline-flex items-center gap-1 px-2 py-1 bg-white/10 backdrop-blur-sm text-white text-xs rounded-lg border border-white/20">
          <Building2 size={11} />
          {rooms.length} rooms
        </span>
      </div>
    </div>
  );
}

function ChangeOrderRow({ change }) {
  const pendingCount = change.impacts.filter(i => i.status === 'pending').length;
  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0">
      <div>
        <p className="text-sm font-medium text-gray-900">
          {change.changeType.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}
        </p>
        {change.description && <p className="text-xs text-gray-400 mt-0.5 truncate max-w-xs">{change.description}</p>}
        <p className="text-xs text-gray-400 mt-0.5">{new Date(change.createdAt).toLocaleDateString()}</p>
      </div>
      <div className="flex items-center gap-3 flex-shrink-0">
        <div className="text-right">
          <p className={`text-sm font-bold ${change.totalCostImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
            {change.totalCostImpact >= 0 ? '+' : ''}${Math.abs(change.totalCostImpact).toLocaleString()}
          </p>
          <p className="text-xs text-gray-400">{change.totalDaysImpact >= 0 ? '+' : ''}{change.totalDaysImpact}d</p>
        </div>
        {pendingCount > 0 ? (
          <Badge variant="warning" size="xs">Pending {pendingCount}</Badge>
        ) : (
          <Badge variant="success" size="xs">Approved</Badge>
        )}
      </div>
    </div>
  );
}

export default function ClientPortal() {
  const [params] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(params.get('project') || '');
  const [elements, setElements] = useState([]);
  const [changes, setChanges] = useState([]);
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');
  const toast = useToast();

  useEffect(() => {
    api.get('/projects').then(r => {
      setProjects(r.data);
      if (!selectedProject && r.data.length > 0) setSelectedProject(String(r.data[0].id));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    Promise.all([
      api.get(`/projects/${selectedProject}/elements`),
      api.get(`/projects/${selectedProject}/changes`),
      api.get(`/projects/${selectedProject}/budget`),
    ]).then(([e, c, b]) => {
      setElements(e.data);
      setChanges(c.data);
      setBudget(b.data);
    }).catch(() => {});
  }, [selectedProject]);

  async function handleExport(type) {
    setExporting(type);
    try {
      const r = await api.post(`/projects/${selectedProject}/export`, { type });
      toast(`${type.toUpperCase()} export ready`, 'success');
      setTimeout(() => toast(`Link: ${r.data.url}`, 'success'), 800);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setExporting('');
    }
  }

  function copyPortalLink() {
    const link = `${window.location.origin}/portal?project=${selectedProject}`;
    navigator.clipboard.writeText(link).then(() => toast('Portal link copied to clipboard', 'success'));
  }

  const project = projects.find(p => String(p.id) === selectedProject);
  const pendingChanges = changes.filter(c => c.status === 'pending').length;
  const totalCostDelta = changes.reduce((s, c) => s + (c.approvedCostImpact || 0), 0);

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Client Portal</h1>
          <p className="text-sm text-gray-500 mt-1">Shareable view for your client — 3D walkthrough, progress, and change orders</p>
        </div>
        <button className="btn-secondary text-sm" onClick={copyPortalLink}>
          <Share2 size={14} className="mr-1.5" /> Share Portal
        </button>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-shrink-0">Project:</label>
        <select className="input-field max-w-xs" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* 3D walkthrough */}
      <div className="card card-body">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">3D Floor Plan — Client View</h2>
        <Walkthrough3D elements={elements} />
      </div>

      {/* Progress summary */}
      {project && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="card card-body">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={16} className="text-emerald-500" />
              <p className="text-sm font-semibold text-gray-700">Progress</p>
            </div>
            <div className="relative w-20 h-20 mx-auto">
              <svg viewBox="0 0 36 36" className="w-20 h-20 -rotate-90">
                <circle cx="18" cy="18" r="15.9" fill="none" stroke="#E2E8F0" strokeWidth="3" />
                <circle
                  cx="18" cy="18" r="15.9" fill="none"
                  stroke="#10B981" strokeWidth="3"
                  strokeDasharray={`${project.completionPct} ${100 - project.completionPct}`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-gray-900">{project.completionPct}%</span>
              </div>
            </div>
            <p className="text-xs text-gray-500 text-center mt-1">Complete</p>
          </div>

          <div className="card card-body">
            <div className="flex items-center gap-2 mb-2">
              <Clock size={16} className="text-amber-500" />
              <p className="text-sm font-semibold text-gray-700">Change Orders</p>
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-1">{changes.length}</p>
            <p className="text-xs text-gray-500 mt-1">
              {pendingChanges > 0 ? (
                <span className="text-amber-600 font-medium">{pendingChanges} pending approval</span>
              ) : (
                <span className="text-emerald-600 font-medium">All approved</span>
              )}
            </p>
          </div>

          <div className="card card-body">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={16} className={project.ragStatus === 'green' ? 'text-emerald-500' : project.ragStatus === 'amber' ? 'text-amber-500' : 'text-red-500'} />
              <p className="text-sm font-semibold text-gray-700">Budget Status</p>
            </div>
            <p className={`text-2xl font-bold mt-1 ${totalCostDelta >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {totalCostDelta >= 0 ? '+' : ''}{fmt(totalCostDelta)}
            </p>
            <p className="text-xs text-gray-500 mt-1">vs approved budget</p>
          </div>
        </div>
      )}

      {/* Pending change orders */}
      <div className="card card-body">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Change Order Log</h2>
        {changes.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-6">No change orders issued</p>
        ) : (
          <div>
            {changes.map(c => <ChangeOrderRow key={c.id} change={c} />)}
          </div>
        )}
      </div>

      {/* Export panel */}
      <div className="card card-body">
        <h2 className="text-sm font-semibold text-gray-700 mb-4 flex items-center gap-2">
          <Download size={15} /> One-Click Export
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 rounded-xl hover:border-primary-300 hover:bg-primary-50 transition-all duration-150"
            onClick={() => handleExport('boq')}
            disabled={!selectedProject || !!exporting}
          >
            <Table size={24} className="text-primary-600" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-800">BOQ Export</p>
              <p className="text-xs text-gray-400">Excel spreadsheet</p>
            </div>
            {exporting === 'boq' && <span className="text-xs text-primary-500">Generating...</span>}
          </button>

          <button
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 rounded-xl hover:border-primary-300 hover:bg-primary-50 transition-all duration-150"
            onClick={() => handleExport('estimate')}
            disabled={!selectedProject || !!exporting}
          >
            <FileText size={24} className="text-primary-600" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-800">Cost Estimate</p>
              <p className="text-xs text-gray-400">PDF report</p>
            </div>
            {exporting === 'estimate' && <span className="text-xs text-primary-500">Generating...</span>}
          </button>

          <button
            className="flex flex-col items-center gap-2 p-4 border border-gray-200 rounded-xl hover:border-primary-300 hover:bg-primary-50 transition-all duration-150"
            onClick={copyPortalLink}
            disabled={!selectedProject}
          >
            <ExternalLink size={24} className="text-primary-600" />
            <div className="text-center">
              <p className="text-sm font-semibold text-gray-800">Client Link</p>
              <p className="text-xs text-gray-400">Shareable portal URL</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
