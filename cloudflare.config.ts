import { defineConfig } from 'cf/config'

export default defineConfig({
  worker: {
    name: 'csfive-dashboard',
    compatibilityDate: '2026-12-13',
    domains: ['dashboard.csfive.org'],
    assets: {
      htmlHandling: 'auto-trailing-slash',
      notFoundHandling: 'single-page-application',
    },
  },
})
