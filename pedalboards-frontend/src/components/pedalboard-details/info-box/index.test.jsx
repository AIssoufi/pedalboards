// Dependencies
import { render } from '@testing-library/react';

// Components
import InfoBox from '.';

it('names the fact, then gives its value', () => {
  const { container } = render(<dl><InfoBox term="Price" valueClassName="price">Free</InfoBox></dl>);
  const [term, value] = container.querySelector('.info-box').children;

  expect([term.tagName, term.textContent]).toEqual(['DT', 'Price']);
  expect([value.tagName, value.textContent, value.className]).toEqual(['DD', 'Free', 'price']);
});

it('leaves the value without a class when none is given', () => {
  const { container } = render(<dl><InfoBox term="Price">Free</InfoBox></dl>);

  expect(container.querySelector('dd').hasAttribute('class')).toBe(false);
});
