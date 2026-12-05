// Dependencies
import { render } from '@testing-library/react';

// Components
import BoardPreview from '.';

const PLUGINS = {
  abgate: { _id: 'abgate', thumbnailUrl: '/abgate.png' },
  'c-autofilter': { _id: 'c-autofilter' }
};

/**
 * Builds a chain of distinct pedals.
 *
 * @param {number} count - Number of pedals.
 * @returns {Array<{ id: string, isOn: boolean }>} The chain.
 */
const buildChain = count => Array.from({ length: count }, (_, index) => ({ id: `plugin-${index}`, isOn: true }));

describe('BoardPreview', () => {
  it('draws the pictures of the pedals, linked by cables, a bypassed one faded, hidden from screen readers', () => {
    const { container } = render(
      <BoardPreview pedals={[{ id: 'abgate', isOn: true }, { id: 'c-autofilter', isOn: false }]} pluginsById={PLUGINS} />
    );

    const preview = container.querySelector('.board-preview');
    expect(preview.getAttribute('aria-hidden')).toBe('true');
    expect(preview.querySelector('img').getAttribute('src')).toBe('/abgate.png');
    expect(preview.querySelectorAll('.board-preview-cable')).toHaveLength(1);
    expect(preview.querySelectorAll('.board-preview-bypassed .ghost-pedal')).toHaveLength(1);
  });

  it('draws the first 4 pedals and counts the others', () => {
    const { container } = render(<BoardPreview pedals={buildChain(6)} />);

    expect(container.querySelectorAll('.board-preview-pedal')).toHaveLength(4);
    expect(container.querySelector('.board-preview-more').textContent).toBe('+2');
  });

  it.each([[[]], [undefined], ['abgate']])('draws one grey pedal for the chain %j', (pedals) => {
    const { container } = render(<BoardPreview pedals={pedals} pluginsById={null} />);

    expect(container.querySelectorAll('.ghost-pedal')).toHaveLength(1);
    expect(container.querySelector('.board-preview-more')).toBeNull();
  });
});
