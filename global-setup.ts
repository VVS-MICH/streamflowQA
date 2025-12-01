import * as dotenv from 'dotenv';
import path from 'path';

async function globalSetup() {
    // Load environment variables from the root .env file
    dotenv.config({
        path: path.resolve(__dirname, '.env'),
    });
    console.log('Environment variables loaded.');
}

export default globalSetup;