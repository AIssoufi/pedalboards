// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import PluginStage from '.';

const SCREENSHOT_URL = 'https://example.com/screenshot.png';

it('shows the screenshot, named by the label', () => {
  render(<PluginStage screenshotUrl={SCREENSHOT_URL} label="AutoFilter" />);

  expect(screen.getByRole('img', { name: 'Screenshot of AutoFilter' }).getAttribute('src')).toBe(SCREENSHOT_URL);
});

it('reserves the box of the screenshot from its size', () => {
  render(<PluginStage screenshotUrl={SCREENSHOT_URL} label="AutoFilter" imageWidth={357} imageHeight={430} />);
  const screenshot = screen.getByRole('img');

  expect([screenshot.getAttribute('width'), screenshot.getAttribute('height')]).toEqual(['357', '430']);
  expect(screenshot.style.getPropertyValue('--screenshot-height')).toBe('430px');
  expect(screenshot.style.getPropertyValue('--screenshot-ratio')).toBe('357 / 430');
});

it.each([[0, 430], [357, -1], ['357', 430], [undefined, undefined]])(
  'leaves its size to a screenshot of %j by %j',
  (imageWidth, imageHeight) => {
    render(<PluginStage screenshotUrl={SCREENSHOT_URL} imageWidth={imageWidth} imageHeight={imageHeight} />);

    expect(screen.getByRole('img').style.getPropertyValue('--screenshot-ratio')).toBe('');
  }
);

it.each(['', '   ', undefined])('draws a pedal with the brand and the label for a screenshot URL of %j', (screenshotUrl) => {
  const { container } = render(<PluginStage screenshotUrl={screenshotUrl} label="AutoFilter" brand="CAPS" knobCount={8} />);

  expect(screen.queryByRole('img')).toBeNull();
  expect(container.querySelector('.ghost-pedal-plate').textContent).toBe('CAPS');
  expect(container.querySelector('.ghost-pedal-name').textContent).toBe('AutoFilter');
  expect(container.querySelectorAll('.ghost-pedal-knob')).toHaveLength(4);
});

it('bypasses the effect, then enables it again', () => {
  const { container } = render(<PluginStage screenshotUrl={SCREENSHOT_URL} label="AutoFilter" />);

  fireEvent.click(screen.getByRole('button', { name: 'Effect on, click to bypass' }));

  expect(container.firstElementChild.className).toContain('plugin-stage-bypassed');
  fireEvent.click(screen.getByRole('button', { name: 'Bypassed, click to enable' }));
  expect(container.firstElementChild.className).not.toContain('plugin-stage-bypassed');
  expect(screen.getByRole('button', { name: 'Effect on, click to bypass' })).toBeDefined();
});

it('renders without props', () => {
  render(<PluginStage />);

  expect(screen.getByRole('button', { name: 'Effect on, click to bypass' })).toBeDefined();
});
