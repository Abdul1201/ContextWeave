export function groupEventsByCategory(events) {
  const groups = new Map();
  for (const event of events) {
    const category = event.category ?? "uncategorized";
    const current = groups.get(category) ?? [];
    current.push(event);
    groups.set(category, current);
  }
  return groups;
}

export function summarizeCategory(groups, category) {
  const events = groups.get(category) ?? [];
  const totalDuration = events.reduce((total, event) => total + event.duration, 0);
  return {
    category,
    count: events.length,
    averageDuration: events.length === 0 ? 0 : totalDuration / events.length,
    latestEvent: events.at(-1)?.name ?? null,
  };
}
