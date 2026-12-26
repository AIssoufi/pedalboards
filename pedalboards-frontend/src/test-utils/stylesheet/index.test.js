// Utils
import { applyStylesheets, compileStylesheet } from '.';

const DIALOG_STYLESHEET = 'components/confirm-dialog/style.scss';

const readAppliedCount = () => document.head.querySelectorAll('style').length;

describe('compileStylesheet', () => {
  it('gives the CSS of a stylesheet, its variables and its shared mixins resolved', () => {
    const css = compileStylesheet(DIALOG_STYLESHEET);

    expect(css).toContain('.confirm-dialog-confirm:hover {');
    expect(css).not.toMatch(/[$]|@include/);
  });

  it('refuses a stylesheet that does not exist', () => {
    expect(() => compileStylesheet('components/nowhere/style.scss')).toThrow();
  });
});

describe('applyStylesheets', () => {
  it('styles the elements of the page', () => {
    const actions = document.createElement('div');
    actions.className = 'confirm-dialog-actions';
    document.body.append(actions);

    expect(getComputedStyle(actions).display).toBe('block');

    applyStylesheets(DIALOG_STYLESHEET);

    expect(readAppliedCount()).toBe(1);
    expect(getComputedStyle(actions).display).toBe('flex');

    actions.remove();
  });

  it('leaves nothing to the next test', () => {
    expect(readAppliedCount()).toBe(0);
  });

  it('applies nothing without a path', () => {
    applyStylesheets();

    expect(readAppliedCount()).toBe(0);
  });
});
