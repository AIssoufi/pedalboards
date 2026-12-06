// Dependencies
import { render, screen } from '@testing-library/react';

// Components
import SettingsSection from '.';

it('names the section by its heading, with its description and content', () => {
  render(
    <SettingsSection id="your-data" title="Your data" description="What Pedalboards keeps about you.">
      <button type="button">Download</button>
    </SettingsSection>
  );

  const section = screen.getByRole('region', { name: 'Your data' });

  expect(section.id).toBe('your-data');
  expect(section.textContent).toContain('What Pedalboards keeps about you.');
  expect(screen.getByRole('button', { name: 'Download' })).toBeDefined();
});

it('leaves the description out when empty', () => {
  const { container } = render(<SettingsSection title="Profile" />);

  expect(container.querySelector('.settings-section-description')).toBeNull();
});
