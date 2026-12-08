// Utils
import {
  planImageCopies, prepareImageUpload, toImageCopyField, toImageSize, toImageSizeFields
} from '.';

// Constants
import { MAX_IMAGE_COPY_BYTES } from './constants';

const PICTURE = new File(['png'], 'pedal.png', { type: 'image/png' });

// What goes with a picture that the browser cannot decode
const NO_UPLOAD = { size: null, copies: [] };

// Sizes that are no size of whole pixels
const INVALID_SIZES = [
  ['no size', undefined],
  ['an empty size', {}],
  ['a width of 0', { width: 0, height: 100 }],
  ['a negative height', { width: 100, height: -1 }],
  ['a width with decimals', { width: 100.5, height: 100 }],
  ['a width as text', { width: '400', height: 100 }],
  ['NaN', { width: NaN, height: 100 }],
  ['an infinite height', { width: 100, height: Infinity }],
  ['null', { width: null, height: null }]
];

// A decoded picture of the given size, which tells when it is closed
const toBitmap = ({ width, height }) => ({ width, height, close: vi.fn() });

// A context of canvas that records the drawings
const toContext = () => ({ drawImage: vi.fn() });

describe('planImageCopies', () => {
  it.each([
    ['a picture wider than every slot', { width: 1000, height: 500 }, [
      { slot: 200, width: 200, height: 100 }, { slot: 400, width: 400, height: 200 }
    ]],
    ['a picture between the slots', { width: 261, height: 430 }, [
      { slot: 200, width: 200, height: 330 }, { slot: 400, width: 261, height: 430 }
    ]],
    ['a picture as wide as the last slot', { width: 400, height: 300 }, [
      { slot: 200, width: 200, height: 150 }, { slot: 400, width: 400, height: 300 }
    ]],
    ['a picture one pixel wider than the first slot', { width: 201, height: 201 }, [
      { slot: 200, width: 200, height: 200 }, { slot: 400, width: 201, height: 201 }
    ]],
    ['a picture as wide as the first slot', { width: 200, height: 50 }, [
      { slot: 200, width: 200, height: 50 }
    ]],
    ['a picture narrower than every slot', { width: 150, height: 247 }, [
      { slot: 200, width: 150, height: 247 }
    ]],
    ['a picture of one pixel', { width: 1, height: 1 }, [{ slot: 200, width: 1, height: 1 }]],
    ['a very flat picture', { width: 4000, height: 2 }, [
      { slot: 200, width: 200, height: 1 }, { slot: 400, width: 400, height: 1 }
    ]]
  ])('plans the copies of %s, never enlarged', (_case, size, plans) => {
    expect(planImageCopies(size)).toEqual(plans);
  });

  it.each(INVALID_SIZES)('plans no copy for %s', (_case, size) => {
    expect(planImageCopies(size)).toEqual([]);
  });
});

describe('toImageSize', () => {
  it.each([
    ['a picture', { width: 261, height: 430 }],
    ['a picture of one pixel', { width: 1, height: 1 }]
  ])('gives the size of %s', (_case, size) => {
    expect(toImageSize(size)).toEqual(size);
  });

  it('keeps the two sides alone', () => {
    expect(toImageSize({ width: 261, height: 430, close: () => {} })).toEqual({ width: 261, height: 430 });
  });

  it.each(INVALID_SIZES)('gives no size for %s', (_case, size) => {
    expect(toImageSize(size)).toBeNull();
  });
});

describe('toImageSizeFields', () => {
  it('names the two sides as the API reads them', () => {
    expect(toImageSizeFields({ width: 261, height: 430 })).toEqual({ imageWidth: 261, imageHeight: 430 });
  });

  it.each([...INVALID_SIZES, ['null', null], ['a number', 430], ['a text', '261x430']])(
    'gives no field for %s',
    (_case, size) => {
      expect(toImageSizeFields(size)).toEqual({});
    }
  );
});

describe('toImageCopyField', () => {
  it('names the field of a copy after its slot', () => {
    expect(toImageCopyField(200)).toBe('imageCopy200');
    expect(toImageCopyField(400)).toBe('imageCopy400');
  });
});

