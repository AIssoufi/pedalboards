// Dependencies
import { act } from 'react';

// Utils
import { render } from '../../../../test-utils';

// Hooks
import usePluginForm from './index';

const GATE = {
  _id: 'abgate', name: 'abGate', brand: 'Antanas', controlPorts: []
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderPluginForm = params => {
  const result = {};
  const Probe = props => {
    result.current = usePluginForm(props);

    return null;
  };
  render(<Probe {...params} />);

  return result;
};

describe('usePluginForm', () => {
  it('fills the form with the plugin, with no problem', () => {
    const result = renderPluginForm({ plugin: GATE });

    expect(result.current).toMatchObject({
      values: { name: 'abGate', brand: 'Antanas' },
      isDirty: false,
      hasTried: false,
      problemCount: 0
    });
  });

  it('counts the problems of a new plugin: its name, its brand and its picture', () => {
    const result = renderPluginForm({ isNew: true });

    expect(result.current.problemCount).toBe(3);
    expect(result.current.errors.brand).toBe('The brand is required.');
  });

  it('changes the values and checks them again', () => {
    const result = renderPluginForm({ plugin: GATE });

    act(() => result.current.setField({ field: 'brand', value: '' }));
    act(() => result.current.addCategories('Gate'));
    act(() => result.current.addPort());

    expect(result.current.values.categories).toEqual(['Gate']);
    // The brand, and the name of the new control
    expect(result.current.problemCount).toBe(2);
    expect(result.current.isDirty).toBe(true);

    act(() => result.current.setPort({ key: 0, field: 'name', value: 'Threshold' }));
    act(() => result.current.removeCategory('Gate'));

    expect(result.current.values.controlPorts[0].name).toBe('Threshold');
    expect(result.current.values.categories).toEqual([]);

    act(() => result.current.removePort(0));

    expect(result.current.values.controlPorts).toEqual([]);
  });

  it('shows the problems once tried, and fills the form again after a save', () => {
    const result = renderPluginForm({ plugin: GATE });

    act(() => result.current.markTried());
    act(() => result.current.setField({ field: 'brand', value: 'AB' }));

    expect(result.current).toMatchObject({ hasTried: true, isDirty: true });

    act(() => result.current.reset({ ...GATE, brand: 'AB' }));

    expect(result.current).toMatchObject({
      hasTried: false, isDirty: false, values: { brand: 'AB' }
    });
  });

  it('checks the official page of a form that shows the facts only', () => {
    const plugin = { ...GATE, officialUrl: 'abgate.example' };

    expect(renderPluginForm({ plugin, hasFacts: true }).current.problemCount).toBe(1);
    expect(renderPluginForm({ plugin }).current.problemCount).toBe(0);
  });

  it('checks the systems and their formats', () => {
    const result = renderPluginForm({ plugin: GATE, hasFacts: true });

    act(() => result.current.toggleSystem('macos'));
    act(() => result.current.toggleFormat({ system: 'macos', format: 'au' }));

    expect(result.current.values.systems.macos).toEqual({ isChecked: true, formats: ['au'] });
    expect(result.current.isDirty).toBe(true);
  });

  it('starts an empty form without params', () => {
    const result = {};
    const Probe = () => {
      result.current = usePluginForm();

      return null;
    };
    render(<Probe />);

    expect(result.current.values.name).toBe('');
  });
});
