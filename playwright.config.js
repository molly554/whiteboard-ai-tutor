const {defineConfig} = require('@playwright/test');
const fs = require('node:fs');
const installed = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const baseURL = process.env.WB_BASE_URL || 'http://127.0.0.1:8811/';
const port = new URL(baseURL).port;
module.exports = defineConfig({
  testDir: 'tests', timeout: 60000, workers: 2, reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { browserName:'chromium', viewport:{width:1440,height:900},
      launchOptions:fs.existsSync(installed) ? {executablePath:installed} : {} } },
    { name:'webkit', testMatch: /cross-browser\.spec\.js/, use:{ browserName:'webkit' } }
  ],
  webServer: process.env.WB_REMOTE ? undefined : {
    command: 'python serve.py ' + port,
    url: baseURL, reuseExistingServer: !process.env.CI
  }
});
