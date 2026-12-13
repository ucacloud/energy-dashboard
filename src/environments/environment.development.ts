/**
 * Local development (`ng serve`). Requests to /api are proxied to the
 * local backend on http://localhost:3001 (see proxy.conf.json), so run
 * `npm start` in /backend alongside `ng serve`.
 */
export const environment = {
  production: false,
  apiBaseUrl: '/api',
};
