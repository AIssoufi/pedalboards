// Dependencies
import { fireEvent, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../test-utils';

// Components
import AuthorPageStatus from '.';

const renderStatus = props => render(
  <MemoryRouter>
    <AuthorPageStatus title="Propose changes" {...props} />
  </MemoryRouter>
);

describe('AuthorPageStatus', () => {
  it('says that the plugins load, under the heading', () => {
    const { container } = renderStatus({});

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Propose changes');
    expect(container.querySelector('.author-page-status-loading').textContent).toBe('Loading your plugins…');
  });

  it('tells why the form cannot open, with a link back to the author space', () => {
    const { container } = renderStatus({ hasLoaded: true, missingText: 'This plugin is not one of yours.' });

    expect(container.querySelector('.author-page-status-loading')).toBeNull();
    expect(container.querySelector('.author-page-status-missing').textContent)
      .toBe('This plugin is not one of yours. Back to my plugins');
    expect(screen.getByRole('link', { name: 'Back to my plugins' }).getAttribute('href')).toBe('/my-plugins');
  });

  it('tells why the API refused the load, without the missing text', () => {
    const { container } = renderStatus({
      hasLoaded: true, failure: { message: 'the account is suspended', isUnreachable: false }, missingText: 'Gone.'
    });

    expect(screen.getByText('the account is suspended')).toBeTruthy();
    expect(container.querySelector('.author-page-status-missing')).toBeNull();
  });

  it('offers to try again when the API is out of reach', () => {
    const onRetry = vi.fn();
    const { container } = renderStatus({
      hasLoaded: true,
      failure: { message: 'The request failed (503)', isUnreachable: true, detail: 'GET /api/me/submissions failed, status 503' },
      onRetry
    });

    expect(container.textContent).toContain('Your plugins could not load, so this form cannot open.');

    fireEvent.click(screen.getByRole('button', { name: /try again/i }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it.each(['', '  ', null])('shows no missing text for %p', missingText => {
    const { container } = renderStatus({ hasLoaded: true, missingText });

    expect(container.querySelector('.author-page-status-missing')).toBeNull();
  });
});
