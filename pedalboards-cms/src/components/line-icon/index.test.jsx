// Dependencies
import { render } from '@testing-library/react';

// Components
import LineIcon from '.';

// Constants
import { LINE_ICONS } from './constants';

describe('LineIcon', () => {
  it('draws the given lines, hidden from screen readers', () => {
    const { container } = render(<LineIcon path="M12 5v14" />);
    const icon = container.querySelector('svg');

    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('focusable')).toBe('false');
    expect(icon.querySelector('path').getAttribute('d')).toBe('M12 5v14');
  });

  it('is 18 pixels wide and high unless its caller sets a size', () => {
    const { container, rerender } = render(<LineIcon path={LINE_ICONS.plus} />);
    const readSize = () => {
      const icon = container.querySelector('svg');
      return [icon.getAttribute('width'), icon.getAttribute('height')];
    };

    expect(readSize()).toEqual(['18', '18']);

    rerender(<LineIcon path={LINE_ICONS.plus} size={15} />);

    expect(readSize()).toEqual(['15', '15']);
  });

  it.each([undefined, ''])('draws an empty icon for the path %p', path => {
    const { container } = render(<LineIcon path={path} />);

    expect(container.querySelector('path').getAttribute('d')).toBe('');
  });

  it('renders without props', () => {
    expect(() => render(<LineIcon />)).not.toThrow();
  });
});
