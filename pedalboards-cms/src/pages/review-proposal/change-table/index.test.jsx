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
  });

  it('lists the fields of a new plugin without the column of the site', () => {
    const { container } = render(<ChangeTable submission={{ kind: 'new', fields: { name: 'TB Fuzz', brand: 'TB' } }} />);

    expect(container.querySelector('h2').textContent).toBe('The proposed plugin');
    expect(Array.from(container.querySelectorAll('thead th'), cell => cell.textContent)).toEqual(['Field', 'Proposed']);
    expect(readRows(container)).toEqual([['Name', 'TB Fuzz'], ['Brand', 'TB']]);
    expect(container.querySelector('.change-table-count').textContent).toBe('2 fields');
  });

  it('says that no field changes for an update of the picture alone', () => {
    const { container } = render(<ChangeTable submission={{ kind: 'update', fields: {}, hasImage: true }} plugin={PLUGIN} />);

    expect(container.querySelector('table')).toBeNull();
    expect(container.querySelector('.change-table-empty').textContent).toBe('No field changes.');
  });

  it('renders an empty card without a proposal', () => {
    const { container } = render(<ChangeTable />);

    expect(container.querySelector('h2').textContent).toBe('The proposed plugin');
    expect(container.querySelector('.change-table-count').textContent).toBe('0 fields');
  });
});
