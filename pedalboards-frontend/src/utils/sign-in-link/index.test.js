import {
  buildSignInHref, buildSignInHrefFrom, isAdminAddress, readNextPath
} from '.';

// The admin of the tests, as .env.test names it
const ADMIN_PAGE = 'http://localhost:3002/plugins/abgate/edit';

describe('readNextPath', () => {
  it.each([
    ['?next=%2Fboard', '/board'],
    ['?next=%2Fboard%3Fchain%3Dabgate%2Crkr', '/board?chain=abgate,rkr'],
    ['next=%2Fcompare', '/compare'],
    ['?next=/plugin/abgate', '/plugin/abgate']
  ])('reads the page of %j', (search, path) => {
    expect(readNextPath(search)).toBe(path);
  });

  it.each([
    ['no query', undefined],
    ['an empty query', ''],
    ['no next parameter', '?error=INVALID_TOKEN'],
    ['an empty next', '?next='],
    ['another site', '?next=https%3A%2F%2Fother.site'],
    ['a protocol-relative address', '?next=%2F%2Fother.site'],
    ['a backslash address', '?next=%2F%5Cother.site'],
    ['a relative path', '?next=board'],
    ['the sign-in page', '?next=%2Fsignin'],
    ['the sign-in page with a query', '?next=%2Fsignin%3Fnext%3D%2Fboard'],
    ['a path too long', `?next=/${'a'.repeat(2001)}`]
  ])('goes back to the catalogue for %s', (description, search) => {
    expect(readNextPath(search)).toBe('/plugins');
  });

  it('keeps a page whose name starts like the sign-in page', () => {
    expect(readNextPath('?next=%2Fsignintro')).toBe('/signintro');
  });

  it('keeps a page of the admin, which shares the session', () => {
    expect(readNextPath(`?next=${encodeURIComponent(ADMIN_PAGE)}`)).toBe(ADMIN_PAGE);
  });
});

describe('isAdminAddress', () => {
  it.each([ADMIN_PAGE, 'http://localhost:3002', 'http://localhost:3002/plugins?page=2'])('accepts %j', (value) => {
    expect(isAdminAddress(value)).toBe(true);
  });

  it.each([
    'https://localhost:3002/plugins',
    'http://localhost:3001/plugins',
    'http://localhost:30022/plugins',
    'http://localhost.other.site:3002/plugins',
    'javascript:alert(1)',
    '/plugins',
    `http://localhost:3002/${'a'.repeat(2000)}`,
    '',
    undefined,
    null,
    42
  ])('refuses %j', (value) => {
    expect(isAdminAddress(value)).toBe(false);
  });
});

describe('buildSignInHref', () => {
  it('names the page to go back to', () => {
    expect(buildSignInHref('/board?chain=abgate')).toBe('/signin?next=%2Fboard%3Fchain%3Dabgate');
  });

  it.each([undefined, '', 'https://other.site', '/signin', 42])('goes back to the catalogue for %j', (path) => {
    expect(buildSignInHref(path)).toBe('/signin?next=%2Fplugins');
  });
});

describe('buildSignInHrefFrom', () => {
  it('goes back to the page shown, with its query', () => {
    expect(buildSignInHrefFrom({ pathname: '/compare', search: '?ids=abgate' }))
      .toBe('/signin?next=%2Fcompare%3Fids%3Dabgate');
  });

  it('keeps the page that the sign-in page already goes back to', () => {
    expect(buildSignInHrefFrom({ pathname: '/signin', search: '?next=%2Fboard&error=x' }))
      .toBe('/signin?next=%2Fboard');
  });

  it.each([undefined, {}, { pathname: '' }])('goes back to the catalogue without a page (%j)', (location) => {
    expect(buildSignInHrefFrom(location)).toBe('/signin?next=%2Fplugins');
  });
});
