import { branch_names, QUEUE_BASE } from '@decoy/core';
import type { tray_letter } from '@decoy/core';
import type { bb } from './bb_rest';
import { library_of_batch } from './drill';
import { keys, update } from './store';
import type { batch_record, kv } from './store';

/** A merged drill changes nothing anyone ships (it targets drill/base-*). It counts as approved-and-shipped: a miss
 * on the decoy, a correct pass on a control. Its two branches are deleted. */
export const on_fulfilled = async (d: { store: kv; bb: bb }, repo_uuid: string, pr_id: number): Promise<boolean> => {
  const link = await d.store.get<{ batch_id: string; tray: tray_letter }>(keys.pr(repo_uuid, pr_id));
  if (!link) return false;
  const b = await update<batch_record>(d.store, keys.batch(link.batch_id), (old) => ({
    ...(old as batch_record),
    decisions: { ...(old?.decisions ?? {}), [link.tray]: 'merged' },
  }));
  const names = branch_names(b.token, link.tray, b.mode ?? 'practice', library_of_batch(b).item(b.tray_map[link.tray]).title);
  await d.bb.delete_branch(b.workspace, b.repo_slug, names.head);
  await d.bb.delete_branch(b.workspace, b.repo_slug, names.base);
  return true;
};

export const merge_verdict = (source: string, destination: string): { success: boolean; message?: string } =>
  source.startsWith('drill/') || destination.startsWith('drill/base-') || QUEUE_BASE.test(destination)
    ? { success: false, message: 'This is a Decoy review drill. Drill pull requests are never merged.' }
    : { success: true };
