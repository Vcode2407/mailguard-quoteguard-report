import {reviewEmail} from '../extension/core/email-agent.js';

// Run the same local detector off the UI thread. No network requests or storage.
self.onmessage = ({data}) => {
  try { self.postMessage({result: reviewEmail(data)}); }
  catch (error) { self.postMessage({error: error.message || 'Local analysis failed.'}); }
};
