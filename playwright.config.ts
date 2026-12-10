import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests',workers:2,timeout:45000,
  use:{baseURL:process.env.WSG_TEST_BASE||'http://127.0.0.1:3270',headless:true,reducedMotion:'reduce',
    launchOptions:process.env.WSG_CHROME_PATH?{executablePath:process.env.WSG_CHROME_PATH}:{},screenshot:'only-on-failure'},
  reporter:'list',
  webServer:process.env.WSG_TEST_BASE?undefined:{command:'npm run dev -- --hostname 127.0.0.1 --port 3270',url:'http://127.0.0.1:3270/ar',reuseExistingServer:true,timeout:120000},
});
