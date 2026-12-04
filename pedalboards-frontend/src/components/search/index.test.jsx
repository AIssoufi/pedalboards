// Dependencies
import { fireEvent, render, screen } from '@testing-library/react';

// Components
import Search from './index';

// Constants
import { MAX_SEARCH_TEXT_LENGTH } from '../../constants/search';
import { SEARCH_DEBOUNCE_MS } from './constants';

const getText = () => screen.getByRole('searchbox');
const getFieldTrigger = () => screen.getByRole('button', { name: /^Search in/ });
const getFieldShown = () => getFieldTrigger().querySelector('.select-menu-value').textContent;
const readForm = () => Object.fromEntries(new FormData(getText().form));

/**
 * Picks a field in the menu of the search, as a visitor does.
 *
 * @param {string} optionName - Name of the option, such as `Category`.
 */
const pickField = (optionName) => {
  fireEvent.click(getFieldTrigger());
  fireEvent.click(screen.getByRole('option', { name: new RegExp(`^${optionName}`) }));
};

it('renders without crashing', () => {
  render(<Search onSubmit={() => { }} />);

  expect(getText()).toBeDefined();
});

it('is a search landmark, with a named text field and no submit button', () => {
  render(<Search />);

  expect(screen.getByRole('search')).toBeDefined();
  expect(screen.getByRole('searchbox', { name: 'Search plugins' }).getAttribute('placeholder')).toBe('Search plugins');
  expect(screen.queryByRole('button', { name: 'Search' })).toBeNull();
});

it('names each field to search in, with an example', () => {
  render(<Search />);

  fireEvent.click(getFieldTrigger());

  const optionTexts = screen.getAllByRole('option').map(option => option.textContent);
  expect(optionTexts).toEqual(['Namee.g. AutoFilter', 'Brande.g. Guitarix', 'Categorye.g. Reverb']);
  expect(screen.getByRole('listbox', { name: 'Search in' })).toBeDefined();
});

it('names the trigger of the fields after the field searched', () => {
  render(<Search field="brand" />);

  expect(getFieldTrigger().getAttribute('aria-label')).toBe('Search in brand');
  expect(getFieldTrigger().textContent).toBe('inbrand');
});

it('calls onSubmit with the text and the field to search in', () => {
  const onSubmit = vi.fn();
  render(<Search onSubmit={onSubmit} field="categories" />);
  fireEvent.change(getText(), { target: { value: 'MDA' } });

  fireEvent.submit(getText().form);

  expect(onSubmit).toHaveBeenCalledTimes(1);
  const [formData] = onSubmit.mock.calls[0];
  expect(Object.fromEntries(formData)).toEqual({ value: 'MDA', label: 'categories' });
});

it('calls onSubmit with the form once the typing in the text field pauses', () => {
  vi.useFakeTimers();
  try {
    const onSubmit = vi.fn();
    render(<Search onSubmit={onSubmit} />);

    fireEvent.change(getText(), { target: { value: 'MDA' } });
    expect(onSubmit).not.toHaveBeenCalled();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    const [formData] = onSubmit.mock.calls[0];
    expect(Object.fromEntries(formData)).toEqual({ value: 'MDA', label: 'name' });
  } finally {
    vi.useRealTimers();
  }
});

it('calls onSubmit at once with the picked field and the text', () => {
  const onSubmit = vi.fn();
  render(<Search onSubmit={onSubmit} />);
  fireEvent.change(getText(), { target: { value: 'Reverb' } });

  pickField('Category');

  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(Object.fromEntries(onSubmit.mock.calls[0][0])).toEqual({ value: 'Reverb', label: 'categories' });
  expect(getFieldShown()).toBe('category');
  expect(readForm()).toEqual({ value: 'Reverb', label: 'categories' });
});

it('drops the pending search of the typing once a field is picked', () => {
  vi.useFakeTimers();
  try {
    const onSubmit = vi.fn();
    render(<Search onSubmit={onSubmit} />);
    fireEvent.change(getText(), { target: { value: 'MDA' } });

    pickField('Brand');
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].get('label')).toBe('brand');
  } finally {
    vi.useRealTimers();
  }
});

it('submits nothing when the field picked is the one shown', () => {
  const onSubmit = vi.fn();
  render(<Search onSubmit={onSubmit} />);

  pickField('Name');

  expect(onSubmit).not.toHaveBeenCalled();
});

it('submits nothing when the menu opens and closes', () => {
  const onSubmit = vi.fn();
  render(<Search onSubmit={onSubmit} />);

  fireEvent.click(getFieldTrigger());
  fireEvent.keyDown(document.activeElement, { key: 'Escape' });

  expect(onSubmit).not.toHaveBeenCalled();
});

