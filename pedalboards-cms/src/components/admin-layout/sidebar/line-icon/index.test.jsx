// Dependencies
import { render } from '@testing-library/react';

// Components
import LineIcon from '.';

describe('LineIcon', () => {
  it('draws the given lines, hidden from screen readers', () => {
    const { container } = render(<LineIcon path="M12 5v14" />);
    const icon = container.querySelector('svg');

    expect(icon.getAttribute('aria-hidden')).toBe('true');
    expect(icon.getAttribute('focusable')).toBe('false');
    expect(icon.querySelector('path').getAttribute('d')).toBe('M12 5v14');
  });

  it.each([undefined, ''])('draws an empty icon for the path %p', path => {
    const { container } = render(<LineIcon path={path} />);

    expect(container.querySelector('path').getAttribute('d')).toBe('');
  });
});
