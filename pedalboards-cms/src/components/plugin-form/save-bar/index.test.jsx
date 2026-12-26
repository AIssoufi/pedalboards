// Dependencies
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';
import { applyStylesheets } from '../../../test-utils/stylesheet';

// Components
import SaveBar from '.';

const renderBar = props => render(
  <MemoryRouter>
    <SaveBar {...props} />
  </MemoryRouter>
);

describe('SaveBar', () => {
  it('tells the state of the form, and leads back to the list', () => {
    renderBar({ status: 'You have unsaved changes.' });

    expect(screen.getByRole('status').textContent).toBe('You have unsaved changes.');
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('/plugins');
  });

  it('saves the changes of an edited plugin', () => {
    renderBar({});

    const button = screen.getByRole('button', { name: 'Save changes' });

    expect(button.getAttribute('type')).toBe('submit');
    expect(button.getAttribute('aria-disabled')).toBe('false');
  });

  it('creates a new plugin', () => {
    renderBar({ isNew: true });

    expect(screen.getByRole('button', { name: 'Create plugin' })).toBeTruthy();
  });

  it('tells that a save is under way, without disabling the focused button', () => {
    renderBar({ isSaving: true });

    const button = screen.getByRole('button', { name: 'Save changes' });

    expect(button.getAttribute('aria-disabled')).toBe('true');
    expect(button.disabled).toBe(false);
  });

  it.each(['yes', 1])('reads %p as false', value => {
    renderBar({ isNew: value, isSaving: value });

    expect(screen.getByRole('button', { name: 'Save changes' }).getAttribute('aria-disabled'))
      .toBe('false');
  });

  it('takes the text of the button and the address of Cancel of another space', () => {
    renderBar({ isNew: true, submitText: 'Send for review', cancelTo: '/my-plugins' });

    expect(screen.getByRole('button', { name: 'Send for review' }).getAttribute('type')).toBe('submit');
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('/my-plugins');
  });

  it.each(['', null, 3])('keeps the default text of the button for %p', submitText => {
    renderBar({ isNew: true, submitText });

    expect(screen.getByRole('button', { name: 'Create plugin' })).toBeTruthy();
  });

  it('shows the answer to the last press first, on a line of its own', () => {
    applyStylesheets('components/plugin-form/save-bar/style.scss');
    renderBar({ alert: <p role="alert">plugin not found</p> });

    const line = screen.getByRole('alert').parentElement;

    expect(line).toBe(document.querySelector('.save-bar-content').firstElementChild);
    expect(getComputedStyle(line).flex).toBe('1 0 100%');
  });

  it.each([undefined, null, false, ''])('leaves no line for the alert %j', alert => {
    renderBar({ alert });

    expect(document.querySelector('.save-bar-content').firstElementChild)
      .toBe(screen.getByRole('status'));
  });

  it('keeps the look of its button during a save, with a waiting cursor', () => {
    applyStylesheets('components/plugin-form/save-bar/style.scss');
    renderBar({ isSaving: true });

    const { opacity, cursor } = getComputedStyle(screen.getByRole('button', { name: 'Save changes' }));

    expect({ opacity, cursor }).toEqual({ opacity: '1', cursor: 'wait' });
  });
});
