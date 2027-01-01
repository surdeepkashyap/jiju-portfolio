import { bindings, defineConfig } from 'cf/config';
import * as entrypoint from './worker/index.ts' with { type: 'cf-worker' };

export default defineConfig({
  worker: {
    name: 'sai-swagat',
    entrypoint,
    compatibilityDate: '2027-01-01',
    compatibilityFlags: ['nodejs_compat'],
    workersDev: true,
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.05 },
      issues: { enabled: true },
    },
    assets: {
      notFoundHandling: 'single-page-application',
      runWorkerFirst: ['/api/*'],
    },
    env: {
      PORTFOLIO_KV: bindings.kv({ id: '9f40b33b0f6b4ad8b2df619642607867' }),
      ASSETS: bindings.assets(),
      DEV_LOGIN_ID: bindings.secret(),
      DEV_PASSWORD_SALT: bindings.secret(),
      DEV_PASSWORD_HASH: bindings.secret(),
    },
  },
});
