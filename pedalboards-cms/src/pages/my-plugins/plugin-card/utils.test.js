// Utils
import { toCardActionLabel } from './utils';

describe('toCardActionLabel', () => {
  it('names the action, then the plugin', () => {
    expect(toCardActionLabel({ text: 'Propose changes', name: 'LM Bitcrusher' })).toBe('Propose changes, LM Bitcrusher');
  });

  it('tells that a link opens a new tab', () => {
    expect(toCardActionLabel({ text: 'On the site', name: 'LM Ring', opensInNewTab: true }))
      .toBe('On the site, LM Ring (new tab)');
  });

  it.each(['yes', 1])('reads opensInNewTab %p as false', opensInNewTab => {
    expect(toCardActionLabel({ text: 'Withdraw', name: 'LM Ring', opensInNewTab })).toBe('Withdraw, LM Ring');
  });
});
