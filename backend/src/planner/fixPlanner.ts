import { askJSON } from '../core/claude.js';
import { logger } from '../core/logger.js';
import type { JiraIssue } from '../jira/types.js';

export interface FileChange {
  file: string;
  oldCode: string;
  newCode: string;
  explanation: string;
}

export interface FixPlan {
  issueKey: string;
  summary: string;
  rootCause: string;
  steps: string[];
  fileChanges: FileChange[];
}

const SYSTEM_PROMPT = `You are a senior software engineer generating fix plans for bugs.
Given a Jira bug report, analyze the issue and return a structured fix plan as JSON.

Return ONLY this JSON structure (no markdown, no extra text):
{
  "issueKey": "string",
  "summary": "one-line description of the fix",
  "rootCause": "explanation of why the bug occurs",
  "steps": ["step 1", "step 2"],
  "fileChanges": [
    {
      "file": "relative/path/to/file.ts",
      "oldCode": "exact code to replace (verbatim, no ellipsis)",
      "newCode": "replacement code",
      "explanation": "why this change fixes the issue"
    }
  ]
}

Rules:
- oldCode must be verbatim existing code (copy exactly, including whitespace)
- If you cannot determine the exact file/code, set fileChanges to [] and describe the fix in steps
- Keep file paths relative to the project root`;

export async function generateFixPlan(issue: JiraIssue): Promise<FixPlan> {
  logger.info(`Generating fix plan for ${issue.key}: ${issue.summary}`);

  const prompt = `Bug Report:
Key: ${issue.key}
Summary: ${issue.summary}
Status: ${issue.status}
Priority: ${issue.priority}
Labels: ${issue.labels.join(', ') || 'none'}

Description:
${issue.description || 'No description provided.'}

${issue.stackTrace ? `Stack Trace:\n${issue.stackTrace}` : ''}

Generate a detailed fix plan for this bug.`;

  const plan = await askJSON<FixPlan>(prompt, SYSTEM_PROMPT);
  plan.issueKey = issue.key; // ensure key is always set
  logger.success(`Fix plan ready for ${issue.key} (${plan.fileChanges.length} file change(s))`);
  return plan;
}
