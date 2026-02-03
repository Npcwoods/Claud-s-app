/**
 * Telegram Bot Authentication Script
 *
 * Run this during setup to verify Telegram bot token and get bot information.
 *
 * Usage: npx tsx src/telegram-auth.ts
 */

import { Telegraf } from 'telegraf';
import fs from 'fs';
import path from 'path';
import readline from 'readline';

const AUTH_DIR = './store/auth';
const TOKEN_FILE = path.join(AUTH_DIR, 'telegram-token.txt');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query: string): Promise<string> {
  return new Promise(resolve => rl.question(query, resolve));
}

async function authenticate(): Promise<void> {
  fs.mkdirSync(AUTH_DIR, { recursive: true });

  // Check if token already exists
  if (fs.existsSync(TOKEN_FILE)) {
    console.log('✓ Telegram bot token already exists');
    console.log('  To re-authenticate, delete the store/auth/telegram-token.txt file and run again.\n');

    const existingToken = fs.readFileSync(TOKEN_FILE, 'utf-8').trim();

    try {
      const bot = new Telegraf(existingToken);
      const botInfo = await bot.telegram.getMe();
      console.log('✓ Bot verified successfully!');
      console.log(`  Bot name: @${botInfo.username}`);
      console.log(`  Bot ID: ${botInfo.id}\n`);
      process.exit(0);
    } catch (err: any) {
      console.log('✗ Existing token is invalid. Please enter a new one.\n');
    }
  }

  console.log('Telegram Bot Setup\n');
  console.log('To get a bot token:');
  console.log('  1. Open Telegram and search for @BotFather');
  console.log('  2. Send /newbot and follow the instructions');
  console.log('  3. Copy the bot token (looks like: 123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11)\n');

  const token = await question('Enter your Telegram bot token: ');

  if (!token || token.trim().length === 0) {
    console.log('\n✗ No token provided. Please try again.');
    rl.close();
    process.exit(1);
  }

  console.log('\nVerifying bot token...');

  try {
    const bot = new Telegraf(token.trim());
    const botInfo = await bot.telegram.getMe();

    // Save token to file
    fs.writeFileSync(TOKEN_FILE, token.trim(), 'utf-8');

    console.log('\n✓ Successfully authenticated with Telegram!');
    console.log(`  Bot name: @${botInfo.username}`);
    console.log(`  Bot ID: ${botInfo.id}`);
    console.log(`  Token saved to: ${TOKEN_FILE}`);
    console.log('\n  You can now start the NanoClaw service.\n');
    console.log('  To use the bot:');
    console.log(`    1. Search for @${botInfo.username} in Telegram`);
    console.log('    2. Send /start to begin a conversation');
    console.log('    3. Add the bot to any group where you want to use it\n');

    rl.close();
    process.exit(0);
  } catch (err: any) {
    console.log('\n✗ Authentication failed:', err.message);
    console.log('  Please check your bot token and try again.\n');
    rl.close();
    process.exit(1);
  }
}

authenticate().catch((err) => {
  console.error('Authentication failed:', err.message);
  rl.close();
  process.exit(1);
});
