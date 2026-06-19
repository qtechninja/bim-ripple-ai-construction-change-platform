import { useState, useEffect } from 'react';
import { BarChart3, Package, AlertTriangle } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

function fmt(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
  return `$${n}`;
}

function BudgetBar({ category, budget, actual }) {
  const max = Math.max(budget, actual) * 1.1;
  const budgetPct = (budget / max) * 100;
  const actualPct = (actual / max) * 100;
  const over = actual > budget;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-gray-600 font-medium">{category}</span>
        <div className="flex items-center gap-3">
          <span className="text-gray-400">{fmt(budget)}</span>
          <span className={`font-semibold ${over ? 'text-red-600' : 'text-emerald-600'}`}>{fmt(actual)}</span>
        </div>
      </div>
      <div className="relative h-5 bg-gray-100 rounded-full overflow-hidden">
        <div className="absolute inset-y-0 left-0 bg-blue-200 rounded-full" style={{ width: `${budgetPct}%` }} />
        <div className={`absolute inset-y-0 left-0 rounded-full opacity-80 ${over ? 'bg-red-500' : 'bg-emerald-500'}`} style={{ width: `${actualPct}%` }} />
      </div>
    </div>
  );
}

function GanttBar({ task, start, duration, critical, totalWeeks }) {
  const left = (start / totalWeeks) * 100;
  const width = (duration / totalWeeks) * 100;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <div className="w-40 flex-shrink-0 text-xs text-gray-700 font-medium truncate">{task}</div>
      <div className="flex-1 relative h-5 bg-gray-100 rounded-sm overflow-hidden">
        <div
          className={`absolute inset-y-0 rounded-sm ${critical ? 'bg-red-400' : 'bg-primary-400'} opacity-80`}
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      </div>
    </div>
  );
}

const GANTT_TASKS = [
  { task: 'Preliminaries & Hoarding', start: 0, duration: 2, critical: false },
  { task: 'Demolition', start: 1, duration: 2, critical: false },
  { task: 'Structural Works', start: 2, duration: 3, critical: true },
  { task: 'Mechanical Rough-in', start: 3, duration: 4, critical: true },
  { task: 'Electrical Rough-in', start: 3, duration: 4, critical: false },
  { task: 'Fire Services Rough-in', start: 4, duration: 3, critical: false },
  { task: 'Partition Framing', start: 5, duration: 3, critical: true },
  { task: 'Plasterboard & Taping', start: 7, duration: 3, critical: true },
  { task: 'Ceiling Install', start: 8, duration: 3, critical: false },
  { task: 'Painting', start: 10, duration: 2, critical: false },
  { task: 'Flooring', start: 11, duration: 2, critical: true },
  { task: 'Joinery Install', start: 11, duration: 3, critical: false },
  { task: 'Mechanical Fitoff', start: 12, duration: 2, critical: true },
  { task: 'Electrical Fitoff', start: 12, duration: 2, critical: false },
  { task: 'Commissioning & Defects', start: 14, duration: 2, critical: true },
  { task: 'Practical Completion', start: 15, duration: 1, critical: true },
];

const TOTAL_WEEKS = 16;

const STATUS_LABELS = {
  installed: { label: 'Installed', variant: 'success' },
  delivered: { label: 'Delivered', variant: 'primary' },
  po_raised: { label: 'PO Raised', variant: 'warning' },
  pending: { label: 'Pending', variant: 'gray' },
};

