import JiraApi from 'jira-client';
import { getConfig } from '../core/config.js';
import { logger } from '../core/logger.js';
import type { JiraIssue } from './types.js';

let _client: JiraApi | null = null;

function getClient(): JiraApi {
  if (_client) return _client;
  const cfg = getConfig();
  const url = new URL(cfg.JIRA_URL);
  _client = new JiraApi({
    protocol: url.protocol.replace(':', '') as 'https' | 'http',
    host: url.hostname,
    username: cfg.JIRA_EMAIL,
    password: cfg.JIRA_API_TOKEN,
    apiVersion: '2',
    strictSSL: true,
  });
  return _client;
}

// Jira API v3 returns description as Atlassian Document Format (ADF) object
function adfToText(adf: unknown): string {
  if (!adf || typeof adf !== 'object') return '';
  const node = adf as Record<string, unknown>;
  if (node.type === 'text') return (node.text as string) ?? '';
  if (Array.isArray(node.content)) {
    return (node.content as unknown[]).map(adfToText).join(' ');
  }
  return '';
}

function extractStackTrace(description: string): string | undefined {
  if (!description) return undefined;
  const hasTrace = description.includes('Traceback') || description.includes('\tat ') || description.includes('Error:');
  if (!hasTrace) return undefined;
  const lines = description.split('\n');
  const traceLines = lines.filter((l) =>
    l.trim().startsWith('at ') ||
    l.trim().startsWith('File ') ||
    l.includes('Traceback') ||
    l.includes('Error:'),
  );
  return traceLines.slice(0, 20).join('\n') || undefined;
}

export async function fetchMyOpenBugs(maxResults = 10): Promise<JiraIssue[]> {
  const cfg = getConfig();

  const jql = `assignee = "${cfg.JIRA_EMAIL}" AND status NOT IN (Done, Resolved, Closed) AND issuetype = Bug ORDER BY priority ASC`;
  logger.info(`Fetching bugs: ${jql}`);

  const baseUrl = cfg.JIRA_URL.replace(/\/$/, '');
  const auth = Buffer.from(`${cfg.JIRA_EMAIL}:${cfg.JIRA_API_TOKEN}`).toString('base64');

  const res = await fetch(`${baseUrl}/rest/api/3/search/jql`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${auth}`,
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
    body: JSON.stringify({
      jql,
      maxResults,
      fields: ['summary', 'description', 'status', 'priority', 'labels', 'assignee', 'updated'],
    }),
  });

  if (!res.ok) {
    throw new Error(await res.text());
  }

  const result = await res.json() as { issues: Record<string, unknown>[] };
  const issues: JiraIssue[] = (result.issues ?? []).map((raw) => {
    const fields = raw.fields as Record<string, unknown>;
    const description = typeof fields.description === 'string'
      ? fields.description
      : adfToText(fields.description);
    return {
      key: raw.key as string,
      summary: (fields.summary as string) ?? '',
      description,
      status: ((fields.status as Record<string, string>)?.name) ?? '',
      priority: ((fields.priority as Record<string, string>)?.name) ?? 'Unknown',
      url: `${baseUrl}/browse/${raw.key}`,
      stackTrace: extractStackTrace(description),
      labels: (fields.labels as string[]) ?? [],
      assignee: ((fields.assignee as Record<string, string>)?.displayName) ?? undefined,
      updated: (fields.updated as string) ?? '',
    };
  });

  logger.success(`Fetched ${issues.length} open bug(s)`);
  return issues;
}

export async function postComment(issueKey: string, comment: string): Promise<void> {
  const { JIRA_ALLOW_WRITE } = getConfig();
  if (!JIRA_ALLOW_WRITE) {
    logger.warn(`JIRA_ALLOW_WRITE=false — skipping comment on ${issueKey}`);
    return;
  }
  const client = getClient();
  await client.addComment(issueKey, comment);
  logger.success(`Posted comment to ${issueKey}`);
}
