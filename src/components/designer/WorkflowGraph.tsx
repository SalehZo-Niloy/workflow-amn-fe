import React, { useCallback, useEffect } from 'react';
import ReactFlow, { 
  Node, 
  Edge, 
  Controls, 
  Background, 
  useNodesState, 
  useEdgesState,
  MarkerType,
  Connection,
  addEdge
} from 'reactflow';
import 'reactflow/dist/style.css';
import dagre from 'dagre';
import { WorkflowDefinition } from '../../types';

interface WorkflowGraphProps {
  workflow: WorkflowDefinition;
  onNodeClick: (node: Node) => void;
  onEdgeClick: (edge: Edge) => void;
  onConnect?: (connection: { source: string, target: string }) => void;
}

const getLayoutedElements = (nodes: Node[], edges: Edge[]) => {
  const dagreGraph = new dagre.graphlib.Graph();
  dagreGraph.setDefaultEdgeLabel(() => ({}));

  const nodeWidth = 172;
  const nodeHeight = 36;

  dagreGraph.setGraph({ rankdir: 'LR' });

  nodes.forEach((node) => {
    dagreGraph.setNode(node.id, { width: nodeWidth, height: nodeHeight });
  });

  edges.forEach((edge) => {
    dagreGraph.setEdge(edge.source, edge.target);
  });

  dagre.layout(dagreGraph);

  nodes.forEach((node) => {
    const nodeWithPosition = dagreGraph.node(node.id);
    node.targetPosition = 'left' as any;
    node.sourcePosition = 'right' as any;
    node.position = {
      x: nodeWithPosition.x - nodeWidth / 2,
      y: nodeWithPosition.y - nodeHeight / 2,
    };
  });

  return { nodes, edges };
};

export const WorkflowGraph: React.FC<WorkflowGraphProps> = ({ workflow, onNodeClick, onEdgeClick, onConnect }) => {
  // Convert workflow definition to ReactFlow elements
  const initialNodes: Node[] = workflow.states.map(s => ({
    id: s.name,
    data: { label: s.name, state: s },
    position: { x: 0, y: 0 },
    style: { 
      background: s.type === 'start' ? '#dcfce7' : s.type === 'end' ? '#fee2e2' : '#fff',
      border: '1px solid #777',
      borderRadius: '5px',
      padding: '10px',
      width: 150,
      textAlign: 'center'
    }
  }));

  const initialEdges: Edge[] = workflow.transitions.map((t, i) => ({
    id: `e-${i}`,
    source: t.from,
    target: t.to,
    label: t.name,
    type: 'smoothstep',
    markerEnd: { type: MarkerType.ArrowClosed },
    data: { transition: t }
  }));

  const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);

  const [nodes, setNodes, onNodesChange] = useNodesState(layoutedNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutedEdges);

  useEffect(() => {
    setNodes(layoutedNodes);
    setEdges(layoutedEdges);
  }, [workflow]);

  const onConnectCallback = useCallback(
    (params: Connection) => {
        if (params.source && params.target && onConnect) {
            onConnect({ source: params.source, target: params.target });
        }
    },
    [onConnect],
  );

  return (
    <div style={{ height: '600px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnectCallback}
        onNodeClick={(_, node) => onNodeClick(node)}
        onEdgeClick={(_, edge) => onEdgeClick(edge)}
        fitView
      >
        <Controls />
        <Background />
      </ReactFlow>
    </div>
  );
};
