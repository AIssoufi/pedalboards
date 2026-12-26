// Dependencies
import { screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import ConflictAlert from '.';

const renderAlert = props => render(
  <MemoryRouter>
    <ConflictAlert {...props} />
  </MemoryRouter>
);

describe('ConflictAlert', () => {
  it('tells the id that another plugin has, with a link to its form', () => {
    renderAlert({ conflictId: 'autofilter' });

    const alert = screen.getByRole('alert');

    expect(alert.textContent).toBe(
      'This plugin already existsThe name gives the id autofilter, which another plugin uses. '
      + 'Change the name, or edit that plugin.'
    );
    expect(alert.querySelector('code').textContent).toBe('autofilter');
    expect(within(alert).getByRole('link', { name: 'edit that plugin' }).getAttribute('href'))
      .toBe('/plugins/autofilter/edit');
  });

  it('renders without props', () => {
    renderAlert();

    expect(screen.getByRole('alert').querySelector('code').textContent).toBe('');
  });
});
