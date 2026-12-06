// Dependencies
import { render } from '@testing-library/react';

// Components
import BoardAuthor from '.';

/**
 * Reads the line of the author.
 *
 * @returns {string} Its text.
 */
const lineText = () => document.querySelector('.board-author-text').textContent;

describe('BoardAuthor', () => {
  it('names the author in bold, with their initials, then the meta of the board', () => {
    render(<BoardAuthor name=" Léa Martin " meta="4 pedals, updated 2 days ago" />);

    expect(lineText()).toBe('by Léa Martin, 4 pedals, updated 2 days ago');
    expect(document.querySelector('strong').textContent).toBe('Léa Martin');
    expect(document.querySelector('.board-author-avatar').textContent).toBe('LM');
    expect(document.querySelector('.board-author-avatar').getAttribute('aria-hidden')).toBe('true');
  });

  it('continues the sentence with an empty chain', () => {
    render(<BoardAuthor name="Léa" meta="No pedal" />);

    expect(lineText()).toBe('by Léa, no pedal');
  });

  it.each([[''], ['   '], [undefined], [null]])('names nobody, with no avatar, for the name %j', (name) => {
    render(<BoardAuthor name={name} meta="4 pedals, updated today" />);

    expect(lineText()).toBe('4 pedals, updated today');
    expect(document.querySelector('.board-author-avatar')).toBeNull();
    expect(document.querySelector('strong')).toBeNull();
  });

  it('names the author alone without a meta', () => {
    render(<BoardAuthor name="Léa" meta={null} />);

    expect(lineText()).toBe('by Léa');
  });

  it('renders an empty line without props', () => {
    render(<BoardAuthor />);

    expect(lineText()).toBe('');
  });
});
