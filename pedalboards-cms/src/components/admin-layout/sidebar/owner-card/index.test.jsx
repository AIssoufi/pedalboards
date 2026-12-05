// Dependencies
import { createMemoryRouter, RouterProvider } from 'react-router';

// Services
import { PedalboardService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';

// Components
import OwnerCard from '.';

const ROUTES = [{ path: '*', element: <OwnerCard /> }];

// Renders the card on a page of the admin
const renderCardAt = (path = '/plugins') => {
  const router = createMemoryRouter(ROUTES, { initialEntries: [path] });

  return render(<RouterProvider router={router} />);
};

const readCard = container => container.querySelector('.owner-card');

const readAvatar = container => container.querySelector('.owner-card-avatar');

describe('OwnerCard', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error');
    vi.spyOn(PedalboardService, 'getSignedInOwner')
      .mockResolvedValue({ msg: 'signed-in owner', data: { email: 'ada.lovelace@example.com' } });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says it checks who is signed in until the API answers', () => {
    PedalboardService.getSignedInOwner.mockImplementation(() => new Promise(() => {}));
    const { container } = renderCardAt();

    expect(readCard(container).getAttribute('aria-busy')).toBe('true');
    expect(readCard(container).textContent).toBe('Checking who is signed in…');
    expect(readAvatar(container).getAttribute('aria-hidden')).toBe('true');
    expect(readAvatar(container).querySelector('svg')).not.toBeNull();
  });

  it('shows the initials, the email and the role of the signed-in owner', async () => {
    const { container } = renderCardAt();

    await flushPromises();

    expect(readCard(container).hasAttribute('aria-busy')).toBe(false);
    expect(readAvatar(container).textContent).toBe('AL');
    expect(container.querySelector('.owner-card-name').textContent)
      .toBe('ada.lovelace@example.com');
    expect(container.querySelector('.owner-card-name').getAttribute('title'))
      .toBe('ada.lovelace@example.com');
    expect(container.querySelector('.owner-card-role').textContent).toBe('Owner');
    expect(console.error).not.toHaveBeenCalled();
  });

  it('says the owner is signed in, with a person icon, when the API gives no email', async () => {
    PedalboardService.getSignedInOwner.mockResolvedValue({ data: { email: ' ' } });
    const { container } = renderCardAt();

    await flushPromises();

    expect(container.querySelector('.owner-card-name').textContent).toBe('Signed in');
    expect(readAvatar(container).textContent).toBe('');
    expect(readAvatar(container).querySelector('svg')).not.toBeNull();
  });

  it.each([
    ['refuses the token', Object.assign(new Error('sign in'), { status: 401 })],
    ['gives no answer', Object.assign(new Error('No answer'), { isNetworkError: true })]
  ])('offers to sign in again on the same page when the API %s', async (title, failure) => {
    PedalboardService.getSignedInOwner.mockRejectedValue(failure);
    const { container } = renderCardAt('/plugins/abgate/edit?from=list');

    await flushPromises();

    const signIn = container.querySelector('.owner-card-sign-in');
    expect(container.querySelector('.owner-card-name').textContent).toBe('Session not confirmed');
    expect(signIn.textContent).toBe('Sign in again');
    expect(signIn.getAttribute('href')).toBe('/plugins/abgate/edit?from=list');
    expect(container.querySelector('.owner-card-role')).toBeNull();
  });
});
