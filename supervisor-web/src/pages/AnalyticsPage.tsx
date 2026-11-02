import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, TrendingUp, CheckCircle, Clock, AlertTriangle, ShieldCheck } from 'lucide-react';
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
  AreaChart,
  Area,
} from 'recharts';

export const AnalyticsPage: React.FC = () => {
  const { data: tasksData } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => (await tasksApi.getAll()).data,
  });

  const { data: reportsData } = useQuery({
    queryKey: ['reports'],
    queryFn: async () => (await reportsApi.getAll()).data,
  });

  const { data: inspectorsData } = useQuery({
    queryKey: ['inspectors'],
    queryFn: async () => (await inspectorsApi.getAll()).data,
  });

  const tasks = tasksData?.tasks || [];
  const reports = reportsData?.reports || [];
  const inspectors = inspectorsData?.inspectors || [];

  // Category Distribution
  const categoryCounts: Record<string, number> = {
    Roads: tasks.filter((t) => t.category === 'road_potholes').length,
    Drainage: tasks.filter((t) => t.category === 'drainage_systems').length,
    Lighting: tasks.filter((t) => t.category === 'streetlights').length,
    Facilities: tasks.filter((t) => t.category === 'public_facilities').length,
    General: tasks.filter((t) => t.category === 'general_maintenance').length,
  };

  const categoryChartData = Object.entries(categoryCounts).map(([name, count]) => ({
    name,
    count,
  }));

  // Inspector Performance Comparison
  const inspectorPerformanceData = inspectors.map((i) => ({
    name: i.name.split(' ')[0], // First name for chart brevity
    Assigned: i.stats?.totalTasks || 0,
    Completed: i.stats?.completedTasks || 0,
  }));

  // Severity Distribution from Observations
  const allObservations = reports.flatMap((r) => r.observations || []);
  const severityCounts = {
    Critical: allObservations.filter((o) => o.severity === 'critical').length,
    High: allObservations.filter((o) => o.severity === 'high').length,
    Medium: allObservations.filter((o) => o.severity === 'medium').length,
    Low: allObservations.filter((o) => o.severity === 'low').length,
  };

  const severityChartData = Object.entries(severityCounts).map(([name, value]) => ({
    name,
    value,
  }));

  const severityColors = ['#ef4444', '#f97316', '#f59e0b', '#64748b'];

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Field Operations Analytics & KPI Metrics
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Historical trends, category distribution, and personnel performance indicators.
        </p>
      </div>

      {/* Grid: 2 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/90 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Inspections by Infrastructure Domain</h3>
            <p className="text-xs text-slate-500">Volume across road, drainage, and facility assets</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Inspector Completion Rates */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/90 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-slate-900">Team Workload vs Completion Rate</h3>
            <p className="text-xs text-slate-500">Assigned versus formally completed inspections per inspector</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={inspectorPerformanceData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #cbd5e1', fontSize: '12px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                <Bar dataKey="Assigned" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Completed" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Defect Severity Distribution */}
      <div className="bg-white p-6 rounded-xl border border-slate-200/90 shadow-sm">
        <div className="mb-4">
          <h3 className="text-sm font-bold text-slate-900">Observed Defect Severity Breakdown</h3>
          <p className="text-xs text-slate-500">Total recorded findings categorized by hazard risk</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-4">
          <div className="p-4 rounded-xl bg-red-50 border border-red-200">
            <span className="text-xs font-semibold text-red-700 block">Critical Hazards</span>
            <span className="text-2xl font-bold text-red-900 mt-1 block">{severityCounts.Critical}</span>
            <span className="text-[11px] text-red-600">Immediate action required</span>
          </div>
          <div className="p-4 rounded-xl bg-orange-50 border border-orange-200">
            <span className="text-xs font-semibold text-orange-700 block">High Severity</span>
            <span className="text-2xl font-bold text-orange-900 mt-1 block">{severityCounts.High}</span>
            <span className="text-[11px] text-orange-600">Scheduled repairs</span>
          </div>
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
            <span className="text-xs font-semibold text-amber-700 block">Medium Severity</span>
            <span className="text-2xl font-bold text-amber-900 mt-1 block">{severityCounts.Medium}</span>
            <span className="text-[11px] text-amber-600">Routine maintenance</span>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs font-semibold text-slate-700 block">Low / Informational</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">{severityCounts.Low}</span>
            <span className="text-[11px] text-slate-500">Minor observations</span>
          </div>
        </div>
      </div>
    </div>
  );
};
