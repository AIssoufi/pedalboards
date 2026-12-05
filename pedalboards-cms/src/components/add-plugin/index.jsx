// Dependencies
import { Component } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faPlus, faTrash } from '@fortawesome/free-solid-svg-icons';

// Style
import './style.scss';

// Components
import RequestError from '../request-error';

// Services
import { PedalboardService } from '../../services';

// Helpers
import { RequestHelper } from '../../helpers';

// Constants
import { ADD_TITLE, EDIT_TITLE, IMAGE_FIELD } from './constants';

// Utils
import {
  formDataToObject, readControlPorts, removeEmptyImage, toRemovePortLabel, toRemovePortTooltip
} from './utils';

/**
 * @typedef {object} ControlPort
 * @property {string} [name] - Name of the control.
 * @property {number} [default] - Value of the control when the plugin loads.
 * @property {number} [min] - Lowest value of the control.
 * @property {number} [max] - Highest value of the control.
 */

/**
 * @typedef {object} AddPluginProps
 * @property {boolean} [edit=false] - Edits the plugin instead of creating one.
 * @property {string} [id] - Id of the edited plugin: an edit without it sends nothing.
 * @property {string} [name=''] - Name of the plugin, its title in the list.
 * @property {string} [brand=''] - Maker of the plugin.
 * @property {string[]} [categories=[]] - Categories of the plugin, shown joined by commas.
 * @property {ControlPort[]} [controlPorts] - Control ports of the plugin. Without them, a new
 * plugin starts with two samples and an edited one with none.
 * @property {string} [description=''] - Text that presents the plugin.
 * @property {string} [label=''] - Short label of the plugin.
 * @property {string} [uri=''] - URI that identifies the plugin.
 * @property {string} [version=''] - Version of the plugin.
 */

/**
 * Form that creates a plugin, or edits the plugin it is given. Every prop is optional: without
 * them, it is an empty create form.
 *
 * @augments {Component<AddPluginProps>}
 */
export default class AddPlugin extends Component {
  constructor(props) {
    super(props);
    this.state = {
      controlPorts: readControlPorts(props),
      errorMessage: ''
    };
  }

  componentDidUpdate(prevProps) {
    const { controlPorts, edit } = this.props;

    if (controlPorts !== prevProps.controlPorts) {
      this.setState({
        controlPorts: readControlPorts({ controlPorts, edit })
      });
    }
  }

  handleFormSubmit = (event) => {
    event.preventDefault();

    const form = event.target;
    const formData = removeEmptyImage(new FormData(form));
    const {
      state: { controlPorts },
      props: { edit = false, id }
    } = this;
    const isEditWithoutId = edit && !id;

    if (isEditWithoutId) return;

    formData.append('controlPorts', JSON.stringify(controlPorts, null, 2));

    // The edit leaves the author out, so the plugin keeps its own, and keeps the fields as typed
    if (edit) {
      PedalboardService.updatePlugin({ id, formData }).then(this.clearError, this.showError);
      return;
    }

    formData.append('author', JSON.stringify({
      avatarUrl: '',
      name: ''
    }, null, 2));

    PedalboardService.createPlugin(formData).then(() => {
      form.reset();
      this.clearError();
    }, this.showError);
  }

  clearError = () => {
    this.setState({ errorMessage: '' });
  }

  showError = (error) => {
    this.setState({ errorMessage: RequestHelper.readErrorMessage(error) });
  }

  handleFormCPSubmit = (event) => {
    event.preventDefault();

    const form = event.target;
    const controlPort = formDataToObject(new FormData(form));

    this.setState(prevState => ({
      controlPorts: [
        ...prevState.controlPorts,
        controlPort
      ]
    }), () => form.reset());
  }

  removeControlPort = (index) => {
    this.setState(prevState => ({
      controlPorts: prevState.controlPorts.filter((controlPorts, i) => index !== i)
    }));
  }

