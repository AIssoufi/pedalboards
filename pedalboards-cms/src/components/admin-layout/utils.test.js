// Utils
import { canOpenAdmin, toFailedSession, toSignedInSession } from './utils';

const LEA = {
  id: 'member-1', email: 'lea@example.com', name: 'Léa Martin', role: 'owner'
};

describe('toSignedInSession', () => {
  it('keeps the member that the API gives, its texts trimmed', () => {
    expect(toSignedInSession({ data: { ...LEA, name: ' Léa Martin ', image: null } })).toEqual({
      status: 'signed-in', member: LEA, detail: ''
    });
  });

  it('keeps a member without a display name nor an email', () => {
    expect(toSignedInSession({ data: { id: 'member-1', role: 'member', name: 42 } }).member)
      .toEqual({ id: 'member-1', email: '', name: '', role: 'member' });
  });

  it.each([
    ['no answer', undefined],
    ['an answer without data', { msg: 'signed-in member' }],
    ['a member without an id', { data: { ...LEA, id: '' } }],
    ['a member without a role', { data: { ...LEA, role: '  ' } }],
    ['data that is not an object', { data: 'owner' }]
  ])('counts %s as an answer it cannot read', (title, answer) => {
    expect(toSignedInSession(answer)).toEqual({ status: 'unreachable', member: null, detail: '' });
  });
});

describe('toFailedSession', () => {
  it('tells that no one is signed in', () => {
    expect(toFailedSession({ status: 401 })).toEqual({ status: 'signed-out', member: null, detail: '' });
  });

  it('tells that the account is suspended', () => {
    expect(toFailedSession({ status: 403 })).toEqual({ status: 'suspended', member: null, detail: '' });
  });

  it.each([
    ['an API without an answer', { isNetworkError: true, requestLine: { method: 'GET', path: '/api/me' } }, 'GET /api/me failed, no answer'],
    ['a failed API', { status: 500, requestLine: { method: 'GET', path: '/api/me' } }, 'GET /api/me failed, status 500'],
    ['an error without a request', new Error('broken'), ''],
    ['no error', undefined, '']
  ])('tells that the API cannot answer, for %s', (title, error, detail) => {
    expect(toFailedSession(error)).toEqual({ status: 'unreachable', member: null, detail });
  });
});

describe('canOpenAdmin', () => {
  it.each([
    ['the owner', LEA],
    ['an author', { ...LEA, role: 'author' }],
    ['a member', { ...LEA, role: 'member' }]
  ])('lets %s in', (title, member) => {
    expect(canOpenAdmin(member)).toBe(true);
  });

  it.each([
    ['an unknown role', { ...LEA, role: 'admin' }],
    ['no member', null],
    ['a member without a role', {}]
  ])('keeps %s out', (title, member) => {
    expect(canOpenAdmin(member)).toBe(false);
  });
});
