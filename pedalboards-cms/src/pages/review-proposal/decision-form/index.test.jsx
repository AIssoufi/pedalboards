// Dependencies
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { ReviewService } from '../../../services';

// Utils
import { flushPromises, render } from '../../../test-utils';
import { applyPhoneStylesheets, applyStylesheets } from '../../../test-utils/stylesheet';

// Components
import DecisionForm from '.';

const STYLESHEETS = ['index.scss', 'pages/review-proposal/decision-form/style.scss'];
const SUBMISSION = {
  id: 'proposal-1',
  kind: 'update',
  status: 'pending',
  updatedAt: '2026-12-06T10:00:00.000Z',
  author: {
    id: 'member-lea', name: 'Léa Martin', role: 'author', status: 'active'
  }
};

const renderForm = (props) => {
  const router = createMemoryRouter([
    { path: '/review/:id', element: <DecisionForm {...props} /> },
    { path: '/members', element: <h1>Members</h1> }
  ], { initialEntries: ['/review/proposal-1'] });

  return { ...render(<RouterProvider router={router} />), router };
};

const choose = label => fireEvent.click(screen.getByLabelText(label));

const submit = async () => {
  fireEvent.click(document.querySelector('.decision-form-submit'));
  await flushPromises();
};

describe('DecisionForm', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('offers the three decisions, approving by default', () => {
    const { container } = renderForm({ submission: SUBMISSION });

    expect(container.querySelector('legend').textContent).toBe('Your decision');
    expect(Array.from(container.querySelectorAll('.decision-form-choice'), choice => choice.textContent))
      .toEqual(['Approve and publish', 'Ask for changes', 'Reject']);
    expect(screen.getByLabelText('Approve and publish').checked).toBe(true);
    expect(container.querySelector('textarea')).toBeNull();
    expect(container.querySelector('.decision-form-submit').textContent).toBe('Approve and publish');
  });

  it('approves the version reviewed, then tells the page', async () => {
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { nextId: 'proposal-2' } });
    const onDecided = vi.fn();
    renderForm({ submission: SUBMISSION, onDecided });

    await submit();

    expect(decide).toHaveBeenCalledWith({
      id: 'proposal-1',
      decision: 'approve',
      note: undefined,
      updatedAt: '2026-12-06T10:00:00.000Z',
      hasImage: false,
      imageCopies: [],
      imageSize: null
    });
    expect(onDecided).toHaveBeenCalledWith({ decision: 'approve', nextId: 'proposal-2' });
  });

  it('approves a proposed picture after loading it to make its copies', async () => {
    vi.spyOn(ReviewService, 'getImage').mockResolvedValue(null);
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { nextId: null } });
    renderForm({ submission: { ...SUBMISSION, hasImage: true } });

    await submit();

    expect(ReviewService.getImage).toHaveBeenCalledExactlyOnceWith('proposal-1');
    expect(decide).toHaveBeenCalledWith(expect.objectContaining({ decision: 'approve', hasImage: true }));
  });

  it('asks for a note before it asks for changes, and focuses it', async () => {
    const decide = vi.spyOn(ReviewService, 'decide');
    const { container } = renderForm({ submission: SUBMISSION });

    choose('Ask for changes');
    const note = screen.getByLabelText('What should Léa change?');
    expect(note.getAttribute('placeholder')).toBe('Sent to Léa by email and shown on their proposal');
    expect(note.getAttribute('maxlength')).toBe('1000');
    expect(note.getAttribute('aria-invalid')).toBe('false');
    expect(container.querySelector('.decision-form-submit').textContent).toBe('Send the request');

    fireEvent.change(note, { target: { value: '   ' } });
    await submit();

    expect(decide).not.toHaveBeenCalled();
    expect(note.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(note);
    const error = container.querySelector('.decision-form-error');
    expect(error.textContent).toBe('Tell Léa what to change: they see this note.');
    expect(note.getAttribute('aria-describedby')).toBe(error.id);
  });

  it('sends the trimmed note of a request for changes', async () => {
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: { nextId: null } });
    const onDecided = vi.fn();
    renderForm({ submission: SUBMISSION, onDecided });

    choose('Ask for changes');
    fireEvent.change(screen.getByLabelText('What should Léa change?'), { target: { value: ' Add the Mix control. ' } });
    await submit();

    expect(decide).toHaveBeenCalledWith({
      id: 'proposal-1',
      decision: 'ask_changes',
      note: 'Add the Mix control.',
      updatedAt: '2026-12-06T10:00:00.000Z',
      hasImage: false,
      imageCopies: [],
      imageSize: null
    });
    expect(onDecided).toHaveBeenCalledWith({ decision: 'ask_changes', nextId: null });
  });

  it('rejects with a reason, in the color of danger', async () => {
    const decide = vi.spyOn(ReviewService, 'decide').mockResolvedValue({ data: {} });
    const { container } = renderForm({ submission: SUBMISSION });

    choose('Reject');
    expect(container.querySelector('.decision-form-submit').getAttribute('data-tone')).toBe('danger');
    expect(container.querySelector('.decision-form-submit').textContent).toBe('Reject the proposal');

    fireEvent.change(screen.getByLabelText('Why is it rejected?'), { target: { value: 'Same as RingMod by MDA.' } });
    await submit();

    expect(decide).toHaveBeenCalledWith(expect.objectContaining({ decision: 'reject', note: 'Same as RingMod by MDA.' }));
  });

  it('shows a refusal, and offers to load a proposal that changed again', async () => {
    vi.spyOn(ReviewService, 'decide').mockRejectedValue(
      Object.assign(new Error('the author sent a new version of this proposal: open it again'), { status: 409 })
    );
    const onDecided = vi.fn();
    const onReload = vi.fn();
    const { container } = renderForm({ submission: SUBMISSION, onDecided, onReload });

    await submit();

    expect(onDecided).not.toHaveBeenCalled();
    expect(container.querySelector('[role="alert"]').textContent)
      .toBe('the author sent a new version of this proposal: open it again');
    fireEvent.click(screen.getByRole('button', { name: 'Load the proposal again' }));
    expect(onReload).toHaveBeenCalled();
  });

  it('sends one decision at a time', async () => {
    let answer;
    const decide = vi.spyOn(ReviewService, 'decide').mockReturnValue(new Promise((resolve) => {
      answer = resolve;
    }));
    const { container } = renderForm({ submission: SUBMISSION });

    fireEvent.click(container.querySelector('.decision-form-submit'));
    expect(container.querySelector('.decision-form-submit').textContent).toBe('Sending…');
    expect(container.querySelector('.decision-form-submit').getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(container.querySelector('.decision-form-submit'));

    await act(async () => {
      answer({ data: {} });
    });
    await flushPromises();

    expect(decide).toHaveBeenCalledTimes(1);
  });

  it('keeps the look of its button while the decision is sent, with a waiting cursor', async () => {
    vi.spyOn(ReviewService, 'decide').mockReturnValue(new Promise(() => {}));
    applyStylesheets('pages/review-proposal/decision-form/style.scss');
    renderForm({ submission: SUBMISSION });

    await submit();

    const { opacity, cursor } = getComputedStyle(screen.getByRole('button', { name: 'Sending…' }));

    expect({ opacity, cursor }).toEqual({ opacity: '1', cursor: 'progress' });
  });

  it('sends the owner to the members page when the author is suspended', async () => {
    const { container, router } = renderForm({ submission: { ...SUBMISSION, author: { ...SUBMISSION.author, status: 'suspended' } } });

    expect(container.querySelector('form')).toBeNull();
    expect(container.querySelector('.decision-form-notice').textContent)
      .toBe('Léa is suspended: restore their account on the members page before you decide.');

    fireEvent.click(screen.getByRole('link', { name: 'Open the members page' }));
    await flushPromises();

    expect(router.state.location.pathname).toBe('/members');
  });

  it('renders nothing without a proposal', () => {
    const { container } = renderForm({});

    expect(container.innerHTML).toBe('');
  });

  it.each([
    { screenName: 'a computer', applyStyles: applyStylesheets, fontSize: '14px' },
    { screenName: 'a phone', applyStyles: applyPhoneStylesheets, fontSize: '16px' }
  ])('writes the note in $fontSize on $screenName', ({ applyStyles, fontSize }) => {
    applyStyles(...STYLESHEETS);
    renderForm({ submission: SUBMISSION });

    choose('Reject');

    expect(getComputedStyle(screen.getByRole('textbox')).fontSize).toBe(fontSize);
  });
});
