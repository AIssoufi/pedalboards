// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { fireEvent, screen, within } from '@testing-library/react';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';
import { applyPhoneStylesheets, applyStylesheets } from '../../test-utils/stylesheet';

// Components
import PluginForm from '.';

const AUTOFILTER = {
  _id: 'c-autofilter',
  name: 'AutoFilter',
  label: '',
  brand: 'CAPS',
  categories: ['Filter'],
  screenshotUrl: 'https://cdn/autofilter.png',
  controlPorts: [{
    name: 'Depth', default: 0.5, min: 0, max: 1
  }]
};

// In the order of the page: the common style of the fields, then that of each one
const FIELD_STYLESHEETS = [
  'index.scss',
  'components/plugin-form/text-field/style.scss',
  'components/plugin-form/identity-card/category-field/style.scss',
  'components/plugin-form/facts-card/choice-group/style.scss',
  'components/plugin-form/controls-card/style.scss'
];
const FORM_PATHS = ['/plugins/new', '/plugins/c-autofilter/edit'];

// The functions of the environment, put back after each test
const { createObjectURL, revokeObjectURL } = URL;

const PEDAL_PICTURE = new File(['png'], 'overdrive.png', { type: 'image/png' });

// Shows the path and the navigation state of the page that a save leads to
const NextPage = () => {
  const location = useLocation();

  return <p data-testid="next-page">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>;
};

// Renders the form on its route, with the list and the edit route beside it
const renderForm = ({ props, path = '/plugins/c-autofilter/edit' } = {}) => {
  const router = createMemoryRouter([
    { path: '/plugins/new', element: <PluginForm isNew {...props} /> },
    { path: '/plugins/c-autofilter/edit', element: <PluginForm plugin={AUTOFILTER} {...props} /> },
    { path: '/plugins/:id/edit', element: <NextPage /> },
    { path: '/plugins', element: <p>List</p> }
  ], { initialEntries: ['/plugins', path] });
  render(<RouterProvider router={router} useTransitions={false} />);

  return {
    readPath: () => router.state.location.pathname,
    readState: () => router.state.location.state
  };
};

const readField = name => screen.getByRole('textbox', { name });
const typeInto = ({ name, value }) => fireEvent.change(readField(name), { target: { value } });
const readFont = element => {
  const { fontSize, fontWeight } = getComputedStyle(element);

  return `${fontSize} ${fontWeight}`;
};
const submit = () => act(async () => {
  fireEvent.click(screen.getByRole('button', { name: /Save changes|Create plugin/ }));
});
const readBarAlert = () => document.querySelector('.save-bar [role="alert"]');
const readTopAlert = () => document.querySelector('.plugin-form-head [role="alert"]');
const choosePicture = () => fireEvent.change(
  document.querySelector('.picture-field input[type="file"]'),
  { target: { files: [PEDAL_PICTURE] } }
);

