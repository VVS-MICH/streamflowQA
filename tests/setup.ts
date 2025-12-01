// tests/setup.ts

import { Page, test } from '@playwright/test';
import { payerPublicKey, payerPublicKeyBytes } from '../utils/keypair';

const RECIPIENT_ADDRESS = payerPublicKey;

/**
 * @name setupWalletMocks
 * @description Configures Playwright to mock the Phantom wallet provider and
 * intercepts Streamflow/Solana RPC network requests to simulate successful operations.
 * @param page The Playwright page object.
 */
export async function setupWalletMocks(page: Page) {

    // --- 0. SMART NETWORK MOCKING ---
    await page.route('**', async route => {
        const request = route.request();
        const url = request.url();
        const method = request.method();

        // Helper function to create a successful JSON response
        const jsonResponse = (data: any) => ({ 
            status: 200, 
            contentType: 'application/json', 
            body: JSON.stringify(data) 
        });
        
        // 1. Mock Streamflow API Calls for Authentication and Data
        if (url.includes('streamflow.finance/v2/api')) {
            if (url.endsWith('/auth/login')) {
                return route.fulfill(jsonResponse({ token: 'mock_auth_token_12345' }));
            }
            if (url.endsWith('/auth/session')) {
                return route.fulfill(jsonResponse({ user: { id: 'mock-user-123', walletAddress: RECIPIENT_ADDRESS }, isAuthenticated: true }));
            }
            if (url.includes('/contacts')) {
                return route.fulfill(jsonResponse([]));
            }
            
            // 🛑 CRITICAL FIX for "reading 'filter'" crash: Provide minimal structural arrays
            if (url.endsWith('/wallets/me')) {
                return route.fulfill(jsonResponse({ 
                    publicKey: RECIPIENT_ADDRESS, 
                    balance: 1000000000, 
                    isVerified: true, 
                    tokenAccounts: [] // Essential array for token filtering
                }));
            }
            
            // Mock final Lock Creation API call (POST)
            if (method === 'POST' && (url.includes('/vesting/') || url.includes('/streams/'))) {
                 return route.fulfill(jsonResponse({ 
                    id: 'mock-lock-' + Date.now().toString().slice(-5),
                    txHash: '5P1...' + Date.now().toString().slice(-5), 
                    status: 'Created',
                }));
            }
            
            // Allow all other Streamflow API requests to pass through
            return route.continue();
        }

        // 2. Mock Solana RPC Calls (Transaction Simulation and Sending)
        if (method === 'POST' && (url.includes('rpc') || url.includes('solana'))) {
            try {
                const postData = request.postDataJSON();
                const rpcMethod = postData?.method;
                
                // Logging the mocked transaction method for clarity
                console.log(`Intercepted RPC Call: ${rpcMethod}`);

                const successPayload = {
                    jsonrpc: "2.0",
                    result: {
                        context: { slot: 123456789 },
                        value: { err: null, logs: ["Program log: Instruction success"], unitsConsumed: 1000 },
                        signature: '5P1...' + Date.now().toString().slice(-5) 
                    },
                    id: postData?.id || 1
                };

                if (rpcMethod === 'simulateTransaction' || rpcMethod === 'getLatestBlockhash') {
                    // Return a successful transaction simulation or blockhash (for Playwright's perspective)
                    return route.fulfill(jsonResponse(successPayload));
                } else if (rpcMethod === 'sendTransaction') {
                    // Return a fake transaction signature after a successful send
                    return route.fulfill(jsonResponse({ jsonrpc: "2.0", result: successPayload.result.signature, id: successPayload.id }));
                }
            } catch (e) {
                // Silently ignore non-JSON posts
            }
        }
        
        // Allow all other network requests (assets, images, etc.) to proceed
        return route.continue();
    });

    // --- 1. INJECT MOCK WALLET PROVIDER ---
    await page.addInitScript(({ publicKey, publicKeyBytesArray }) => {
        
        const mockSerialize = () => new Uint8Array(0); 
        
        const mockTransaction = (transaction: any) => ({
            ...transaction,
            serialize: mockSerialize,
            signatures: transaction.signatures || []
        });
        
        const handlers: Record<string, Function[]> = {};

        const mockProvider = {
            name: 'Phantom', 
            isPhantom: true, 
            supportedTransactionVersions: new Set(['legacy', 0]),
            publicKey: {
                toBase58: () => publicKey,
                toBytes: () => new Uint8Array(publicKeyBytesArray), 
            },
            isConnected: false, 
            isReady: true,
            
            on: (event: string, handler: Function) => {
                handlers[event] = handlers[event] || [];
                handlers[event].push(handler);
            },
            off: (event: string, handler: Function) => {
                if (handlers[event]) handlers[event] = handlers[event].filter(h => h !== handler);
            },
            _emit: (event: string, ...args: any[]) => {
                (handlers[event] || []).forEach(handler => handler(...args));
            },

            connect: async () => {
                if (!mockProvider.isConnected) {
                    mockProvider.isConnected = true;
                    mockProvider._emit('connect', { publicKey: mockProvider.publicKey });
                }
                return { publicKey: mockProvider.publicKey };
            },
            disconnect: async () => {
                mockProvider.isConnected = false;
                mockProvider._emit('disconnect');
            },

            signAndSendTransaction: async () => ({ signature: '5P1...' + Date.now().toString().slice(-5) }),
            signTransaction: async (transaction: any) => mockTransaction(transaction), 
            signMessage: async () => ({ signature: new Uint8Array(64).fill(0xAA) }), 
            signAllTransactions: async (transactions: any[]) => transactions.map(tx => mockTransaction(tx)),
        };

        (window as any).solana = mockProvider;
        (window as any).phantom = { solana: mockProvider };
        (window as any).solanaWallets = [mockProvider]; 
        try { (window as any).solana.connect(); } catch (e) {}
    }, { 
        publicKey: RECIPIENT_ADDRESS, 
        publicKeyBytesArray: payerPublicKeyBytes 
    }); 

    // Navigate to the app after setting up mocks
    await page.goto('https://app.streamflow.finance/', { timeout: 60000 });
}