// "Kafka review history": the 39 measured changes as Jira bugs, each with the "Slipped past review" field filled in
// from the measurement. Creates the project if the site doesn't have it. Runs as the person who clicked.

import { KAFKA_HISTORY, slipped_text } from '@decoy/core';
import type { kafka_history_row } from '@decoy/core';

export type jira_send = (method: string, path: string, body?: unknown) => Promise<{ status: number; body: any }>;

export const PROJECT_KEY = 'KRH';
export const PROJECT_NAME = 'Kafka review history';
export const FIELD_NAME = 'Slipped past review';

const adf = (r: kafka_history_row) => ({
  type: 'doc',
  version: 1,
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Apache Kafka bug ' },
        { type: 'text', text: r.key, marks: [{ type: 'link', attrs: { href: `https://issues.apache.org/jira/browse/${r.key}` } }] },
        { type: 'text', text: `, fixed on ${r.fixed_on}${r.fixed_by_pr ? ' by ' : ''}` },
        ...(r.fixed_by_pr ? [{ type: 'text', text: `apache/kafka #${r.fixed_by_pr}`, marks: [{ type: 'link', attrs: { href: `https://github.com/apache/kafka/pull/${r.fixed_by_pr}` } }] }] : []),
        { type: 'text', text: '.' },
      ],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Introduced on ' + r.introduced_on + ' by ' },
        { type: 'text', text: `apache/kafka #${r.introduced_by_pr}`, marks: [{ type: 'link', attrs: { href: `https://github.com/apache/kafka/pull/${r.introduced_by_pr}` } }] },
        { type: 'text', text: `: ${r.introduced_subject}` },
      ],
    },
    { type: 'paragraph', content: [{ type: 'text', text: `Review: ${slipped_text(r)}.` }] },
  ],
});

const ok = (r: { status: number; body: any }, where: string) => {
  if (r.status >= 300) throw new Error(`Jira ${where} answered ${r.status}: ${JSON.stringify(r.body).slice(0, 300)}`);
  return r.body;
};

export const ensure_project = async (send: jira_send, lead_account_id: string): Promise<{ id: string; key: string }> => {
  const got = await send('GET', `/rest/api/3/project/${PROJECT_KEY}`);
  if (got.status === 200) return { id: got.body.id, key: got.body.key };
  const made = ok(
    await send('POST', '/rest/api/3/project', {
      key: PROJECT_KEY,
      name: PROJECT_NAME,
      projectTypeKey: 'software',
      projectTemplateKey: 'com.pyxis.greenhopper.jira:gh-simplified-kanban-classic',
      leadAccountId: lead_account_id,
      description: 'Apache Kafka bugs whose introducing change Decoy measured. Each says what review did on the lines that broke.',
    }),
    'create project',
  );
  return { id: String(made.id), key: made.key };
};

/**
 * Every field that could be ours: same name, defined by a Forge app. A site can hold more than one (one per
 * environment the app was ever installed from), and only the installation that owns a field may write it, so the
 * loader tries them in turn. Production-owned fields come first.
 */
export const find_fields = async (send: jira_send): Promise<string[]> => {
  const fields = ok(await send('GET', '/rest/api/3/field'), 'fields') as { id: string; key?: string; name: string; schema?: { custom?: string } }[];
  const ours = fields.filter((x) => x.name === FIELD_NAME && (x.schema?.custom ?? '').includes('ari:cloud:ecosystem::extension'));
  const rank = (k?: string) => (k?.includes('__DEVELOPMENT__') || k?.includes('__STAGING__') ? 1 : 0);
  return [...ours].sort((a, b) => rank(a.key) - rank(b.key)).map((x) => x.id);
};

export const NOT_OWNER = /403|Only the app that owns this field/;

export const issue_type_for = async (send: jira_send, project_id: string): Promise<string> => {
  const types = ok(await send('GET', `/rest/api/3/issuetype/project?projectId=${project_id}`), 'issue types') as { id: string; name: string; subtask?: boolean }[];
  const pick = types.find((t) => t.name === 'Bug') ?? types.find((t) => t.name === 'Task') ?? types.find((t) => !t.subtask);
  if (!pick) throw new Error('The project has no issue type Decoy can use.');
  return pick.id;
};

export type load_result = { project: string; created: number; already: number; field: string | null; skipped_fields: string[] };

/** Create (or find) the 39 issues and set the field on each. Safe to run twice: existing ones are found by label. */
export type field_value = { outcome: 'missed' | 'commented'; pr: number; approvals: number; detail: string };

export const field_value_of = (r: kafka_history_row): field_value => ({
  outcome: r.comment_near_lines ? 'commented' : 'missed',
  pr: r.introduced_by_pr,
  approvals: r.approvals,
  detail: slipped_text(r).replace(/^(Missed|Commented, shipped anyway): /, ''),
});

export const load_history = async (send: jira_send, lead: string, set_field: (field: string, updates: { issueIds: number[]; value: field_value }[]) => Promise<void>): Promise<load_result> => {
  const project = await ensure_project(send, lead);
  const type_id = await issue_type_for(send, project.id);
  const existing = ok(
    await send('POST', '/rest/api/3/search/jql', { jql: `project = ${project.key} AND labels = kafka-review`, fields: ['labels'], maxResults: 100 }),
    'search',
  ) as { issues: { id: string; fields: { labels: string[] } }[] };
  const have = new Map<string, number>();
  for (const i of existing.issues ?? []) {
    const k = i.fields.labels.find((l) => l.startsWith('KAFKA-'));
    if (k) have.set(k, Number(i.id));
  }
  const missing = KAFKA_HISTORY.filter((r) => !have.has(r.key));
  for (let i = 0; i < missing.length; i += 25) {
    const chunk = missing.slice(i, i + 25);
    const made = ok(
      await send('POST', '/rest/api/3/issue/bulk', {
        issueUpdates: chunk.map((r) => ({
          fields: { project: { id: project.id }, issuetype: { id: type_id }, summary: `${r.key}: ${r.summary}`, description: adf(r), labels: ['kafka-review', r.key, r.comment_near_lines ? 'commented' : 'missed'] },
        })),
      }),
      'create issues',
    ) as { issues: { id: string }[] };
    made.issues.forEach((m, j) => have.set((chunk[j] as kafka_history_row).key, Number(m.id)));
  }
  const updates = KAFKA_HISTORY.flatMap((r) => (have.has(r.key) ? [{ issueIds: [have.get(r.key) as number], value: field_value_of(r) }] : []));
  const skipped: string[] = [];
  let field: string | null = null;
  for (const candidate of await find_fields(send)) {
    try {
      await set_field(candidate, updates);
      field = candidate;
      break;
    } catch (e) {
      if (!NOT_OWNER.test(e instanceof Error ? e.message : String(e))) throw e;
      skipped.push(candidate);
    }
  }
  if (!field) throw new Error('Decoy could not find its own "Slipped past review" field on this site. Reinstall the app and try again.');
  return { project: project.key, created: missing.length, already: KAFKA_HISTORY.length - missing.length, field, skipped_fields: skipped };
};
