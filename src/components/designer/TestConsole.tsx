import React, { useState } from 'react';
import { WorkflowDefinition, WorkflowState, WorkflowTransition } from '../../types';
import { API_BASE } from '../../services/api';

interface TestConsoleProps {
  workflow: WorkflowDefinition;
}

export const TestConsole: React.FC<TestConsoleProps> = ({ workflow }) => {
  const [currentState, setCurrentState] = useState(workflow.states[0]?.name || '');
  const [transitionName, setTransitionName] = useState('');
  const [payload, setPayload] = useState('{\n  "amount": 50000\n}');
  const [role, setRole] = useState('Ops');
  const [result, setResult] = useState<any>(null);

  const handleSimulate = async () => {
    try {
      const res = await fetch(`${API_BASE}/workflows/${workflow.id}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentState,
          transitionName,
          data: { payload: JSON.parse(payload) },
          role
        })
      });
      const data = await res.json();
      setResult(data);
    } catch (e: any) {
      setResult({ success: false, error: 'Invalid JSON or Network Error' });
    }
  };

  return (
    <div className="bg-gray-900 text-gray-200 p-4 rounded-lg font-mono text-sm h-full flex flex-col">
      <h3 className="text-white font-bold mb-4 border-b border-gray-700 pb-2">Test Console</h3>
      
      <div className="space-y-4 flex-1 overflow-auto">
        <div>
          <label className="block text-xs text-gray-400 mb-1">Current State</label>
          <select 
            className="bg-gray-800 border border-gray-700 rounded w-full p-2 text-white"
            value={currentState}
            onChange={(e) => setCurrentState(e.target.value)}
          >
            {workflow.states.map((s: WorkflowState) => (
              <option key={s.name} value={s.name}>{s.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1">Transition Name</label>
          <select 
            className="bg-gray-800 border border-gray-700 rounded w-full p-2 text-white"
            value={transitionName}
            onChange={(e) => setTransitionName(e.target.value)}
          >
             <option value="">-- Select --</option>
            {workflow.transitions
               .filter((t: WorkflowTransition) => t.from === currentState)
               .map((t: WorkflowTransition, i: number) => (
              <option key={i} value={t.name}>{t.name} (to {t.to})</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1">User Role</label>
          <input 
            className="bg-gray-800 border border-gray-700 rounded w-full p-2 text-white"
            value={role}
            onChange={e => setRole(e.target.value)}
          />
        </div>

        <div>
          <label className="block text-xs text-gray-400 mb-1">Case Data (JSON)</label>
          <textarea 
            className="bg-gray-800 border border-gray-700 rounded w-full p-2 text-white h-32 font-mono"
            value={payload}
            onChange={e => setPayload(e.target.value)}
          />
        </div>

        <button 
          onClick={handleSimulate}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 px-4 rounded"
        >
          Simulate Transition
        </button>

        {result && (
          <div className={`p-3 rounded border ${result.success ? 'bg-green-900 border-green-700' : 'bg-red-900 border-red-700'}`}>
            <p className="font-bold">{result.success ? 'SUCCESS' : 'FAILED'}</p>
            {result.success ? (
               <p>Moved to state: <span className="text-yellow-300">{result.nextState}</span></p>
            ) : (
               <p className="text-red-300">{result.error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
