import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'./tests',timeout:90000,workers:1,globalSetup:'./scripts/test-server.mjs',
 use:{baseURL:'http://127.0.0.1:5197',viewport:{width:1440,height:900},channel:'chrome'}
});