export default function ProjectManager() {
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState('');
  const [budget, setBudget] = useState(null);
  const [boq, setBoq] = useState([]);
  const [procurement, setProcurement] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const toast = useToast();

  useEffect(() => {
    api.get('/projects').then(r => {
      setProjects(r.data);
      if (r.data.length > 0) setSelectedProject(String(r.data[0].id));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    setLoadingDetail(true);
    Promise.all([
      api.get(`/projects/${selectedProject}/budget`),
      api.get(`/projects/${selectedProject}/boq`),
      api.get(`/projects/${selectedProject}/procurement`),
    ]).then(([b, q, p]) => {
      setBudget(b.data);
      setBoq(q.data);
      setProcurement(p.data);
    }).catch(() => toast('Failed to load project data', 'error'))
      .finally(() => setLoadingDetail(false));
  }, [selectedProject]);

  const project = projects.find(p => String(p.id) === selectedProject);

  // Build chart data from BOQ categories
  const chartData = budget?.byCategory || [];
  const budgetByCategory = {};
  chartData.forEach(c => { budgetByCategory[c.category] = c.total; });

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Project Manager</h1>
          <p className="text-sm text-gray-500 mt-1">Budget vs actuals, schedule, and procurement dashboard</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-shrink-0">Project:</label>
        <select className="input-field max-w-sm" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        {project && (
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
            project.ragStatus === 'green' ? 'bg-emerald-100 text-emerald-700' :
            project.ragStatus === 'amber' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'
          }`}>
            {project.ragStatus === 'green' ? '● On Track' : project.ragStatus === 'amber' ? '● At Risk' : '● Critical'}
          </span>
        )}
      </div>

      {loadingDetail ? <LoadingPage /> : (
        <>
          {/* KPI row */}
          {budget && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="card card-body py-4">
                <p className="text-xs text-gray-500 mb-1">Total Budget</p>
                <p className="text-2xl font-bold text-gray-900">{fmt(budget.totalBudget)}</p>
              </div>
              <div className="card card-body py-4">
                <p className="text-xs text-gray-500 mb-1">Actual Cost to Date</p>
                <p className="text-2xl font-bold text-gray-900">{fmt(budget.actualCost)}</p>
              </div>
              <div className="card card-body py-4">
                <p className="text-xs text-gray-500 mb-1">Variance</p>
                <p className={`text-2xl font-bold ${budget.variance >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                  {budget.variance >= 0 ? '+' : ''}{fmt(budget.variance)}
                </p>
              </div>
              <div className="card card-body py-4">
                <p className="text-xs text-gray-500 mb-1">Completion</p>
                <div className="flex items-end gap-2">
                  <p className="text-2xl font-bold text-gray-900">{project?.completionPct || 0}%</p>
                </div>
                <div className="mt-2 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-primary-500 rounded-full" style={{ width: `${project?.completionPct || 0}%` }} />
                </div>
              </div>
            </div>
          )}

          {/* Budget vs Actuals chart */}
          {chartData.length > 0 && (
            <div className="card card-body">
              <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <BarChart3 size={16} /> Budget vs Actuals by Category
              </h2>
              <div className="flex items-center gap-4 text-xs text-gray-400 mb-4">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-blue-200 inline-block" /> Budget</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block opacity-80" /> Actual</span>
              </div>
              <div className="space-y-3">
                {chartData.map(row => {
                  const actual = budget.actualCost * (row.total / budget.boqTotal);
                  return (
                    <BudgetBar
                      key={row.category}
                      category={row.category}
                      budget={row.total}
                      actual={Math.round(actual)}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Gantt */}
          <div className="card card-body overflow-x-auto">
            <h2 className="text-sm font-semibold text-gray-700 mb-1">Programme — Gantt Schedule</h2>
            <p className="text-xs text-gray-400 mb-4">
              <span className="inline-flex items-center gap-1 mr-3"><span className="w-3 h-3 rounded-sm bg-red-400 inline-block" /> Critical Path</span>
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-primary-400 inline-block" /> Non-critical</span>
            </p>
            <div className="min-w-[480px]">
              <div className="flex gap-3 mb-2 pl-44">
                {Array.from({ length: 8 }, (_, i) => (
                  <div key={i} className="flex-1 text-center text-xs text-gray-400">W{i * 2 + 1}</div>
                ))}
              </div>
              {GANTT_TASKS.map((t, i) => (
                <GanttBar key={i} {...t} totalWeeks={TOTAL_WEEKS} />
              ))}
            </div>
          </div>

          {/* Procurement table */}
          <div className="card">
            <div className="card-body pb-3">
              <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-2 mb-4">
                <Package size={16} /> Procurement Status
              </h2>
            </div>
            {procurement.length === 0 ? (
              <div className="pb-8">
                <EmptyState icon={Package} title="No procurement items" message="Procurement records will appear here" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-t border-b border-gray-100 bg-gray-50">
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">Description</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">Supplier</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">PO Number</th>
                      <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500">Value</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">Delivery</th>
                      <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {procurement.map(item => {
                      const { label, variant } = STATUS_LABELS[item.status] || { label: item.status, variant: 'gray' };
                      return (
                        <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3 text-gray-900 font-medium text-xs">{item.description}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{item.supplier || '—'}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs font-mono">{item.poNumber || '—'}</td>
                          <td className="px-4 py-3 text-right text-gray-900 font-semibold text-xs">{fmt(item.value)}</td>
                          <td className="px-4 py-3 text-gray-500 text-xs">{item.deliveryDate ? new Date(item.deliveryDate).toLocaleDateString() : '—'}</td>
                          <td className="px-4 py-3">
                            <Badge variant={variant} size="xs">{label}</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
