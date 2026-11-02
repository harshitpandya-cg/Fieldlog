import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  CheckSquare,
  Plus,
  Search,
  Filter,
  MapPin,
  Calendar,
  AlertTriangle,
  User,
  Clock,
  Eye,
  CheckCircle,
  XCircle,
  FileText,
} from 'lucide-react';
import { tasksApi, inspectorsApi } from '../services/api';
import { Task, TaskPriority, TaskCategory, TaskStatus } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';

export const TasksPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [reassignModalTask, setReassignModalTask] = useState<Task | null>(null);
  const [newAssigneeId, setNewAssigneeId] = useState('');

  // Create Task Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'road_potholes' as TaskCategory,
    priority: 'medium' as TaskPriority,
    assignedTo: '',
    address: '',
    siteName: '',
    longitude: -73.9851,
    latitude: 40.7488,
    deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    specialInstructions: '',
  });
  const [formError, setFormError] = useState('');

  // Fetch Tasks
  const { data: tasksData, isLoading: loadingTasks } = useQuery({
    queryKey: ['tasks', searchTerm, statusFilter, priorityFilter, categoryFilter],
    queryFn: async () => {
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (categoryFilter) params.category = categoryFilter;
      return (await tasksApi.getAll(params)).data;
    },
  });

  // Fetch active inspectors for assignment dropdown
  const { data: inspectorsData } = useQuery({
    queryKey: ['inspectors', 'active'],
    queryFn: async () => (await inspectorsApi.getAll({ isActive: true })).data,
  });

  const inspectors = inspectorsData?.inspectors || [];
  const tasks = tasksData?.tasks || [];

  // Mutation: Create Task
  const createTaskMutation = useMutation({
    mutationFn: (taskPayload: any) => tasksApi.create(taskPayload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsCreateModalOpen(false);
      setFormData({
        title: '',
        description: '',
        category: 'road_potholes',
        priority: 'medium',
        assignedTo: '',
        address: '',
        siteName: '',
        longitude: -73.9851,
        latitude: 40.7488,
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        specialInstructions: '',
      });
    },
    onError: (err: any) => {
      setFormError(err.response?.data?.message || 'Failed to create task.');
    },
  });

  // Mutation: Reassign Task
  const reassignMutation = useMutation({
    mutationFn: ({ id, assignedTo }: { id: string; assignedTo: string }) =>
      tasksApi.assign(id, assignedTo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setReassignModalTask(null);
    },
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.assignedTo) {
      setFormError('Please select a field inspector for this task.');
      return;
    }

    const payload = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      priority: formData.priority,
      assignedTo: formData.assignedTo,
      location: {
        type: 'Point',
        coordinates: [Number(formData.longitude), Number(formData.latitude)],
        address: formData.address,
        siteName: formData.siteName,
      },
      deadline: new Date(formData.deadline).toISOString(),
      specialInstructions: formData.specialInstructions,
    };

    createTaskMutation.mutate(payload);
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'road_potholes':
        return 'Roads & Potholes';
      case 'drainage_systems':
        return 'Drainage & Culverts';
      case 'streetlights':
        return 'Streetlights';
      case 'public_facilities':
        return 'Public Facilities';
      case 'construction':
        return 'Construction';
      default:
        return 'General Maintenance';
    }
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inspection Task Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Dispatch new site inspections, assign personnel, set deadlines, and track completion.
          </p>
        </div>
        <button
          onClick={() => {
            setFormError('');
            setIsCreateModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Inspection Task</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row items-center gap-3 justify-between">
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by title, address, keywords..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500 bg-slate-50 focus:bg-white transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="">All Statuses</option>
            <option value="assigned">Assigned</option>
            <option value="accepted">Accepted</option>
            <option value="in_progress">In Progress</option>
            <option value="submitted">Submitted</option>
            <option value="completed">Completed</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="">All Priorities</option>
            <option value="critical">Critical</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="">All Categories</option>
            <option value="road_potholes">Roads & Potholes</option>
            <option value="drainage_systems">Drainage</option>
            <option value="streetlights">Streetlights</option>
            <option value="public_facilities">Public Facilities</option>
            <option value="construction">Construction</option>
            <option value="general_maintenance">General</option>
          </select>
        </div>
      </div>

      {/* Tasks Table / Card List */}
      {loadingTasks ? (
        <div className="space-y-3 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-slate-200 rounded-xl"></div>
          ))}
        </div>
      ) : tasks.length > 0 ? (
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4 font-semibold">Inspection Task</th>
                  <th className="py-3 px-4 font-semibold">Category</th>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Assigned Inspector</th>
                  <th className="py-3 px-4 font-semibold">Deadline</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tasks.map((task) => {
                  const assignedUser =
                    typeof task.assignedTo === 'object' ? (task.assignedTo as any) : null;
                  const isPastDeadline =
                    new Date(task.deadline) < new Date() && task.status !== 'completed';

                  return (
                    <tr key={task.id || task._id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{task.title}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-xs">{task.location?.address}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {getCategoryLabel(task.category)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge type="priority" value={task.priority} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px] flex items-center justify-center border border-slate-200">
                            {assignedUser?.name?.charAt(0) || 'I'}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900">{assignedUser?.name || 'Unassigned'}</p>
                            <p className="text-[10px] text-slate-400">{assignedUser?.department || ''}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span className={isPastDeadline ? 'text-rose-600 font-semibold' : 'text-slate-700'}>
                            {new Date(task.deadline).toLocaleDateString()}
                          </span>
                        </div>
                        {isPastDeadline && (
                          <span className="text-[10px] text-rose-500 font-medium block">Overdue</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge type="status" value={task.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2">
                        <button
                          onClick={() => setSelectedTask(task)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:text-fieldlog-teal-600 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          Details
                        </button>
                        <button
                          onClick={() => {
                            setReassignModalTask(task);
                            setNewAssigneeId(
                              typeof task.assignedTo === 'object'
                                ? (task.assignedTo as any)?._id || (task.assignedTo as any)?.id
                                : task.assignedTo
                            );
                          }}
                          className="px-2.5 py-1 text-xs font-medium text-fieldlog-teal-700 hover:bg-fieldlog-teal-50 rounded-md transition-colors"
                        >
                          Reassign
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <CheckSquare className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">No inspection tasks found</h3>
          <p className="text-xs text-slate-500 mt-1">
            Create a new task using the button above or clear active filters.
          </p>
        </div>
      )}

      {/* Modal: Create Task */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        title="Create New Inspection Task"
        subtitle="Specify site details, assign an inspector, and configure checklist items."
        maxWidth="xl"
      >
        {formError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Task Title</label>
            <input
              type="text"
              required
              placeholder="e.g. 8th Street Pothole & Drainage Verification"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description & Scope</label>
            <textarea
              required
              rows={3}
              placeholder="Provide clear background and instructions for the field inspector..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value as any })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none bg-white"
              >
                <option value="road_potholes">Roads & Potholes</option>
                <option value="drainage_systems">Drainage Systems</option>
                <option value="streetlights">Streetlights</option>
                <option value="public_facilities">Public Facilities</option>
                <option value="construction">Construction</option>
                <option value="general_maintenance">General Maintenance</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none bg-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Inspector</label>
              <select
                required
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none bg-white"
              >
                <option value="">Select Inspector...</option>
                {inspectors.map((i) => (
                  <option key={i.id || i._id} value={i.id || i._id}>
                    {i.name} ({i.department || 'Inspector'})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Site Address / Landmark</label>
              <input
                type="text"
                required
                placeholder="e.g. 520 Main Boulevard, East Corridor"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Inspection Deadline</label>
              <input
                type="date"
                required
                value={formData.deadline}
                onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="any"
                required
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="any"
                required
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Special Instructions (Optional)</label>
            <input
              type="text"
              placeholder="e.g. Wear hi-vis vest, coordinate with local traffic controller"
              value={formData.specialInstructions}
              onChange={(e) => setFormData({ ...formData, specialInstructions: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCreateModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createTaskMutation.isPending}
              className="px-4 py-2 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              {createTaskMutation.isPending ? 'Dispatching Task...' : 'Dispatch Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Task Details View */}
      {selectedTask && (
        <Modal
          isOpen={!!selectedTask}
          onClose={() => setSelectedTask(null)}
          title={selectedTask.title}
          subtitle={`Task ID: ${selectedTask.id || selectedTask._id}`}
          maxWidth="xl"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge type="status" value={selectedTask.status} />
              <StatusBadge type="priority" value={selectedTask.priority} />
              <span className="text-xs bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full font-medium">
                {getCategoryLabel(selectedTask.category)}
              </span>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">Scope of Work</h4>
              <p className="text-xs text-slate-800 mt-1 leading-relaxed">{selectedTask.description}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700 block">Location Coordinates</span>
                <p className="text-slate-600 mt-1">{selectedTask.location?.address}</p>
                <p className="text-slate-400 font-mono text-[11px] mt-0.5">
                  [{selectedTask.location?.coordinates?.join(', ')}]
                </p>
              </div>

              <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                <span className="font-semibold text-slate-700 block">Assigned Inspector</span>
                <p className="text-slate-800 font-medium mt-1">
                  {(selectedTask.assignedTo as any)?.name || 'Unassigned'}
                </p>
                <p className="text-slate-500 text-[11px]">
                  Deadline: {new Date(selectedTask.deadline).toLocaleDateString()}
                </p>
              </div>
            </div>

            {selectedTask.specialInstructions && (
              <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg text-xs text-amber-800">
                <span className="font-bold">Special Instructions:</span> {selectedTask.specialInstructions}
              </div>
            )}

            {/* Checklist Template Preview */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Mandatory Inspection Checklist Template ({selectedTask.checklistTemplate?.length || 0} Items)
              </h4>
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {selectedTask.checklistTemplate?.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs flex items-center justify-between"
                  >
                    <span className="text-slate-700">{item.text}</span>
                    <span className="text-[10px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-medium">
                      {item.isMandatory ? 'Required' : 'Optional'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold hover:bg-slate-700"
              >
                Close Details
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal: Reassign Task */}
      {reassignModalTask && (
        <Modal
          isOpen={!!reassignModalTask}
          onClose={() => setReassignModalTask(null)}
          title="Reassign Inspection Task"
          subtitle={`Reassigning "${reassignModalTask.title}"`}
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Select New Inspector</label>
              <select
                value={newAssigneeId}
                onChange={(e) => setNewAssigneeId(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none bg-white"
              >
                <option value="">Select Inspector...</option>
                {inspectors.map((i) => (
                  <option key={i.id || i._id} value={i.id || i._id}>
                    {i.name} ({i.department || 'Field Inspector'})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReassignModalTask(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newAssigneeId || reassignMutation.isPending}
                onClick={() => {
                  reassignMutation.mutate({
                    id: reassignModalTask.id || reassignModalTask._id || '',
                    assignedTo: newAssigneeId,
                  });
                }}
                className="px-4 py-2 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
              >
                {reassignMutation.isPending ? 'Reassigning...' : 'Confirm Reassignment'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
