import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Search,
  CheckCircle,
  XCircle,
  MapPin,
  Calendar,
  AlertTriangle,
  User,
  Image as ImageIcon,
  Check,
  X,
  MessageSquare,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { reportsApi, inspectorsApi } from '../services/api';
import { Report } from '../types';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';

export const ReportsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('');
  const [inspectorFilter, setInspectorFilter] = useState('');
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Review Decision States
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected'>('approved');
  const [supervisorFeedback, setSupervisorFeedback] = useState('');
  const [feedbackError, setFeedbackError] = useState('');

  // Fetch reports
  const { data: reportsData, isLoading: loadingReports } = useQuery({
    queryKey: ['reports', statusFilter, inspectorFilter],
    queryFn: async () => {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;
      if (inspectorFilter) params.inspectorId = inspectorFilter;
      return (await reportsApi.getAll(params)).data;
    },
  });

  // Fetch inspectors for filter dropdown
  const { data: inspectorsData } = useQuery({
    queryKey: ['inspectors'],
    queryFn: async () => (await inspectorsApi.getAll()).data,
  });

  const reports = reportsData?.reports || [];
  const inspectors = inspectorsData?.inspectors || [];

  // Mutation: Submit Review (Approve or Reject)
  const reviewMutation = useMutation({
    mutationFn: ({
      id,
      decision,
    }: {
      id: string;
      decision: { reviewStatus: 'approved' | 'rejected'; supervisorFeedback?: string };
    }) => reportsApi.review(id, decision),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reports'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setIsReviewModalOpen(false);
      setSelectedReport(null);
      setSupervisorFeedback('');
      setFeedbackError('');
    },
    onError: (err: any) => {
      setFeedbackError(err.response?.data?.message || 'Failed to submit review.');
    },
  });

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (decisionType === 'rejected' && (!supervisorFeedback || supervisorFeedback.trim().length < 5)) {
      setFeedbackError('Constructive feedback (at least 5 characters) is required when requesting corrections.');
      return;
    }

    if (!selectedReport) return;

    reviewMutation.mutate({
      id: selectedReport.id || selectedReport._id || '',
      decision: {
        reviewStatus: decisionType,
        supervisorFeedback: supervisorFeedback.trim(),
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Inspection Report Audits
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review submitted photographic evidence, checklist completions, and verify field observations.
          </p>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200/90 shadow-sm flex flex-col sm:flex-row items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium">Review Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="">All Review Statuses</option>
            <option value="submitted">Awaiting Review</option>
            <option value="approved">Approved</option>
            <option value="rejected">Needs Corrections</option>
          </select>

          <span className="text-xs text-slate-500 font-medium ml-2">Inspector:</span>
          <select
            value={inspectorFilter}
            onChange={(e) => setInspectorFilter(e.target.value)}
            className="text-xs border border-slate-200 rounded-lg px-3 py-2 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-fieldlog-teal-500"
          >
            <option value="">All Inspectors</option>
            {inspectors.map((i) => (
              <option key={i.id || i._id} value={i.id || i._id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Reports Grid */}
      {loadingReports ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 animate-pulse">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-slate-200 rounded-xl"></div>
          ))}
        </div>
      ) : reports.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reports.map((report) => (
            <div
              key={report.id || report._id}
              className="bg-white rounded-xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden"
            >
              {/* Evidence Photo Preview Header if exists */}
              {report.photoUrls && report.photoUrls.length > 0 ? (
                <div className="h-36 bg-slate-100 relative overflow-hidden">
                  <img
                    src={report.photoUrls[0]}
                    alt="Inspection Evidence"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5">
                    <StatusBadge type="review" value={report.reviewStatus} />
                  </div>
                  {report.photoUrls.length > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 bg-slate-900/70 backdrop-blur-sm text-white text-[11px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                      <ImageIcon className="w-3 h-3" /> +{report.photoUrls.length - 1} more
                    </span>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <span className="text-xs text-slate-400 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> No photo preview
                  </span>
                  <StatusBadge type="review" value={report.reviewStatus} />
                </div>
              )}

              {/* Card Body */}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug line-clamp-1">
                    {report.taskId?.title || 'Inspection Report'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-1 line-clamp-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{report.location?.address || 'Field Location'}</span>
                  </p>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Inspector:</span>
                      <span className="font-semibold text-slate-800">
                        {report.inspectorId?.name || 'Inspector'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Observations:</span>
                      <span className="font-semibold text-slate-800">
                        {report.observations?.length || 0} findings recorded
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-400">Checklist Items:</span>
                      <span className="font-semibold text-slate-800">
                        {report.checklist?.filter((c) => c.status === 'completed').length || 0} /{' '}
                        {report.checklist?.length || 0} verified
                      </span>
                    </div>
                  </div>

                  {report.supervisorFeedback && (
                    <div className="mt-3 p-2.5 bg-rose-50/80 border border-rose-200/70 rounded-lg text-xs text-rose-800">
                      <span className="font-bold">Supervisor Feedback:</span> "{report.supervisorFeedback}"
                    </div>
                  )}
                </div>

                {/* Footer Action */}
                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">
                    {new Date(report.inspectionDate).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => {
                      setSelectedReport(report);
                      setIsReviewModalOpen(true);
                      setDecisionType('approved');
                      setSupervisorFeedback(report.supervisorFeedback || '');
                      setFeedbackError('');
                    }}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-fieldlog-teal-50 text-fieldlog-teal-700 hover:bg-fieldlog-teal-600 hover:text-white transition-all cursor-pointer"
                  >
                    Audit & Review
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">No inspection reports match filters</h3>
          <p className="text-xs text-slate-500 mt-1">
            When field inspectors complete and sync their checklists, reports will appear here for audit.
          </p>
        </div>
      )}

      {/* Modal: Full Report Audit & Approval Workflow */}
      {selectedReport && isReviewModalOpen && (
        <Modal
          isOpen={isReviewModalOpen}
          onClose={() => setIsReviewModalOpen(false)}
          title={`Audit Report: ${selectedReport.taskId?.title || 'Inspection'}`}
          subtitle={`Submitted by ${selectedReport.inspectorId?.name} on ${new Date(
            selectedReport.inspectionDate
          ).toLocaleDateString()}`}
          maxWidth="2xl"
        >
          <div className="space-y-6 max-h-[75vh] overflow-y-auto pr-1">
            {/* Metadata Bar */}
            <div className="flex flex-wrap items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
              <StatusBadge type="review" value={selectedReport.reviewStatus} />
              <div className="flex items-center gap-1 text-slate-600">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{selectedReport.location?.address}</span>
              </div>
              <div className="text-slate-400 font-mono text-[11px] ml-auto">
                Client ID: {selectedReport.clientReportId?.slice(0, 8)}...
              </div>
            </div>

            {/* Observations Section */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Field Observations ({selectedReport.observations?.length || 0})
              </h4>
              <div className="space-y-3">
                {selectedReport.observations?.map((obs, idx) => (
                  <div
                    key={obs.id || idx}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h5 className="text-xs font-bold text-slate-900">{obs.title}</h5>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Category: {obs.category || 'General'} • Condition: {obs.condition || 'Fair'}
                        </p>
                      </div>
                      <StatusBadge type="priority" value={obs.severity} />
                    </div>
                    <p className="text-xs text-slate-700 mt-2 leading-relaxed">{obs.description}</p>
                    {obs.photos && obs.photos.length > 0 && (
                      <div className="mt-3 flex gap-2 overflow-x-auto">
                        {obs.photos.map((photo, pIdx) => (
                          <img
                            key={pIdx}
                            src={photo}
                            alt="Observation finding"
                            className="w-20 h-20 object-cover rounded-lg border border-slate-200"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {(!selectedReport.observations || selectedReport.observations.length === 0) && (
                  <p className="text-xs text-slate-400 italic">No specific defect observations recorded.</p>
                )}
              </div>
            </div>

            {/* Checklist Verification */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                Inspection Checklist Audit
              </h4>
              <div className="space-y-1.5">
                {selectedReport.checklist?.map((item, idx) => (
                  <div
                    key={item.itemId || idx}
                    className="p-2.5 rounded-lg border border-slate-100 bg-slate-50 flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-800">{item.text}</span>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold ${
                        item.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'na'
                          ? 'bg-slate-200 text-slate-600'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.status === 'completed'
                        ? 'Completed'
                        : item.status === 'na'
                        ? 'N/A'
                        : 'Incomplete'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Supervisor Review Form */}
            <div className="pt-4 border-t border-slate-200">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 mb-3 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-fieldlog-teal-600" />
                Supervisor Determination
              </h4>

              {feedbackError && (
                <div className="mb-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {feedbackError}
                </div>
              )}

              <form onSubmit={handleReviewSubmit} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDecisionType('approved')}
                    className={`py-3 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      decisionType === 'approved'
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle className="w-4 h-4" />
                    <span>Approve Inspection</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDecisionType('rejected')}
                    className={`py-3 px-4 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                      decisionType === 'rejected'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Request Corrections</span>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Supervisor Feedback & Review Notes {decisionType === 'rejected' && <span className="text-rose-500">*</span>}
                  </label>
                  <textarea
                    rows={3}
                    placeholder={
                      decisionType === 'rejected'
                        ? 'Specify exactly what needs to be corrected before approval (mandatory)...'
                        : 'Optional commendation or audit notes for the inspector...'
                    }
                    value={supervisorFeedback}
                    onChange={(e) => setSupervisorFeedback(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-fieldlog-teal-500 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsReviewModalOpen(false)}
                    className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reviewMutation.isPending}
                    className={`px-5 py-2 rounded-lg text-white text-xs font-bold shadow-sm transition-all disabled:opacity-60 ${
                      decisionType === 'approved'
                        ? 'bg-emerald-600 hover:bg-emerald-500'
                        : 'bg-rose-600 hover:bg-rose-500'
                    }`}
                  >
                    {reviewMutation.isPending
                      ? 'Submitting Decision...'
                      : decisionType === 'approved'
                      ? 'Confirm Approval'
                      : 'Send Corrections Request'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
};
