// Utils
import { render } from '../../../../../test-utils';

// Hooks
import usePictureUrl from './index';

// Renders the hook with a picture, and keeps its last result in `result.current`
const renderPictureUrl = picture => {
  const result = {};
  const Probe = props => {
    result.current = usePictureUrl(props.picture);

    return null;
  };
  const view = render(<Probe picture={picture} />);

  return {
    result,
    setPicture: nextPicture => view.rerender(<Probe picture={nextPicture} />),
    unmount: view.unmount
  };
};

// The functions of the environment, put back after each test
const { createObjectURL, revokeObjectURL } = URL;

describe('usePictureUrl', () => {
  let count = 0;

  beforeEach(() => {
    count = 0;
    URL.createObjectURL = vi.fn(() => {
      count += 1;
      return `blob:picture-${count}`;
    });
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('gives an address that shows the chosen picture', () => {
    const picture = new File(['png'], 'pedal.png', { type: 'image/png' });
    const { result } = renderPictureUrl(picture);

    expect(result.current).toBe('blob:picture-1');
    expect(URL.createObjectURL).toHaveBeenCalledExactlyOnceWith(picture);
  });

  it('frees the address once the picture changes, then once the component leaves', () => {
    const { result, setPicture, unmount } = renderPictureUrl(new File(['a'], 'a.png'));

    setPicture(new File(['b'], 'b.png'));

    expect(result.current).toBe('blob:picture-2');
    expect(URL.revokeObjectURL).toHaveBeenCalledExactlyOnceWith('blob:picture-1');

    unmount();

    expect(URL.revokeObjectURL).toHaveBeenLastCalledWith('blob:picture-2');
  });

  it('keeps the address while the same picture renders again', () => {
    const picture = new File(['a'], 'a.png');
    const { setPicture } = renderPictureUrl(picture);

    setPicture(picture);

    expect(URL.createObjectURL).toHaveBeenCalledOnce();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it.each([null, undefined, 'pedal.png', {}])('gives an empty text for %p', picture => {
    const { result, unmount } = renderPictureUrl(picture);
    unmount();

    expect(result.current).toBe('');
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });

  it('gives an empty text in a browser that makes no addresses of files', () => {
    URL.createObjectURL = undefined;
    const { result } = renderPictureUrl(new File(['a'], 'a.png'));

    expect(result.current).toBe('');
  });
});

describe('usePictureUrl in a browser that refuses the file', () => {
  const { createObjectURL } = URL;

  afterEach(() => {
    URL.createObjectURL = createObjectURL;
  });

  it('gives an empty text', () => {
    URL.createObjectURL = () => {
      throw new TypeError('Not a blob of this window');
    };
    const { result } = renderPictureUrl(new File(['a'], 'a.png'));

    expect(result.current).toBe('');
  });
});
