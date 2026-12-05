// Constants
import { JSON_MEDIA_TYPE, RELEASE_DELAY } from './constants';

// Utils
import { downloadTextFile } from './utils';

const OBJECT_URL = 'blob:https://pedalboards.issoufi.fr/1';

// jsdom has no object URLs: the test gives them, and puts the originals back
const originalCreateObjectURL = URL.createObjectURL;
const originalRevokeObjectURL = URL.revokeObjectURL;

beforeEach(() => {
  vi.useFakeTimers();
  URL.createObjectURL = vi.fn(() => OBJECT_URL);
  URL.revokeObjectURL = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  URL.createObjectURL = originalCreateObjectURL;
  URL.revokeObjectURL = originalRevokeObjectURL;
});

describe('downloadTextFile', () => {
  it('clicks a link to a file of the text, named as asked, then takes the link away', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function recordLink() {
      expect(this.getAttribute('href')).toBe(OBJECT_URL);
      expect(this.getAttribute('download')).toBe('funky-wah-rig.json');
      expect(this.isConnected).toBe(true);
    });

    expect(downloadTextFile({ text: '{"name":"Funky wah rig"}', fileName: 'funky-wah-rig.json' })).toBe(true);

    expect(click).toHaveBeenCalledTimes(1);
    expect(document.querySelector('a[download]')).toBeNull();
    const [blob] = URL.createObjectURL.mock.calls[0];
    expect(blob.type).toBe(JSON_MEDIA_TYPE);
    expect(await blob.text()).toBe('{"name":"Funky wah rig"}');
  });

  it('releases the file once the browser had the time to read it', () => {
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadTextFile({ text: 'notes', fileName: 'notes.txt', mediaType: 'text/plain' });

    expect(URL.createObjectURL.mock.calls[0][0].type).toBe('text/plain');
    vi.advanceTimersByTime(RELEASE_DELAY - 1);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(OBJECT_URL);
  });

  it('tells that the download could not start, without throwing', () => {
    URL.createObjectURL = vi.fn(() => {
      throw new Error('Blocked');
    });

    expect(downloadTextFile({ text: '{}', fileName: 'board.json' })).toBe(false);
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
