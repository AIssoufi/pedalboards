// Utils
import { render } from '../../../../test-utils';

// Components
import FieldValue from '.';

// Constants
import { PAGE_SIDES } from '../open-page-link/constants';

const renderValue = (props) => render(<FieldValue {...props} />).container.firstChild;

describe('FieldValue', () => {
  it.each([
    [PAGE_SIDES.now, 'field-value field-value-now'],
    [PAGE_SIDES.proposed, 'field-value field-value-proposed'],
    [undefined, 'field-value field-value-proposed']
  ])('shows a value in the box of its side: %s', (side, className) => {
    const value = renderValue({ text: 'One\nTwo', side });

    expect(value.className).toBe(className);
    expect(value.textContent).toBe('One\nTwo');
  });

  it.each([PAGE_SIDES.now, PAGE_SIDES.proposed])('shows an empty field without the box of its side: %s', (side) => {
    const value = renderValue({ text: '', side });

    expect(value.className).toBe('field-value field-value-empty');
    expect(value.querySelector('[aria-hidden="true"]').textContent).toBe('(none)');
    expect(value.querySelector('.visually-hidden').textContent).toBe('Empty field');
  });

  it('shows a typed "(none)" as any other value', () => {
    const value = renderValue({ text: '(none)', side: PAGE_SIDES.proposed });

    expect(value.className).toBe('field-value field-value-proposed');
    expect(value.children).toHaveLength(0);
  });

  it('shows an empty field without props', () => {
    expect(renderValue().className).toContain('field-value-empty');
  });
});
