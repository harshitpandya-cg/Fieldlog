import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Users,
  UserPlus,
  Search,
  Phone,
  Mail,
  Briefcase,
  CheckCircle,
  AlertCircle,
  Check,
  X,
  Edit2,
  Clock,
} from 'lucide-react';
import { inspectorsApi, authApi } from '../services/api';
import { InspectorWithStats } from '../types';
import { Modal } from '../components/common/Modal';

export const InspectorsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterActive, setFilterActive] = useState<string>('all');
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [editingInspector, setEditingInspector] = useState<InspectorWithStats | null>(null);

  // Form states for registering new inspector
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    department: 'Roadways & Pavement Division',
  });
  const [registerError, setRegisterError] = useState('');
  const [registerSuccess, setRegisterSuccess] = useState('');

  // Fetch inspectors
  const { data, isLoading } = useQuery({
    queryKey: ['inspectors', searchTerm, filterActive],
    queryFn: async () => {
      const params: any = {};
      if (searchTerm) params.search = searchTerm;
      if (filterActive !== 'all') params.isActive = filterActive === 'active';
      return (await inspectorsApi.getAll(params)).data;
    },
  });

  // Mutation: Register Inspector
  const registerMutation = useMutation({
    mutationFn: (newInspector: typeof formData) => authApi.registerInspector(newInspector),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspectors'] });
      setRegisterSuccess('Inspector successfully registered and active.');
      setFormData({
        name: '',
        email: '',
        password: '',
        phone: '',
        department: 'Roadways & Pavement Division',
      });
      setTimeout(() => {
        setIsRegisterModalOpen(false);
        setRegisterSuccess('');
      }, 1500);
    },
    onError: (err: any) => {
      setRegisterError(err.response?.data?.message || 'Failed to register inspector.');
    },
  });

  // Mutation: Toggle Active / Update
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => inspectorsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['inspectors'] });
      setEditingInspector(null);
    },
  });

  const inspectors = data?.inspectors || [];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inspector Team Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Register and manage field personnel, track workloads, and adjust assignments.
          </p>
        </div>
        <button
          onClick={() => {
            setRegisterError('');
            setRegisterSuccess('');
            setIsRegisterModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm transition-all cursor-pointer self-start sm:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>Register New Inspector</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-4 justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            placeholder="Search by name, email, department..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500 bg-slate-50 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Status:</span>
          <select
            value={filterActive}
            onChange={(e) => setFilterActive(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="all">All Personnel</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
      </div>

      {/* Inspectors Cards Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 bg-slate-200 rounded-xl"></div>
          ))}
        </div>
      ) : inspectors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {inspectors.map((inspector) => (
            <div
              key={inspector.id || inspector._id}
              className={`bg-white rounded-xl border p-5 shadow-sm transition-all hover:shadow-md flex flex-col justify-between ${
                inspector.isActive ? 'border-slate-200/90' : 'border-slate-300 opacity-70 bg-slate-50/50'
              }`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-fieldlog-teal-50 text-fieldlog-teal-700 font-bold text-sm flex items-center justify-center border border-fieldlog-teal-200">
                      {inspector.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{inspector.name}</h3>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium mt-0.5 ${
                          inspector.isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {inspector.isActive ? 'Active in Field' : 'Deactivated'}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => setEditingInspector(inspector)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Details */}
                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{inspector.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{inspector.phone || 'No phone recorded'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Briefcase className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{inspector.department || 'Infrastructure Operations'}</span>
                  </div>
                </div>
              </div>

              {/* Workload Stats Bar */}
              <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div className="bg-slate-50 p-2 rounded-lg">
                  <span className="text-[10px] uppercase tracking-wider text-slate-400 block">Total</span>
                  <span className="text-sm font-bold text-slate-800">{inspector.stats?.totalTasks || 0}</span>
                </div>
                <div className="bg-amber-50/70 p-2 rounded-lg">
                  <span className="text-[10px] uppercase tracking-wider text-amber-600 block">Active</span>
                  <span className="text-sm font-bold text-amber-700">{inspector.stats?.inProgressTasks || 0}</span>
                </div>
                <div className="bg-emerald-50/70 p-2 rounded-lg">
                  <span className="text-[10px] uppercase tracking-wider text-emerald-600 block">Done</span>
                  <span className="text-sm font-bold text-emerald-700">{inspector.stats?.completedTasks || 0}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">No inspectors found</h3>
          <p className="text-xs text-slate-500 mt-1">
            Try adjusting your search terms or register a new team member.
          </p>
        </div>
      )}

      {/* Modal: Register Inspector */}
      <Modal
        isOpen={isRegisterModalOpen}
        onClose={() => setIsRegisterModalOpen(false)}
        title="Register New Field Inspector"
        subtitle="Create credentials for a field team member to log into the FieldLog mobile app."
      >
        {registerError && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{registerError}</span>
          </div>
        )}
        {registerSuccess && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{registerSuccess}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRegisterError('');
            registerMutation.mutate(formData);
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Jordan Rivera"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <input
              type="email"
              required
              placeholder="e.g. jordan.rivera@fieldlog.org"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Initial Password</label>
            <input
              type="password"
              required
              minLength={6}
              placeholder="Minimum 6 characters"
              value={formData.password}
              onChange={(e) => setFormData({ ...formData, password: e.target.value })}
              className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="text"
                placeholder="+1 (555) 000-0000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
              <select
                value={formData.department}
                onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none bg-white"
              >
                <option value="Roadways & Pavement Division">Roadways & Pavement</option>
                <option value="Water & Drainage Works">Water & Drainage</option>
                <option value="Electrical & Street Lighting">Electrical & Lighting</option>
                <option value="Facilities Maintenance">Facilities</option>
                <option value="Construction & Safety">Construction</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={registerMutation.isPending}
              className="px-4 py-2 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              {registerMutation.isPending ? 'Registering...' : 'Create Account'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Edit Inspector */}
      {editingInspector && (
        <Modal
          isOpen={!!editingInspector}
          onClose={() => setEditingInspector(null)}
          title={`Edit ${editingInspector.name}`}
          subtitle="Update personnel details or toggle active status."
        >
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                value={editingInspector.name}
                onChange={(e) =>
                  setEditingInspector({ ...editingInspector, name: e.target.value })
                }
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="text"
                value={editingInspector.phone || ''}
                onChange={(e) =>
                  setEditingInspector({ ...editingInspector, phone: e.target.value })
                }
                className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setEditingInspector({
                      ...editingInspector,
                      isActive: !editingInspector.isActive,
                    })
                  }
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium border flex items-center gap-2 ${
                    editingInspector.isActive
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                      : 'bg-rose-50 text-rose-700 border-rose-300'
                  }`}
                >
                  {editingInspector.isActive ? <Check className="w-3.5 h-3.5" /> : <X className="w-3.5 h-3.5" />}
                  {editingInspector.isActive ? 'Active in Field' : 'Deactivated'}
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingInspector(null)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  updateMutation.mutate({
                    id: editingInspector.id || editingInspector._id || '',
                    data: {
                      name: editingInspector.name,
                      phone: editingInspector.phone,
                      isActive: editingInspector.isActive,
                    },
                  });
                }}
                disabled={updateMutation.isPending}
                className="px-4 py-2 rounded-lg bg-fieldlog-teal-600 hover:bg-fieldlog-teal-500 text-white text-xs font-semibold shadow-sm"
              >
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
