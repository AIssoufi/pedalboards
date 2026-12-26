// Dependencies
import { screen } from '@testing-library/react';

// Utils
import { render } from '../../../test-utils';

// Components
import ChangeTable from '.';

const PLUGIN = { _id: 'lm-bitcrusher', name: 'LM Bitcrusher', description: 'Reduces the bit depth.' };

const readRows = container => Array.from(
  container.querySelectorAll('tbody tr'),
  row => Array.from(row.children, cell => cell.textContent)
);

describe('ChangeTable', () => {
  it('shows each change of an update beside the site, with named columns', () => {
    const { container } = render(
      <ChangeTable submission={{ kind: 'update', fields: { description: 'Crushes bits.' } }} plugin={PLUGIN} />
    );

    expect(container.querySelector('h2').textContent).toBe('What changes');
    expect(container.querySelector('section').getAttribute('aria-labelledby')).toBe('change-table-title');
    expect(container.querySelector('.change-table-count').textContent).toBe('1 field');
    expect(Array.from(container.querySelectorAll('thead th'), cell => cell.textContent))
      .toEqual(['Field', 'Now on the site', 'Proposed']);
    expect(readRows(container)).toEqual([['Description', 'Reduces the bit depth.', 'Crushes bits.']]);
    expect(container.querySelector('tbody th').getAttribute('scope')).toBe('row');
    expect(container.querySelector('.change-table-others').textContent).toBe(
      'Unchanged: Name, Label, Brand, Version, LV2 identifier, Author, Categories, Official page, Runs on, Price, Licence, Download name.'
    );
  });

  it('opens the official page of each side, with a link that names the side and the site', () => {
    const submission = { kind: 'update', fields: { officialUrl: 'https://www.lm-audio.example/bitcrusher', licence: 'MIT' } };
    render(<ChangeTable submission={submission} plugin={{ ...PLUGIN, officialUrl: 'http://old.example/bitcrusher' }} />);

    const links = screen.getAllByRole('link').map(link => [link.getAttribute('aria-label'), link.getAttribute('href')]);

    expect(links).toEqual([
      ['Open page, now on the site, old.example, opens in a new tab', 'http://old.example/bitcrusher'],
      ['Open page, proposed, lm-audio.example, opens in a new tab', 'https://www.lm-audio.example/bitcrusher']
    ]);
  });

  it('writes an official page that is no web address in full, without a link', () => {
    const { container } = render(
      <ChangeTable submission={{ kind: 'update', fields: { officialUrl: 'javascript:alert(1)' } }} plugin={PLUGIN} />
    );

    expect(container.querySelector('.field-value-proposed').textContent).toBe('javascript:alert(1)');
    expect(container.querySelector('.field-value-now')).toBeNull();
    expect(container.querySelector('.field-value-empty .visually-hidden').textContent).toBe('Empty field');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('lists the fields of a new plugin without the column of the site', () => {
    const { container } = render(<ChangeTable submission={{ kind: 'new', fields: { name: 'TB Fuzz', brand: 'TB' } }} />);

    expect(container.querySelector('h2').textContent).toBe('The proposed plugin');
    expect(Array.from(container.querySelectorAll('thead th'), cell => cell.textContent)).toEqual(['Field', 'Proposed']);
    expect(readRows(container)).toEqual([['Name', 'TB Fuzz'], ['Brand', 'TB']]);
    expect(container.querySelector('.change-table-count').textContent).toBe('2 fields');
    expect(container.querySelector('.change-table-others').textContent).toMatch(/^Left empty: Label, Version, /);
  });

  it('says that no field changes for an update of the picture alone', () => {
    const { container } = render(<ChangeTable submission={{ kind: 'update', fields: {}, hasImage: true }} plugin={PLUGIN} />);

    expect(container.querySelector('table')).toBeNull();
    expect(container.querySelector('.change-table-empty').textContent).toBe('No field changes.');
    expect(container.querySelector('.change-table-others')).toBeNull();
  });

  it('says that no field changes when the only field is the one of the site', () => {
    const submission = { kind: 'update', status: 'pending', fields: { description: 'One\r\nTwo' } };
    const { container } = render(<ChangeTable submission={submission} plugin={{ ...PLUGIN, description: 'One\nTwo' }} />);

    expect(container.querySelector('.change-table-empty').textContent).toBe('No field changes.');
    expect(container.querySelector('.change-table-count').textContent).toBe('0 fields');
  });

  it('renders an empty card without a proposal', () => {
    const { container } = render(<ChangeTable />);

    expect(container.querySelector('h2').textContent).toBe('The proposed plugin');
    expect(container.querySelector('.change-table-count').textContent).toBe('0 fields');
    expect(container.querySelector('.change-table-others')).toBeNull();
  });
});
