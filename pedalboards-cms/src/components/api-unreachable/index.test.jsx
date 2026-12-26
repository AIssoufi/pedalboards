// Dependencies
import { fireEvent, screen } from '@testing-library/react';

// Utils
import { render } from '../../test-utils';
import { applyStylesheets } from '../../test-utils/stylesheet';

// Components
import ApiUnreachable from '.';

const DETAIL = 'GET /api/plugins failed, status 503';

describe('ApiUnreachable', () => {
  it('says at once that the API is unreachable, with the failed request', () => {
    render(<ApiUnreachable detail={DETAIL} />);

    const banner = screen.getByRole('alert');

    expect(banner.textContent).toContain('The API is unreachable');
    expect(banner.textContent).toContain('The list could not load and changes cannot be saved.');
    expect(banner.querySelector('code').textContent).toBe(DETAIL);
  });

  it('tells what could not load', () => {
    render(<ApiUnreachable description="The plugin could not load." />);

    expect(screen.getByRole('alert').textContent).toContain('The plugin could not load.');
  });

  it.each(['', undefined, 503])('shows no failed request for %p', detail => {
    render(<ApiUnreachable detail={detail} />);

    expect(screen.getByRole('alert').querySelector('code')).toBeNull();
  });

  it('sends the request again', () => {
    const onRetry = vi.fn();
    render(<ApiUnreachable onRetry={onRetry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('keeps the focus on its button while the request runs again, and ignores clicks', () => {
    const onRetry = vi.fn();
    render(<ApiUnreachable isRetrying onRetry={onRetry} />);
    const button = screen.getByRole('button', { name: 'Trying again…' });

    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);
    expect(onRetry).not.toHaveBeenCalled();
  });

  it('keeps the look of its button while the request runs again, with a waiting cursor', () => {
    applyStylesheets('components/api-unreachable/style.scss');
    render(<ApiUnreachable isRetrying />);

    const { opacity, cursor } = getComputedStyle(screen.getByRole('button', { name: 'Trying again…' }));

    expect({ opacity, cursor }).toEqual({ opacity: '1', cursor: 'progress' });
  });

  it('ignores "Try again" without a callback', () => {
    render(<ApiUnreachable onRetry="retry" />);

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Try again' }))).not.toThrow();
  });
});
