// Utils
import { FORM_ACTIONS, pluginFormReducer, toInitialFormState } from './utils';

const GATE = {
  _id: 'abgate',
  name: 'abGate',
  brand: 'Antanas',
  categories: ['Dynamics'],
  controlPorts: [{
    name: 'Threshold', default: -70, min: -90, max: 0
  }]
};

const editState = () => toInitialFormState({ plugin: GATE });

const picture = new File(['png'], 'pedal.png', { type: 'image/png' });

describe('toInitialFormState', () => {
  it('fills the form with the plugin, unchanged and not tried', () => {
    expect(editState()).toMatchObject({
      isDirty: false, hasTried: false, nextPortKey: 1, values: { name: 'abGate' }
    });
  });

  it('starts a new plugin with the two sample controls', () => {
    expect(toInitialFormState({ isNew: true })).toMatchObject({ nextPortKey: 2 });
  });

  it('starts an empty form without parameters', () => {
    expect(toInitialFormState()).toMatchObject({ nextPortKey: 0, values: { name: '' } });
  });
});

describe('pluginFormReducer', () => {
  it('changes a text field, and makes the form dirty', () => {
    const state = pluginFormReducer(editState(), {
      type: FORM_ACTIONS.setField, field: 'brand', value: 'AB'
    });

    expect(state.values.brand).toBe('AB');
    expect(state.isDirty).toBe(true);
  });

  it.each([picture, null])('sets the picture to %p', value => {
    const state = pluginFormReducer(editState(), {
      type: FORM_ACTIONS.setField, field: 'picture', value
    });

    expect(state.values.picture).toBe(value);
  });

  it.each([
    ['an unknown field', { field: 'categories', value: 'Filter' }],
    ['a text field given a number', { field: 'name', value: 42 }],
    ['a picture that is not a file', { field: 'picture', value: 'pedal.png' }]
  ])('ignores %s', (label, change) => {
    const before = editState();

    expect(pluginFormReducer(before, { type: FORM_ACTIONS.setField, ...change })).toBe(before);
  });

  it('adds the typed categories, and ignores a text that adds none', () => {
    const state = pluginFormReducer(editState(), {
      type: FORM_ACTIONS.addCategories, text: 'Gate, dynamics'
    });

    expect(state.values.categories).toEqual(['Dynamics', 'Gate']);
    expect(pluginFormReducer(state, { type: FORM_ACTIONS.addCategories, text: ' ' })).toBe(state);
  });

  it('removes a category, and ignores one that the plugin lacks', () => {
    const state = pluginFormReducer(editState(), {
      type: FORM_ACTIONS.removeCategory, category: 'Dynamics'
    });

    expect(state.values.categories).toEqual([]);
    expect(pluginFormReducer(state, { type: FORM_ACTIONS.removeCategory, category: 'Gate' }))
      .toBe(state);
  });

  it('adds an empty control with a key of its own', () => {
    const state = pluginFormReducer(editState(), { type: FORM_ACTIONS.addPort });

    expect(state.values.controlPorts[1]).toEqual({
      key: 1, name: '', default: '0', min: '0', max: '1', extra: {}
    });
    expect(state.nextPortKey).toBe(2);
    expect(state.isDirty).toBe(true);
  });

  it('changes the field of the control of the given key', () => {
    const state = pluginFormReducer(editState(), {
      type: FORM_ACTIONS.setPort, key: 0, field: 'default', value: '-60'
    });

    expect(state.values.controlPorts[0]).toMatchObject({ name: 'Threshold', default: '-60' });
  });

  it.each([
    ['an unknown field', { key: 0, field: 'symbol', value: 'x' }],
    ['a value that is not a text', { key: 0, field: 'min', value: -90 }]
  ])('ignores the change of a control with %s', (label, change) => {
    const before = editState();

    expect(pluginFormReducer(before, { type: FORM_ACTIONS.setPort, ...change })).toBe(before);
  });

  it('removes the control of the given key, and keeps the keys of the others', () => {
    const withTwo = pluginFormReducer(editState(), { type: FORM_ACTIONS.addPort });
    const state = pluginFormReducer(withTwo, { type: FORM_ACTIONS.removePort, key: 0 });

    expect(state.values.controlPorts.map(port => port.key)).toEqual([1]);
    expect(pluginFormReducer(state, { type: FORM_ACTIONS.removePort, key: 7 })).toBe(state);
  });

  it('shows the problems once a save is tried, without making the form dirty', () => {
    const state = pluginFormReducer(editState(), { type: FORM_ACTIONS.markTried });

    expect(state).toMatchObject({ hasTried: true, isDirty: false });
  });

  it('fills the form again with a saved plugin, clean and not tried', () => {
    const changed = pluginFormReducer(
      pluginFormReducer(editState(), { type: FORM_ACTIONS.markTried }),
      { type: FORM_ACTIONS.setField, field: 'brand', value: 'AB' }
    );
    const state = pluginFormReducer(changed, {
      type: FORM_ACTIONS.reset, plugin: { ...GATE, brand: 'AB' }
    });

    expect(state).toMatchObject({ isDirty: false, hasTried: false, values: { brand: 'AB' } });
  });

  it.each([{ type: 'unknown' }, undefined, null])('ignores the action %p', action => {
    const before = editState();

    expect(pluginFormReducer(before, action)).toBe(before);
  });
});
