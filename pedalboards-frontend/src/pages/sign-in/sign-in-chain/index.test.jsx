// Dependencies
import { render } from '@testing-library/react';

// Components
import SignInChain from '.';

it('draws three pedals of the catalogue linked by two cables, hidden from screen readers', () => {
  const { container } = render(<SignInChain />);

  const chain = container.querySelector('.sign-in-chain');
  expect(chain.getAttribute('aria-hidden')).toBe('true');
  expect([...chain.querySelectorAll('.ghost-pedal-name')].map(name => name.textContent))
    .toEqual(['abGate', 'AutoFilter', 'CS Chorus 1']);
  expect(chain.querySelectorAll('.sign-in-chain-cable')).toHaveLength(2);
  expect(chain.firstElementChild.classList.contains('sign-in-chain-pedal')).toBe(true);
});
