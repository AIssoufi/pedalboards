// Utils
import { joinWords, toChangeSummary } from '.';

describe('joinWords', () => {
  it.each([
    [[], ''],
    [['name'], 'name'],
    [['name', 'brand'], 'name and brand'],
    [['name', 'brand', 'controls'], 'name, brand and controls']
  ])('joins %j as %j', (words, text) => {
    expect(joinWords(words)).toBe(text);
  });

  it.each([undefined, null, 'name', {}])('gives an empty text for %j', (words) => {
    expect(joinWords(words)).toBe('');
  });
});

describe('toChangeSummary', () => {
  it('names the changed fields, then the picture', () => {
    expect(toChangeSummary({ fields: { uri: 'urn:x', categories: [] }, hasImage: true }))
      .toBe('LV2 identifier, categories and picture');
  });

  it('names the published facts, a removed one too', () => {
    const fields = {
      officialUrl: 'https://lm-audio.example', systems: { linux: [] }, price: 'free', licence: null, package: null
    };

    expect(toChangeSummary({ fields })).toBe('official page, systems, price, licence and download name');
  });

  it.each([
    [{ fields: { unknown: 1 } }, ''],
    [{ fields: null, hasImage: true }, 'picture'],
    [{ fields: ['name'] }, ''],
    [{ fields: {}, hasImage: 'yes' }, ''],
    [undefined, ''],
    [null, '']
  ])('leaves out what it cannot name in %j', (submission, text) => {
    expect(toChangeSummary(submission)).toBe(text);
  });
});
