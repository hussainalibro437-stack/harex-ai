export type Profile = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: 'owner' | 'member';
};

export type DashboardCounts = {
  agents: number;
  tasks: number;
  accounts: number;
  approvals: number;
};
