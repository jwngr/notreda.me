import {createRoot} from 'react-dom/client';

import {App} from './components/App';

import './index.css';
import '@fontsource/bungee';
import '@fontsource/inter';
import '@fontsource/inter/700.css';

const rootDiv = document.getElementById('root');
if (!rootDiv) {
  throw new Error('Root element not found');
}

const root = createRoot(rootDiv);
root.render(<App />);
