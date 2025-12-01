##  Streamflow Lock Creation E2E Tests

This project uses **Playwright** with **TypeScript** to perform reliable end-to-end testing on the Streamflow application. It simulates a user creating a token lock by using network mocking and a simulated Solana wallet to ensure fast, deterministic, and reproducible test runs.

---

##  Setup & Prerequisites

Before running the tests, ensure you have Node.js and the project dependencies installed.

### 1. Install Dependencies

```bash
npm install
# Install Playwright browser drivers (required for the first run)
npx playwright install
```


### 2. Configure Environment Variables

The tests require a private key to correctly simulate a connected user wallet.

Create a file named .env in the project root and add your wallet's secret key:# The 64-byte secret key of the payer wallet, encoded in Base58.
# This key is used to generate the public key for wallet mocking.
WALLET_SECRET_KEY_B58="Your_Wallet_Secret_Key_Base58_Here"


### Running the Tests

```bash
npx playwright test
#Runs all tests in the ./tests directory (headless Chromium by default).
npx playwright test --ui
#Opens the Playwright UI for interactive debugging.
npx playwright show-report
#Opens the HTML report after a test run.
```

### flakiness mitigation notes
Strategy,Implementation in Code
Isolating State,"Network mocking returns a deterministic public key and a unique, time-stamped mocked contract ID, preventing conflicts and ensuring tests are run against a clean slate."
Avoiding Race Conditions,"We use web-first assertions (await expect(...).toBeVisible()) to dynamically wait for the UI to reflect the mocked API success, ensuring stability after transaction submission."
Waiting for Indexer Propagation,This real-world latency is eliminated because the Streamflow API mock immediately returns the successful contract creation status and the new Contract ID.
Robust Selectors,"We prioritize Playwright's Web-First Locators (getByRole, getByText) over brittle CSS/XPath selectors for resilience against UI changes."