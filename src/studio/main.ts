import { Studio } from './Studio';

console.log('🚀 Starting Physics Simulation Studio...');

const studio = new Studio();

async function main() {
  try {
    console.log('📱 Initializing studio...');
    await studio.start();
    console.log('✅ Studio started successfully!');
  } catch (error) {
    console.error('❌ Failed to start studio:', error);
  }
}

void main();
