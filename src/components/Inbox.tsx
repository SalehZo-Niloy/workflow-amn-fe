import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { Case } from '../types';
import { Link } from 'react-router-dom';
import { Clock, AlertCircle, Plus } from 'lucide-react';
import { format } from 'date-fns';

export const Inbox: React.FC = () => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCases();
  }, []);

  const loadCases = async () => {
    try {
      const data = await api.getCases();
      setCases(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCase = async () => {
    const name = prompt("Enter Applicant Name:", "New Applicant");
    if (!name) return;
    const amountStr = prompt("Enter Loan Amount:", "50000");
    if (!amountStr) return;
    
    try {
        await api.createCase(name, parseInt(amountStr));
        loadCases();
    } catch (e) {
        alert("Failed to create case");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Approved': return 'bg-green-100 text-green-800';
      case 'Rejected': return 'bg-red-100 text-red-800';
      case 'Draft': return 'bg-gray-100 text-gray-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900">My Inbox</h2>
        <div className="flex space-x-2">
          <button 
            onClick={handleCreateCase}
            className="px-4 py-2 bg-indigo-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-indigo-700 flex items-center"
          >
            <Plus className="w-4 h-4 mr-2"/>
            New Case
          </button>
          <button className="px-4 py-2 bg-white border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50">
            Filter
          </button>
        </div>
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {cases.map((c) => (
            <li key={c.id}>
              <Link to={`/cases/${c.id}`} className="block hover:bg-gray-50">
                <div className="px-4 py-4 sm:px-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <p className="text-sm font-medium text-indigo-600 truncate">{c.id}</p>
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(c.currentState)}`}>
                        {c.currentState}
                      </span>
                    </div>
                    <div className="ml-2 flex-shrink-0 flex">
                      <p className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                        ${c.amount.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 sm:flex sm:justify-between">
                    <div className="sm:flex">
                      <p className="flex items-center text-sm text-gray-500">
                        {c.applicantName}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center text-sm text-gray-500 sm:mt-0">
                      <Clock className="flex-shrink-0 mr-1.5 h-4 w-4 text-gray-400" />
                      <p>
                        Updated {format(new Date(c.updatedAt), 'MMM d, yyyy')}
                      </p>
                    </div>
                  </div>
                  {c.tasks.filter(t => t.status === 'Open').length > 0 && (
                     <div className="mt-2">
                        <p className="flex items-center text-sm text-red-500">
                           <AlertCircle className="w-4 h-4 mr-1"/>
                           Pending Tasks: {c.tasks.filter(t => t.status === 'Open').map(t => t.name).join(', ')}
                        </p>
                     </div>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
