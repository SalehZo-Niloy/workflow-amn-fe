export interface WorkflowState {
  name: string;
  type: 'start' | 'intermediate' | 'end';
  allowedTransitions: string[];
  sla?: {
    durationMinutes: number;
    action?: string;
    slaTransition?: string;
  };
}

export interface WorkflowTransition {
  name: string;
  from: string;
  to: string;
  requiredRole?: string[];
}

export interface WorkflowDefinition {
  id: string;
  name: string;
  version: number;
  status: 'draft' | 'published' | 'archived';
  states: WorkflowState[];
  transitions: WorkflowTransition[];
}

export interface Task {
  id: string;
  caseId: string;
  name: string;
  assignedTo?: string;
  assignedGroup?: string;
  status: 'Open' | 'Completed';
  createdAt: string;
  dueAt?: string;
}

export interface SLAHistoryEntry {
  state: string;
  enteredAt: string;
  exitedAt: string;
  durationMinutes: number;
  slaDurationMinutes: number;
  met: boolean;
}

export interface Case {
  id: string;
  workflowId: string;
  workflowVersion?: number;
  version: number;
  currentState: string;
  data: any;
  history: {
    timestamp: string;
    from: string;
    to: string;
    performedBy: string;
    comment?: string;
  }[];
  slaHistory?: SLAHistoryEntry[];
  tasks: Task[];
  createdAt: string;
  updatedAt: string;
  applicantName: string;
  amount: number;
}
