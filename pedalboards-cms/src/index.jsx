// Dependencies
import { createRoot } from 'react-dom/client';
import { config as fontAwesomeConfig } from '@fortawesome/fontawesome-svg-core';

// Style: the fonts, served with the build, then the tokens of the site and those of the admin
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fortawesome/fontawesome-svg-core/styles.css';
import 'pedalboards-frontend/src/styles/tokens.css';
import './styles/tokens-admin.css';
import './index.scss';

// Components
import App from './components/App';

// The CSS of the icons comes from the stylesheet imported above, so Font Awesome adds no <style>
// element, as on the site
fontAwesomeConfig.autoAddCss = false;

createRoot(document.getElementById('root')).render(<App />);
