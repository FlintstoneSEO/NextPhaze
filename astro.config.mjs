import { defineConfig } from 'astro/config';
import editableRegions from '@cloudcannon/editable-regions/astro-integration';

const production = process.env.VERCEL_ENV === 'production';
const configuredSite = process.env.SITE_URL || (production || process.env.VERCEL_ENV === 'preview' ? 'https://nextphazetraining.com' : 'http://localhost:4321');
if (production && new URL(configuredSite).origin !== 'https://nextphazetraining.com') throw new Error('Unexpected production SITE_URL');

export default defineConfig({
  site: configuredSite,
  output: 'static',
  integrations: [editableRegions()],
  build: {
    format: 'directory'
  }
});