it('gives each search its own text field id', () => {
  render(<><Search /><Search /></>);

  const [first, second] = screen.getAllByRole('searchbox');
  expect(first.id).not.toBe(second.id);
  expect(screen.getAllByLabelText('Search plugins')).toEqual([first, second]);
});

it('limits the text to the length the API accepts', () => {
  render(<Search />);

  expect(getText().maxLength).toBe(MAX_SEARCH_TEXT_LENGTH);
});

it('submits without onSubmit', () => {
  render(<Search />);

  expect(() => fireEvent.submit(getText().form)).not.toThrow();
  expect(() => pickField('Brand')).not.toThrow();
});

describe('with the filter of the URL', () => {
  it('shows the value and the field of the filter', () => {
    render(<Search value="Gx" field="brand" />);

    expect(getText().value).toBe('Gx');
    expect(getFieldShown()).toBe('brand');
    expect(readForm().label).toBe('brand');
  });

  it('shows a filter on the name of the plugins', () => {
    render(<Search value="chorus" field="name" />);

    expect(getText().value).toBe('chorus');
    expect(getFieldShown()).toBe('name');
  });

  it.each([
    ['without a filter', {}],
    ['for values that are not texts', { field: 2, value: { x: 1 } }]
  ])('shows an empty text in the name %s', (description, props) => {
    render(<Search {...props} />);

    expect(getFieldShown()).toBe('name');
    expect(getText().value).toBe('');
  });

  it('shows a value of the longest length the API accepts', () => {
    const value = 'a'.repeat(MAX_SEARCH_TEXT_LENGTH);
    render(<Search value={value} field="brand" />);

    expect(getText().value).toBe(value);
  });

  it.each(['title', 'label'])('shows the text of the field "%s", which the menu lacks, in the name', (field) => {
    render(<Search field={field} value="Gx" />);

    expect(getFieldShown()).toBe('name');
    expect(getText().value).toBe('Gx');
  });

  it('follows a new filter of the URL', () => {
    const { rerender } = render(<Search value="Gx" field="brand" />);

    rerender(<Search value="Delay" field="categories" />);

    expect(getText().value).toBe('Delay');
    expect(getFieldShown()).toBe('category');
  });

  it('empties the fields when the URL loses its filter', () => {
    const { rerender } = render(<Search value="Gx" field="brand" />);

    rerender(<Search />);

    expect(getText().value).toBe('');
    expect(getFieldShown()).toBe('name');
  });

  it('keeps the text as typed when the URL searches the same value', () => {
    const { rerender } = render(<Search />);
    fireEvent.change(getText(), { target: { value: 'Gx ' } });

    rerender(<Search value="Gx" field="brand" />);

    expect(getText().value).toBe('Gx ');
  });

  it('keeps the typed text while the filter of the URL stays the same', () => {
    const { rerender } = render(<Search value="Gx" field="brand" />);
    fireEvent.change(getText(), { target: { value: 'Gx2' } });

    rerender(<Search value="Gx" field="brand" />);

    expect(getText().value).toBe('Gx2');
  });
});

describe('with the debounce delay of the text field', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('calls onSubmit once for several keystrokes, with the last text', () => {
    const onSubmit = vi.fn();
    render(<Search onSubmit={onSubmit} />);

    ['M', 'MD', 'MDA'].forEach((value) => {
      fireEvent.change(getText(), { target: { value } });
      vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS / 2);
    });
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0].get('value')).toBe('MDA');
  });

  it('calls onSubmit once when the text is submitted before the delay is over', () => {
    const onSubmit = vi.fn();
    render(<Search onSubmit={onSubmit} />);

    fireEvent.change(getText(), { target: { value: 'MDA' } });
    fireEvent.submit(getText().form);
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits nothing once it is unmounted', () => {
    const onSubmit = vi.fn();
    const { unmount } = render(<Search onSubmit={onSubmit} />);

    fireEvent.change(getText(), { target: { value: 'MDA' } });
    unmount();
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls the onSubmit of the last render', () => {
    const first = vi.fn();
    const last = vi.fn();
    const { rerender } = render(<Search onSubmit={first} />);

    fireEvent.change(getText(), { target: { value: 'MDA' } });
    rerender(<Search onSubmit={last} />);
    vi.advanceTimersByTime(SEARCH_DEBOUNCE_MS);

    expect(first).not.toHaveBeenCalled();
    expect(last).toHaveBeenCalledTimes(1);
  });
});
