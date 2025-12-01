import { defineConfig, devices } from '@playwright/test';
export default defineConfig({

    // Set the global setup file to load environment variables
    globalSetup: require.resolve('./global-setup'), 

    // Directory containing test files
    testDir: './tests',
    
    // Run tests simultaneously
    fullyParallel: true,
    
    // Prevent accidental test.only usage on continuous integration (CI)
    forbidOnly: !!process.env.CI,
    
    // Retry failed tests twice on CI
    retries: process.env.CI ? 2 : 0,
    
    // Use only one worker on CI
    workers: process.env.CI ? 1 : undefined,
    
    // Reporter to use
    reporter: 'html',
    
    // Shared settings for all projects
    use: {
        // Record trace for the first retry of a failed test
        trace: 'on-first-retry',
    },

    // Configure projects for major browsers
    projects: [
        {
            name: 'chromium',
            use: { ...devices['Desktop Chrome'] },
        },
        
        // Uncomment below to test other browsers:
        /*
        {
            name: 'firefox',
            use: { ...devices['Desktop Firefox'] },
        },

        {
            name: 'webkit',
            use: { ...devices['Desktop Safari'] },
        },
        */
    ],
});