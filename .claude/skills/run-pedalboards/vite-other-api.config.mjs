// Vite configuration of the app in the current folder (the catalogue or the admin panel), for a
// local API and dev servers on other ports than the default ones. The skill beside it says how to
// use it.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const APP_CONFIG_FILE = 'vite.config.mjs';
const API_PATH = '/api';
// Origin that the local API accepts changes from, whatever the port of the dev server: its list
// holds the default ports only (LOCAL_ORIGINS, in src/local-app.js of the core service)
const ACCEPTED_ORIGIN = 'http://localhost:3002';

const { API_ORIGIN } = process.env;
if (!API_ORIGIN) {
  throw new Error('Set API_ORIGIN to the address of the local API, such as http://localhost:18080');
}

const { default: appConfig } = await import(pathToFileURL(resolve(APP_CONFIG_FILE)).href);

export default {
  ...appConfig,
  server: {
    ...appConfig.server,
    proxy: {
      ...appConfig.server?.proxy,
      [API_PATH]: { target: API_ORIGIN, headers: { origin: ACCEPTED_ORIGIN } }
    }
  }
};
