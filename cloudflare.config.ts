import { defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'sai-swagat-mishra-portfolio',
    compatibilityDate: '2027-01-01',
    workersDev: true,
    assets: {
      notFoundHandling: 'single-page-application',
    },
  },
});
