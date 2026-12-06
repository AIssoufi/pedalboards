// Dependencies
import { screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

// Utils
import { render } from '../../../test-utils';

// Components
import FormHeader from '.';

const renderHeader = props => render(
  <MemoryRouter>
    <FormHeader {...props} />
  </MemoryRouter>
);

describe('FormHeader', () => {
  it('titles the form of a new plugin, with a trail back to the list', () => {
    renderHeader({});

    const trail = screen.getByRole('navigation', { name: 'Breadcrumb' });

    expect(screen.getByRole('link', { name: 'Plugins' }).getAttribute('href')).toBe('/plugins');
    expect(trail.textContent).toBe('Plugins/Add a plugin');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Add a plugin');
    expect(screen.getByText('The plugin appears in the catalogue as soon as you create it.'))
      .toBeTruthy();
  });

  it('titles the form of an edited plugin with its saved title', () => {
    renderHeader({ pluginTitle: 'AutoFilter' });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit AutoFilter');
    expect(document.querySelector('[aria-current="page"]').textContent).toBe('AutoFilter');
    expect(screen.getByText('Changes go live on the site as soon as you save.')).toBeTruthy();
  });

  it('shows a pill while there are unsaved changes', () => {
    renderHeader({ pluginTitle: 'AutoFilter', isDirty: true });

    expect(screen.getByText('Unsaved changes')).toBeTruthy();
  });

  it.each([false, 'yes', undefined])('shows no pill for isDirty %p', isDirty => {
    renderHeader({ isDirty });

    expect(screen.queryByText('Unsaved changes')).toBeNull();
  });

  it.each(['  ', 42, null])('titles a plugin whose title is %p as a new one', pluginTitle => {
    renderHeader({ pluginTitle });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Add a plugin');
  });

  it('takes the list, the title and the sentence of another space', () => {
    renderHeader({
      listPath: '/my-plugins',
      listCrumb: 'My plugins',
      title: 'Propose a plugin',
      subtitle: 'The owner reviews it before it goes live.'
    });

    expect(screen.getByRole('link', { name: 'My plugins' }).getAttribute('href')).toBe('/my-plugins');
    expect(screen.getByRole('navigation').textContent).toBe('My plugins/Propose a plugin');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Propose a plugin');
    expect(screen.getByText('The owner reviews it before it goes live.')).toBeTruthy();
  });

  it.each(['', null, 7])('keeps the default title and sentence for %p', value => {
    renderHeader({ pluginTitle: 'AutoFilter', title: value, subtitle: value });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit AutoFilter');
    expect(screen.getByText('Changes go live on the site as soon as you save.')).toBeTruthy();
  });
});
