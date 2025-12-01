import * as web3 from '@solana/web3.js';
import bs58 from 'bs58';

// Retrieve the wallet's secret key from environment variables
const SECRET_KEY_B58 = process.env.WALLET_SECRET_KEY_B58?.trim();

if (!SECRET_KEY_B58) {
    throw new Error("WALLET_SECRET_KEY_B58 environment variable is not set. Cannot run tests.");
}

// Convert the Base58 secret key string into a byte array
const secretKeyUint8 = bs58.decode(SECRET_KEY_B58); 

// Create the Solana Keypair object for transactions
export const payerKeypair = web3.Keypair.fromSecretKey(secretKeyUint8);

// Export the public key as a standard Base58 string
export const payerPublicKey = payerKeypair.publicKey.toBase58();

// Export the public key bytes as a standard JavaScript array.
// This format is necessary for injecting the key into the browser's window context for Playwright mocks.
export const payerPublicKeyBytes = Array.from(payerKeypair.publicKey.toBytes());