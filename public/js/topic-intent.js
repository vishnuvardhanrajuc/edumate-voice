import { normalizeSpeech } from './language.js';
import { topics } from './topics.js';

const aliases = topics.map((topic) => ({
  topic,
  phrases: new Set(topic.aliases.map(normalizeSpeech)),
}));

const learningRequest = /^(?:please )?(?:(?:can|could|would) you )?(?:explain|repeat|teach me|tell me about|what is|what are|i want to learn|i d like to learn|switch to|change to|let s learn|how do plants make food)(?: |$)|(?:^| )(?:समझाओ|समझाइए|समझा दो|बताओ|बताइए|क्या है|samjhao|samjhaao|samjhaiye|batao|kya hai|padhna hai)(?: |$)/u;
const negatedRequest = /^(?:not|don t explain|do not explain)(?: |$)|(?:^| )(?:नियम नहीं|law nahi)(?: |$)/u;

export function resolveTopicRequest(input) {
  const text = normalizeSpeech(input);
  const requested = learningRequest.test(text);
  if (!text || negatedRequest.test(text)) return { kind: 'none' };

  const exact = aliases.filter(({ phrases }) => phrases.has(text));
  const matches = exact.length ? exact : requested ? aliases.filter(({ phrases }) =>
    [...phrases].some((phrase) => ` ${text} `.includes(` ${phrase} `))) : [];
  if (matches.length === 1) return { kind: 'topic', topic: matches[0].topic };
  if (matches.length > 1) return { kind: 'ambiguous' };
  const factualQuestion = /^(?:what causes|how does) /u.test(text) && /[?？]\s*$/u.test(input);
  return { kind: requested || factualQuestion ? 'unsupported' : 'none' };
}
