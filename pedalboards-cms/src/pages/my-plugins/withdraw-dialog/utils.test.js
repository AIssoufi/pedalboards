// Utils
import { isWithdrawal, toWithdrawnMessage, toWithdrawTexts } from './utils';

const OPEN = { id: 'proposal-1', name: 'LM Tape Echo', isRejected: false };
const REJECTED = { id: 'proposal-3', name: 'LM Ring', isRejected: true };

describe('isWithdrawal', () => {
  it('accepts a proposal with an id', () => {
    expect(isWithdrawal(OPEN)).toBe(true);
  });

  it.each([null, undefined, 'proposal-1', { id: '' }, { id: '  ' }, { id: 7 }, {}])('refuses %j', value => {
    expect(isWithdrawal(value)).toBe(false);
  });
});

describe('toWithdrawTexts', () => {
  it('asks to withdraw an open proposal', () => {
    expect(toWithdrawTexts(OPEN)).toEqual({
      title: 'Withdraw the proposal of LM Tape Echo?',
      description: 'The proposal leaves the review and is deleted, with its picture. A live plugin stays as it is.',
      confirm: 'Withdraw',
      keep: 'Keep it'
    });
  });

  it('asks to delete a rejected proposal', () => {
    expect(toWithdrawTexts(REJECTED)).toMatchObject({
      title: 'Delete the proposal of LM Ring?', confirm: 'Delete the proposal'
    });
  });

  it.each([{ id: 'p', name: 7 }, null])('asks without a name for %j', withdrawal => {
    expect(toWithdrawTexts(withdrawal).title).toBe('Withdraw the proposal of ?');
  });
});

describe('toWithdrawnMessage', () => {
  it('tells that an open proposal is withdrawn', () => {
    expect(toWithdrawnMessage(OPEN)).toBe('Proposal of LM Tape Echo withdrawn');
  });

  it('tells that a rejected proposal is deleted', () => {
    expect(toWithdrawnMessage(REJECTED)).toBe('Proposal of LM Ring deleted');
  });

  it('tells it without a name', () => {
    expect(toWithdrawnMessage(undefined)).toBe('Proposal of  withdrawn');
  });
});
