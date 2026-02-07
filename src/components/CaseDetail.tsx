import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../services/api';
import { Case, WorkflowTransition } from '../types';
import { format } from 'date-fns';
import { CheckCircle, XCircle, ArrowRight, FileText, Activity, AlertTriangle, Eye } from 'lucide-react';

export const CaseDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const [caseData, setCaseData] = useState<Case | null>(null);
  const [transitions, setTransitions] = useState<WorkflowTransition[]>([]);
  const [sla, setSla] = useState<{ overdue: boolean, minutesOverdue: number, deadline?: string, actionTaken?: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'details' | 'history' | 'sla'>('details');
  const [comment, setComment] = useState('');
  const [role, setRole] = useState('Ops'); // Default mock role
  const [countdown, setCountdown] = useState('');
  const [editedData, setEditedData] = useState<string>('{}');

  useEffect(() => {
    if (sla && !sla.overdue && sla.deadline) {
        const interval = setInterval(() => {
            const now = new Date();
            const deadline = new Date(sla.deadline!);
            const remaining = deadline.getTime() - now.getTime();
            
            if (remaining > 0) {
                const hours = Math.floor(remaining / (1000 * 60 * 60));
                const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60));
                const seconds = Math.floor((remaining % (1000 * 60)) / 1000);
                setCountdown(`${hours}h ${minutes}m ${seconds}s`);
            } else {
                setCountdown('Breached');
                if (id) loadData(id); // Refresh to show overdue state
            }
        }, 1000);
        return () => clearInterval(interval);
    } else {
        setCountdown('');
    }
  }, [sla, id]);

  useEffect(() => {
    if (id) {
      loadData(id);
    }
  }, [id, role]);

  const loadData = async (caseId: string) => {
    try {
      setLoading(true);
      const [c, t, s] = await Promise.all([
        api.getCase(caseId, role),
        api.getAvailableTransitions(caseId),
        api.checkSLA(caseId)
      ]);
      setCaseData(c);
      setEditedData(JSON.stringify(c.data, null, 2));
      setTransitions(t);
      setSla(s);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleTransition = async (transitionName: string) => {
    if (!caseData) return;
    try {
      let payload = {};
      try {
        payload = JSON.parse(editedData);
      } catch (e) {
        alert('Invalid JSON in Application Data');
        return;
      }

      const updatedCase = await api.executeTransition(caseData.id, transitionName, { comment, payload }, 'admin');
      setCaseData(updatedCase);
      setEditedData(JSON.stringify(updatedCase.data, null, 2));
      // Reload transitions for the new state
      const newTransitions = await api.getAvailableTransitions(updatedCase.id);
      setTransitions(newTransitions);
      // Reload SLA
      const newSla = await api.checkSLA(updatedCase.id);
      setSla(newSla);
      setComment('');
    } catch (error: any) {
      alert(error.message);
    }
  };

  if (loading && !caseData) return <div>Loading...</div>;
  if (!caseData) return <div>Case not found</div>;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-start">
          <div>
            <div className="flex items-center space-x-3">
              <h1 className="text-2xl font-bold text-gray-900">{caseData.id}</h1>
              <span className="px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                {caseData.currentState}
              </span>
              <span className="text-xs text-gray-400 border px-2 py-0.5 rounded">v{caseData.workflowVersion || 1}</span>
            </div>
            <p className="mt-1 text-gray-500">
              {caseData.applicantName} • ${caseData.amount.toLocaleString()}
            </p>
          </div>
          <div className="flex flex-col items-end space-y-2">
            <div className="text-sm text-gray-500">
              Created: {format(new Date(caseData.createdAt), 'MMM d, yyyy')}
            </div>
            
            {/* View As Role Selector */}
            <div className="flex items-center space-x-2 text-sm">
                <Eye className="w-4 h-4 text-gray-400" />
                <span className="text-gray-500">View as:</span>
                <select 
                    className="border rounded px-1 py-0.5 text-xs"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                >
                    <option value="Ops">Ops</option>
                    <option value="Applicant">Applicant</option>
                    <option value="Officer">Officer</option>
                    <option value="Underwriter">Underwriter</option>
                    <option value="Compliance Officer">Compliance Officer</option>
                    <option value="Committee Member">Committee Member</option>
                    <option value="Admin">Admin</option>
                </select>
            </div>
          </div>
        </div>

        {/* SLA Status */}
        {sla && (sla.deadline || sla.overdue) && (
            <div className={`mt-4 border rounded-md p-3 flex items-start ${sla.overdue ? 'bg-red-50 border-red-200' : 'bg-blue-50 border-blue-200'}`}>
                {sla.overdue ? (
                    <AlertTriangle className="w-5 h-5 text-red-500 mr-2 mt-0.5" />
                ) : (
                    <Activity className="w-5 h-5 text-blue-500 mr-2 mt-0.5" />
                )}
                <div>
                    <h4 className={`text-sm font-medium ${sla.overdue ? 'text-red-800' : 'text-blue-800'}`}>
                        {sla.overdue ? 'SLA Overdue' : 'SLA Active'}
                    </h4>
                    <p className={`text-sm mt-1 ${sla.overdue ? 'text-red-700' : 'text-blue-700'}`}>
                        {sla.overdue ? (
                            <>
                                Task is overdue by {sla.minutesOverdue} minutes.
                                {sla.actionTaken && <span className="block font-semibold mt-1">Action: {sla.actionTaken}</span>}
                            </>
                        ) : (
                            <>
                                Deadline in: <span className="font-mono font-bold">{countdown}</span>
                                {sla.deadline && <span className="block text-xs mt-1">Due: {format(new Date(sla.deadline), 'MMM d, h:mm a')}</span>}
                            </>
                        )}
                    </p>
                </div>
            </div>
        )}

        {/* Tabs */}
        <div className="mt-6 border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('details')}
              className={`${
                activeTab === 'details'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              Case Details
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`${
                activeTab === 'history'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              History
            </button>
            <button
              onClick={() => setActiveTab('sla')}
              className={`${
                activeTab === 'sla'
                  ? 'border-indigo-500 text-indigo-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
            >
              SLA History
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="mt-6">
           {activeTab === 'details' ? (
               <div className="grid grid-cols-1 gap-6">
                   <div className="bg-gray-50 p-4 rounded-md border">
                       <h3 className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wider">Application Data</h3>
                       {['Draft', 'Rework'].includes(caseData.currentState) ? (
                           <textarea
                               className="w-full h-96 p-3 text-xs font-mono border rounded focus:ring-indigo-500 focus:border-indigo-500"
                               value={editedData}
                               onChange={(e) => setEditedData(e.target.value)}
                           />
                       ) : (
                           <pre className="text-xs bg-white p-3 rounded border overflow-auto max-h-96">
                               {JSON.stringify(caseData.data, null, 2)}
                           </pre>
                       )}
                   </div>
                   
                   {caseData.tasks.length > 0 && (
                       <div>
                           <h3 className="text-sm font-medium text-gray-500 mb-2 uppercase tracking-wider">Open Tasks</h3>
                           <ul className="space-y-2">
                               {caseData.tasks.map(task => (
                                   <li key={task.id} className="bg-white p-3 rounded border shadow-sm flex justify-between items-center">
                                       <div>
                                           <div className="font-medium text-sm">{task.name}</div>
                                           <div className="text-xs text-gray-500">Assigned: {task.assignedGroup}</div>
                                       </div>
                                       <span className={`px-2 py-0.5 rounded text-xs ${task.status === 'Open' ? 'bg-green-100 text-green-800' : 'bg-gray-100'}`}>
                                           {task.status}
                                       </span>
                                   </li>
                               ))}
                           </ul>
                       </div>
                   )}
               </div>
           ) : activeTab === 'history' ? (
               <div className="flow-root">
                   <ul className="-mb-8">
                       {caseData.history.map((event, idx) => (
                           <li key={idx}>
                               <div className="relative pb-8">
                                   {idx !== caseData.history.length - 1 && (
                                       <span className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200" aria-hidden="true"></span>
                                   )}
                                   <div className="relative flex space-x-3">
                                       <div className="h-8 w-8 rounded-full bg-indigo-500 flex items-center justify-center ring-8 ring-white">
                                            <Activity className="h-4 w-4 text-white" />
                                       </div>
                                       <div className="min-w-0 flex-1 pt-1.5 flex justify-between space-x-4">
                                           <div>
                                               <p className="text-sm text-gray-500">
                                                   Transitioned from <span className="font-medium text-gray-900">{event.from}</span> to <span className="font-medium text-gray-900">{event.to}</span>
                                               </p>
                                               {event.comment && (
                                                   <p className="mt-1 text-sm text-gray-600 italic">"{event.comment}"</p>
                                               )}
                                           </div>
                                           <div className="text-right text-sm whitespace-nowrap text-gray-500">
                                               {format(new Date(event.timestamp), 'MMM d, h:mm a')}
                                               <div className="text-xs">by {event.performedBy}</div>
                                           </div>
                                       </div>
                                   </div>
                               </div>
                           </li>
                       ))}
                   </ul>
               </div>
           ) : (
               <div className="overflow-hidden shadow ring-1 ring-black ring-opacity-5 md:rounded-lg">
                   <table className="min-w-full divide-y divide-gray-300">
                       <thead className="bg-gray-50">
                           <tr>
                               <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-gray-900">State</th>
                               <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Duration</th>
                               <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">SLA Target</th>
                               <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-gray-900">Status</th>
                           </tr>
                       </thead>
                       <tbody className="divide-y divide-gray-200 bg-white">
                           {caseData.slaHistory && caseData.slaHistory.length > 0 ? (
                               caseData.slaHistory.map((entry, idx) => (
                                   <tr key={idx}>
                                       <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900">{entry.state}</td>
                                       <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{entry.durationMinutes} mins</td>
                                       <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">{entry.slaDurationMinutes} mins</td>
                                       <td className="whitespace-nowrap px-3 py-4 text-sm">
                                           <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${entry.met ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                               {entry.met ? 'Met' : 'Missed'}
                                           </span>
                                       </td>
                                   </tr>
                               ))
                           ) : (
                               <tr>
                                   <td colSpan={4} className="py-4 text-center text-sm text-gray-500">No SLA history available</td>
                               </tr>
                           )}
                       </tbody>
                   </table>
               </div>
           )}
        </div>

        {/* Action Bar */}
        <div className="mt-6 border-t pt-4">
           <div className="flex items-center space-x-4">
              <input 
                 type="text" 
                 placeholder="Add comment..." 
                 className="flex-1 border rounded px-3 py-2 text-sm"
                 value={comment}
                 onChange={e => setComment(e.target.value)}
              />
              <div className="flex space-x-2">
                {transitions.length === 0 && (
                   <span className="text-gray-500 text-sm italic">No actions available</span>
                )}
                {transitions.map(t => (
                  <button
                    key={t.name}
                    onClick={() => handleTransition(t.name)}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
           </div>
        </div>

      </div>
    </div>
  );
};
