import { defineConfig, devices } from '@playwright/test'

/**
 * 여러 브라우저 e2e — 단위 테스트(jsdom)가 못 보는 것을 실제 브라우저에서 확인한다.
 * 실행: npm run build && npm run e2e (한 브라우저만은 npm run e2e -- --project=chromium)
 * 데모를 빌드한 결과(dist)를 띄워 본다. 배포되는 것과 같은 코드라야 뜻이 있다.
 */
const PORT = Number(process.env.E2E_PORT ?? 4173)
const desktop = { viewport: { width: 1280, height: 800 } }

export default defineConfig({
  testDir: './e2e',
  // vitest가 *.test·*.spec을 줍는다. 섞이지 않게 이름을 가른다
  testMatch: '**/*.e2e.ts',
  outputDir: './e2e-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // 다시 돌려 통과한 테스트는 "flaky"로 따로 보고된다. 조용히 넘어가지 않는다
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : [['list']],
  timeout: 20_000,
  expect: { timeout: 4_000 },
  use: { baseURL: `http://localhost:${PORT}/suta/`, locale: 'ko-KR', trace: 'off', screenshot: 'only-on-failure' },
  webServer: {
    command: `npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}/suta/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], ...desktop } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'], ...desktop } },
    { name: 'webkit', use: { ...devices['Desktop Safari'], ...desktop } },
    { name: 'android', use: { ...devices['Pixel 7'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
})
