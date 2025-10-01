#!/usr/bin/env node

const fs = require('fs');
const { execSync } = require('child_process');

console.log('🔍 PRE-CHANGE SAFETY CHECK');
console.log('===========================');

// Step 1: Verify all protocol files exist
console.log('\n1. Checking protocol files...');
const requiredFiles = [
    'docs/protocols/tdd-protocol.md',
    'docs/protocols/change-safety.md',
    'docs/protocols/rollback-strategy.md'
];

for (const file of requiredFiles) {
    if (!fs.existsSync(file)) {
        console.error(`❌ Missing protocol file: ${file}`);
        process.exit(1);
    }
    console.log(`✅ ${file}`);
}

// Step 2: Check git status
console.log('\n2. Checking git status...');
try {
    const gitStatus = execSync('git status --porcelain', { encoding: 'utf8' });
    if (gitStatus.trim()) {
        console.warn('⚠️  You have uncommitted changes:');
        console.log(gitStatus);
        console.warn('Consider committing current work before making new changes.');
    } else {
        console.log('✅ Working directory clean');
    }
} catch (error) {
    console.warn('⚠️  Could not check git status');
}

// Step 3: (Optional) Quick biome check (non-blocking by default)
console.log('\n3. Quick biome scan (non-blocking)...');
try {
    execSync('npx biome check .', { stdio: 'pipe' });
    console.log('✅ Biome scan clean');
} catch (error) {
    console.warn('⚠️  Biome reported issues (will not block pre-change). Run `npm run quality:fix` soon.');
}

const runTests = process.env.PRE_CHANGE_RUN_TESTS === '1';
const runBuild = process.env.PRE_CHANGE_RUN_BUILD === '1';

if (runTests) {
    console.log('\n4. Establishing test baseline (requested via PRE_CHANGE_RUN_TESTS=1)...');
    try {
        execSync('npm test', { stdio: 'inherit' });
        console.log('✅ All tests passing - baseline established');
    } catch (error) {
        console.error('❌ Tests are currently failing!');
        process.exit(1);
    }
} else {
    console.log('\n4. Skipping test baseline (set PRE_CHANGE_RUN_TESTS=1 to include)');
}

if (runBuild) {
    console.log('\n5. Checking build status (requested via PRE_CHANGE_RUN_BUILD=1)...');
    try {
        execSync('npm run build', { stdio: 'pipe' });
        console.log('✅ Build successful');
    } catch (error) {
        console.error('❌ Build is currently failing!');
        process.exit(1);
    }
} else {
    console.log('\n5. Skipping build check (set PRE_CHANGE_RUN_BUILD=1 to include)');
}

// Step 6: Display reminder checklist
console.log('\n📋 REMINDER CHECKLIST:');
console.log('Before making changes, ensure you:');
console.log('□ Understand what you\'re changing and why');
console.log('□ Have written a failing test for desired behavior');
console.log('□ Know exactly which files will be modified');
console.log('□ Have a rollback plan if changes fail');
console.log('□ Will make one small change at a time');
console.log('□ Will test after each change');

console.log('\n🛡️  You are ready to make changes safely!');
console.log('Remember: Test First, Change Small, Validate Always');
process.exit(0);
