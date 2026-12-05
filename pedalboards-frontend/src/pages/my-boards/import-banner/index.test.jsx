// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import ImportBanner from '.';

describe('ImportBanner', () => {
  it('offers to add the board of the browser, in a region that it names', () => {
    render(<ImportBanner count={1} />);

    expect(screen.getByRole('region', { name: '1 pedalboard was saved in this browser before you signed in' })).toBeDefined();
    expect(screen.getByText('Add it to your account to find it on your other devices.')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Add it' })).toBeDefined();
    expect(screen.getByRole('alert').textContent).toBe('');
  });

  it('offers to add several boards', () => {
    render(<ImportBanner count={2} />);

    expect(screen.getByRole('button', { name: 'Add them' })).toBeDefined();
  });

  it('calls its handlers', () => {
    const onSkip = vi.fn();
    const onImport = vi.fn();
    render(<ImportBanner onSkip={onSkip} onImport={onImport} />);

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }));

    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onImport).toHaveBeenCalledTimes(1);
  });

  it('does nothing more while it adds them', () => {
    const onImport = vi.fn();
    render(<ImportBanner isBusy onImport={onImport} />);

    const button = screen.getByRole('button', { name: 'Adding…' });
    fireEvent.click(button);

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(onImport).not.toHaveBeenCalled();
  });

  it('reads out why adding them failed', () => {
    render(<ImportBanner error="Could not add it." />);

    expect(screen.getByRole('alert').textContent).toBe('Could not add it.');
  });

  it('clicks without handlers', () => {
    render(<ImportBanner />);

    fireEvent.click(screen.getByRole('button', { name: 'Not now' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add it' }));

    expect(screen.getByRole('region')).toBeDefined();
  });
});
