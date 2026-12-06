// Utils
import { toAuthorLine } from './utils';

describe('toAuthorLine', () => {
  it.each([
    [{ role: 'author', pluginCount: 2 }, 'Plugin author, 2 live plugins'],
    [{ role: 'author', pluginCount: 1 }, 'Plugin author, 1 live plugin'],
    [{ role: 'member', pluginCount: 0 }, 'Member, no live plugin'],
    [{ role: 'owner', pluginCount: 40 }, 'Owner, 40 live plugins']
  ])('writes the role and the plugins of %j', (author, line) => {
    expect(toAuthorLine(author)).toBe(line);
  });

  it.each([
    [{ role: 'author', pluginCount: -1 }, 'Plugin author, no live plugin'],
    [{ role: 'author', pluginCount: 1.5 }, 'Plugin author, no live plugin'],
    [{ role: 'author', pluginCount: '3' }, 'Plugin author, no live plugin'],
    [{ role: 'admin', pluginCount: 3 }, '3 live plugins'],
    [null, 'No live plugin'],
    [undefined, 'No live plugin']
  ])('reads %j safely', (author, line) => {
    expect(toAuthorLine(author)).toBe(line);
  });
});
