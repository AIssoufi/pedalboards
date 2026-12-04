// Utils
import { buildStatePanelClassName } from './utils';

it('adds the class of the tone', () => {
  expect(buildStatePanelClassName('error')).toBe('state-panel state-panel-error');
  expect(buildStatePanelClassName('accent')).toBe('state-panel state-panel-accent');
});

it.each([undefined, null, 'red', 1])('reads the tone %j as amber', (tone) => {
  expect(buildStatePanelClassName(tone)).toBe('state-panel state-panel-accent');
});
