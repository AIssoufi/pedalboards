// Dependencies
import { act } from 'react';
import { createMemoryRouter, RouterProvider, useLocation } from 'react-router';
import { fireEvent, screen, within } from '@testing-library/react';

// Services
import { SubmissionService } from '../../services';

// Utils
import { flushPromises, render } from '../../test-utils';

// Components
import ProposalForm from '.';

const TAPE_ECHO = {
  _id: 'lm-tape-echo',
  name: 'LM Tape Echo',
  brand: 'LM Audio',
  categories: ['Delay'],
  author: { name: 'Léa Martin', avatarUrl: '' },
  controlPorts: [{
    name: 'Wow', default: 0.2, min: 0, max: 1
  }]
};

// Its published facts, as the API gives them
const TAPE_ECHO_FACTS = {
  officialUrl: 'https://lm-audio.example/tape-echo',
  systems: { macos: ['vst3', 'au'] },
  price: 'paid',
  licence: 'MIT',
  package: 'LM Audio'
};

const CHANGES_REQUESTED = {
  id: 'proposal-1',
  kind: 'update',
  pluginId: 'lm-tape-echo',
  status: 'changes_requested',
  note: 'Please explain what Wow does.',
  decidedAt: '2026-12-04T12:00:00.000Z'
};

const SENT_PROPOSAL = { id: 'proposal-9', kind: 'new', status: 'pending' };

const NOTHING_TO_SEND = 'Nothing to send: change at least one field first.';

// The functions of the environment, put back after each test
const { createObjectURL, revokeObjectURL } = URL;

const PEDAL_PICTURE = new File(['png'], 'octaver.png', { type: 'image/png' });

// Shows the path and the navigation state of the page that a send leads to
const NextPage = () => {
  const location = useLocation();

  return <p data-testid="next-page">{`${location.pathname} ${JSON.stringify(location.state)}`}</p>;
};

// Renders the form with its props on its route, with the author space beside it
const renderForm = (props = {}) => {
  const router = createMemoryRouter([
    { path: '/my-plugins/form', element: <ProposalForm {...props} /> },
    { path: '/my-plugins', element: <NextPage /> }
  ], { initialEntries: ['/my-plugins', '/my-plugins/form'] });
  render(<RouterProvider router={router} />);

  return { readPath: () => router.state.location.pathname };
};

const readField = name => screen.getByRole('textbox', { name });
const typeInto = ({ name, value }) => fireEvent.change(readField(name), { target: { value } });
const submit = name => act(async () => {
  fireEvent.click(screen.getByRole('button', { name }));
});
const readBarAlert = () => document.querySelector('.save-bar [role="alert"]');
const readTopAlert = () => document.querySelector('.plugin-form-head [role="alert"]');
const choosePicture = () => fireEvent.change(
  document.querySelector('.picture-field input[type="file"]'),
  { target: { files: [PEDAL_PICTURE] } }
);

