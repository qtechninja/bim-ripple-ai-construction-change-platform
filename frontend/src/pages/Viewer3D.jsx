import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Layers, Plus, DoorOpen, Minus, Palette, Home, Loader2, CheckCircle, ArrowRight, Building2 } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import { useToast } from '../components/ui/Toast';

const LAYER_COLORS = {
  architectural: { fill: '#BFDBFE', stroke: '#3B82F6', label: 'Architectural' },
  hvac: { fill: '#D1FAE5', stroke: '#10B981', label: 'HVAC' },
  electrical: { fill: '#FEF3C7', stroke: '#F59E0B', label: 'Electrical' },
  fire: { fill: '#FEE2E2', stroke: '#EF4444', label: 'Fire Protection' },
};

const CHANGE_STAGES = [
  'Architectural', 'Structural', 'MEP', 'BOQ',
  'Budget', 'Schedule', 'Drawings', 'Clash Detection', 'Procurement', 'Client Comms',
];

const CHANGE_TYPES = [
  { id: 'add_room', label: 'Add Room', icon: Plus, desc: 'Insert a new room into the floor plan' },
  { id: 'add_door', label: 'Add Door', icon: DoorOpen, desc: 'Add a door opening to an existing wall' },
  { id: 'remove_wall', label: 'Remove Wall', icon: Minus, desc: 'Demolish a non-structural partition' },
  { id: 'change_material', label: 'Change Material', icon: Palette, desc: 'Swap finish specification for a surface' },
  { id: 'change_room_purpose', label: 'Change Room Purpose', icon: Home, desc: 'Re-designate function of an existing room' },
];

function FloorPlanSVG({ elements, activeLayers }) {
  const scale = 12;
  const offsetX = 40;
  const offsetY = 40;

  const visible = elements.filter(e => activeLayers.includes(e.layer));

  return (
    <svg width="100%" viewBox="0 0 560 320" className="rounded-xl">
      <rect width="560" height="320" fill="#F8FAFC" rx="8" />
      {/* Grid */}
      {Array.from({ length: 14 }, (_, i) => (
        <line key={`gx${i}`} x1={offsetX + i * 40} y1={offsetY - 10} x2={offsetX + i * 40} y2={280} stroke="#E2E8F0" strokeWidth="0.5" />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <line key={`gy${i}`} x1={offsetX - 10} y1={offsetY + i * 40} x2={520} y2={offsetY + i * 40} stroke="#E2E8F0" strokeWidth="0.5" />
      ))}

      {visible.map((el) => {
        const x = offsetX + (el.posX || 0) * scale;
        const y = offsetY + (el.posY || 0) * scale;
        const w = Math.max((el.width || 2) * scale, 8);
        const h = Math.max((el.depth || 2) * scale, 8);
        const { fill, stroke } = LAYER_COLORS[el.layer] || LAYER_COLORS.architectural;

        if (el.type === 'room') {
          return (
            <g key={el.id}>
              <rect x={x} y={y} width={w} height={h} fill={fill} stroke={stroke} strokeWidth="1.5" rx="2" fillOpacity="0.7" />
              <text x={x + w / 2} y={y + h / 2 - 5} textAnchor="middle" fontSize="7" fill="#374151" fontWeight="600" dominantBaseline="middle">
                {el.name.length > 14 ? el.name.slice(0, 12) + '…' : el.name}
              </text>
              {el.material && (
                <text x={x + w / 2} y={y + h / 2 + 7} textAnchor="middle" fontSize="5.5" fill="#6B7280" dominantBaseline="middle">
                  {el.material}
                </text>
              )}
            </g>
          );
        }
        if (el.type === 'wall') {
          return <rect key={el.id} x={x} y={y} width={w} height={4} fill={stroke} rx="1" opacity="0.8" />;
        }
        if (el.type === 'door') {
          return (
            <g key={el.id}>
              <rect x={x} y={y} width={w} height={4} fill="#6B7280" rx="1" />
              <path d={`M${x},${y} Q${x + 16},${y - 16} ${x + 16},${y}`} fill="none" stroke="#6B7280" strokeWidth="1" strokeDasharray="2,2" />
            </g>
          );
        }
        // Systems: circles
        const cx = x + 8;
        const cy = y + 8;
        return (
          <g key={el.id}>
            <circle cx={cx} cy={cy} r="7" fill={fill} stroke={stroke} strokeWidth="1.5" opacity="0.85" />
            <text x={cx} y={cy} textAnchor="middle" fontSize="5" fill={stroke} dominantBaseline="middle" fontWeight="700">
              {el.type === 'hvac' ? 'AC' : el.type === 'electrical' ? 'DB' : 'FP'}
            </text>
          </g>
        );
      })}

      {/* Legend */}
      <text x="10" y="12" fontSize="7" fill="#94A3B8">Floor Plan — {elements.filter(e => e.type === 'room').length} rooms</text>
    </svg>
  );
}

