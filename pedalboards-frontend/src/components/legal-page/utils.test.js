// Utils
import { keepShownSections, toHeadingId } from './utils';

describe('keepShownSections', () => {
  it('keeps the sections with an anchor and a title, in their order', () => {
    const sections = [{ id: 'who', title: 'Who we are' }, { id: 'why', title: 'Why' }];

    expect(keepShownSections(sections)).toEqual(sections);
  });

  it('leaves out a section without an anchor or a title, or with blank ones', () => {
    const shown = { id: 'who', title: 'Who we are' };
    const sections = [
      shown, { title: 'No anchor' }, { id: 'untitled' }, { id: '  ', title: 'Blank' },
      { id: 'blank', title: '' }, { id: 4, title: 'Not text' }
    ];

    expect(keepShownSections(sections)).toEqual([shown]);
  });

  it('leaves out the values that are not sections', () => {
    expect(keepShownSections([null, undefined, 'who', 3])).toEqual([]);
  });

  it.each([undefined, null, 'who', 3, { id: 'who', title: 'Who we are' }])(
    'treats %o as no section',
    value => expect(keepShownSections(value)).toEqual([])
  );
});

describe('toHeadingId', () => {
  it('gives the id of the heading of a section', () => {
    expect(toHeadingId('who')).toBe('who-title');
  });
});
