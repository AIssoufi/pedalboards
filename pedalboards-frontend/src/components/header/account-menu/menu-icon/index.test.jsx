// Dependencies
import { render } from '@testing-library/react';

// Components
import MenuIcon from '.';

it('draws its path at the size asked, hidden from screen readers', () => {
  const { container } = render(<MenuIcon path="m6 9 6 6 6-6" size={14} className="chevron" />);

  const icon = container.querySelector('svg');
  expect(icon.getAttribute('aria-hidden')).toBe('true');
  expect(icon.getAttribute('width')).toBe('14');
  expect(icon.getAttribute('class')).toBe('chevron');
  expect(icon.querySelector('path').getAttribute('d')).toBe('m6 9 6 6 6-6');
});

it('draws an empty icon of the menu size without props', () => {
  const { container } = render(<MenuIcon />);

  const icon = container.querySelector('svg');
  expect(icon.getAttribute('width')).toBe('16');
  expect(icon.getAttribute('class')).toBe('account-menu-icon');
  expect(icon.querySelector('path').getAttribute('d')).toBe('');
});
