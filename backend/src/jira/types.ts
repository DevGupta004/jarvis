export interface JiraIssue {
  key: string;          // e.g. "PROJ-42"
  summary: string;
  description: string;
  status: string;
  priority: string;
  url: string;
  stackTrace?: string;
  labels: string[];
  assignee?: string;
  updated: string;      // ISO date string
}
