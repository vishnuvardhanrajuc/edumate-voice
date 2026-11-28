import { normalizeSpeech } from './language.js';

const uncertainty = /\b(?:i don t know|i do not know|not sure|pata nahi|maybe|can t tell which|cannot tell which|can t decide|unsure which|i m guessing)\b|पता नहीं|शायद/iu;
const precedingNegation = /(?:^| )(?:(?:isn|aren|wasn|weren|don|doesn|didn|can|couldn|won|wouldn) t|not|never|no|nor|neither|cannot|without|nahi|nahin|नहीं|नही|मत)(?: (?:in|an?|any|the|either|equal to|be|have|has|need|needs|take|takes|require|requires|use|uses|consume|consumes|make|makes|produce|produces|creat(?:e|es)|form|forms|contain|contains|release|releases|stay|keep|move|fall|accelerate|really|necessarily|up|होता|होती|लगता|लगती|लगते|करता|करती|करते|hai|hain|hota|hoti|lagta|karta)){0,4} $/u;
const followingNegation = /^ (?:(?:hai|hain|hota|hoti|banta|banti|hi|bhi|हो|है|हैं|होता|होती|होते|बनता|बनती|बनते|लगता|लगती|लगते|में|निकलता|लेता|लेती|ही|भी) ){0,3}(?:nahi|nahin|नहीं|नही)(?: |$)/u;
const passiveDenial = /^ (?:(?:isn|aren|wasn|weren|won|can) t|(?:(?:is|are|was|were|will be|can be|gets?|got) )?(?:not|never)) (?:(?:ever|really|actually|even) )*(?:used|made|produced|formed|released|consumed|stored|inherited|passed|obtained|absorbed|taken|needed|present|required|created|generated|contained)(?: |$)/u;
const clauseBoundary = /[;!?।\n]+|\.(?!\d)|\s+(?:but|yet|though|however|whereas|although|while|lekin|magar|लेकिन|परंतु)\s+/giu;
const normalized = (text) => normalizeSpeech(text).replace(/\bnot (?:only|just)\b */gu, '');
const competingAssertion = /(?:^| )(?:also|actually|instead|alternatively|as well|too|on the other hand|at the same time|bhi|भी)(?: |$)/u;
const finiteVerb = '(?:is|are|has|have|does|do|will|can|could|stays?|remains?|keeps?|gets?|comes?|makes?|produces?|uses?|changes?|gains?|loses?|goes?|measures?|contains?|forms?|takes?|gives?|ends?|appears?|points?|works?|looks?|lets?|fails?|hai|hain|है|हैं|होता|होती)';
const assertionVerb = new RegExp('(?:^| )' + finiteVerb + '(?: |$)', 'u');
const assertionBoundary = new RegExp(String.raw`([;!?।\n]+|\.(?!\d)|\s+(?:but|yet|though|however|whereas|although|lekin|magar|लेकिन|परंतु)\s+|,\s*(?:and|or|aur|ya|और|या)\s+(?=(?:\S+ ){1,5}${finiteVerb}(?:\s|$))|\s+(?:and|or|aur|ya|और|या)\s+(?=(?:\S+ ){0,4}(?:also|actually|instead|bhi|भी)(?: |$)))`, 'giu');