describe('ProposalForm', () => {
  beforeEach(() => {
    vi.spyOn(SubmissionService, 'propose').mockResolvedValue({ data: SENT_PROPOSAL });
    vi.spyOn(SubmissionService, 'resend').mockResolvedValue({ data: SENT_PROPOSAL });
    URL.createObjectURL = vi.fn(() => 'blob:octaver');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    URL.createObjectURL = createObjectURL;
    URL.revokeObjectURL = revokeObjectURL;
  });

  it('proposes a new plugin, with a trail back to the author space', () => {
    renderForm();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Propose a plugin');
    expect(screen.getByRole('navigation', { name: 'Breadcrumb' }).textContent).toBe('My plugins/Propose a plugin');
    expect(screen.getByText('The owner reviews your plugin before it appears in the library.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send for review' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Cancel' }).getAttribute('href')).toBe('/my-plugins');
    expect(screen.queryByRole('button', { name: /Delete/ })).toBeNull();
  });

  it('shows the problems of a new plugin, the picture among them, and sends nothing', async () => {
    renderForm();

    await submit('Send for review');

    expect(screen.getByRole('alert').textContent).toBe('3 fields need a fix before saving.');
    expect(screen.getByText('Add the pedal picture to create the plugin.')).toBeTruthy();
    expect(document.activeElement).toBe(readField('Name'));
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('sends a new plugin for review, then leads back to the author space with a message', async () => {
    const { readPath } = renderForm();
    typeInto({ name: 'Name', value: 'LM Octaver' });
    typeInto({ name: 'Brand', value: 'LM Audio' });
    choosePicture();

    await submit('Send for review');
    await flushPromises();

    const [[formData]] = SubmissionService.propose.mock.calls;

    expect(formData.get('name')).toBe('LM Octaver');
    expect(formData.get('image')).toBe(PEDAL_PICTURE);
    expect(formData.has('pluginId')).toBe(false);
    expect(readPath()).toBe('/my-plugins');
    expect(screen.getByTestId('next-page').textContent)
      .toBe('/my-plugins {"savedMessage":"LM Octaver sent for review. You get an email when the owner answers."}');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('proposes changes to a live plugin, whose id stays and whose page opens on the site', async () => {
    renderForm({ plugin: TAPE_ECHO, currentPictureUrl: 'https://cdn/tape-echo.png' });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit LM Tape Echo');
    expect(screen.getByText('Your changes go live once the owner approves them.')).toBeTruthy();
    expect(screen.getByText('lm-tape-echo')).toBeTruthy();
    expect(document.querySelector('.preview-card-picture').getAttribute('src')).toBe('https://cdn/tape-echo.png');
    expect(document.querySelector('.preview-card-link').getAttribute('href')).toBe('http://localhost:3001/plugin/lm-tape-echo');
    expect(screen.getByText('Fields with * are required.')).toBeTruthy();

    typeInto({ name: 'Brand', value: 'LM' });
    await submit('Send changes for review');
    await flushPromises();

    const [[formData]] = SubmissionService.propose.mock.calls;

    expect(formData.get('pluginId')).toBe('lm-tape-echo');
    expect(formData.get('brand')).toBe('LM');
    expect(JSON.parse(formData.get('author'))).toEqual({ name: 'Léa Martin', avatarUrl: '' });
  });

  it('fills the published facts of the plugin, between its description and its controls, and sends them', async () => {
    renderForm({ plugin: { ...TAPE_ECHO, ...TAPE_ECHO_FACTS } });

    const titles = Array.from(document.querySelectorAll('.form-card-title'), title => title.textContent);
    expect(titles).toEqual(['Identity', 'Description and author', 'Where to get it', 'Controls']);
    expect(screen.getByText(/Left empty, a system, a price or a licence shows as “Unknown” on the site/)).toBeTruthy();
    expect(readField('Official page').value).toBe('https://lm-audio.example/tape-echo');
    expect(screen.getByRole('checkbox', { name: 'macOS' }).checked).toBe(true);
    expect(screen.getByRole('radio', { name: 'Paid' }).checked).toBe(true);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Windows' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Free' }));
    typeInto({ name: 'Licence', value: '' });
    await submit('Send changes for review');
    await flushPromises();

    const [[formData]] = SubmissionService.propose.mock.calls;

    expect(Object.fromEntries(formData.entries())).toMatchObject({
      officialUrl: 'https://lm-audio.example/tape-echo',
      systems: '{"windows":[],"macos":["vst3","au"]}',
      price: 'free',
      licence: '',
      package: 'LM Audio'
    });
  });

  it('refuses an official page that is no full web address, on its field, and sends nothing', async () => {
    renderForm({ plugin: TAPE_ECHO });

    typeInto({ name: 'Official page', value: 'lm-audio.example' });
    await submit('Send changes for review');

    expect(screen.getByText('Enter a full address that starts with https:// or http://.')).toBeTruthy();
    expect(document.activeElement).toBe(readField('Official page'));
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('shows the limit under each text that is too long, and focuses the first one of the page', async () => {
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Official page', value: `https://lm-audio.example/${'x'.repeat(300)}` });
    typeInto({ name: 'Author', value: 'x'.repeat(61) });

    expect(screen.queryByText(/characters at most/)).toBeNull();

    await submit('Send changes for review');

    expect(document.querySelector('.form-alert').textContent).toBe('2 fields need a fix before saving.');
    expect(screen.getByText('Use 300 characters at most.')).toBeTruthy();
    expect(screen.getByText('Use 60 characters at most.')).toBeTruthy();
    expect(document.activeElement).toBe(readField('Author'));
    expect(readField('Author').value).toHaveLength(61);
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('removes the message of a long text as soon as it fits', async () => {
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Description', value: 'x'.repeat(2001) });
    await submit('Send changes for review');

    expect(screen.getByText('Use 2,000 characters at most.')).toBeTruthy();
    expect(screen.getByText('2,001 characters')).toBeTruthy();

    typeInto({ name: 'Description', value: 'x'.repeat(2000) });

    expect(screen.queryByText('Use 2,000 characters at most.')).toBeNull();
    expect(readField('Description').getAttribute('aria-invalid')).toBe('false');
  });

  it('counts the category typed last, which the button adds', async () => {
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Categories', value: 'x'.repeat(31) });
    fireEvent.blur(readField('Categories'));
    await submit('Send changes for review');

    expect(screen.getByText('Use 30 characters at most for each category.')).toBeTruthy();
    expect(document.activeElement).toBe(readField('Categories'));
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('sends nothing for a plugin of the site without any change, and says so until one is made', async () => {
    const { readPath } = renderForm({ plugin: TAPE_ECHO });

    await submit('Send changes for review');
    await flushPromises();

    expect(screen.getByRole('alert')).toBe(readBarAlert());
    expect(readBarAlert().textContent).toBe(NOTHING_TO_SEND);
    expect(SubmissionService.propose).not.toHaveBeenCalled();
    expect(readPath()).toBe('/my-plugins/form');

    typeInto({ name: 'Brand', value: 'LM' });

    expect(screen.queryByRole('alert')).toBeNull();

    // Back to the plugin of the site, nothing shows before the next press
    typeInto({ name: 'Brand', value: 'LM Audio' });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('gives a new alert to screen readers for a second press without any change', async () => {
    renderForm({ plugin: TAPE_ECHO });
    await submit('Send changes for review');
    const alert = readBarAlert();

    await submit('Send changes for review');

    expect(screen.getAllByRole('alert')).toHaveLength(1);
    expect(readBarAlert().textContent).toBe(NOTHING_TO_SEND);
    expect(readBarAlert()).not.toBe(alert);
  });

  it('drops the message of a failed send once a press has nothing to send', async () => {
    SubmissionService.propose.mockRejectedValueOnce(new Error('Service down'));
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });
    await submit('Send changes for review');
    await flushPromises();
    typeInto({ name: 'Brand', value: 'LM Audio' });

    expect(readBarAlert().textContent).toBe('Service down');

    await submit('Send changes for review');

    expect(readBarAlert().textContent).toBe(NOTHING_TO_SEND);

    typeInto({ name: 'Brand', value: 'LM' });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('drops the message of a failed send once a press finds a field to fix', async () => {
    SubmissionService.propose.mockRejectedValueOnce(new Error('Service down'));
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });
    await submit('Send changes for review');
    await flushPromises();

    typeInto({ name: 'Name', value: '' });

    expect(readBarAlert().textContent).toBe('Service down');

    await submit('Send changes for review');

    expect(readBarAlert()).toBeNull();
    expect(readTopAlert().textContent).toBe('1 field needs a fix before saving.');
    expect(document.activeElement).toBe(readField('Name'));
  });

  it('sends nothing again once the proposal is back to the plugin of the site', async () => {
    renderForm({
      plugin: { ...TAPE_ECHO, brand: 'LM' }, livePlugin: TAPE_ECHO, submission: CHANGES_REQUESTED
    });
    typeInto({ name: 'Brand', value: 'LM Audio' });

    await submit('Send changes for review');

    expect(screen.getByRole('alert').textContent).toBe(NOTHING_TO_SEND);
    expect(SubmissionService.resend).not.toHaveBeenCalled();
  });

  it.each([
    ['its proposed fields', { plugin: { ...TAPE_ECHO, brand: 'LM' }, submission: CHANGES_REQUESTED }],
    ['its proposed picture', { plugin: TAPE_ECHO, submission: { ...CHANGES_REQUESTED, hasImage: true } }]
  ])('sends a proposal again as it is for %s', async (label, props) => {
    renderForm({ ...props, livePlugin: TAPE_ECHO });

    await submit('Send changes for review');
    await flushPromises();

    expect(SubmissionService.resend).toHaveBeenCalledTimes(1);
  });

  it('asks to check the fields when the API refuses one, and keeps what was typed', async () => {
    SubmissionService.propose.mockRejectedValueOnce(Object.assign(new Error('invalid parameters'), { status: 400 }));
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });

    await submit('Send changes for review');
    await flushPromises();

    expect(screen.getByRole('alert')).toBe(readBarAlert());
    expect(readBarAlert().textContent)
      .toBe('Could not send your proposal: one of its fields was refused. Check the fields, then send it again.');
    expect(readField('Brand').value).toBe('LM');
  });

  it('shows the note of the owner, and sends the fixed proposal again', async () => {
    renderForm({ plugin: TAPE_ECHO, submission: CHANGES_REQUESTED });

    expect(screen.getByRole('note').textContent).toContain('“Please explain what Wow does.”');
    expect(screen.getByRole('note').textContent).toContain('Changes requested by the owner');

    await submit('Send changes for review');
    await flushPromises();

    const [[{ id, formData }]] = SubmissionService.resend.mock.calls;

    expect(id).toBe('proposal-1');
    expect(formData.has('pluginId')).toBe(false);
    expect(SubmissionService.propose).not.toHaveBeenCalled();
  });

  it('shows no note for a proposal in review', () => {
    renderForm({ plugin: TAPE_ECHO, submission: { ...CHANGES_REQUESTED, status: 'pending' } });

    expect(screen.queryByRole('note')).toBeNull();
  });

  it('sends a new plugin again without a new picture, its id following its name', async () => {
    renderForm({
      plugin: { name: 'LM Octaver', brand: 'LM Audio' },
      submission: { id: 'proposal-2', kind: 'new', pluginId: 'lm-octaver', status: 'pending' },
      currentPictureUrl: 'https://api/me/submissions/proposal-2/image'
    });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Edit LM Octaver');

    typeInto({ name: 'Name', value: 'LM Octaver 2' });

    expect(screen.getByText('lm-octaver-2')).toBeTruthy();

    await submit('Send for review');
    await flushPromises();

    expect(SubmissionService.resend).toHaveBeenCalledTimes(1);
  });

  it('tells why the API refused the proposal, and stays on the form', async () => {
    SubmissionService.propose.mockRejectedValueOnce(Object.assign(new Error('a proposal for this plugin is already in review'), { status: 409 }));
    const { readPath } = renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });

    await submit('Send changes for review');
    await flushPromises();

    expect(screen.getByRole('alert')).toBe(readBarAlert());
    expect(readBarAlert().textContent).toBe('a proposal for this plugin is already in review');
    expect(readPath()).toBe('/my-plugins/form');
  });

  it('tells that it sends, and ignores a second submit meanwhile', async () => {
    SubmissionService.propose.mockImplementation(() => new Promise(() => {}));
    renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });

    await submit('Send changes for review');
    await submit('Send changes for review');

    expect(screen.getByText('Sending…')).toBeTruthy();
    expect(SubmissionService.propose).toHaveBeenCalledTimes(1);
  });

  it('asks before leaving with changes that are not sent', async () => {
    const { readPath } = renderForm({ plugin: TAPE_ECHO });
    typeInto({ name: 'Brand', value: 'LM' });

    await act(async () => {
      fireEvent.click(screen.getByRole('link', { name: 'Cancel' }));
    });

    const dialog = screen.getByRole('alertdialog', { name: 'Leave without saving?' });

    expect(dialog.textContent).toContain('Your proposal is not sent: what you typed is lost if you leave.');

    await act(async () => {
      fireEvent.click(within(dialog).getByRole('button', { name: 'Leave' }));
    });

    expect(readPath()).toBe('/my-plugins');
  });
});
