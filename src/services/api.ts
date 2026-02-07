import { Case, WorkflowTransition } from '../types';

export const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3002/api';

export const api = {
  async getCases(): Promise<Case[]> {
    const res = await fetch(`${API_BASE}/cases`);
    if (!res.ok) throw new Error('Failed to fetch cases');
    return res.json();
  },

  async getCase(id: string, role?: string): Promise<Case> {
    const url = role ? `${API_BASE}/cases/${id}?role=${role}` : `${API_BASE}/cases/${id}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch case');
    return res.json();
  },

  async checkSLA(id: string): Promise<{ overdue: boolean, minutesOverdue: number, deadline?: string, actionTaken?: string }> {
      const res = await fetch(`${API_BASE}/cases/${id}/check-sla`, { method: 'POST' });
      if (!res.ok) return { overdue: false, minutesOverdue: 0 };
      return res.json();
  },

  async getAvailableTransitions(id: string): Promise<WorkflowTransition[]> {
    const res = await fetch(`${API_BASE}/cases/${id}/available-transitions`);
    if (!res.ok) return []; // Return empty if error or none
    return res.json();
  },

  async executeTransition(id: string, transitionName: string, data: any, user: string): Promise<Case> {
    const res = await fetch(`${API_BASE}/cases/${id}/transitions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transitionName, data, user })
    });
    if (!res.ok) {
      const error = await res.json();
      throw new Error(error.error || 'Transition failed');
    }
    return res.json();
  },

  async createCase(applicantName: string, amount: number): Promise<Case> {
    const res = await fetch(`${API_BASE}/cases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            workflowId: 'retail-loan-origination',
            applicantName,
            amount,
            data: {}
        })
    });
    if (!res.ok) throw new Error('Failed to create case');
    return res.json();
  }
};
