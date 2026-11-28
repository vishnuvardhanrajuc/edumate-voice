import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { advanceLesson, beginLesson } from '../public/js/engine.js';
import { topics } from '../public/js/topics.js';

const [fixturePath, resultPath, build] = process.argv.slice(2);
assert.ok(fixturePath, 'Usage: node scripts/assessment-eval.mjs FIXTURE [RESULT.json] [BUILD]');
const source = readFileSync(fixturePath, 'utf8');
const expectedOutcomes = ['pass', 'partial', 'wrong', 'conflict', 'clarify', 'help', 'scope'];
const cases = [];
const seen = new Map();
let topic;
for (const line of source.split(/\r?\n/u).map((value) => value.trim()).filter(Boolean)) {
  if (line.startsWith('# ')) {
    topic = topics.find(({ id }) => id === line.slice(2));
    assert.ok(topic, 'Unknown topic in ' + line);
    continue;
  }
  const [labels, ...turns] = line.split(/\s*\|\s*/u);
  const expected = labels.split('>');
  assert.ok(topic && expected.length === turns.length && expected.every((label) => expectedOutcomes.includes(label)), line);
  const index = (seen.get(topic.id) || 0) + 1;
  seen.set(topic.id, index);
  cases.push({ topic, id: topic.id + '/' + index, expected, turns });
}
assert.equal(seen.size, topics.length);
assert.ok([...seen.values()].every((count) => count >= (fixturePath.includes('holdout') ? 4 : 20)));

function outcome(result) {
  if (result.completed) return 'pass';
  return ({
    partial: 'partial', incorrect: 'wrong', contradictory: 'conflict', uncertain: 'clarify',
    'clarification-request': 'help', unrelated: 'scope',
  })[result.assessment?.classification] || 'unclassified';
}

const stats = Object.fromEntries(expectedOutcomes.map((label) => [label, { expected: 0, matched: 0, actual: {} }]));
const perTopic = {};
const results = [];
for (const { topic: lesson, id, expected, turns } of cases) {
  let { session } = beginLesson(lesson, 'en');
  const actual = [];
  const diagnostics = [];
  for (const [index, response] of turns.entries()) {
    const result = advanceLesson(session, response, 'en');
    session = result.session;
    const label = outcome(result);
    const expectedRow = stats[expected[index]];
    expectedRow.expected++;
    expectedRow.matched += Number(label === expected[index]);
    expectedRow.actual[label] = (expectedRow.actual[label] || 0) + 1;
    actual.push(label);
    diagnostics.push({ correct: result.assessment?.demonstrated, incorrect: result.assessment?.incorrect,
      misconception: result.assessment?.misconception || undefined });
  }
  const summary = perTopic[lesson.id] ||= { cases: 0, matched: 0, falsePasses: 0, missedPasses: 0 };
  summary.cases++;
  summary.matched += Number(expected.every((label, index) => label === actual[index]));
  summary.falsePasses += actual.filter((label, index) => label === 'pass' && expected[index] !== 'pass').length;
  summary.missedPasses += expected.filter((label, index) => label === 'pass' && actual[index] !== 'pass').length;
  results.push({ id, expected, actual, diagnostics });
}

const summary = {
  build, fixture: fixturePath, sha256: createHash('sha256').update(source).digest('hex'),
  cases: cases.length, turns: results.reduce((total, row) => total + row.expected.length, 0),
  matchedCases: Object.values(perTopic).reduce((total, row) => total + row.matched, 0),
  falsePasses: Object.values(perTopic).reduce((total, row) => total + row.falsePasses, 0),
  missedPasses: stats.pass.expected - stats.pass.matched, stats, perTopic,
};
console.log(JSON.stringify(summary, null, 2));
if (resultPath) writeFileSync(resultPath, JSON.stringify({ summary, results }) + '\n');
