import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  ClipboardList,
  ArrowUpRight,
  MapPin,
  TrendingUp,
} from 'lucide-react';
import { StatCard } from '../components/common/StatCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { tasksApi, reportsApi, inspectorsApi } from '../services/api';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';

export const OverviewPage: React.FC = () => {
  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => (await tasksApi.getAll()).data,
  });

  const { data: reportsData, isLoading: loadingReports } = useQuery({
    queryKey: ['reports'],
    queryFn: async () => (await reportsApi.getAll()).data,
  });

  const { data: inspectorsData, isLoading: loadingInspectors } = useQuery({
    queryKey: ['inspectors'],
    queryFn: async () => (await inspectorsApi.getAll()).data,
  });

  const tasks = tasksData?.tasks || [];
  const reports = reportsData?.reports || [];
  const inspectors = inspectorsData?.inspectors || [];

  // Compute live operational metrics
  const totalInspectors = inspectors.length;
  const activeInspectors = inspectors.filter((i) => i.isActive).length;
  const totalTasks = tasks.length;
  const completedInspections = tasks.filter((t) => t.status === 'completed').length;
  const pendingInspections = tasks.filter((t) =>
    ['assigned', 'accepted', 'in_progress'].includes(t.status)
  ).length;
  const overdueInspections = tasks.filter((t) => {
    if (['completed', 'cancelled'].includes(t.status)) return false;
    return new Date(t.deadline) < new Date();
  }).length;

  const awaitingReview = reports.filter((r) => r.reviewStatus === 'submitted').length;
  const approvedReports = reports.filter((r) => r.reviewStatus === 'approved').length;
  const rejectedReports = reports.filter((r) => r.reviewStatus === 'rejected').length;

  // Chart data: Tasks by Status
  const statusCounts = {
    Assigned: tasks.filter((t) => t.status === 'assigned').length,
    Accepted: tasks.filter((t) => t.status === 'accepted').length,
    'In Progress': tasks.filter((t) => t.status === 'in_progress').length,
    Submitted: tasks.filter((t) => t.status === 'submitted').length,
    Completed: completedInspections,
  };

  const statusChartData = Object.entries(statusCounts).map(([name, count]) => ({
    name,
    count,
  }));

  // Chart data: Priority Distribution
  const priorityColors: Record<string, string> = {
    Critical: '#ef4444',
    High: '#f97316',
    Medium: '#f59e0b',
    Low: '#64748b',
  };

  const priorityChartData = [
    { name: 'Critical', value: tasks.filter((t) => t.priority === 'critical').length },
    { name: 'High', value: tasks.filter((t) => t.priority === 'high').length },
    { name: 'Medium', value: tasks.filter((t) => t.priority === 'medium').length },
    { name: 'Low', value: tasks.filter((t) => t.priority === 'low').length },
  ].filter((d) => d.value > 0);

  const isLoading = loadingTasks || loadingReports || loadingInspectors;

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 bg-slate-200 rounded w-64"></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-xl"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Operations Command Center
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time infrastructure inspection monitoring and supervisor oversight.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/tasks"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm transition-all"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Create Inspection Task</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Field Inspectors"
          value={totalInspectors}
          subtitle={`${activeInspectors} currently active in field`}
          icon={Users}
          variant="teal"
        />
        <StatCard
          title="Active Field Tasks"
          value={pendingInspections}
          subtitle={`${totalTasks} total operations assigned`}
          icon={Clock}
          variant="amber"
        />
        <StatCard
          title="Completed Inspections"
          value={completedInspections}
          subtitle={`${approvedReports} formally verified`}
          icon={CheckCircle2}
          variant="emerald"
        />
        <StatCard
          title="Pending Supervisor Review"
          value={awaitingReview}
          subtitle={`${overdueInspections} tasks past deadline`}
          icon={FileCheck}
          variant={awaitingReview > 0 ? 'rose' : 'default'}
          badge={awaitingReview > 0 ? 'Action Required' : undefined}
        />
      </div>

      {/* Visual Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task Workflow Stage Distribution */}
        <div className="lg:col-span-2 bg-white rounded-xl p-6 border border-slate-200/90 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Task Lifecycle Distribution</h2>
              <p className="text-xs text-slate-500">Live breakdown across operational stages</p>
            </div>
            <span className="text-xs font-medium text-fieldlog-teal-600 bg-fieldlog-teal-50 px-2.5 py-1 rounded-full border border-fieldlog-teal-100 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> Live API
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }}
                />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="bg-white rounded-xl p-6 border border-slate-200/90 shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Priority Distribution</h2>
            <p className="text-xs text-slate-500">Risk severity of open infrastructure tasks</p>
          </div>
          <div className="h-56 my-2">
            {priorityChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={priorityChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {priorityChartData.map((entry) => (
                      <Cell key={entry.name} fill={priorityColors[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No active tasks to display
              </div>
            )}
          </div>
          <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Critical Items:</span>
            <span className="font-bold text-rose-600">
              {tasks.filter((t) => t.priority === 'critical').length}
            </span>
          </div>
        </div>
      </div>

      {/* Two-Column Section: Reports Awaiting Review & Inspector Workload */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Reports Awaiting Review */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Reports Awaiting Review</h2>
              <p className="text-xs text-slate-500">Submitted by inspectors; awaiting your verification</p>
            </div>
            <Link
              to="/reports"
              className="text-xs font-semibold text-fieldlog-teal-600 hover:text-fieldlog-teal-700 flex items-center gap-1"
            >
              View All <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {reports.slice(0, 4).map((report) => (
              <div key={report.id || report._id} className="py-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusBadge type="review" value={report.reviewStatus} />
                    <span className="text-xs font-semibold text-slate-900 truncate">
                      {report.taskId?.title || 'Inspection Report'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />
                    <span className="truncate">{report.location?.address || 'Site inspection'}</span>
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    By {report.inspectorId?.name || 'Inspector'} • {report.observations?.length || 0} observations •{' '}
                    {new Date(report.inspectionDate).toLocaleDateString()}
                  </p>
                </div>
                <Link
                  to="/reports"
                  className="px-3 py-1.5 rounded-lg text-xs font-medium text-fieldlog-teal-700 bg-fieldlog-teal-50 hover:bg-fieldlog-teal-100 transition-colors shrink-0"
                >
                  Review
                </Link>
              </div>
            ))}

            {reports.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400">
                No reports submitted yet. When inspectors complete field checklists, they will appear here.
              </div>
            )}
          </div>
        </div>

        {/* Inspector Team Performance Summary */}
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-slate-900">Inspector Operations Roster</h2>
              <p className="text-xs text-slate-500">Live task assignments & completion rates</p>
            </div>
            <Link
              to="/inspectors"
              className="text-xs font-semibold text-fieldlog-teal-600 hover:text-fieldlog-teal-700 flex items-center gap-1"
            >
              Manage Roster <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {inspectors.slice(0, 5).map((inspector) => (
              <div key={inspector.id || inspector._id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200">
                    {inspector.name.charAt(0)}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{inspector.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">{inspector.department || 'Inspector'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-xs shrink-0">
                  <div className="text-right">
                    <span className="font-bold text-slate-800">{inspector.stats?.inProgressTasks || 0}</span>
                    <span className="text-[10px] text-slate-400 block">Active</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-emerald-600">{inspector.stats?.completedTasks || 0}</span>
                    <span className="text-[10px] text-slate-400 block">Done</span>
                  </div>
                </div>
              </div>
            ))}

            {inspectors.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400">
                No inspectors registered. Add your first field team member in the Inspectors tab.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
