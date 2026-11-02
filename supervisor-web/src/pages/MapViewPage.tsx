import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Navigation, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import { tasksApi, reportsApi } from '../services/api';
import { Task, Report } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';

// Helper to create colored Leaflet SVG marker pin icons
function createCustomPin(color: string) {
  const svgIcon = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 32" width="28" height="36">
      <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 20 12 20s12-11 12-20c0-6.627-5.373-12-12-12z" fill="${color}" stroke="#ffffff" stroke-width="1.5"/>
      <circle cx="12" cy="11" r="4.5" fill="#ffffff" />
    </svg>
  `;
  return L.divIcon({
    html: svgIcon,
    className: 'custom-leaflet-pin',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -34],
  });
}

const pins = {
  critical: createCustomPin('#ef4444'),
  high: createCustomPin('#f97316'),
  medium: createCustomPin('#f59e0b'),
  low: createCustomPin('#0d9488'),
  completed: createCustomPin('#10b981'),
};

export const MapViewPage: React.FC = () => {
  const [filterType, setFilterType] = useState<'all' | 'tasks' | 'reports'>('all');

  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['tasks'],
    queryFn: async () => (await tasksApi.getAll()).data,
  });

  const { data: reportsData, isLoading: loadingReports } = useQuery({
    queryKey: ['reports'],
    queryFn: async () => (await reportsApi.getAll()).data,
  });

  const tasks = tasksData?.tasks || [];
  const reports = reportsData?.reports || [];

  // Default map center (Empire State Building / NYC coordinates from seed tasks)
  const defaultCenter: [number, number] = [40.7488, -73.9851];

  return (
    <div className="space-y-4 h-[calc(100vh-6.5rem)] flex flex-col">
      {/* Top Map Filter Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
        <div>
          <h1 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-fieldlog-teal-600" />
            Field Inspection Geo-Overview
          </h1>
          <p className="text-xs text-slate-500">
            Assigned tasks and verified report evidence coordinates.
          </p>
        </div>

        {/* Legend Pills */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-red-500"></span>
            <span className="text-slate-600">Critical</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-orange-500"></span>
            <span className="text-slate-600">High</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500"></span>
            <span className="text-slate-600">Medium</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            <span className="text-slate-600">Completed / Approved</span>
          </div>
        </div>
      </div>

      {/* Interactive Leaflet Map Container */}
      <div className="flex-1 rounded-xl overflow-hidden border border-slate-200/90 shadow-sm relative z-0">
        <MapContainer
          center={defaultCenter}
          zoom={13}
          style={{ width: '100%', height: '100%' }}
          scrollWheelZoom={true}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {/* Render Task Location Markers */}
          {tasks.map((task) => {
            if (!task.location?.coordinates || task.location.coordinates.length < 2) return null;
            const [lng, lat] = task.location.coordinates;
            const isCompleted = task.status === 'completed';
            const markerPin = isCompleted
              ? pins.completed
              : pins[task.priority as keyof typeof pins] || pins.medium;

            return (
              <Marker key={task.id || task._id} position={[lat, lng]} icon={markerPin}>
                <Popup className="fieldlog-popup">
                  <div className="p-1 min-w-[200px]">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <StatusBadge type="priority" value={task.priority} />
                      <StatusBadge type="status" value={task.status} />
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 leading-snug">{task.title}</h4>
                    <p className="text-[11px] text-slate-500 mt-1">{task.location.address}</p>
                    <p className="text-[10px] text-slate-400 mt-1">
                      Assigned to: {(task.assignedTo as any)?.name || 'Inspector'}
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}

          {/* Render Verified Report Location Markers */}
          {reports.map((report) => {
            if (!report.location?.latitude || !report.location?.longitude) return null;
            return (
              <Marker
                key={report.id || report._id}
                position={[report.location.latitude, report.location.longitude]}
                icon={pins.completed}
              >
                <Popup className="fieldlog-popup">
                  <div className="p-1 min-w-[200px]">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 inline-block mb-1">
                      Report Evidence Verified
                    </span>
                    <h4 className="font-bold text-xs text-slate-900">
                      {report.taskId?.title || 'Inspection Report'}
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {report.observations?.length || 0} observations filed
                    </p>
                    <p className="text-[10px] text-slate-400">
                      Inspector: {report.inspectorId?.name}
                    </p>
                  </div>
                </Popup>
              </Marker>
            );
          })}
        </MapContainer>
      </div>
    </div>
  );
};
