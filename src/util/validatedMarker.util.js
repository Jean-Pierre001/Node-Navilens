export function readForm(body = {}) {
  const field = (key) => String(body[key] ?? "").trim();
  return {
    name: field("name"),
    title: field("title"),
    warning: field("warning"),
    description: field("description"),
    instructions: field("instructions"),
  };
}

export function isComplete({ name, title, description, instructions }) {
  return Boolean(name && title && description && instructions);
}