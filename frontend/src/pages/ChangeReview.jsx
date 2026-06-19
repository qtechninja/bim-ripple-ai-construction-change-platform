import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle, XCircle, Edit2, AlertTriangle, Clock, DollarSign, ChevronDown, ChevronUp, CheckCheck } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import { useToast } from '../components/ui/Toast';

const CATEGORY_COLORS = {
  Architectural: 'bg-blue-50 text-blue-700 border-blue-200',
  Structural: 'bg-gray-50 text-gray-700 border-gray-200',
  MEP: 'bg-green-50 text-green-700 border-green-200',
  BOQ: 'bg-orange-50 text-orange-700 border-orange-200',
  Budget: 'bg-amber-50 text-amber-700 border-amber-200',
  Schedule: 'bg-purple-50 text-purple-700 border-purple-200',
  Drawings: 'bg-cyan-50 text-cyan-700 border-cyan-200',
  'Clash Detection': 'bg-red-50 text-red-700 border-red-200',
  Procurement: 'bg-teal-50 text-teal-700 border-teal-200',
  'Client Comms': 'bg-pink-50 text-pink-700 border-pink-200',
  Electrical: 'bg-yellow-50 text-yellow-700 border-yellow-200',
};

function confidenceColor(c) {
  if (c >= 90) return 'success';
  if (c >= 75) return 'warning';
  return 'danger';
}

function ChangeTypeLabel({ type }) {
  const labels = {
    add_room: 'Add Room', add_door: 'Add Door', remove_wall: 'Remove Wall',
    change_material: 'Change Material', change_room_purpose: 'Change Room Purpose',
  };
  return <span className="text-sm font-medium text-gray-900">{labels[type] || type}</span>;
}

