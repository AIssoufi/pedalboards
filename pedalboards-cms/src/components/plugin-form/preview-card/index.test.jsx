// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';
import { compileStylesheet } from '../../../test-utils/stylesheet';

// Components
import PreviewCard from '.';

const VALUES = {
  name: 'AutoFilter',
  label: '',
  brand: 'CAPS',
  categories: ['Filter'],
  controlPorts: [{ key: 0 }, { key: 1 }, { key: 2 }],
  picture: null
};

// The functions of the environment, put back after each test
const { createObjectURL, revokeObjectURL } = URL;

describe('PreviewCard', () => {
  afterEach(() => {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  // The stage is a gradient, which a background color leaves out
  it('puts the pedal on the stage of the site', () => {
    const css = compileStylesheet('components/plugin-form/preview-card/style.scss');

    expect(css).toMatch(/\.preview-card-stage \{[^}]*\sbackground: var\(--pb-stage\);/);
  });

  it('shows the name and the details of the plugin as they are typed', () => {
    render(<PreviewCard values={{ ...VALUES, label: 'Auto Filter' }} />);

    expect(screen.getByRole('region', { name: 'Preview' })).toBeTruthy();
    expect(document.querySelector('.preview-card-name').textContent).toBe('Auto Filter');
    expect(screen.getByText('CAPS, Filter, 3 controls')).toBeTruthy();
  });

  it('draws a pedal with the brand and a knob for each control without a picture', () => {
    render(<PreviewCard values={VALUES} />);

    expect(document.querySelector('.ghost-pedal-plate').textContent).toBe('CAPS');
    expect(document.querySelectorAll('.ghost-pedal-knob')).toHaveLength(3);
    expect(document.querySelector('img')).toBeNull();
  });

  it('shows the saved picture, then the chosen one in its place', () => {
    URL.createObjectURL = vi.fn(() => 'blob:chosen');
    URL.revokeObjectURL = vi.fn();
    const view = render(
      <PreviewCard values={VALUES} currentPictureUrl="https://cdn/autofilter.png" />
    );

    expect(document.querySelector('img').getAttribute('src')).toBe('https://cdn/autofilter.png');

    view.rerender(
      <PreviewCard
        values={{ ...VALUES, picture: new File(['png'], 'new.png', { type: 'image/png' }) }}
        currentPictureUrl="https://cdn/autofilter.png"
      />
    );

    expect(document.querySelector('img').getAttribute('src')).toBe('blob:chosen');
  });

  it('links to the page of a saved plugin on the site, in a new tab', () => {
    render(
      <PreviewCard values={VALUES} siteUrl="https://pedalboards.issoufi.fr/plugin/c-autofilter" />
    );

    const link = screen.getByRole('link', { name: 'On the site (new tab)' });

    expect(link.getAttribute('href')).toBe('https://pedalboards.issoufi.fr/plugin/c-autofilter');
    expect(link.getAttribute('target')).toBe('_blank');
  });

  it('shows no link for a new plugin', () => {
    render(<PreviewCard values={VALUES} />);

    expect(screen.queryByRole('link')).toBeNull();
  });

  it('shows a new plugin without props', () => {
    render(<PreviewCard />);

    expect(document.querySelector('.preview-card-name').textContent).toBe('New plugin');
    expect(screen.getByText('No brand yet, No category, 0 controls')).toBeTruthy();
  });
});
