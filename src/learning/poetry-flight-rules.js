import {poems} from './poetry-flight-verses.js';

const clean = text => text.replace(/[\p{P}\s]/gu,'');
const verses = poems.flatMap(([title,author,text],poem) =>
  text.split(/[。；！？]/u).filter(Boolean).flatMap(sentence => {
    const lines = sentence.split('，');
    return [...lines.map(line => [line]),...(lines.length === 2 ? [lines] : [])]
      .map(parts => ({poem,title,author,parts,key:parts.join('')}));
  }));

export function matchesPrompt(parts,prompt) {
  const [word,where] = typeof prompt === 'string' ? [prompt] : prompt;
  return parts.some(line => where === 'head' ? line.startsWith(word) :
    where === 'tail' ? line.endsWith(word) : line.includes(word));
}

export function gameIssue(entry,used,unique) {
  if (unique && used.some(other => other.poem === entry.poem)) return 'poem';
  if (used.some(other => other.parts.some(part => entry.parts.includes(part)))) return 'repeat';
  return null;
}

export function submitVerse(text,prompt,used,unique) {
  const key = clean(text);
  const matches = verses.filter(verse => verse.key === key);
  if (!matches.length) return {issue:key ? 'unlisted' : 'empty'};
  const eligible = matches.filter(verse => matchesPrompt(verse.parts,prompt));
  if (!eligible.length) return {issue:'prompt'};
  const entry = eligible.find(verse => !gameIssue(verse,used,unique));
  return entry ? {entry} : {issue:gameIssue(eligible[0],used,unique)};
}

export function availableVerses(prompt,used,unique) {
  return verses.filter(entry => entry.parts.length === 1 && matchesPrompt(entry.parts,prompt) &&
    !gameIssue(entry,used,unique));
}

export function suggestedVerse(prompts,used,unique) {
  if (!prompts.length) return null;
  const [prompt,...rest] = prompts;
  return availableVerses(prompt,used,unique).find(entry => !rest.length ||
    suggestedVerse(rest,[...used,entry],unique)) ?? null;
}