function ImpactCard({ impact, changeId, onUpdate }) {
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState(false);
  const toast = useToast();

  const catStyle = CATEGORY_COLORS[impact.category] || 'bg-gray-50 text-gray-700 border-gray-200';

  const statusStyle = {
    accepted: 'bg-emerald-50 border-l-4 border-l-emerald-400',
    rejected: 'bg-red-50 border-l-4 border-l-red-400 opacity-60',
    pending: 'bg-white',
  }[impact.status] || 'bg-white';

  async function setStatus(status) {
    setLoading(true);
    try {
      const r = await api.put(`/changes/${changeId}`, { impactId: impact.id, status });
      onUpdate(r.data);
      toast(status === 'accepted' ? 'Impact accepted' : 'Impact rejected', status === 'accepted' ? 'success' : 'warning');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={`rounded-xl border border-gray-100 p-4 transition-all duration-200 ${statusStyle}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border ${catStyle}`}>
              {impact.category}
            </span>
            <Badge variant={confidenceColor(impact.confidence)} size="xs">
              {impact.confidence}% confidence
            </Badge>
            {impact.costImpact !== 0 && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${impact.costImpact > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                {impact.costImpact > 0 ? '+' : ''}${Math.abs(impact.costImpact).toLocaleString()}
              </span>
            )}
            {impact.daysImpact !== 0 && (
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${impact.daysImpact > 0 ? 'bg-purple-50 text-purple-700' : 'bg-green-50 text-green-700'}`}>
                {impact.daysImpact > 0 ? '+' : ''}{impact.daysImpact}d
              </span>
            )}
          </div>
          <p className="text-sm text-gray-700">{impact.description}</p>
        </div>

        {impact.status === 'pending' ? (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => setEditing(true)}
              disabled={loading}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              title="Edit"
            >
              <Edit2 size={14} />
            </button>
            <button
              onClick={() => setStatus('rejected')}
              disabled={loading}
              className="p-1.5 rounded-lg text-red-400 hover:text-red-600 hover:bg-red-50 transition-colors"
              title="Reject"
            >
              <XCircle size={16} />
            </button>
            <button
              onClick={() => setStatus('accepted')}
              disabled={loading}
              className="p-1.5 rounded-lg text-emerald-500 hover:text-emerald-600 hover:bg-emerald-50 transition-colors"
              title="Accept"
            >
              <CheckCircle size={16} />
            </button>
          </div>
        ) : (
          <div className="flex-shrink-0">
            {impact.status === 'accepted' && <CheckCircle size={18} className="text-emerald-500" />}
            {impact.status === 'rejected' && <XCircle size={18} className="text-red-400" />}
          </div>
        )}
      </div>
    </div>
  );
}

function ChangePanel({ change, onUpdate }) {
  const [expanded, setExpanded] = useState(change.status === 'pending');
  const [approving, setApproving] = useState(false);
  const toast = useToast();

  const pendingCount = change.impacts.filter(i => i.status === 'pending').length;
  const acceptedCost = change.impacts.filter(i => i.status === 'accepted').reduce((s, i) => s + i.costImpact, 0);
  const acceptedDays = change.impacts.filter(i => i.status === 'accepted').reduce((s, i) => s + i.daysImpact, 0);

  async function approveAll() {
    setApproving(true);
    try {
      const r = await api.put(`/changes/${change.id}`, { action: 'approve_all' });
      onUpdate(r.data);
      toast('All impacts approved', 'success');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setApproving(false);
    }
  }

  const statusVariant = { pending: 'warning', completed: 'success' }[change.status] || 'gray';

  return (
    <div className="card overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-5 text-left hover:bg-gray-50 transition-colors"
        onClick={() => setExpanded(v => !v)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div>
            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
              <ChangeTypeLabel type={change.changeType} />
              <Badge variant={statusVariant} size="xs">{change.status}</Badge>
              <span className="text-xs text-gray-400">{new Date(change.createdAt).toLocaleDateString()}</span>
            </div>
            {change.description && (
              <p className="text-xs text-gray-500 truncate max-w-md">{change.description}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-4 flex-shrink-0">
          <div className="hidden sm:flex gap-4 text-right">
            <div>
              <p className={`text-sm font-bold ${change.totalCostImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {change.totalCostImpact >= 0 ? '+' : ''}${Math.abs(change.totalCostImpact).toLocaleString()}
              </p>
              <p className="text-xs text-gray-400">cost delta</p>
            </div>
            <div>
              <p className={`text-sm font-bold ${change.totalDaysImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                {change.totalDaysImpact >= 0 ? '+' : ''}{change.totalDaysImpact}d
              </p>
              <p className="text-xs text-gray-400">schedule</p>
            </div>
          </div>
          {expanded ? <ChevronUp size={16} className="text-gray-400" /> : <ChevronDown size={16} className="text-gray-400" />}
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-3 border-t border-gray-50">
          <div className="flex items-center justify-between pt-3">
            <p className="text-xs text-gray-500">
              {pendingCount > 0 ? (
                <span className="text-amber-600 font-medium">{pendingCount} items pending review</span>
              ) : (
                <span className="text-emerald-600 font-medium">All items resolved</span>
              )}
              {acceptedCost !== 0 && (
                <> · Approved: <span className={acceptedCost >= 0 ? 'text-amber-600' : 'text-emerald-600'} >{acceptedCost >= 0 ? '+' : ''}${Math.abs(acceptedCost).toLocaleString()}</span></>
              )}
            </p>
            {pendingCount > 0 && (
              <button
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50"
                onClick={approveAll}
                disabled={approving}
              >
                <CheckCheck size={13} />
                {approving ? 'Approving...' : 'Approve All'}
              </button>
            )}
          </div>

          <div className="space-y-2">
            {change.impacts.map(impact => (
              <ImpactCard
                key={impact.id}
                impact={impact}
                changeId={change.id}
                onUpdate={onUpdate}
              />
            ))}
          </div>

          {pendingCount === 0 && change.status === 'completed' && (
            <div className="pt-2 border-t border-gray-100">
              <div className="flex gap-6 text-sm">
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Final Cost Impact</p>
                  <p className={`font-bold ${change.approvedCostImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {change.approvedCostImpact >= 0 ? '+' : ''}${Math.abs(change.approvedCostImpact).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400 mb-0.5">Schedule Impact</p>
                  <p className={`font-bold ${change.approvedDaysImpact >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {change.approvedDaysImpact >= 0 ? '+' : ''}{change.approvedDaysImpact} days
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ChangeReview() {
  const [params] = useSearchParams();
  const projectId = params.get('project');
  const [projects, setProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(projectId || '');
  const [changes, setChanges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingChanges, setLoadingChanges] = useState(false);

  useEffect(() => {
    api.get('/projects').then(r => {
      setProjects(r.data);
      if (!selectedProject && r.data.length > 0) setSelectedProject(String(r.data[0].id));
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedProject) return;
    setLoadingChanges(true);
    api.get(`/projects/${selectedProject}/changes`)
      .then(r => setChanges(r.data))
      .catch(() => setChanges([]))
      .finally(() => setLoadingChanges(false));
  }, [selectedProject]);

  function handleUpdate(updatedChange) {
    setChanges(prev => prev.map(c => c.id === updatedChange.id ? updatedChange : c));
  }

  const totalApprovedCost = changes
    .filter(c => c.status === 'completed')
    .reduce((s, c) => s + (c.approvedCostImpact || 0), 0);
  const totalApprovedDays = changes
    .filter(c => c.status === 'completed')
    .reduce((s, c) => s + (c.approvedDaysImpact || 0), 0);

  if (loading) return <LoadingPage />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">AI Change Review</h1>
        <p className="text-sm text-gray-500 mt-1">Review, accept, edit, or reject AI-generated change impacts</p>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium text-gray-700 flex-shrink-0">Project:</label>
        <select className="input-field max-w-xs" value={selectedProject} onChange={e => setSelectedProject(e.target.value)}>
          <option value="">Select project...</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {/* Running totals */}
      {changes.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="card card-body py-4">
            <p className="text-xs text-gray-500 mb-1">Total Changes</p>
            <p className="text-2xl font-bold text-gray-900">{changes.length}</p>
          </div>
          <div className="card card-body py-4">
            <p className="text-xs text-gray-500 mb-1">Pending Review</p>
            <p className="text-2xl font-bold text-amber-600">{changes.filter(c => c.status === 'pending').length}</p>
          </div>
          <div className="card card-body py-4">
            <p className="text-xs text-gray-500 mb-1">Approved Budget Delta</p>
            <p className={`text-2xl font-bold ${totalApprovedCost >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {totalApprovedCost >= 0 ? '+' : ''}${Math.abs(totalApprovedCost).toLocaleString()}
            </p>
          </div>
          <div className="card card-body py-4">
            <p className="text-xs text-gray-500 mb-1">Approved Schedule Delta</p>
            <p className={`text-2xl font-bold ${totalApprovedDays >= 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
              {totalApprovedDays >= 0 ? '+' : ''}{totalApprovedDays} days
            </p>
          </div>
        </div>
      )}

      {loadingChanges ? (
        <LoadingPage />
      ) : changes.length === 0 ? (
        <EmptyState
          icon={AlertTriangle}
          title="No changes yet"
          message="Trigger a design change from the 3D Viewer to see AI-generated impacts here"
        />
      ) : (
        <div className="space-y-4">
          {changes.map(change => (
            <ChangePanel key={change.id} change={change} onUpdate={handleUpdate} />
          ))}
        </div>
      )}
    </div>
  );
}
