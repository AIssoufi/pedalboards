// Dependencies
import { act } from 'react';

// Services
import { PedalboardService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';
import { toFormValues } from '../../utils';

// Hooks
import usePluginSave from './index';

// Utils of the size and the copies of a picture, whose reading the tests choose
import { prepareImageUpload } from '../../../../utils/image-copies';

vi.mock('../../../../utils/image-copies', async importOriginal => ({
  ...await importOriginal(),
  prepareImageUpload: vi.fn()
}));

const AUTOFILTER = {
  _id: 'c-autofilter',
  name: 'AutoFilter',
  brand: 'CAPS',
  author: { name: 'MOD Team', homepage: 'x' }
};

const OVERDRIVE_VALUES = { ...toFormValues({ isNew: true }), name: 'MDA Overdrive', brand: 'MDA' };

// Renders the hook in a component and keeps its last result in `result.current`
const renderPluginSave = params => {
  const result = {};
  const Probe = props => {
    result.current = usePluginSave(props);

    return null;
  };
  render(<Probe {...params} />);

  return result;
};

// Fields of the form sent by the only request of a method of the service
const readSentFields = formData => Object.fromEntries(formData.entries());

describe('usePluginSave', () => {
  beforeEach(() => {
    prepareImageUpload.mockResolvedValue({ size: null, copies: [] });
    vi.spyOn(PedalboardService, 'createPlugin').mockResolvedValue({
      data: { _id: 'mda-overdrive', name: 'MDA Overdrive' }
    });
    vi.spyOn(PedalboardService, 'updatePlugin').mockResolvedValue({
      data: { ...AUTOFILTER, brand: 'C*' }
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a new plugin, then gives the plugin saved', async () => {
    const onSaved = vi.fn();
    const result = renderPluginSave({ isNew: true, onSaved });

    act(() => result.current.save(OVERDRIVE_VALUES));

    expect(result.current.isSaving).toBe(true);

    await flushPromises();

    const [[formData]] = PedalboardService.createPlugin.mock.calls;

    expect(readSentFields(formData)).toMatchObject({ name: 'MDA Overdrive', brand: 'MDA' });
    expect(onSaved)
      .toHaveBeenCalledExactlyOnceWith({ _id: 'mda-overdrive', name: 'MDA Overdrive' });
    expect(result.current).toMatchObject({ isSaving: false, conflictId: '', errorMessage: '' });
  });

  it('changes the edited plugin, and keeps the other fields of its author', async () => {
    const onSaved = vi.fn();
    const result = renderPluginSave({ plugin: AUTOFILTER, onSaved });

    act(() => result.current.save({ ...toFormValues({ plugin: AUTOFILTER }), brand: 'C*' }));
    await flushPromises();

    const [[{ id, formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(id).toBe('c-autofilter');
    expect(JSON.parse(formData.get('author'))).toEqual({
      name: 'MOD Team', homepage: 'x', avatarUrl: ''
    });
    expect(onSaved).toHaveBeenCalledExactlyOnceWith({ ...AUTOFILTER, brand: 'C*' });
  });

  it('sends the published facts, an empty one included', async () => {
    const plugin = { ...AUTOFILTER, price: 'free', systems: { linux: [] } };
    const result = renderPluginSave({ plugin });

    act(() => result.current.save(toFormValues({ plugin })));
    await flushPromises();

    const [[{ formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(readSentFields(formData)).toMatchObject({
      officialUrl: '', systems: '{"linux":[]}', price: 'free', licence: '', package: ''
    });
  });

  it('sends a chosen picture with its size and the copies that the browser made of it', async () => {
    const picture = new File(['png'], 'gate.png', { type: 'image/png' });
    const copy = new File(['webp'], '200.webp', { type: 'image/webp' });
    prepareImageUpload.mockResolvedValue({
      size: { width: 261, height: 430 }, copies: [{ field: 'imageCopy200', file: copy }]
    });
    const result = renderPluginSave({ plugin: AUTOFILTER });

    act(() => result.current.save({ ...toFormValues({ plugin: AUTOFILTER }), picture }));

    expect(result.current.isSaving).toBe(true);

    await flushPromises();

    const [[{ formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(prepareImageUpload).toHaveBeenCalledExactlyOnceWith(picture);
    expect(formData.get('image')).toBe(picture);
    expect(formData.get('imageCopy200')).toBe(copy);
    expect(formData.get('imageWidth')).toBe('261');
    expect(formData.get('imageHeight')).toBe('430');
    expect(result.current.isSaving).toBe(false);
  });

  it('sends the size of a picture that the browser read but could not copy, as Safari does', async () => {
    const picture = new File(['png'], 'gate.png', { type: 'image/png' });
    prepareImageUpload.mockResolvedValue({ size: { width: 985, height: 161 }, copies: [] });
    const result = renderPluginSave({ isNew: true });

    act(() => result.current.save({ ...OVERDRIVE_VALUES, picture }));
    await flushPromises();

    const [[formData]] = PedalboardService.createPlugin.mock.calls;

    expect(readSentFields(formData)).toMatchObject({ image: picture, imageWidth: '985', imageHeight: '161' });
    expect([...formData.keys()].filter(key => key.startsWith('imageCopy'))).toEqual([]);
  });

  it('sends no size without a picture, so that the plugin keeps the one of its image', async () => {
    const result = renderPluginSave({ plugin: AUTOFILTER });

    act(() => result.current.save(toFormValues({ plugin: AUTOFILTER })));
    await flushPromises();

    const [[{ formData }]] = PedalboardService.updatePlugin.mock.calls;

    expect(formData.has('imageWidth')).toBe(false);
    expect(formData.has('imageHeight')).toBe(false);
  });

  it('sends the picture alone when the browser could neither read nor copy it', async () => {
    const picture = new File(['png'], 'gate.png', { type: 'image/png' });
    const result = renderPluginSave({ isNew: true });

    act(() => result.current.save({ ...OVERDRIVE_VALUES, picture }));
    await flushPromises();

    const [[formData]] = PedalboardService.createPlugin.mock.calls;

    expect(formData.get('image')).toBe(picture);
    expect([...formData.keys()].filter(key => key.startsWith('imageCopy'))).toEqual([]);
  });

  it('tells the id of an existing plugin that the name of a new one gives', async () => {
    PedalboardService.createPlugin.mockRejectedValue(Object.assign(
      new Error('a plugin with this name already exists'),
      { status: 409 }
    ));
    const onSaved = vi.fn();
    const result = renderPluginSave({ isNew: true, onSaved });

    act(() => result.current.save(OVERDRIVE_VALUES));
    await flushPromises();

    expect(result.current).toMatchObject({
      isSaving: false, conflictId: 'mda-overdrive', errorMessage: ''
    });
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('shows the message of a failed save, and clears it on the next one', async () => {
    PedalboardService.updatePlugin.mockRejectedValueOnce(Object.assign(
      new Error('plugin not found'),
      { status: 404 }
    ));
    const result = renderPluginSave({ plugin: AUTOFILTER });

    act(() => result.current.save(toFormValues({ plugin: AUTOFILTER })));
    await flushPromises();

    expect(result.current).toMatchObject({
      isSaving: false, errorMessage: 'plugin not found', conflictId: ''
    });

    act(() => result.current.save(toFormValues({ plugin: AUTOFILTER })));

    expect(result.current.errorMessage).toBe('');

    // Lets the second save answer within the test
    await flushPromises();
  });

  it.each([
    ['the taken id', { status: 409, failure: { conflictId: 'mda-overdrive', errorMessage: '' } }],
    ['the message', { status: 500, failure: { conflictId: '', errorMessage: 'refused' } }]
  ])('forgets %s of a failed save on demand', async (label, { status, failure }) => {
    PedalboardService.createPlugin.mockRejectedValue(Object.assign(new Error('refused'), { status }));
    const result = renderPluginSave({ isNew: true });
    act(() => result.current.save(OVERDRIVE_VALUES));
    await flushPromises();

    expect(result.current).toMatchObject(failure);

    act(() => result.current.clearFailure());

    expect(result.current).toMatchObject({ isSaving: false, conflictId: '', errorMessage: '' });
  });

  it('reads a 409 of an edit as an error, not as a taken id', async () => {
    PedalboardService.updatePlugin.mockRejectedValue(
      Object.assign(new Error('taken'), { status: 409 })
    );
    const result = renderPluginSave({ plugin: AUTOFILTER });

    act(() => result.current.save(toFormValues({ plugin: AUTOFILTER })));
    await flushPromises();

    expect(result.current).toMatchObject({ errorMessage: 'taken', conflictId: '' });
  });

  it.each([
    ['no plugin', { msg: 'plugin created' }],
    ['a plugin without an id', { data: { name: 'MDA Overdrive' } }],
    ['nothing', undefined]
  ])('tells an answer that gives %s back', async (label, answer) => {
    PedalboardService.createPlugin.mockResolvedValue(answer);
    const onSaved = vi.fn();
    const result = renderPluginSave({ isNew: true, onSaved });

    act(() => result.current.save(OVERDRIVE_VALUES));
    await flushPromises();

    expect(result.current.errorMessage).toBe('The plugin service gave no plugin back');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('saves without a callback', async () => {
    const result = renderPluginSave({ isNew: true, onSaved: 'saved' });

    act(() => result.current.save(OVERDRIVE_VALUES));
    await flushPromises();

    expect(result.current.isSaving).toBe(false);
  });

  it('edits nothing without params, and shows why', async () => {
    const result = {};
    const Probe = () => {
      result.current = usePluginSave();

      return null;
    };
    PedalboardService.updatePlugin.mockRestore();
    render(<Probe />);

    act(() => result.current.save(OVERDRIVE_VALUES));
    await flushPromises();

    expect(result.current.errorMessage).toBe('The plugin has no id');
  });
});