function claimMatches(clause, pattern, standalone = true) {
  // Standalone replies such as “eight” apply only to the entire turn.
  const source = standalone ? pattern.source : pattern.source.replace(/(^|[|(])\^/gu, '$1(?!)');
  const matches = new RegExp(source, pattern.flags.replace('g', '') + 'g');
  return [...clause.matchAll(matches)].map((match) => {
    const start = match.index;
    const end = start + match[0].length;
    const before = clause.slice(0, start);
    const after = clause.slice(end);
    return { start, end, denied: precedingNegation.test(before) || followingNegation.test(after) || passiveDenial.test(after) };
  });
}

function matchingSigns(answer, pattern, clauses = [answer]) {
  return new Set(clauses.flatMap((clause) =>
    claimMatches(clause, pattern, clauses.length === 1).map(({ denied }) => denied ? 'negative' : 'positive')));
}

// In a coordinated predicate, a second verb can reuse the named quantity.
// Keep that match within its clause and never borrow a different subject.
export function contraryState(subject, value) {
  const verb = '(?:is|are|becomes?|stays?|remains?|gets?|goes? to|drops? to|will be|hai|rahta hai|rehta hai|है|रहता है|रहेगा)';
  const modifier = '(?:(?:also|actually|still|exactly|just|bhi|भी) )*';
  const headPattern = String.raw`(?<!\S)(?:${subject})(?!\S)`;
  const predicate = String.raw`(?:${verb} ${modifier}(?:${value})|(?:${value}) ${verb})(?!\S)`;
  const head = new RegExp(headPattern, 'u');
  const explicit = new RegExp(String.raw`${headPattern} (?:${modifier}${verb} )?${modifier}(?:${value})(?!\S)|${headPattern} (?:\S+ ){1,10}(?:and|or|aur|ya|और|या) ${modifier}${predicate}`, 'u');
  const resumed = new RegExp(String.raw`^(?:(?:it|that|this|woh|yeh|वह|यह) )?${modifier}${predicate}`, 'u');
  return (answer, clauses) => matchingSigns(answer, explicit, clauses).has('positive')
    || clauses.some((clause, index) => index > 0 && head.test(clauses[index - 1]) && resumed.test(clause));
}

// A bare term can answer a list question. In a clause that assigns it the
// opposite role, the same occurrence supplies contrary evidence instead.
export function contextualTerm(term, incompatible) {
  const wrongRoles = Array.isArray(incompatible) ? incompatible : [incompatible];
  return (_input, _answer, clauses) => {
    let support = false;
    let oppose = false;
    for (const clause of clauses) {
      const roles = wrongRoles.flatMap((pattern) => claimMatches(clause, pattern));
      oppose ||= roles.some(({ denied }) => !denied);
      for (const mention of claimMatches(clause, term)) {
        // Reject the incompatible use of the term while retaining a separately asserted use.
        if (roles.some(({ start, end }) => start < mention.end && end > mention.start)) continue;
        if (mention.denied) oppose = true;
        else support = true;
      }
    }
    return { support, oppose };
  };
}

export function evaluateAnswer(input, rubric, priorEvidence = []) {
  const signed = input.replace(/[-−]\s*(?=[\d०-९])/gu, ' minus ')
    .replace(/(?<=[\d०-९])\.(?=[\d०-९])/gu, ' decimal ')
    .replace(/\b1\s*\/\s*2\b/gu, ' half ')
    .replace(/\//gu, ' divided by ')
    .replace(/[×*]/gu, ' times ')
    .replace(/±/gu, ' plus or minus ')
    .replace(/</gu, ' below ')
    .replace(/>/gu, ' above ')
    .replace(/\+/gu, ' plus ');
  const answer = normalized(signed);
  const clauses = signed.split(clauseBoundary).map(normalized).filter(Boolean);
  const outcome = grade(input, answer, clauses, rubric);
  if (!['correct', 'partial'].includes(outcome.status)) return outcome;
  if (!hasUnverifiedAssertion(signed, rubric, priorEvidence)) return outcome;
  return { status: 'uncertain', correct: [], incorrect: [], misconception: null, clarifyClaims: true };
}

function hasUnverifiedAssertion(input, rubric, priorEvidence) {
  const pieces = input.split(assertionBoundary);
  if (pieces.length === 1 && (!priorEvidence.length || !competingAssertion.test(normalized(input)))) return false;
  const proposed = pieces.filter((_, index) => index % 2 === 0).map((raw, index) => {
    const clause = normalized(raw);
    const connector = (pieces[index * 2 - 1] || '').trim();
    const result = grade(raw, clause, [clause], rubric);
    return { clause, result, marked: Boolean(connector && /\p{L}/u.test(connector)) || competingAssertion.test(clause) };
  }).filter(({ clause }) => clause);
  const ordinary = new Set([...priorEvidence, ...proposed.filter(({ marked }) => !marked).flatMap(({ result }) => result.correct)]);

  let evidenceGiven = priorEvidence.length > 0;
  for (const [index, { clause, result, marked }] of proposed.entries()) {
    if (marked && (index || priorEvidence.length)) {
      const separate = result.correct.length > 0 && result.correct.every((id) => !ordinary.has(id));
      if (!separate || result.incorrect.length) return true;
      for (const id of result.correct) ordinary.add(id);
    } else if (evidenceGiven && !result.correct.length && !result.additional?.length
      && !rubric.supportingClaim?.test(clause) && assertionVerb.test(clause)) {
      // A separate, unparsed assertion can change the meaning of an otherwise complete reply.
      return true;
    }
    evidenceGiven ||= result.correct.length > 0;
  }
  return false;
}

function grade(input, answer, clauses, rubric) {
  const additional = (rubric.additional || []).filter(({ match }) => matchingSigns(answer, match, clauses).has('positive'))
    .map(({ id }) => id);
  const uncertain = { status: 'uncertain', correct: [], incorrect: [], misconception: null };
  if (!answer || /[?？]\s*$/u.test(input) || uncertainty.test(answer)) return uncertain;

  const correct = [];
  const incorrect = [];
  const conflicts = [];
  for (const { id, accept, reject, verify, contrary } of rubric.concepts) {
    if (contrary?.(answer, clauses)) incorrect.push(id);
    if (verify) {
      const result = verify(input, answer, clauses);
      if (result === true || result?.support) correct.push(id);
      if ((result === false || result?.oppose) && !incorrect.includes(id)) incorrect.push(id);
      continue;
    }
    const signs = matchingSigns(answer, accept, clauses);
    const rejected = typeof reject === 'function' ? reject(answer) : reject && matchingSigns(answer, reject, clauses).has('positive');
    if ((rejected || signs.has('negative')) && !incorrect.includes(id)) incorrect.push(id);
    if (signs.has('positive')) correct.push(id);
  }

  const misconceptions = rubric.misconceptions.filter(({ match, ignore, literal, when }) => {
    if (when && !when({ answer, correct, additional })) return false;
    const candidate = ignore ? answer.replace(ignore, '') : answer;
    if (literal) return match.test(candidate);
    return matchingSigns(candidate, match, ignore ? clauses.map((clause) => clause.replace(ignore, '')) : clauses).has('positive');
  });
  for (const misconception of misconceptions) {
    for (const id of misconception.concepts) {
      if (!incorrect.includes(id)) incorrect.push(id);
    }
  }
  const verified = correct.filter((id) => !incorrect.includes(id));
  for (const id of correct) if (incorrect.includes(id)) conflicts.push(id);
  let status = 'uncertain';
  if (incorrect.length) status = 'incorrect';
  else if (verified.length === rubric.concepts.length) status = 'correct';
  else if (verified.length) status = 'partial';
  return { status, correct: verified, incorrect, misconception: misconceptions[0]?.id || null,
    ...(conflicts.length ? { conflicts } : {}),
    ...(additional.length ? { additional } : {}) };
}
