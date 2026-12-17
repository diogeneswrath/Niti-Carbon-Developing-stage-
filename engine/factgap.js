/* Fact-gap checker (JavaScript version). Must match engine/factgap.py exactly. */
(function (root) {
  const isUnknown = v => v === undefined || v === null || (typeof v === 'string' && ['', 'unknown'].includes(v.trim().toLowerCase()));

  function check(c, project) {
    const v = project[c.fact];
    if (isUnknown(v)) return null;
    if (c.op === '==') return v === c.value;
    if (c.op === 'in') return c.value.includes(v);
    throw new Error('unknown operator: ' + c.op);
  }
  const and3 = vals => vals.some(v => v === false) ? false : vals.every(v => v === true) ? true : null;
  const or3 = vals => vals.some(v => v === true) ? true : vals.every(v => v === false) ? false : null;

  function groupResult(group, project) {
    const parts = [], unknown = [];
    [['all', and3], ['any', or3]].forEach(([key, combine]) => {
      const conds = group[key];
      if (!conds || !conds.length) return;
      const vals = conds.map(c => check(c, project));
      parts.push(combine(vals));
      conds.forEach((c, i) => { if (vals[i] === null && !unknown.includes(c.fact)) unknown.push(c.fact); });
    });
    return [and3(parts), unknown];
  }

  function ruleRuns(rule, sel) {
    const track = sel.track || 'not_sure';
    const sites = (sel.site_conditions && sel.site_conditions.length) ? sel.site_conditions : ['not_sure'];
    if (track === 'compliance') return [false, "Track is 'compliance': site rules do not run."];
    const tag = rule.site_tag;
    if (tag === 'international_sale' && !['offset_international', 'not_sure'].includes(track)) return [false, 'Project is not marked as selling abroad.'];
    if (sites.includes('not_sure') || sites.includes(tag) || tag === 'international_sale') return [true, ''];
    return [false, "Site condition '" + tag + "' was not ticked."];
  }

  function evaluateRule(rule, project, sel) {
    const out = { id: rule.id, topic: rule.topic, risk: null, need: rule.need, source: rule.source, missing_facts: [], open_questions: [] };
    const [runs, whyNot] = ruleRuns(rule, sel);
    if (!runs) { out.status = 'NOT_RUN'; out.why = whyNot; return out; }
    const [result, unknown] = groupResult(rule.applies_if, project);
    if (result === true) {
      const high = groupResult(rule.raise_to_high_if, project)[0] === true;
      out.status = 'TRIGGERED';
      out.risk = high ? 'High' : rule.base_risk;
      out.why = rule.texts[high ? 'triggered_high' : 'triggered'];
      out.open_questions = (rule.also_ask || []).filter(f => isUnknown(project[f]));
    } else if (result === false) {
      out.status = 'NOT_TRIGGERED';
      const vals = {};
      ['all', 'any'].forEach(k => (rule.applies_if[k] || []).forEach(c => { vals[c.fact] = project[c.fact] || 'Unknown'; }));
      out.why = rule.texts.not_triggered.replace(/\{(\w+)\}/g, (_, k) => vals[k]);
    } else {
      out.status = 'UNRESOLVED';
      out.risk = rule.base_risk;
      out.why = rule.texts.unresolved;
      out.missing_facts = unknown;
    }
    return out;
  }

  const evaluate = (rules, project, sel) => rules.map(r => evaluateRule(r, project, sel));
  const summaryCounts = results => results.reduce((c, r) => { c[r.status]++; return c; }, { TRIGGERED: 0, UNRESOLVED: 0, NOT_TRIGGERED: 0, NOT_RUN: 0 });

  const api = { evaluate, evaluateRule, summaryCounts, isUnknown };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.FactGap = api;
})(typeof window !== 'undefined' ? window : globalThis);
