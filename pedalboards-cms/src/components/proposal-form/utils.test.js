// Utils
import { toProposalSetup, toSendStatus, toSentMessage } from './utils';

const TAPE_ECHO = { _id: 'lm-tape-echo', name: 'lm-tape-echo', label: 'LM Tape Echo' };

describe('toProposalSetup', () => {
  it('sets up the form of a new plugin', () => {
    expect(toProposalSetup()).toEqual({
      isUpdate: false,
      isFirstSend: true,
      isNewForm: true,
      fixedPluginId: '',
      pluginTitle: '',
      title: 'Propose a plugin',
      subtitle: 'The owner reviews your plugin before it appears in the library.',
      submitText: 'Send for review'
    });
  });

  it('sets up the changes to a live plugin, whose id is fixed', () => {
    expect(toProposalSetup({ plugin: TAPE_ECHO })).toEqual({
      isUpdate: true,
      isFirstSend: true,
      isNewForm: false,
      fixedPluginId: 'lm-tape-echo',
      pluginTitle: 'LM Tape Echo',
      title: '',
      subtitle: 'Your changes go live once the owner approves them.',
      submitText: 'Send changes for review'
    });
  });

  it('sends an update again for the plugin that it changes', () => {
    const submission = { id: 'proposal-1', kind: 'update', pluginId: 'lm-tape-echo' };

    expect(toProposalSetup({ plugin: { ...TAPE_ECHO, _id: undefined }, submission })).toMatchObject({
      isUpdate: true, isFirstSend: false, isNewForm: false, fixedPluginId: 'lm-tape-echo', submitText: 'Send changes for review'
    });
  });

  it('sends a new plugin again, its id still following its name', () => {
    const submission = { id: 'proposal-2', kind: 'new', pluginId: 'lm-octaver' };

    expect(toProposalSetup({ plugin: { name: 'LM Octaver' }, submission })).toMatchObject({
      isUpdate: false, isFirstSend: false, isNewForm: false, fixedPluginId: '', pluginTitle: 'LM Octaver', title: '', submitText: 'Send for review'
    });
  });

  it.each([
    ['a proposal of an unknown kind', { plugin: TAPE_ECHO, submission: { id: 'p', kind: 'other' } }, false],
    ['a plugin with a blank id', { plugin: { _id: ' ' } }, false],
    ['a plugin that is a list', { plugin: ['x'] }, false]
  ])('reads %s as a new plugin', (title, params, isUpdate) => {
    expect(toProposalSetup(params).isUpdate).toBe(isUpdate);
  });

  it('leaves the id empty for an update without one', () => {
    expect(toProposalSetup({ submission: { id: 'p', kind: 'update', pluginId: 4 } }).fixedPluginId).toBe('');
  });
});

describe('toSendStatus', () => {
  it('tells that the form is sent', () => {
    expect(toSendStatus({ isSending: true, isDirty: true })).toBe('Sending…');
  });

  it.each([
    [{ hasTried: true, problemCount: 2 }, '2 problems to fix'],
    [{ isDirty: true }, 'You have unsaved changes.'],
    [{}, 'Fields with * are required.'],
    [undefined, 'Fields with * are required.'],
    [{ isSending: 'yes' }, 'Fields with * are required.']
  ])('tells the state of %j', (params, status) => {
    expect(toSendStatus(params)).toBe(status);
  });
});

describe('toSentMessage', () => {
  it('names the sent plugin', () => {
    expect(toSentMessage(' LM Octaver ')).toBe('LM Octaver sent for review. You get an email when the owner answers.');
  });

  it.each(['', null, 3])('falls back to a generic name for %j', name => {
    expect(toSentMessage(name)).toBe('The plugin sent for review. You get an email when the owner answers.');
  });
});
