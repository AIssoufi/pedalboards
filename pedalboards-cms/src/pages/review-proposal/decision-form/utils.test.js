// Utils
import { readDecision, toDecisionTexts } from './utils';

describe('readDecision', () => {
  it.each(['approve', 'ask_changes', 'reject'])('keeps %s', (decision) => {
    expect(readDecision(decision)).toBe(decision);
  });

  it.each([undefined, null, '', 'publish', 3])('reads %j as approve', (value) => {
    expect(readDecision(value)).toBe('approve');
  });
});

describe('toDecisionTexts', () => {
  it('needs no note to approve', () => {
    expect(toDecisionTexts({ decision: 'approve', firstName: 'Léa' })).toEqual({
      submit: 'Approve and publish', needsNote: false, noteLabel: '', placeholder: '', noteError: ''
    });
  });

  it('asks what the author should change', () => {
    expect(toDecisionTexts({ decision: 'ask_changes', firstName: 'Léa' })).toEqual({
      submit: 'Send the request',
      needsNote: true,
      noteLabel: 'What should Léa change?',
      placeholder: 'Sent to Léa by email and shown on their proposal',
      noteError: 'Tell Léa what to change: they see this note.'
    });
  });

  it('asks why the proposal is rejected', () => {
    expect(toDecisionTexts({ decision: 'reject', firstName: 'Tom' })).toEqual({
      submit: 'Reject the proposal',
      needsNote: true,
      noteLabel: 'Why is it rejected?',
      placeholder: 'Sent to Tom by email and shown on their proposal',
      noteError: 'Tell Tom why: they see this note.'
    });
  });

  it('reads an unknown decision as an approval', () => {
    expect(toDecisionTexts({ decision: 'toString', firstName: 'Léa' }).submit).toBe('Approve and publish');
  });
});
