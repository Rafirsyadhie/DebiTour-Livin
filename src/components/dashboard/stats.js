import { formatDay, localDateKey } from '../../utils/format.js';

/** All dashboard figures are derived from Check History; nothing is hard-coded. */
export function computeTotals(history) {
  const total = history.length;
  const pass = history.filter((h) => h.overallStatus === 'PASS').length;
  const warning = history.filter((h) => h.overallStatus === 'WARNING').length;
  const issue = history.filter((h) => h.overallStatus === 'ISSUE').length;
  const other = total - pass - warning - issue;
  return {
    total,
    pass,
    warning,
    issue,
    other,
    complianceRate: total ? Math.round((pass / total) * 100) : null,
    samples: history.filter((h) => h.sample).length,
  };
}

/** Checks per day for the last `days` days (today included), split by overall status. */
export function computeActivity(history, days) {
  const buckets = [];
  const index = new Map();
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = localDateKey(d);
    const bucket = { key, label: formatDay(d), pass: 0, warning: 0, issue: 0, total: 0 };
    index.set(key, bucket);
    buckets.push(bucket);
  }
  for (const h of history) {
    const bucket = index.get(localDateKey(h.createdAt));
    if (!bucket) continue;
    if (h.overallStatus === 'PASS') bucket.pass += 1;
    else if (h.overallStatus === 'WARNING') bucket.warning += 1;
    else if (h.overallStatus === 'ISSUE') bucket.issue += 1;
    bucket.total += 1;
  }
  return buckets;
}

/** Rules that most often produced a WARNING or ISSUE across saved checks. */
export function computeTopRules(history, limit = 5) {
  const map = new Map();
  for (const h of history) {
    for (const r of h.ruleResults || []) {
      if (r.status !== 'ISSUE' && r.status !== 'WARNING') continue;
      const entry = map.get(r.ruleId) || { ruleId: r.ruleId, name: r.ruleName, issue: 0, warning: 0, total: 0 };
      entry[r.status === 'ISSUE' ? 'issue' : 'warning'] += 1;
      entry.total += 1;
      entry.name = r.ruleName;
      map.set(r.ruleId, entry);
    }
  }
  return [...map.values()].sort((a, b) => b.total - a.total || a.ruleId.localeCompare(b.ruleId)).slice(0, limit);
}