describe('prepareImageUpload', () => {
  let context;
  let writtenType;

  beforeEach(() => {
    context = toContext();
    writtenType = 'image/webp';
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(toBitmap({ width: 261, height: 430 })));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => context);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(function writeBlob(callback) {
      callback(new Blob([new Uint8Array(this.width)], { type: writtenType }));
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('gives the size of the decoded picture', async () => {
    const { size } = await prepareImageUpload(PICTURE);

    expect(size).toEqual({ width: 261, height: 430 });
  });

  it('makes a WebP copy of each slot, at its size, and closes the decoded picture', async () => {
    const { copies } = await prepareImageUpload(PICTURE);

    expect(copies.map(({ field, file }) => [field, file.name, file.type, file.size])).toEqual([
      ['imageCopy200', '200.webp', 'image/webp', 200],
      ['imageCopy400', '400.webp', 'image/webp', 261]
    ]);
    const bitmap = await createImageBitmap.mock.results[0].value;
    expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 200, 330);
    expect(context.drawImage).toHaveBeenCalledWith(bitmap, 0, 0, 261, 430);
    expect(context.imageSmoothingQuality).toBe('high');
    expect(HTMLCanvasElement.prototype.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/webp', 0.85);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('makes one copy of a picture narrower than the first slot', async () => {
    createImageBitmap.mockResolvedValue(toBitmap({ width: 150, height: 247 }));

    const { copies } = await prepareImageUpload(PICTURE);

    expect(copies.map(({ field }) => field)).toEqual(['imageCopy200']);
  });

  it('makes no copy, but gives the size, in a browser that writes another type in place of WebP', async () => {
    writtenType = 'image/png';

    expect(await prepareImageUpload(PICTURE)).toEqual({ size: { width: 261, height: 430 }, copies: [] });
  });

  it('makes no copy, but gives the size, when the browser gives no canvas to draw on', async () => {
    context = null;

    expect(await prepareImageUpload(PICTURE)).toEqual({ size: { width: 261, height: 430 }, copies: [] });
  });

  it('leaves out a copy that the browser fails to write', async () => {
    HTMLCanvasElement.prototype.toBlob.mockImplementation(function writeBlob(callback) {
      callback(this.width === 200 ? null : new Blob(['webp'], { type: 'image/webp' }));
    });

    const { copies } = await prepareImageUpload(PICTURE);

    expect(copies.map(({ field }) => field)).toEqual(['imageCopy400']);
  });

  it('leaves out a copy whose drawing throws, and still closes the decoded picture', async () => {
    context.drawImage.mockImplementationOnce(() => { throw new Error('drawing failed'); });

    const { copies } = await prepareImageUpload(PICTURE);

    expect(copies.map(({ field }) => field)).toEqual(['imageCopy400']);
    expect((await createImageBitmap.mock.results[0].value).close).toHaveBeenCalledOnce();
  });

  it.each([
    ['empty', 0, []],
    ['as large as the API takes', MAX_IMAGE_COPY_BYTES, ['imageCopy200', 'imageCopy400']],
    ['larger than the API takes', MAX_IMAGE_COPY_BYTES + 1, []]
  ])('keeps a copy %s only when the API takes it', async (_case, size, fields) => {
    HTMLCanvasElement.prototype.toBlob.mockImplementation((callback) => {
      callback(new Blob([new Uint8Array(size)], { type: 'image/webp' }));
    });

    const { copies } = await prepareImageUpload(PICTURE);

    expect(copies.map(({ field }) => field)).toEqual(fields);
  });

  it('makes no copy nor size of a picture that the browser cannot decode', async () => {
    createImageBitmap.mockRejectedValue(new DOMException('Unsupported image', 'InvalidStateError'));

    expect(await prepareImageUpload(PICTURE)).toEqual(NO_UPLOAD);
  });

  it('makes no copy nor size in a browser without createImageBitmap', async () => {
    vi.stubGlobal('createImageBitmap', undefined);

    expect(await prepareImageUpload(PICTURE)).toEqual(NO_UPLOAD);
  });

  it('makes no copy nor size of a decoded picture without a size, and closes it', async () => {
    createImageBitmap.mockResolvedValue(toBitmap({ width: 0, height: 0 }));

    expect(await prepareImageUpload(PICTURE)).toEqual(NO_UPLOAD);
    expect(HTMLCanvasElement.prototype.toBlob).not.toHaveBeenCalled();
    expect((await createImageBitmap.mock.results[0].value).close).toHaveBeenCalledOnce();
  });

  it.each([undefined, null, '', 'pedal.png', {}, { type: 'image/png' }])(
    'makes no copy nor size of %j, which is no picture',
    async (picture) => {
      expect(await prepareImageUpload(picture)).toEqual(NO_UPLOAD);
      expect(createImageBitmap).not.toHaveBeenCalled();
    }
  );
});
