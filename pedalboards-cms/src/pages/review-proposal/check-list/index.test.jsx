// Utils
import { render } from '../../../test-utils';

// Components
import CheckList from '.';

describe('CheckList', () => {
  it('shows each check with the icon of its status', () => {
    const { container } = render(
      <CheckList
        kind="update"
        checks={[
          { id: 'controls', status: 'pass' },
          { id: 'author', status: 'fail' },
          { id: 'picture', status: 'none' }
        ]}
      />
    );
    const lines = Array.from(container.querySelectorAll('li'));

    expect(container.querySelector('h2').textContent).toBe('Automatic checks');
    expect(lines.map(line => line.getAttribute('data-status'))).toEqual(['pass', 'fail', 'none']);
    expect(lines[1].textContent).toBe('The plugin is credited to another member');
    expect(lines.every(line => line.querySelector('.line-icon') !== null)).toBe(true);
  });

  it('tells that an answered proposal has no checks', () => {
    const { container } = render(<CheckList checks={null} kind="update" />);

    expect(container.querySelector('ul')).toBeNull();
    expect(container.querySelector('.check-list-empty').textContent)
      .toBe('The checks run on the proposals that wait for a decision.');
  });
});
