// Dependencies
import { act } from 'react';

// Utils
import { render } from '../../../../test-utils';

// Hooks
import useProposalForm from '.';

const TAPE_ECHO = {
  _id: 'lm-tape-echo', name: 'LM Tape Echo', brand: 'LM Audio', controlPorts: []
};

// Renders the hook in a component and keeps its last result in `result.current`
const renderProposalForm = params => {
  const result = {};
  const Probe = () => {
    result.current = useProposalForm(params);

    return null;
  };
  render(<Probe />);

  return result;
};

describe('useProposalForm', () => {
  it('checks the lengths that the API sets to the members', () => {
    const result = renderProposalForm({ plugin: TAPE_ECHO, livePlugin: TAPE_ECHO });

    act(() => result.current.setField({ field: 'version', value: '1'.repeat(31) }));

    expect(result.current.errors.version).toBe('Use 30 characters at most.');
    expect(result.current.problemCount).toBe(1);
    expect(result.current.values.version).toHaveLength(31);

    act(() => result.current.setField({ field: 'version', value: '1'.repeat(30) }));

    expect(result.current.problemCount).toBe(0);
  });

  it('follows whether the form changes the plugin of the site', () => {
    const result = renderProposalForm({ plugin: TAPE_ECHO, livePlugin: TAPE_ECHO });

    expect(result.current.hasChanges).toBe(false);

    act(() => result.current.setField({ field: 'brand', value: 'LM' }));

    expect(result.current.hasChanges).toBe(true);

    act(() => result.current.setField({ field: 'brand', value: 'LM Audio' }));

    expect(result.current.hasChanges).toBe(false);
  });

  it('counts the changes that the proposal already holds', () => {
    const plugin = { ...TAPE_ECHO, brand: 'LM' };

    expect(renderProposalForm({ plugin, livePlugin: TAPE_ECHO }).current)
      .toMatchObject({ hasChanges: true, isDirty: false });
    expect(renderProposalForm({
      plugin: TAPE_ECHO, livePlugin: TAPE_ECHO, hasHeldPicture: true
    }).current.hasChanges).toBe(true);
  });

  it('starts an empty form without params, which the API alone may refuse', () => {
    const result = {};
    const Probe = () => {
      result.current = useProposalForm();

      return null;
    };
    render(<Probe />);

    expect(result.current).toMatchObject({ hasChanges: true, problemCount: 2, values: { name: '' } });
  });
});
