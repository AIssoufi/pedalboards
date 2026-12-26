// Dependencies
import {
  fireEvent, render, screen, within
} from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Components
import SignInForm from '.';

// Utils
import { applyStylesheets } from '../../../test-utils/stylesheet';

const INVALID_EMAIL_MESSAGE = 'Enter a valid email address, like name@example.com.';

/**
 * Renders the form inside a router.
 *
 * @param {import('.').SignInFormProps} [props]
 */
const renderForm = props => render(
  <MemoryRouter>
    <SignInForm {...props} />
  </MemoryRouter>
);

const getEmailField = () => screen.getByRole('textbox', { name: 'Email' });
const getSubmitButton = () => screen.getByRole('button', { name: 'Email me a sign-in link' });

it('offers GitHub, Google, then a link by email, and links the terms and the privacy policy', () => {
  renderForm();

  expect(screen.getByRole('heading', { level: 2, name: 'Sign in' })).toBeDefined();
  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual([
    'Continue with GitHub', 'Continue with Google', 'Email me a sign-in link'
  ]);
  expect(getEmailField().getAttribute('type')).toBe('email');
  expect(getEmailField().getAttribute('autocomplete')).toBe('email');
  expect(screen.getByRole('link', { name: 'terms of use' }).getAttribute('href')).toBe('/terms');
  expect(screen.getByRole('link', { name: 'privacy policy' }).getAttribute('href')).toBe('/privacy');
  expect(screen.queryByRole('alert')).toBeNull();
});

it('draws its three actions as tall buttons, with the corners of their size', () => {
  applyStylesheets('pages/sign-in/sign-in-form/style.scss');
  renderForm();

  expect(screen.getAllByRole('button').map((button) => {
    const { height, borderRadius } = getComputedStyle(button);

    return { height, borderRadius };
  })).toEqual(Array.from({ length: 3 }, () => ({ height: '48px', borderRadius: '12px' })));
});

it('asks for the provider chosen', () => {
  const onContinueWith = vi.fn();
  renderForm({ onContinueWith });

  fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }));

  expect(onContinueWith).toHaveBeenCalledWith('google');
});

it('asks for a link to the address typed, without its spaces', () => {
  const onRequestLink = vi.fn();
  renderForm({ onRequestLink });

  fireEvent.change(getEmailField(), { target: { value: ' lea@example.com ' } });
  fireEvent.click(getSubmitButton());

  expect(onRequestLink).toHaveBeenCalledWith('lea@example.com');
});

it.each(['lea.martin@', ''])('says how to fix the address %j, and sends nothing', (value) => {
  const onRequestLink = vi.fn();
  renderForm({ onRequestLink });

  fireEvent.change(getEmailField(), { target: { value } });
  fireEvent.click(getSubmitButton());

  expect(onRequestLink).not.toHaveBeenCalled();
  expect(getEmailField().getAttribute('aria-invalid')).toBe('true');
  expect(document.getElementById(getEmailField().getAttribute('aria-describedby')).textContent).toBe(INVALID_EMAIL_MESSAGE);
  expect(document.activeElement).toBe(getEmailField());
});

it('clears the message once the address changes', () => {
  renderForm();
  fireEvent.click(getSubmitButton());

  fireEvent.change(getEmailField(), { target: { value: 'lea@' } });

  expect(getEmailField().getAttribute('aria-invalid')).toBeNull();
  expect(screen.queryByText(INVALID_EMAIL_MESSAGE)).toBeNull();
});

it('shows the message of a request that failed', () => {
  renderForm({ error: 'Too many sign-in links were asked.' });

  expect(screen.getByRole('alert').textContent).toBe('Too many sign-in links were asked.');
});

it('makes the contact address of a message a link that writes to it', () => {
  renderForm({ error: 'This account is suspended. To know why or to ask for it back, write to contact@issoufi.fr.' });

  const alert = screen.getByRole('alert');

  expect(alert.textContent).toBe('This account is suspended. To know why or to ask for it back, write to contact@issoufi.fr.');
  expect(within(alert).getByRole('link', { name: 'contact@issoufi.fr' }).getAttribute('href')).toBe('mailto:contact@issoufi.fr');
});

it('shows no link in a message without the contact address', () => {
  renderForm({ error: 'Too many sign-in links were asked.' });

  expect(within(screen.getByRole('alert')).queryByRole('link')).toBeNull();
});

it('marks its buttons as unavailable while a request runs', () => {
  renderForm({ isBusy: true });

  expect(screen.getAllByRole('button').map(button => button.getAttribute('aria-disabled'))).toEqual(['true', 'true', 'true']);
});

it.each([
  ['the link', 'link', ['Continue with GitHub', 'Continue with Google', 'Sending the link…']],
  ['a provider', 'google', ['Continue with GitHub', 'Opening Google…', 'Email me a sign-in link']]
])('says that %s is on its way on its button alone', (description, pendingRequest, labels) => {
  renderForm({ isBusy: true, pendingRequest });

  expect(screen.getAllByRole('button').map(button => button.textContent)).toEqual(labels);
});

it('starts from an address, with the focus in its field, when the visitor comes back to change it', () => {
  renderForm({ defaultEmail: 'lea@example.com', shouldFocusEmail: true });

  expect(getEmailField().value).toBe('lea@example.com');
  expect(document.activeElement).toBe(getEmailField());
});

it('leaves the focus where it is at first', () => {
  renderForm();

  expect(document.activeElement).toBe(document.body);
});

it('works without handlers', () => {
  renderForm();
  fireEvent.change(getEmailField(), { target: { value: 'lea@example.com' } });

  expect(() => {
    fireEvent.click(getSubmitButton());
    fireEvent.click(screen.getByRole('button', { name: 'Continue with GitHub' }));
  }).not.toThrow();
});
