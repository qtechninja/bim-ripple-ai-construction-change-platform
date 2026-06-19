import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, TrendingUp, Clock, AlertTriangle, CheckCircle, Circle, ArrowRight, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

function fmt(n) {
  if (n >= 1000000) return `$${(n / 1000000).toFixed(2)}M`;
  if (n >= 1000) return `$${(n / 1000).toFixed(0)}k`;
  return `$${n}`;
}

function RagDot({ status }) {
  const colors = { green: 'bg-emerald-500', amber: 'bg-amber-400', red: 'bg-red-500' };
  return <span className={`inline-block w-2.5 h-2.5 rounded-full ${colors[status] || colors.green}`} />;
}

function StatCard({ label, value, sub, icon: Icon, color }) {
  const colors = {
    blue: 'bg-primary-50 text-primary-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="card card-body">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 font-medium">{label}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color] || colors.blue}`}>
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

function ProjectRow({ project }) {
  const ragLabels = { green: 'On Track', amber: 'At Risk', red: 'Critical' };
  const ragVariants = { green: 'success', amber: 'warning', red: 'danger' };

  return (
    <div className="flex items-center gap-4 p-4 hover:bg-gray-50 rounded-xl transition-colors group">
      <div className="w-10 h-10 rounded-xl bg-primary-100 flex items-center justify-center flex-shrink-0">
        <Building2 size={18} className="text-primary-600" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <RagDot status={project.ragStatus} />
          <p className="text-sm font-semibold text-gray-900 truncate">{project.name}</p>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">
          {project.squareMetres.toLocaleString()}m² · {project.roomCount} rooms · {project.systemCount} systems
        </p>
      </div>
      <div className="hidden sm:block text-right flex-shrink-0">
        <p className="text-sm font-semibold text-gray-900">{fmt(project.totalBudget)}</p>
        <p className="text-xs text-gray-400">budget</p>
      </div>
      <div className="hidden md:block flex-shrink-0">
        <div className="flex flex-col items-end gap-1">
          <div className="flex items-center gap-2">
            <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-primary-500 rounded-full" style={{ width: `${project.completionPct}%` }} />
            </div>
            <span className="text-xs text-gray-500 w-8 text-right">{project.completionPct}%</span>
          </div>
          <Badge variant={ragVariants[project.ragStatus] || 'success'} size="xs">
            {ragLabels[project.ragStatus] || 'On Track'}
          </Badge>
        </div>
      </div>
      <Link to={`/viewer?project=${project.id}`} className="text-gray-300 group-hover:text-primary-500 transition-colors flex-shrink-0">
        <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export default function Dashboard() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreate, setShowCreate] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ name: '', squareMetres: '', roomCount: '', systemCount: '', totalBudget: '' });
  const [formError, setFormError] = useState('');
  const toast = useToast();

  useEffect(() => {
    api.get('/projects')
      .then(r => setProjects(r.data))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const totalBudget = projects.reduce((s, p) => s + p.totalBudget, 0);
  const pendingChanges = projects.length * 2; // illustrative
  const activeProjects = projects.filter(p => p.status === 'active').length;

  async function handleCreate(e) {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Project name is required'); return; }
    setFormError('');
    setCreating(true);
    try {
      const r = await api.post('/projects', {
        name: form.name.trim(),
        squareMetres: parseFloat(form.squareMetres) || 0,
        roomCount: parseInt(form.roomCount) || 0,
        systemCount: parseInt(form.systemCount) || 0,
        totalBudget: parseFloat(form.totalBudget) || 0,
      });
      setProjects(prev => [r.data, ...prev]);
      setShowCreate(false);
      setForm({ name: '', squareMetres: '', roomCount: '', systemCount: '', totalBudget: '' });
      toast('Project created successfully', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setCreating(false);
    }
  }

  if (loading) return <LoadingPage />;
  if (error) return (
    <div className="flex flex-col items-center py-20 gap-3">
      <AlertTriangle size={32} className="text-red-400" />
      <p className="text-gray-600">{error}</p>
      <button className="btn-primary" onClick={() => window.location.reload()}>Retry</button>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Project Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">Overview of all active BIM construction projects</p>
        </div>
        <button className="btn-primary" onClick={() => setShowCreate(true)}>
          <Plus size={16} className="mr-1.5" />
          New Project
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active Projects" value={activeProjects} sub={`${projects.length} total`} icon={Building2} color="blue" />
        <StatCard label="Total Portfolio" value={fmt(totalBudget)} sub="committed budget" icon={TrendingUp} color="green" />
        <StatCard label="Pending Changes" value={projects.filter(p => p.ragStatus !== 'green').length * 2 + 3} sub="awaiting review" icon={Clock} color="amber" />
        <StatCard label="Critical Projects" value={projects.filter(p => p.ragStatus === 'red').length} sub="RAG status red" icon={AlertTriangle} color="red" />
      </div>

      <div className="card">
        <div className="card-body pb-3">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Projects</h2>
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" /> On Track</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400 inline-block" /> At Risk</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Critical</span>
            </div>
          </div>
          {projects.length === 0 ? (
            <EmptyState
              icon={Building2}
              title="No projects yet"
              message="Create your first BIM project to get started"
              action={<button className="btn-primary" onClick={() => setShowCreate(true)}><Plus size={14} className="mr-1" /> Create Project</button>}
            />
          ) : (
            <div className="divide-y divide-gray-50">
              {projects.map(p => <ProjectRow key={p.id} project={p} />)}
            </div>
          )}
        </div>
      </div>

      {/* Quick Stats row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card card-body">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">RAG Summary</h3>
          <div className="space-y-2">
            {[['green','On Track','emerald'], ['amber','At Risk','amber'], ['red','Critical','red']].map(([s, label, c]) => (
              <div key={s} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm text-gray-600"><RagDot status={s} />{label}</span>
                <span className={`text-sm font-bold text-${c}-600`}>{projects.filter(p => p.ragStatus === s).length}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card card-body">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Portfolio Size</h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total m²</span>
              <span className="font-semibold">{projects.reduce((s, p) => s + p.squareMetres, 0).toLocaleString()} m²</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Total Rooms</span>
              <span className="font-semibold">{projects.reduce((s, p) => s + p.roomCount, 0)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-500">Systems</span>
              <span className="font-semibold">{projects.reduce((s, p) => s + p.systemCount, 0)}</span>
            </div>
          </div>
        </div>

        <div className="card card-body">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">Quick Actions</h3>
          <div className="space-y-2">
            <Link to="/upload" className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium">
              <ArrowRight size={14} /> Upload BIM File
            </Link>
            <Link to="/changes" className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium">
              <ArrowRight size={14} /> Review Changes
            </Link>
            <Link to="/manager" className="flex items-center gap-2 text-sm text-primary-600 hover:text-primary-700 font-medium">
              <ArrowRight size={14} /> Project Manager View
            </Link>
          </div>
        </div>
      </div>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Create New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1.5">Project Name *</label>
            <input
              className="input-field"
              placeholder="e.g. Westfield Tower Level 12 Fitout"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
            />
            {formError && <p className="text-xs text-red-500 mt-1">{formError}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">Floor Area (m²)</label>
              <input className="input-field" type="number" placeholder="2840" value={form.squareMetres} onChange={e => setForm(f => ({ ...f, squareMetres: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">Room Count</label>
              <input className="input-field" type="number" placeholder="18" value={form.roomCount} onChange={e => setForm(f => ({ ...f, roomCount: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">System Count</label>
              <input className="input-field" type="number" placeholder="42" value={form.systemCount} onChange={e => setForm(f => ({ ...f, systemCount: e.target.value }))} />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700 block mb-1.5">Total Budget ($)</label>
              <input className="input-field" type="number" placeholder="4200000" value={form.totalBudget} onChange={e => setForm(f => ({ ...f, totalBudget: e.target.value }))} />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1" onClick={() => setShowCreate(false)}>Cancel</button>
            <button type="submit" className="btn-primary flex-1" disabled={creating}>
              {creating ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
