// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import InstallLink from '.';
import InstallList from '../../../components/install-list';

it('leads to the list of what to install', () => {
  render(
    <>
      <InstallLink />
      <InstallList ids={['gone']} missingIds={['gone']} />
    </>
  );
  const link = screen.getByRole('link', { name: 'What to install' });
  const list = screen.getByRole('region', { name: 'What to install' });

  expect(link.getAttribute('href')).toBe(`#${list.id}`);
});
