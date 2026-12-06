// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import ReportLink from '.';

describe('ReportLink', () => {
  it('writes to the owner about a board', () => {
    render(<ReportLink text="Report this board" name="Funky wah rig" pathname="/b/k7mq2x9pa4re" />);

    const link = screen.getByRole('link', { name: 'Report this board' });

    expect(link.getAttribute('href')).toBe('mailto:contact@issoufi.fr?subject=Report%3A%20Funky%20wah%20rig'
      + '&body=https%3A%2F%2Fpedalboards.issoufi.fr%2Fb%2Fk7mq2x9pa4re%0D%0AWhy%20should%20it%20be%20removed%3F');
  });

  it('writes to the owner about a plugin', () => {
    render(<ReportLink text="Report this plugin" name="AutoFilter" pathname="/plugin/auto-filter" />);

    expect(screen.getByRole('link', { name: 'Report this plugin' }).getAttribute('href'))
      .toBe('mailto:contact@issoufi.fr?subject=Report%3A%20AutoFilter'
        + '&body=https%3A%2F%2Fpedalboards.issoufi.fr%2Fplugin%2Fauto-filter%0D%0AWhy%20should%20it%20be%20removed%3F');
  });

  it.each([['no text', undefined], ['a blank text', '  '], ['a text that is not a text', 42]])('reads "Report" with %s', (description, text) => {
    render(<ReportLink text={text} name="Lead" pathname="/b/k7mq2x9pa4re" />);

    expect(screen.getByRole('link', { name: 'Report' })).toBeDefined();
  });

  it('renders without props', () => {
    render(<ReportLink />);

    expect(screen.getByRole('link', { name: 'Report' }).getAttribute('href'))
      .toMatch(/^mailto:contact@issoufi\.fr\?subject=Report%3A&body=/);
  });
});
