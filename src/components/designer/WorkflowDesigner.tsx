import React, { useEffect, useState } from 'react';
import { WorkflowGraph } from './WorkflowGraph';
import { PropertyEditor } from './PropertyEditor';
import { TestConsole } from './TestConsole';
import { WorkflowDefinition, WorkflowTransition, WorkflowState } from '../../types';
import { Save, Play, FilePlus, CheckCircle, PlusCircle } from 'lucide-react';
import { API_BASE } from '../../services/api';

export const WorkflowDesigner: React.FC = () => {
  const [workflow, setWorkflow] = useState<WorkflowDefinition | null>(null);
  const [versions, setVersions] = useState<WorkflowDefinition[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedElement, setSelectedElement] = useState<any>(null);
  const [elementType, setElementType] = useState<'node' | 'edge' | null>(null);
  const [showConsole, setShowConsole] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_BASE}/workflows`)
      .then(res => {
          if (!res.ok) throw new Error(`Failed to fetch workflows: ${res.status} ${res.statusText}`);
          return res.json();
      })
      .then(data => {
        if (data.length > 0) {
            const id = data[0].id;
            Promise.all([
                fetch(`${API_BASE}/workflows/${id}/versions`).then(r => {
                    if (!r.ok) throw new Error(`Failed to fetch versions: ${r.status}`);
                    return r.json();
                }),
                fetch(`${API_BASE}/workflows/${id}`).then(r => {
                    if (!r.ok) throw new Error(`Failed to fetch workflow: ${r.status}`);
                    return r.json();
                })
            ]).then(([versionsData, workflowData]) => {
                setVersions(versionsData);
                setWorkflow(workflowData);
                setLoading(false);
            }).catch(e => {
                console.error("Error loading details:", e);
                setError(e.message);
                setLoading(false);
            });
        } else {
            setLoading(false);
        }
      })
      .catch(e => {
          console.error("Error fetching workflows:", e);
          setError(e.message);
          setLoading(false);
      });
  }, []);

  const loadWorkflowVersions = (id: string) => {
      fetch(`${API_BASE}/workflows/${id}/versions`)
        .then(res => {
            if (!res.ok) throw new Error(`Failed to fetch versions: ${res.status}`);
            return res.text();
        })
        .then(text => {
            try {
                return JSON.parse(text);
            } catch (e) {
                console.error("Invalid JSON from versions:", text);
                throw new Error("Invalid JSON response");
            }
        })
        .then(data => setVersions(data))
        .catch(e => console.error("Error loading versions:", e));
  };

  const loadWorkflow = (id: string, version?: number) => {
      let url = `${API_BASE}/workflows/${id}`;
      if (version) url += `?version=${version}`;
      
      fetch(url)
        .then(res => {
            if (!res.ok) throw new Error(`Failed to fetch workflow: ${res.status}`);
            return res.text();
        })
        .then(text => {
            try {
                return JSON.parse(text);
            } catch (e) {
                console.error("Invalid JSON from workflow:", text);
                throw new Error("Invalid JSON response");
            }
        })
        .then(data => setWorkflow(data))
        .catch(e => console.error("Error loading workflow:", e));
  };

  const handleSave = async () => {
    if (!workflow) return;
    try {
      const res = await fetch(`${API_BASE}/workflows/${workflow.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workflow)
      });
      if (res.ok) {
        alert('Workflow saved successfully!');
        loadWorkflowVersions(workflow.id);
      } else {
        const err = await res.json();
        alert(`Failed to save: ${err.error}`);
      }
    } catch (e) {
      alert('Error saving workflow');
    }
  };

  const handlePublish = async () => {
    if (!workflow) return;
    try {
      const res = await fetch(`${API_BASE}/workflows/${workflow.id}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ version: workflow.version })
      });
          if (res.ok) {
              alert('Version published!');
              const updated = await res.json();
              setWorkflow(updated);
              loadWorkflowVersions(workflow.id);
          } else {
              alert('Publish failed');
          }
      } catch (e) {
          alert('Error publishing');
      }
  };

  const handleCreateDraft = async () => {
      if (!workflow) return;
      try {
          const res = await fetch(`${API_BASE}/workflows/${workflow.id}/draft`, {
              method: 'POST'
          });
          if (res.ok) {
              const draft = await res.json();
              setWorkflow(draft);
              loadWorkflowVersions(workflow.id);
              alert('New Draft Created');
          } else {
              alert('Failed to create draft');
          }
      } catch (e) {
          alert('Error creating draft');
      }
  };

  const handleAddState = () => {
    if (!workflow) return;
    const name = prompt("Enter new state name:", "New State");
    if (!name) return;

    if (workflow.states.find((s: WorkflowState) => s.name === name)) {
        alert("State already exists!");
        return;
    }

    const newState: WorkflowState = {
        name,
        type: 'intermediate',
        allowedTransitions: []
    };

    setWorkflow({
        ...workflow,
        states: [...workflow.states, newState]
    });
  };

  const handleConnect = (params: { source: string, target: string }) => {
    if (!workflow || !params.source || !params.target) return;
    
    // Check if transition already exists
    const exists = workflow.transitions.some((t: WorkflowTransition) => t.from === params.source && t.to === params.target);
    if (exists) return;

    const transitionName = prompt("Enter transition name:", "New Transition");
    if (!transitionName) return;

    const newTransition: WorkflowTransition = {
        name: transitionName,
        from: params.source,
        to: params.target
    };

    // Also update the source state's allowedTransitions
    const updatedStates = workflow.states.map((s: WorkflowState) => {
        if (s.name === params.source) {
            return {
                ...s,
                allowedTransitions: [...s.allowedTransitions, transitionName]
            };
        }
        return s;
    });

    setWorkflow({
        ...workflow,
        states: updatedStates,
        transitions: [...workflow.transitions, newTransition]
    });
  };

  const handleElementUpdate = (data: any) => {
    if (!workflow) return;

    if (elementType === 'edge') {
      // Update transition
      // We need to match the transition precisely. 
      // selectedElement.data.transition is the original object from the node data.
      const oldTransition = selectedElement.data.transition;
      
      const updatedTransitions = workflow.transitions.map(t => {
        // Compare by reference or by key properties
        if (t === oldTransition || (t.from === oldTransition.from && t.to === oldTransition.to && t.name === oldTransition.name)) {
          return data as WorkflowTransition;
        }
        return t;
      });
      setWorkflow({ ...workflow, transitions: updatedTransitions });
      
      // Update selected element to prevent stale data
      setSelectedElement({
          ...selectedElement,
          data: { ...selectedElement.data, transition: data }
      });

    } else if (elementType === 'node') {
      // Update state
      // selectedElement.id corresponds to the State Name (before edit)
      const oldName = selectedElement.id;
      const newName = data.name;

      const updatedStates = workflow.states.map((s: WorkflowState) => {
          if (s.name === oldName) {
              return data as WorkflowState;
          }
          return s;
      });

      // If name changed, update transitions
      let updatedTransitions = workflow.transitions;
      if (oldName !== newName) {
          updatedTransitions = workflow.transitions.map((t: WorkflowTransition) => {
              let newT = { ...t };
              let changed = false;
              if (newT.from === oldName) { newT.from = newName; changed = true; }
              if (newT.to === oldName) { newT.to = newName; changed = true; }
              return changed ? newT : t;
          });
      }

      setWorkflow({ ...workflow, states: updatedStates, transitions: updatedTransitions });
      
      // Update selected element to reflect new name/data
      setSelectedElement({
          ...selectedElement,
          id: newName,
          data: { ...selectedElement.data, label: newName, state: data }
      });
    }
  };

  if (loading) return <div className="p-6 text-gray-500">Loading workflow designer...</div>;
  if (error) return <div className="p-6 text-red-500">Error: {error}</div>;
  if (!workflow) return <div className="p-6 text-gray-500">No workflow selected</div>;

  return (
    <div className="h-full flex flex-col">
      <div className="flex justify-between items-center mb-4 px-6 bg-white py-4 border-b shadow-sm">
        <div>
           <h2 className="text-2xl font-bold text-gray-900 flex items-center">
               {workflow.name} 
               <span className={`ml-3 text-sm px-2 py-1 rounded-full ${workflow.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>
                   {workflow.status.toUpperCase()} v{workflow.version}
               </span>
           </h2>
           <div className="text-sm text-gray-500 mt-1 flex space-x-2">
               <span>Switch Version:</span>
               <select 
                  className="border rounded px-1"
                  value={workflow.version}
                  onChange={(e) => loadWorkflow(workflow.id, parseInt(e.target.value))}
               >
                   {versions.map(v => (
                       <option key={v.version} value={v.version}>v{v.version} ({v.status})</option>
                   ))}
               </select>
           </div>
        </div>
        <div className="flex space-x-3">
           <button 
             onClick={() => setShowConsole(!showConsole)}
             className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 flex items-center"
           >
             <Play className="w-4 h-4 mr-2"/>
             {showConsole ? 'Hide Console' : 'Test Console'}
           </button>

           {workflow.status === 'draft' ? (
                <>
                    <button 
                        onClick={handleAddState}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-indigo-700 bg-indigo-100 hover:bg-indigo-200"
                    >
                        <PlusCircle className="w-4 h-4 mr-2"/>
                        Add State
                    </button>
                    <button 
                        onClick={handleSave}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700"
                    >
                        <Save className="w-4 h-4 mr-2"/>
                        Save Draft
                    </button>
                    <button 
                        onClick={handlePublish}
                        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-green-600 hover:bg-green-700"
                    >
                        <CheckCircle className="w-4 h-4 mr-2"/>
                        Publish
                    </button>
                </>
           ) : (
                <button 
                    onClick={handleCreateDraft}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
                >
                    <FilePlus className="w-4 h-4 mr-2"/>
                    New Draft
                </button>
           )}
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Main Canvas */}
        <div className="flex-1 bg-gray-50 relative">
          <WorkflowGraph 
             workflow={workflow} 
             onNodeClick={(node) => { setSelectedElement(node); setElementType('node'); }}
             onEdgeClick={(edge) => { setSelectedElement(edge); setElementType('edge'); }}
             onConnect={handleConnect}
          />
          {showConsole && (
             <div className="absolute bottom-0 left-0 right-0 h-1/3 border-t shadow-xl z-10 bg-white">
                 <TestConsole workflow={workflow} />
             </div>
          )}
        </div>

        {/* Property Editor Sidebar */}
        <div className="w-80 border-l bg-white shadow-xl z-20">
            <PropertyEditor 
                selectedElement={selectedElement}
                type={elementType}
                onSave={handleElementUpdate}
                readOnly={workflow.status !== 'draft'}
            />
        </div>
      </div>
    </div>
  );
};
