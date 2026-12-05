// Components
import { PluginForm } from '../../components';

/**
 * Page that adds a plugin: the plugin form, empty with two sample controls. Once created, the
 * plugin opens in its edit form.
 *
 * @returns {import('react').ReactElement} The page.
 */
const AddPlugin = () => <PluginForm isNew />;

export default AddPlugin;