function ChangeTimeline({ stages, activeIdx }) {
  return (
    <div className="space-y-1.5">
      {stages.map((stage, i) => (
        <div key={stage} className="flex items-center gap-2">
          {i < activeIdx ? (
            <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />
          ) : i === activeIdx ? (
            <Loader2 size={14} className="text-primary-500 animate-spin flex-shrink-0" />
          ) : (
            <div className="w-3.5 h-3.5 rounded-full border border-gray-200 flex-shrink-0" />
          )}
          <div className={`flex-1 flex items-center justify-between`}>
            <span className={`text-xs ${i < activeIdx ? 'text-emerald-600 font-medium' : i === activeIdx ? 'text-primary-600 font-medium' : 'text-gray-400'}`}>
              {stage}
            </span>
            {i < activeIdx && (
              <span className="text-xs text-emerald-500 font-medium">✓</span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Viewer3D() {
  const [params] = useSearchParams();
  const projectId = params.get('project');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(projectId || '');
  const [elements, setElements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeLayers, setActiveLayers] = useState(['architectural', 'hvac', 'electrical', 'fire']);
  const [changeType, setChangeType] = useState('add_room');
  const [changeDesc, setChangeDesc] = useState('');
  const [rippling, setRippling] = useState(false);
  const [rippleStage, setRippleStage] = useState(-1);
  const [lastChange, setLastChange] = useState(null);
  const toast = useToast();

  useEffect(() => {
    api.get('/projects').then(r => {
      setProjects(r.data);
      if (!selectedProject && r.data.length > 0) setSelectedProject(String(r.data[0].id));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    api.get(`/projects/${selectedProject}/elements`)
      .then(r => setElements(r.data))
      .catch(() => setElements([]));
  }, [selectedProject]);

  function toggleLayer(layer) {
    setActiveLayers(prev => prev.includes(layer) ? prev.filter(l => l !== layer) : [...prev, layer]);
  }

  async function triggerChange() {
    if (!selectedProject) { toast('Select a project first', 'warning'); return; }
    setRippling(true);
    setRippleStage(0);
    setLastChange(null);

    let idx = 0;
    const interval = setInterval(() => {
      idx++;
      setRippleStage(idx);
      if (idx >= CHANGE_STAGES.length) {
        clearInterval(interval);
        api.post(`/projects/${selectedProject}/changes`, { changeType, description: changeDesc || undefined })
          .then(r => {
            setLastChange(r.data);
            setRippling(false);
            toast('AI ripple complete — review changes', 'success');
          })
          .catch(() => {
            setRippling(false);
            toast('Change created', 'success');
          });
      }
    }, 450);
  }

  if (loading) return <LoadingPage />;

  const project = projects.find(p => String(p.id) === String(selectedProject));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">3D Viewer</h1>
          <p className="text-sm text-gray-500 mt-1">Visualise your BIM model and trigger design changes</p>
        </div>
        {lastChange && (
          <Link to={`/changes?project=${selectedProject}`} className="btn-primary text-sm">
            Review Changes <ArrowRight size={14} className="ml-1" />
          </Link>
        )}
      </div>

      {/* Project selector */}
      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-shrink-0">Project:</label>
        <select className="input-field max-w-xs" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          <option value="">Select project...</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {project && (
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span>{project.squareMetres.toLocaleString()}m²</span>
            <span>·</span>
            <span>{project.roomCount} rooms</span>
            <span>·</span>
            <span>{project.systemCount} systems</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 3D floor plan */}
        <div className="lg:col-span-2 space-y-4">
          <div className="card card-body">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                <Layers size={15} /> Layer Toggles
              </h2>
              <span className="text-xs text-gray-400">{elements.length} elements loaded</span>
            </div>
            <div className="flex flex-wrap gap-2 mb-4">
              {Object.entries(LAYER_COLORS).map(([layer, { stroke, label }]) => (
                <button
                  key={layer}
                  onClick={() => toggleLayer(layer)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150 ${
                    activeLayers.includes(layer)
                      ? 'text-white'
                      : 'bg-white text-gray-500 border-gray-200 opacity-50'
                  }`}
                  style={activeLayers.includes(layer) ? { backgroundColor: stroke, borderColor: stroke } : {}}
                >
                  <span className="w-2 h-2 rounded-full bg-white/80" />
                  {label}
                </button>
              ))}
            </div>

            {elements.length > 0 ? (
              <FloorPlanSVG elements={elements} activeLayers={activeLayers} />
            ) : (
              <div className="h-48 rounded-xl bg-gray-100 flex items-center justify-center">
                <div className="text-center">
                  <Building2 size={32} className="text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-400">{selectedProject ? 'No elements loaded' : 'Select a project to view'}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Change toolbar + ripple */}
        <div className="space-y-4">
          <div className="card card-body">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Design Change Toolbar</h2>
            <div className="space-y-2">
              {CHANGE_TYPES.map(ct => (
                <button
                  key={ct.id}
                  onClick={() => setChangeType(ct.id)}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all duration-150 ${
                    changeType === ct.id
                      ? 'border-primary-300 bg-primary-50 text-primary-700'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                  }`}
                >
                  <ct.icon size={16} className="flex-shrink-0" />
                  <div>
                    <p className="text-xs font-semibold">{ct.label}</p>
                    <p className="text-xs text-gray-400 leading-tight mt-0.5">{ct.desc}</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-3">
              <label className="text-xs font-medium text-gray-600 block mb-1">Description (optional)</label>
              <textarea
                className="input-field text-xs resize-none"
                rows={2}
                placeholder="Brief description of the change..."
                value={changeDesc}
                onChange={e => setChangeDesc(e.target.value)}
              />
            </div>

            <button
              className="btn-primary w-full mt-3"
              onClick={triggerChange}
              disabled={rippling || !selectedProject}
            >
              {rippling ? (
                <><Loader2 size={15} className="animate-spin mr-1.5" /> Rippling...</>
              ) : (
                'Trigger AI Ripple'
              )}
            </button>
          </div>

          {/* Ripple timeline */}
          {(rippling || lastChange) && (
            <div className="card card-body">
              <h3 className="text-xs font-semibold text-gray-700 uppercase tracking-wide mb-3">
                {rippling ? 'AI Ripple in Progress' : 'Ripple Complete'}
              </h3>
              <ChangeTimeline stages={CHANGE_STAGES} activeIdx={rippling ? rippleStage : CHANGE_STAGES.length} />
              {lastChange && !rippling && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <p className="text-xs text-gray-500 mb-1">
                    <span className="font-semibold text-gray-700">{lastChange.impacts?.length || 0}</span> AI updates generated
                  </p>
                  <p className="text-xs text-gray-500">
                    Cost impact: <span className={`font-semibold ${lastChange.totalCostImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {lastChange.totalCostImpact >= 0 ? '+' : ''}${Math.abs(lastChange.totalCostImpact).toLocaleString()}
                    </span>
                  </p>
                  <p className="text-xs text-gray-500">
                    Schedule: <span className={`font-semibold ${lastChange.totalDaysImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      {lastChange.totalDaysImpact >= 0 ? '+' : ''}{lastChange.totalDaysImpact} days
                    </span>
                  </p>
                  <Link to={`/changes?project=${selectedProject}`} className="text-xs text-primary-600 font-medium mt-2 block hover:underline">
                    Review & approve changes →
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
