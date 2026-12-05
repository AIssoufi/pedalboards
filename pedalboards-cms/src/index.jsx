// Dependencies
import { createRoot } from 'react-dom/client';

// Style: the fonts, served with the build, then the tokens of the site and those of the admin
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/space-grotesk/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import 'pedalboards-frontend/src/styles/tokens.css';
import './styles/tokens-admin.css';
import './index.scss';

// Components
import App from './components/App';

createRoot(document.getElementById('root')).render(<App />);
