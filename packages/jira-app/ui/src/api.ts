const params = new URLSearchParams(location.search);
export const fixture = import.meta.env.DEV ? params.get('fixture') : null;
const fixtures = import.meta.env.DEV ? import.meta.glob('../fixtures/*.json') : {};

export const call = async <t>(fn: string): Promise<t> => {
  if (fixture) {
    const load = fixtures[`../fixtures/${fixture}.json`];
    if (!load) throw new Error(`no fixture ${fixture}`);
    return (((await load()) as { default: Record<string, unknown> }).default[fn]) as t;
  }
  const { invoke } = await import('@forge/bridge');
  return (await invoke(fn)) as t;
};

export const theme = async () => {
  if (fixture) {
    const m = params.get('mode');
    if (m) document.documentElement.setAttribute('data-color-mode', m);
    return;
  }
  try {
    const { view } = await import('@forge/bridge');
    await view.theme.enable();
  } catch {
    /* falls back to the light tokens */
  }
};

/** Open a Jira path (for example the issue search) in the main window. */
export const open_in_jira = async (path: string, e?: MouseEvent) => {
  if (fixture) return;
  e?.preventDefault();
  const { router } = await import('@forge/bridge');
  await router.navigate(path);
};
