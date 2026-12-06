// Utils
import { buildReportHref } from './utils';

/**
 * Reads the parts of a `mailto:` link.
 *
 * @param {string} href - The link.
 * @returns {{ address: string, subject: string | null, body: string | null }} Its address and fields.
 */
const readMailto = (href) => {
  const [address, query] = href.replace(/^mailto:/, '').split('?');
  const params = new URLSearchParams(query);
  return { address, subject: params.get('subject'), body: params.get('body') };
};

describe('buildReportHref', () => {
  it('writes to the contact address about the board, with its address and the question', () => {
    const href = buildReportHref({ boardName: 'Funky wah rig', slug: 'k7mq2x9pa4re' });

    expect(href).toBe('mailto:contact@issoufi.fr?subject=Report%3A%20Funky%20wah%20rig'
      + '&body=https%3A%2F%2Fpedalboards.issoufi.fr%2Fb%2Fk7mq2x9pa4re%0D%0AWhy%20should%20it%20be%20removed%3F');
    expect(readMailto(href)).toEqual({
      address: 'contact@issoufi.fr',
      subject: 'Report: Funky wah rig',
      body: 'https://pedalboards.issoufi.fr/b/k7mq2x9pa4re\r\nWhy should it be removed?'
    });
  });

  it.each([
    ['an ampersand', 'Wah & fuzz'],
    ['a question mark', 'Why so loud?'],
    ['a hash', 'Rig #2'],
    ['an equals sign and a percent', 'Gain=100%'],
    ['accents and a line break', 'Léa\nrig']
  ])('keeps the whole subject with %s in the name', (description, boardName) => {
    expect(readMailto(buildReportHref({ boardName, slug: 'k7mq2x9pa4re' })).subject).toBe(`Report: ${boardName}`);
  });

  it('trims the name', () => {
    expect(readMailto(buildReportHref({ boardName: '  Lead  ', slug: 'k7mq2x9pa4re' })).subject).toBe('Report: Lead');
  });

  it.each([['no name', undefined], ['a name that is not a text', 42], ['a blank name', '  ']])('writes the subject alone with %s', (description, boardName) => {
    expect(readMailto(buildReportHref({ boardName, slug: 'k7mq2x9pa4re' })).subject).toBe('Report:');
  });

  it.each([['no slug', undefined], ['a blank slug', ' '], ['a slug that is not a text', 7]])('gives the address of the site with %s', (description, slug) => {
    expect(readMailto(buildReportHref({ boardName: 'Lead', slug })).body)
      .toBe('https://pedalboards.issoufi.fr/plugins\r\nWhy should it be removed?');
  });
});
