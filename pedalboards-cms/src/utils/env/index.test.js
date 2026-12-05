// Utils
import { get } from '.';

// Constants
const VARIABLE = 'VITE_ENV_HELPER_TEST';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('get', () => {
  it('reads the VITE_ variable of a name in any case', () => {
    vi.stubEnv(VARIABLE, 'http://localhost:8080');

    expect(get('env_helper_test')).toBe('http://localhost:8080');
    expect(get('ENV_HELPER_TEST')).toBe('http://localhost:8080');
  });

  it('reads the variables of the environment files', () => {
    expect(get('core_service')).toBe('http://localhost:8080');
  });

  it('removes the line breaks of the value', () => {
    vi.stubEnv(VARIABLE, 'http://localhost:\r\n3002\n');

    expect(get('env_helper_test')).toBe('http://localhost:3002');
  });

  it('returns an empty value as it is', () => {
    vi.stubEnv(VARIABLE, '');

    expect(get('env_helper_test')).toBe('');
  });

  it('returns undefined for a variable that is not set', () => {
    expect(get('env_helper_test')).toBeUndefined();
  });

  it('returns undefined for an empty name', () => {
    expect(get('')).toBeUndefined();
  });

  it.each([undefined, null, 42, {}])('throws for the name %p', envVarName => {
    expect(() => get(envVarName)).toThrow(TypeError);
  });
});
