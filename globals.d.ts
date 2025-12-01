// Defines the structure of the external Solana wallet object for TypeScript
interface SolanaProvider {
    isPhantom: boolean;
    publicKey: { toBase58: () => string };
    isConnected: boolean;
    
    // Connects the wallet and returns the public key
    connect: () => Promise<{ publicKey: SolanaProvider['publicKey'] }>;
    
    // Sends a transaction to the network after signing
    signAndSendTransaction: (transaction: any) => Promise<{ signature: string }>;
    
    // Subscribes to wallet events (like 'connect' or 'disconnect')
    on: (event: string, handler: (args: any) => void) => void;
}

// Global ambient declarations for the browser window object
interface Window {
    // Standard wallet provider exposed on window.solana
    solana: SolanaProvider;
    
    // Phantom wallet often exposes itself under the 'phantom' object
    phantom: { solana: SolanaProvider };
    
    // List of available Solana wallets (used by some connector libraries)
    solanaWallets: SolanaProvider[]; 
}