describe('PluginForm', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'updatePlugin').mockImplementation(({ formData }) => (
      Promise.resolve({ data: { ...AUTOFILTER, ...Object.fromEntries(formData.entries()) } })
    ));
    vi.spyOn(PedalboardService, 'createPlugin').mockResolvedValue({
      data: { _id: 'mda-overdrive', name: 'MDA Overdrive' }
    });
    URL.createObjectURL = vi.fn(() => 'blob:overdrive');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('fills the form with the plugin it edits', () => {
    renderForm();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit AutoFilter');
    expect(readField('Brand').value).toBe('CAPS');
    expect(readField('Name of control 1').value).toBe('Depth');
    expect(document.querySelector('.preview-card-picture').getAttribute('src'))
      .toBe('https://cdn/autofilter.png');
    expect(screen.getByRole('link', { name: 'On the site (new tab)' }).getAttribute('href'))
      .toMatch(/\/plugin\/c-autofilter$/);
    expect(document.querySelector('.save-bar-status').textContent)
      .toBe('Saved, everything is up to date.');
  });

  it('saves the changes, then confirms them in a toast', async () => {
    renderForm();

    typeInto({ name: 'Brand', value: 'C*' });

    expect(screen.getByText('Unsaved changes')).toBeTruthy();
    expect(screen.getByText('You have unsaved changes.')).toBeTruthy();

    await submit();
    await flushPromises();

    const [[{ id, formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(id).toBe('c-autofilter');
    expect(Object.fromEntries(formData.entries())).toEqual({ brand: 'C*' });
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(screen.getByText('Changes to AutoFilter saved')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to the list' }).getAttribute('href'))
      .toBe('/plugins');

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(screen.queryByText('Changes to AutoFilter saved')).toBeNull();
  });

  it('keeps what another tab saved, shows it after a save, and compares the next one with it', async () => {
    const pluginOfOtherTab = { ...AUTOFILTER, brand: 'C*' };
    PedalboardService.updatePlugin.mockImplementation(({ formData }) => (
      Promise.resolve({
        data: { ...pluginOfOtherTab, ...Object.fromEntries(formData.entries()) }
      })
    ));
    renderForm();

    typeInto({ name: 'Version', value: '2.0' });
    await submit();
    await flushPromises();

    expect(readField('Brand').value).toBe('C*');
    expect(readField('Version').value).toBe('2.0');

    typeInto({ name: 'Brand', value: 'CAPS' });
    await submit();
    await flushPromises();

    const sentFields = PedalboardService.updatePlugin.mock.calls
      .map(([{ formData }]) => Object.fromEntries(formData.entries()));

    expect(sentFields).toEqual([{ version: '2.0' }, { brand: 'CAPS' }]);
  });

  it.each([
    ['nothing changed', () => {}],
    ['a field was changed, then put back', () => {
      typeInto({ name: 'Brand', value: 'C*' });
      typeInto({ name: 'Brand', value: 'CAPS' });
    }],
    ['a field only got blanks around it', () => typeInto({ name: 'Brand', value: ' CAPS ' })]
  ])('sends nothing when %s, and confirms the save all the same', async (label, change) => {
    renderForm();

    change();
    await submit();
    await flushPromises();

    expect(PedalboardService.updatePlugin).not.toHaveBeenCalled();
    expect(screen.getByText('Changes to AutoFilter saved')).toBeTruthy();
    expect(document.querySelector('.save-bar-status').textContent)
      .toBe('Saved, everything is up to date.');
    expect(screen.queryByText('Unsaved changes')).toBeNull();
    expect(readField('Brand').value).toBe('CAPS');
  });

  it.each(FORM_PATHS)('gives one size to the labels and one to the typed texts, on %s', path => {
    applyStylesheets(...FIELD_STYLESHEETS);
    renderForm({ path });

    const labels = document.querySelectorAll('.text-field-label, .choice-group legend');
    const fields = screen.getAllByRole('textbox');
    const monoFields = fields.filter(({ dataset }) => dataset.mono === 'true');
    const textFields = fields.filter(field => !monoFields.includes(field));

    expect(new Set(Array.from(labels, readFont))).toEqual(new Set(['14px 500']));
    expect(new Set(textFields.map(readFont))).toEqual(new Set(['15px 400']));
    expect(new Set(monoFields.map(readFont))).toEqual(new Set(['13px 400']));
    expect(textFields).toContain(readField('Categories'));
    expect(textFields).toContain(readField('Description'));
    expect(monoFields).toContain(readField('Version'));
  });

  it.each(FORM_PATHS)('writes every field in 16 px on a phone, which then does not zoom, on %s', path => {
    applyPhoneStylesheets(...FIELD_STYLESHEETS);
    renderForm({ path });

    expect(new Set(screen.getAllByRole('textbox').map(readFont))).toEqual(new Set(['16px 400']));
  });

  it('places the toast 24 px above the save bar, whatever the height of the bar', () => {
    applyStylesheets('components/plugin-form/save-bar/style.scss', 'components/toast/style.scss');
    renderForm({ props: { savedMessage: 'MDA Overdrive created' } });

    const region = screen.getByText('MDA Overdrive created').closest('.toast-region');
    const { position, bottom } = getComputedStyle(region);

    expect(region.parentElement.className).toBe('save-bar');
    expect(getComputedStyle(region.parentElement).position).toBe('sticky');
    expect({ position, bottom }).toEqual({ position: 'absolute', bottom: 'calc(100% + 24px)' });
  });

  it('hides the toast of the last save once a field changes', async () => {
    renderForm({ props: { savedMessage: 'MDA Overdrive created' } });

    expect(screen.getByText('MDA Overdrive created')).toBeTruthy();

    typeInto({ name: 'Brand', value: 'C*' });

    expect(screen.queryByText('MDA Overdrive created')).toBeNull();
  });

  it('shows the problems of a new plugin on a save, and focuses the first', async () => {
    renderForm({ path: '/plugins/new' });

    expect(screen.queryByRole('alert')).toBeNull();

    await submit();

    expect(screen.getByRole('alert').textContent).toBe('3 fields need a fix before saving.');
    expect(screen.getByText('The name is required: it gives the id of the plugin.')).toBeTruthy();
    expect(screen.getByText('Add the pedal picture to create the plugin.')).toBeTruthy();
    expect(document.activeElement).toBe(readField('Name'));
    expect(screen.getByText('3 problems to fix')).toBeTruthy();
    expect(PedalboardService.createPlugin).not.toHaveBeenCalled();
  });

  it('saves the facts of where to get the plugin, a changed and an emptied one', async () => {
    renderForm({
      props: {
        plugin: {
          ...AUTOFILTER, systems: { linux: ['lv2'], macos: [] }, price: 'free', licence: 'MIT'
        }
      }
    });

    typeInto({ name: 'Official page', value: ' https://caps.example ' });
    typeInto({ name: 'Licence', value: '' });
    fireEvent.click(screen.getByRole('radio', { name: 'Unknown' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Windows' }));
    fireEvent.click(within(screen.getByRole('group', { name: 'Formats for Windows' }))
      .getByRole('checkbox', { name: 'VST3' }));

    await submit();

    const [[{ formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(Object.fromEntries(formData.entries())).toEqual({
      officialUrl: 'https://caps.example',
      systems: '{"linux":["lv2"],"windows":["vst3"],"macos":[]}',
      price: '',
      licence: ''
    });
  });

  it('gives the formats of an unchecked system back when it is checked again', () => {
    renderForm({ props: { plugin: { ...AUTOFILTER, systems: { linux: ['lv2'] } } } });
    const linux = screen.getByRole('checkbox', { name: 'Linux' });

    fireEvent.click(linux);

    expect(screen.queryByRole('group', { name: 'Formats for Linux' })).toBeNull();

    fireEvent.click(linux);

    expect(screen.getByRole('checkbox', { name: 'LV2' }).checked).toBe(true);
  });

  it('refuses an official page that is not a full address, and keeps the rest', async () => {
    renderForm();
    typeInto({ name: 'Licence', value: 'MIT' });
    typeInto({ name: 'Official page', value: 'caps.example' });

    expect(screen.queryByRole('alert')).toBeNull();

    await submit();

    const field = readField('Official page');

    expect(screen.getAllByRole('alert').map(alert => alert.textContent)).toEqual([
      '1 field needs a fix before saving.',
      'Enter a full address that starts with https:// or http://.'
    ]);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('caps.example');
    expect(readField('Licence').value).toBe('MIT');
    expect(PedalboardService.updatePlugin).not.toHaveBeenCalled();

    typeInto({ name: 'Official page', value: 'https://caps.example' });

    expect(field.getAttribute('aria-invalid')).toBe('false');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('focuses the field of the first control with a problem', async () => {
    renderForm({ path: '/plugins/new' });
    typeInto({ name: 'Name', value: 'MDA Overdrive' });
    typeInto({ name: 'Brand', value: 'MDA' });
    choosePicture();
    typeInto({ name: 'Default of control 2', value: '7' });

    await submit();

    expect(document.activeElement).toBe(readField('Default of control 2'));
    expect(screen.getByText('The default must lie between 0 and 1.')).toBeTruthy();
  });

  it('shows a refused picture as soon as it is chosen', () => {
    renderForm();

    fireEvent.change(
      document.querySelector('.picture-field input[type="file"]'),
      { target: { files: [new File(['%PDF'], 'pedal.pdf', { type: 'application/pdf' })] } }
    );

    expect(screen.getByText('Use a PNG, JPEG, GIF or WebP picture of 5 MiB at most.')).toBeTruthy();
  });

  it('creates a plugin, then opens it in its edit form with the message of the toast', async () => {
    const { readPath } = renderForm({ path: '/plugins/new' });
    typeInto({ name: 'Name', value: 'MDA Overdrive' });
    typeInto({ name: 'Brand', value: 'MDA' });
    choosePicture();

    expect(document.querySelector('.preview-card-picture').getAttribute('src'))
      .toBe('blob:overdrive');

    await submit();
    await flushPromises();

    const [[formData]] = PedalboardService.createPlugin.mock.calls;

    expect(formData.get('image')).toBe(PEDAL_PICTURE);
    expect(readPath()).toBe('/plugins/mda-overdrive/edit');
    expect(screen.getByTestId('next-page').textContent)
      .toBe('/plugins/mda-overdrive/edit {"savedMessage":"MDA Overdrive created"}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('tells in the bar the id that another plugin uses, until the name changes', async () => {
    PedalboardService.createPlugin.mockRejectedValue(Object.assign(
      new Error('a plugin with this name already exists'),
      { status: 409 }
    ));
    renderForm({ path: '/plugins/new' });
    typeInto({ name: 'Name', value: 'AutoFilter' });
    typeInto({ name: 'Brand', value: 'CAPS' });
    choosePicture();

    await submit();
    await flushPromises();

    const alert = screen.getByRole('alert');

    expect(alert).toBe(readBarAlert());
    expect(alert.textContent).toBe(
      'This plugin already existsThe name gives the id autofilter, which another plugin uses. '
      + 'Change the name, or edit that plugin.'
    );
    expect(within(alert).getByRole('link', { name: 'edit that plugin' }).getAttribute('href'))
      .toBe('/plugins/autofilter/edit');

    typeInto({ name: 'Brand', value: 'C*' });

    expect(readBarAlert()).toBe(alert);

    typeInto({ name: 'Name', value: 'AutoFilter 2' });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows in the bar the message of a save that failed, until the next press', async () => {
    PedalboardService.updatePlugin.mockRejectedValue(Object.assign(new Error('plugin not found'), {
      status: 404
    }));
    renderForm();
    typeInto({ name: 'Brand', value: 'C*' });

    await submit();
    await flushPromises();

    const alert = screen.getByRole('alert');

    expect(alert).toBe(readBarAlert());
    expect(alert.textContent).toBe('plugin not found');
    expect(screen.getByText('Unsaved changes')).toBeTruthy();

    typeInto({ name: 'Name', value: 'AutoFilter 2' });

    expect(readBarAlert()).toBe(alert);

    await submit();
    await flushPromises();

    // A new element, which a screen reader reads again
    expect(readBarAlert().textContent).toBe('plugin not found');
    expect(readBarAlert()).not.toBe(alert);
  });

  it('drops the message of a failed save once a press finds a field to fix', async () => {
    PedalboardService.updatePlugin.mockRejectedValue(new Error('plugin not found'));
    renderForm();
    typeInto({ name: 'Brand', value: 'C*' });
    await submit();
    await flushPromises();

    expect(readBarAlert()).not.toBeNull();

    typeInto({ name: 'Brand', value: '' });
    await submit();

    expect(readBarAlert()).toBeNull();
    expect(readTopAlert().textContent).toBe('1 field needs a fix before saving.');
    expect(document.activeElement).toBe(readField('Brand'));
  });

  it('closes the toast of the last save on a press, and shows the next one', async () => {
    renderForm({ props: { savedMessage: 'MDA Overdrive created' } });
    PedalboardService.updatePlugin.mockRejectedValueOnce(new Error('plugin not found'));
    choosePicture();

    await submit();
    await flushPromises();

    expect(screen.queryByText('MDA Overdrive created')).toBeNull();
    expect(readBarAlert().textContent).toBe('plugin not found');

    await submit();
    await flushPromises();

    expect(readBarAlert()).toBeNull();
    expect(screen.getByText('Changes to AutoFilter saved')).toBeTruthy();
  });

  it('ignores a second submit while a save is under way', async () => {
    PedalboardService.updatePlugin.mockReturnValue(new Promise(() => {}));
    renderForm();
    typeInto({ name: 'Brand', value: 'C*' });

    await submit();
    await submit();

    expect(screen.getByText('Saving…')).toBeTruthy();
    expect(PedalboardService.updatePlugin).toHaveBeenCalledOnce();
  });

  it('asks before leaving with unsaved changes', async () => {
    const { readPath } = renderForm();
    typeInto({ name: 'Brand', value: 'C*' });

    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    });

    const dialog = screen.getByRole('alertdialog', { name: 'Leave without saving?' });

    expect(dialog.textContent).toContain('Your changes to AutoFilter are lost if you leave.');

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Stay' }));
    });

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(readPath()).toBe('/plugins/c-autofilter/edit');

    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Plugins' }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Leave' }));
    });

    expect(readPath()).toBe('/plugins');
  });

  it('leaves a form without changes at once', async () => {
    const { readPath } = renderForm();

    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    });

    expect(readPath()).toBe('/plugins');
  });

  it('adds, changes and removes controls and categories', () => {
    renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Add a control' }));
    typeInto({ name: 'Name of control 2', value: 'Rate' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove Depth' }));
    typeInto({ name: 'Categories', value: 'Modulator' });
    fireEvent.keyDown(readField('Categories'), { key: 'Enter' });
    fireEvent.click(screen.getByRole('button', { name: 'Remove Filter' }));

    expect(readField('Name of control 1').value).toBe('Rate');
    expect(screen.getByText('Modulator')).toBeTruthy();
    expect(screen.queryByText('Filter')).toBeNull();
    expect(screen.getByText('CAPS, Modulator, 1 control')).toBeTruthy();
  });

  it('renders an edit form without props', () => {
    const router = createMemoryRouter([{ path: '/', element: <PluginForm /> }]);
    render(<RouterProvider router={router} />);

    expect(screen.getByRole('button', { name: 'Save changes' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'On the site (new tab)' })).not.toBeNull();
  });
});

describe('PluginForm delete', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue({ msg: 'plugin deleted' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('deletes the plugin after asking, then opens the list with its toast', async () => {
    const { readPath, readState } = renderForm();
    typeInto({ name: 'Brand', value: 'C*' });

    fireEvent.click(screen.getByRole('button', { name: 'Delete this plugin' }));

    expect(screen.getByRole('alertdialog', { name: 'Delete AutoFilter?' })).toBeTruthy();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete plugin' }));
    });
    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'c-autofilter' });
    expect(readPath()).toBe('/plugins');
    expect(readState()).toEqual({ savedMessage: 'AutoFilter deleted' });
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('keeps the plugin, and gives the focus back to the delete button', () => {
    const { readPath } = renderForm();
    const deleteButton = screen.getByRole('button', { name: 'Delete this plugin' });
    deleteButton.focus();

    fireEvent.click(deleteButton);
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(document.activeElement).toBe(deleteButton);
    expect(readPath()).toBe('/plugins/c-autofilter/edit');
    expect(PedalboardService.deletePlugin).not.toHaveBeenCalled();
  });

  it('stays on the form with the message of a failed delete', async () => {
    PedalboardService.deletePlugin.mockRejectedValue(new Error('plugin not found'));
    const { readPath } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Delete this plugin' }));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Delete plugin' }));
    });
    await flushPromises();

    expect(within(screen.getByRole('alertdialog')).getByRole('alert').textContent)
      .toBe('plugin not found');
    expect(readPath()).toBe('/plugins/c-autofilter/edit');
  });

  it('offers no delete for a plugin that does not exist yet', () => {
    renderForm({ path: '/plugins/new' });

    expect(screen.queryByRole('button', { name: 'Delete this plugin' })).toBeNull();
  });
});
