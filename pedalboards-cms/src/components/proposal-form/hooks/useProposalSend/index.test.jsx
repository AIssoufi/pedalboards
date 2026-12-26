// Dependencies
import { act } from 'react';

// Services
import { SubmissionService } from '../../../../services';

// Utils
import { flushPromises, render } from '../../../../test-utils';
import { toFormValues } from '../../../plugin-form/utils';

// Hooks
import useProposalSend from '.';

const VALUES = { ...toFormValues({ plugin: { name: 'LM Octaver', brand: 'LM Audio' } }) };
const PROPOSAL = { id: 'proposal-2', kind: 'new', status: 'pending' };

// Renders the hook in a component and keeps its last result in `result.current`
const renderSend = (params) => {
  const result = {};
  const Probe = () => {
    result.current = useProposalSend(params);

    return null;
  };
  render(<Probe />);

  return result;
};

// The form data of the last call of a mocked request
const readSentForm = mock => mock.mock.calls.at(-1)[0];

describe('useProposalSend', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('proposes a new plugin, without the id of a plugin', async () => {
    const propose = vi.spyOn(SubmissionService, 'propose').mockResolvedValue({ data: PROPOSAL });
    const onSent = vi.fn();
    const result = renderSend({ onSent });

    act(() => result.current.send(VALUES));

    expect(result.current.isSending).toBe(true);

    await flushPromises();

    const formData = readSentForm(propose);
    expect(formData.get('name')).toBe('LM Octaver');
    expect(formData.has('pluginId')).toBe(false);
    expect(formData.get('officialUrl')).toBe('');
    expect(formData.get('systems')).toBe('{}');
    expect(result.current).toMatchObject({ isSending: false, errorMessage: '' });
    expect(onSent).toHaveBeenCalledWith(PROPOSAL);
  });

  it('proposes changes to a live plugin with its id', async () => {
    const propose = vi.spyOn(SubmissionService, 'propose').mockResolvedValue({ data: PROPOSAL });
    const result = renderSend({ fixedPluginId: 'lm-octaver', author: { name: 'Léa', site: 'x' } });

    act(() => result.current.send(VALUES));
    await flushPromises();

    const formData = readSentForm(propose);
    expect(formData.get('pluginId')).toBe('lm-octaver');
    expect(JSON.parse(formData.get('author'))).toMatchObject({ site: 'x' });
  });

  it('sends a proposal again through its own address, without the id of a plugin', async () => {
    vi.spyOn(SubmissionService, 'propose');
    const resend = vi.spyOn(SubmissionService, 'resend').mockResolvedValue({ data: PROPOSAL });
    const result = renderSend({ submission: { id: 'proposal-1' }, fixedPluginId: 'lm-tape-echo' });

    act(() => result.current.send(VALUES));
    await flushPromises();

    const [{ id, formData }] = resend.mock.calls[0];
    expect(id).toBe('proposal-1');
    expect(formData.has('pluginId')).toBe(false);
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('sends once while the first send runs', async () => {
    const propose = vi.spyOn(SubmissionService, 'propose').mockResolvedValue({ data: PROPOSAL });
    const result = renderSend({});

    act(() => result.current.send(VALUES));
    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(propose).toHaveBeenCalledTimes(1);
  });

  it('tells why the API refused the proposal', async () => {
    vi.spyOn(SubmissionService, 'propose').mockRejectedValue(Object.assign(new Error('a plugin with this name already exists'), { status: 409 }));
    const onSent = vi.fn();
    const result = renderSend({ onSent });

    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(result.current).toMatchObject({ isSending: false, errorMessage: 'a plugin with this name already exists' });
    expect(onSent).not.toHaveBeenCalled();
  });

  it('forgets why the last send failed on demand', async () => {
    vi.spyOn(SubmissionService, 'propose').mockRejectedValue(Object.assign(new Error('invalid parameters'), { status: 400 }));
    const result = renderSend({});
    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(result.current.errorMessage).not.toBe('');

    act(() => result.current.clearFailure());

    expect(result.current).toMatchObject({ isSending: false, errorMessage: '' });
  });

  it('tells to check the fields when the API refuses one of them', async () => {
    vi.spyOn(SubmissionService, 'propose').mockRejectedValue(Object.assign(new Error('invalid parameters'), { status: 400 }));
    const result = renderSend({});

    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(result.current).toMatchObject({
      isSending: false,
      errorMessage: 'Could not send your proposal: one of its fields was refused. Check the fields, then send it again.'
    });
  });

  it.each([{}, { data: {} }, undefined])('fails on an answer without a proposal: %j', async (answer) => {
    vi.spyOn(SubmissionService, 'propose').mockResolvedValue(answer);
    const result = renderSend({});

    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(result.current.errorMessage).toBe('The service gave no proposal back');
  });

  it('runs without parameters or a callback', async () => {
    vi.spyOn(SubmissionService, 'propose').mockResolvedValue({ data: PROPOSAL });
    const result = {};
    const Probe = () => {
      result.current = useProposalSend();
      return null;
    };
    render(<Probe />);

    act(() => result.current.send(VALUES));
    await flushPromises();

    expect(result.current.errorMessage).toBe('');
  });
});
