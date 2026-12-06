// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import OwnerNote from '.';

describe('OwnerNote', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tells when the owner asked for changes, and what to change', () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 6, 10), toFake: ['Date'] });
    render(<OwnerNote note="  Please explain what Wow does.  " decidedAt={new Date(2026, 11, 4, 12).toISOString()} />);

    const note = screen.getByRole('note');

    expect(note.querySelector('.owner-note-title').textContent).toBe('Changes requested by the owner, 2 days ago');
    expect(note.querySelector('.owner-note-text').textContent).toBe('“Please explain what Wow does.”');
  });

  it.each([null, 'later'])('leaves out the day for a date %p', decidedAt => {
    render(<OwnerNote note="Fill in the URI." decidedAt={decidedAt} />);

    expect(screen.getByRole('note').querySelector('.owner-note-title').textContent).toBe('Changes requested by the owner');
  });

  it.each(['', '  ', null, undefined, 4])('shows nothing for a note %p', note => {
    render(<OwnerNote note={note} />);

    expect(screen.queryByRole('note')).toBeNull();
  });
});
