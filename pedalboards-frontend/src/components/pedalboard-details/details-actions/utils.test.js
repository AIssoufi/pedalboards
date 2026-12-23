// Utils
import { buildOfficialPageSentence } from './utils';

describe('buildOfficialPageSentence', () => {
  it.each([
    ['http://quitte.de/dsp/caps.html#AutoFilter', 'Opens quitte.de in a new tab.'],
    ['https://www.example.com/doc', 'Opens example.com in a new tab.']
  ])('names the site of %j', (officialUrl, sentence) => {
    expect(buildOfficialPageSentence(new URL(officialUrl))).toBe(sentence);
  });

  it('says that no official page is known', () => {
    expect(buildOfficialPageSentence(null)).toBe('No official page is known for this plugin.');
  });
});