  render() {
    const {
      state: { controlPorts, errorMessage },
      props: {
        name = '',
        label = '',
        uri = '',
        version = '',
        brand = '',
        categories = [],
        description = '',
        edit = false
      }
    } = this;

    return (
      <section className="add-plugin">
        <header>
          <h1>{edit ? EDIT_TITLE : ADD_TITLE}</h1>
        </header>
        <div className="content">
          <form
            onSubmit={this.handleFormSubmit}
            encType="multipart/form-data"
            ref={this.mainFormRef}
          >
            <div className="row">
              <input
                type="text"
                name="name"
                placeholder="Name"
                aria-label="Name"
                defaultValue={name}
                required
              />
              <input
                type="text"
                name="label"
                placeholder="Label"
                aria-label="Label"
                defaultValue={label}
                required
              />
            </div>
            <div className="row">
              <input
                type="text"
                name="uri"
                placeholder="URI"
                aria-label="URI"
                defaultValue={uri}
                required
              />
              <input
                type="text"
                name="version"
                placeholder="Version"
                aria-label="Version"
                defaultValue={version}
                required
              />
            </div>
            <div className="row">
              <input
                type="text"
                name="brand"
                placeholder="Brand"
                aria-label="Brand"
                defaultValue={brand}
                required
              />
              <input
                type="text"
                name="categories"
                placeholder="Category A, category B, category C, etc."
                aria-label="Categories"
                defaultValue={Array.isArray(categories) ? categories.join(', ') : ''}
                required
              />
            </div>
            <div className="row">
              <textarea
                placeholder="Description"
                aria-label="Description"
                name="description"
                defaultValue={description}
                required
              />
            </div>
            <div className="row">
              <input
                type="file"
                name={IMAGE_FIELD}
                aria-label="Screenshot"
                className="btn"
                required={!edit}
              />
            </div>
            <RequestError message={errorMessage} />
            <div className="create-btn-container">
              <button
                  title={edit ? 'Click to update the plugin' : 'Click to create the plugin'}
                  type="submit"
                  className="btn bg-primary"
                >
                  <FontAwesomeIcon icon={faPlus} />
                  {' '}
                  {edit ? 'Update' : 'Create'}

                </button>
            </div>
          </form>
          <div className="control-ports">
            <header>
              <h2>Control ports</h2>
            </header>
            <form
              onSubmit={this.handleFormCPSubmit}
              ref={this.CPRef}
            >
              <table>
                <thead>
                  <tr>
                    {['Name', 'Default', 'Max', 'Min', 'Action'].map((tableName, index) => <th key={index}>{tableName}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <input
                  title="Enter a name"
                          type="text"
                          name="name"
                          placeholder="name"
                          aria-label="Control port name"
                          required
                        />
                    </td>
                    <td>
                      <input
                  title="Enter a default value. Eg. 6.1"
                          type="text"
                          name="default"
                          placeholder="default"
                          aria-label="Default value"
                          required
                        />
                    </td>
                    <td>
                      <input
                  title="Enter a maximal value. Eg. 12.8"
                          type="text"
                          name="max"
                          placeholder="max"
                          aria-label="Maximal value"
                          required
                        />
                    </td>
                    <td>
                      <input
                  title="Enter a minimal value. Eg. 1.2"
                          type="text"
                          name="min"
                          placeholder="min"
                          aria-label="Minimal value"
                          required
                        />
                    </td>
                    <td>
                      <button
                  title="Click to add new control port"
                          type="submit"
                          className="btn bg-secondary"
                          aria-label="Add the control port"
                        >
                          <FontAwesomeIcon icon={faPlus} />
                        </button>
                    </td>
                  </tr>
                  {controlPorts.map((cp, index) => (
                    <tr key={index}>
                      <td>{cp.name}</td>
                      <td>{cp.default}</td>
                      <td>{cp.max}</td>
                      <td>{cp.min}</td>
                      <td>
                        <button
                  title={toRemovePortTooltip(cp.name)}
                            type="button"
                            className="btn bg-secondary"
                            aria-label={toRemovePortLabel(cp.name)}
                            onClick={() => this.removeControlPort(index)}
                          >
                            <FontAwesomeIcon icon={faTrash} />

                          </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </form>
          </div>
        </div>
      </section>
    );
  }
}
