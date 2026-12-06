/**
 * Turns a text that starts a sentence into one that continues it, with a small first letter.
 *
 * @param {unknown} text - Text, such as "No pedal".
 * @returns {string} Such as "no pedal"; a blank text for a value that is not a text.
 * @example
 * toSentenceTail('No pedal'); // 'no pedal'
 * toSentenceTail('4 pedals, updated today'); // '4 pedals, updated today'
 */
export const toSentenceTail = (text) => {
  if (typeof text !== 'string' || text === '') return '';
  const [first, ...rest] = Array.from(text);
  return `${first.toLocaleLowerCase()}${rest.join('')}`;
};
