import { getStore } from '@netlify/blobs';
import { makeHandler } from './handler.mjs';
export default makeHandler(() => getStore({ name: 'vice-missions', consistency: 'strong' }), process.env);
