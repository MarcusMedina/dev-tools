import { findMatches } from './logic.js';

self.onmessage = ({ data }) => {
  try { self.postMessage({ matches: findMatches(data.pattern, data.flags, data.text) }); }
  catch (e) { self.postMessage({ error: e.message }); }
};
