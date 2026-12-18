type Branch = Record<string, unknown>;

/** Reads "projects.0.title" out of the content. */
export const read = (root: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((at, key) => (at as Branch | undefined)?.[key], root);

/** A copy of root with one place changed. Everything else keeps its identity. */
export const write = <T>(root: T, path: string, value: unknown): T => {
  const [key, ...rest] = path.split(".");
  const next = rest.length ? write((root as Branch)[key], rest.join("."), value) : value;
  if (Array.isArray(root)) return root.map((item, i) => (String(i) === key ? next : item)) as T;
  return { ...(root as Branch), [key]: next } as T;
};

export const move = <T>(list: T[], from: number, to: number): T[] => {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
};
