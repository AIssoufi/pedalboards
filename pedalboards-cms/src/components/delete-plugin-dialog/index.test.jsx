// Dependencies
import { act } from 'react';
import { fireEvent, screen } from '@testing-library/react';

// Services
import { PedalboardService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import DeletePluginDialog from '.';

const AUTOFILTER = {
  _id: 'c-autofilter',
  name: 'C* AutoFilter',
  label: 'AutoFilter',
  thumbnailUrl: 'https://cdn/autofilter-thumb.png'
};

const clickButton = name => act(async () => {
  fireEvent.click(screen.getByRole('button', { name }));
});

describe('DeletePluginDialog', () => {
  beforeEach(() => {
    vi.spyOn(PedalboardService, 'deletePlugin').mockResolvedValue({ msg: 'plugin deleted' });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks before the plugin is deleted, beside its pedal, with the focus on "Keep it"', () => {
    render(<DeletePluginDialog plugin={AUTOFILTER} />);

    const dialog = screen.getByRole('alertdialog', { name: 'Delete AutoFilter?' });

    expect(dialog.textContent).toContain('This cannot be undone.');
    expect(dialog.querySelector('img').getAttribute('src'))
      .toBe('https://cdn/autofilter-thumb.png');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.getByRole('button', { name: 'Delete plugin' }).dataset.tone).toBe('danger');
  });

  it('draws a pedal for a plugin without a picture', () => {
    render(<DeletePluginDialog plugin={{ _id: 'abgate', name: 'abGate' }} />);

    expect(document.querySelector('.confirm-dialog-media .ghost-pedal')).not.toBeNull();
  });

  it('keeps the plugin with "Keep it" and with Escape', async () => {
    const onKeep = vi.fn();
    render(<DeletePluginDialog plugin={AUTOFILTER} onKeep={onKeep} />);

    await clickButton('Keep it');
    fireEvent.keyDown(screen.getByRole('alertdialog'), { key: 'Escape' });

    expect(onKeep).toHaveBeenCalledTimes(2);
    expect(PedalboardService.deletePlugin).not.toHaveBeenCalled();
  });

  it('deletes the plugin, then gives it to its callback', async () => {
    const onDeleted = vi.fn();
    render(<DeletePluginDialog plugin={AUTOFILTER} onDeleted={onDeleted} />);

    fireEvent.click(screen.getByRole('button', { name: 'Delete plugin' }));

    expect(screen.getByRole('button', { name: 'Keep it' }).getAttribute('aria-disabled'))
      .toBe('true');

    await flushPromises();

    expect(PedalboardService.deletePlugin).toHaveBeenCalledExactlyOnceWith({ id: 'c-autofilter' });
    expect(onDeleted).toHaveBeenCalledExactlyOnceWith(AUTOFILTER);
  });

  it('keeps the plugin open and tells why its delete failed', async () => {
    PedalboardService.deletePlugin.mockRejectedValue(Object.assign(
      new Error('plugin not found'),
      { status: 404 }
    ));
    const onDeleted = vi.fn();
    render(<DeletePluginDialog plugin={AUTOFILTER} onDeleted={onDeleted} />);

    await clickButton('Delete plugin');
    await flushPromises();

    expect(screen.getByRole('alert').textContent).toBe('plugin not found');
    expect(screen.getByRole('alertdialog')).toBeTruthy();
    expect(onDeleted).not.toHaveBeenCalled();
  });

  it('forgets the error of a plugin when it asks about another', async () => {
    PedalboardService.deletePlugin.mockRejectedValueOnce(new Error('plugin not found'));
    const view = render(<DeletePluginDialog plugin={AUTOFILTER} />);
    await clickButton('Delete plugin');
    await flushPromises();

    view.rerender(<DeletePluginDialog plugin={{ _id: 'abgate', name: 'abGate' }} />);

    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('alertdialog', { name: 'Delete abGate?' })).toBeTruthy();
  });

  it.each([null, undefined, 'c-autofilter', [AUTOFILTER]])('renders nothing for %p', plugin => {
    const { container } = render(<DeletePluginDialog plugin={plugin} />);

    expect(container.innerHTML).toBe('');
  });

  it('ignores "Keep it" without a callback', async () => {
    render(<DeletePluginDialog plugin={AUTOFILTER} onKeep="keep" />);

    await clickButton('Keep it');

    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });
});
