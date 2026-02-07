import React, { useState, useEffect } from 'react';

interface PropertyEditorProps {
  selectedElement: any; // Node or Edge
  type: 'node' | 'edge' | null;
  onSave: (data: any) => void;
  readOnly?: boolean;
}

export const PropertyEditor: React.FC<PropertyEditorProps> = ({ selectedElement, type, onSave, readOnly }) => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    if (selectedElement) {
      if (type === 'edge') {
        setData(selectedElement.data.transition);
      } else {
        // Node (State)
        setData(selectedElement.data.state || { name: selectedElement.id });
      }
    } else {
      setData(null);
    }
  }, [selectedElement, type]);

  if (!data) return <div className="text-gray-500 text-sm text-center mt-10">Select a state or transition to edit properties</div>;

  // --- Transition Handlers ---

  const handleConditionChange = (idx: number, field: string, value: any) => {
    const newConditions = [...(data.conditions || [])];
    newConditions[idx] = { ...newConditions[idx], [field]: value };
    setData({ ...data, conditions: newConditions });
  };

  const addCondition = () => {
    const newConditions = [...(data.conditions || []), { field: '', operator: 'eq', value: '' }];
    setData({ ...data, conditions: newConditions });
  };

  // --- State Handlers (SLA & Visibility) ---

  const handleSLAChange = (field: string, value: any) => {
      const newSLA = { ...data.sla, [field]: value };
      setData({ ...data, sla: newSLA });
  };

  const addVisibilityRole = () => {
      const role = prompt("Enter Role Name (e.g., Sales, Ops):");
      if (role) {
          const newVisibility = { ...data.fieldVisibility, [role]: { visible: [], readonly: [] } };
          setData({ ...data, fieldVisibility: newVisibility });
      }
  };

  const updateVisibility = (role: string, type: 'visible' | 'readonly', value: string) => {
      // Expect comma separated string
      const fields = value.split(',').map(s => s.trim()).filter(s => s);
      const newVisibility = { ...data.fieldVisibility };
      newVisibility[role] = { ...newVisibility[role], [type]: fields };
      setData({ ...data, fieldVisibility: newVisibility });
  };

  return (
    <div className="p-4 bg-white border-l h-full overflow-auto">
      <h3 className="font-bold text-lg mb-4 border-b pb-2">
        {type === 'node' ? 'State Properties' : 'Transition Properties'}
      </h3>

      {readOnly && (
        <div className="mb-4 bg-yellow-50 border-l-4 border-yellow-400 p-2">
            <p className="text-xs text-yellow-700">
                View Only. Create a <span className="font-bold">New Draft</span> to edit.
            </p>
        </div>
      )}

      <fieldset disabled={readOnly} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">Name</label>
          <input
            type="text"
            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
            value={data.name}
            onChange={(e) => setData({ ...data, name: e.target.value })}
          />
        </div>

        {type === 'edge' && (
          <>
             <div>
               <label className="block text-sm font-medium text-gray-700">Required Roles (comma sep)</label>
               <input 
                  type="text" 
                  className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2"
                  value={data.requiredRole?.join(', ') || ''}
                  onChange={(e) => setData({...data, requiredRole: e.target.value.split(',').map((s: string) => s.trim())})}
               />
             </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-700">Conditions</label>
                <button onClick={addCondition} className="text-xs text-indigo-600 hover:text-indigo-800">+ Add</button>
              </div>
              
              {data.conditions?.map((c: any, i: number) => (
                <div key={i} className="bg-gray-50 p-2 rounded mb-2 border">
                  <div className="grid grid-cols-3 gap-2 mb-2">
                    <input 
                      placeholder="Field" 
                      className="border p-1 text-sm rounded"
                      value={c.field}
                      onChange={(e) => handleConditionChange(i, 'field', e.target.value)}
                    />
                    <select 
                      className="border p-1 text-sm rounded"
                      value={c.operator}
                      onChange={(e) => handleConditionChange(i, 'operator', e.target.value)}
                    >
                       <option value="eq">==</option>
                       <option value="neq">!=</option>
                       <option value="gt">&gt;</option>
                       <option value="lt">&lt;</option>
                       <option value="contains">in</option>
                    </select>
                    <input 
                      placeholder="Value" 
                      className="border p-1 text-sm rounded"
                      value={c.value}
                      onChange={(e) => handleConditionChange(i, 'value', e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {type === 'node' && (
            <>
                <div className="border-t pt-4">
                    <h4 className="font-medium text-gray-800 mb-2">SLA Configuration</h4>
                    <div className="grid grid-cols-1 gap-2">
                        <div>
                            <label className="block text-xs text-gray-500">Duration (Minutes)</label>
                            <input 
                                type="number" 
                                className="border rounded p-1 w-full"
                                value={data.sla?.durationMinutes || ''}
                                onChange={(e) => handleSLAChange('durationMinutes', parseInt(e.target.value))}
                            />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-500">Action</label>
                            <select 
                                className="border rounded p-1 w-full"
                                value={data.sla?.action || ''}
                                onChange={(e) => handleSLAChange('action', e.target.value)}
                            >
                                <option value="">None</option>
                                <option value="notify">Notify</option>
                                <option value="auto-transition">Auto-Transition</option>
                            </select>
                        </div>
                        {data.sla?.action === 'auto-transition' && (
                            <div>
                                <label className="block text-xs text-gray-500">Target Transition</label>
                                <input 
                                    className="border rounded p-1 w-full"
                                    value={data.sla?.slaTransition || ''}
                                    onChange={(e) => handleSLAChange('slaTransition', e.target.value)}
                                    placeholder="e.g. Escalate"
                                />
                            </div>
                        )}
                    </div>
                </div>

                <div className="border-t pt-4">
                    <div className="flex justify-between items-center mb-2">
                        <h4 className="font-medium text-gray-800">Field Visibility</h4>
                        <button onClick={addVisibilityRole} className="text-xs text-blue-600">+ Add Role</button>
                    </div>
                    
                    {data.fieldVisibility && Object.keys(data.fieldVisibility).map(role => (
                        <div key={role} className="mb-3 bg-gray-50 p-2 rounded border">
                            <div className="font-medium text-sm text-gray-700 mb-1">{role}</div>
                            <div className="space-y-1">
                                <div>
                                    <label className="text-xs text-gray-500">Visible Fields (comma sep)</label>
                                    <input 
                                        className="w-full border rounded p-1 text-xs"
                                        value={data.fieldVisibility[role].visible.join(', ')}
                                        onChange={(e) => updateVisibility(role, 'visible', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </>
        )}

        <button 
          onClick={() => onSave(data)}
          disabled={readOnly}
          className={`w-full mt-4 py-2 px-4 rounded ${readOnly ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
        >
          {readOnly ? 'Read Only' : 'Apply Changes'}
        </button>
      </fieldset>
    </div>
  );
};
