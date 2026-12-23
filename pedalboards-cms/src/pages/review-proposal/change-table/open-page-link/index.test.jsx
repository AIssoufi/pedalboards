// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../../test-utils';

// Components
import OpenPageLink from '.';

describe('OpenPageLink', () => {
  it('opens the page in a new tab, and names its side and its site', () => {
    render(<OpenPageLink address="https://www.lm-audio.example/plugins/bitcrusher" side="now on the site" />);

    const link = screen.getByRole('link', { name: 'Open page, now on the site, lm-audio.example, opens in a new tab' });
    expect(link.getAttribute('href')).toBe('https://www.lm-audio.example/plugins/bitcrusher');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link.textContent).toBe('Open page');
  });

  it('names the host that a misleading address leads to', () => {
    render(<OpenPageLink address="http://lm-audio.example@evil.example:8080/" />);

    expect(screen.getByRole('link').getAttribute('aria-label'))
      .toBe('Open page, proposed, evil.example:8080, opens in a new tab');
  });

  it.each([
    undefined, null, '', '(none)', 'lm-audio.example', 'javascript:alert(1)', 'data:text/html,x', 'ftp://lm-audio.example',
    '//lm-audio.example', 'https://', 'https://lm audio.example', 4, {}
  ])('gives no link for %j', (address) => {
    const { container } = render(<OpenPageLink address={address} />);

    expect(container.innerHTML).toBe('');
  });
});
