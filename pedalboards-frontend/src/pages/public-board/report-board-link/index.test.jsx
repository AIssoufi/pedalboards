// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import ReportBoardLink from '.';

describe('ReportBoardLink', () => {
  it('writes to the owner about the board', () => {
    render(<ReportBoardLink boardName="Funky wah rig" slug="k7mq2x9pa4re" />);

    const link = screen.getByRole('link', { name: 'Report this board' });

    expect(link.getAttribute('href')).toBe('mailto:contact@issoufi.fr?subject=Report%3A%20Funky%20wah%20rig'
      + '&body=https%3A%2F%2Fpedalboards.issoufi.fr%2Fb%2Fk7mq2x9pa4re%0D%0AWhy%20should%20it%20be%20removed%3F');
  });

  it('renders without props', () => {
    render(<ReportBoardLink />);

    expect(screen.getByRole('link', { name: 'Report this board' }).getAttribute('href'))
      .toMatch(/^mailto:contact@issoufi\.fr\?subject=Report%3A&body=/);
  });
});
