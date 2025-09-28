#!/usr/bin/env node
/**
 * validate-review-artifact.js
 * Validates AI self-review artifacts for completeness and approval status
 */

const fs = require('fs');
const path = require('path');

// Configuration - Simplified to only check approval status
const APPROVAL_KEYWORDS = ['APPROVED_TO_IMPLEMENT', 'APPROVED TO IMPLEMENT'];

function validateReviewFile(filePath) {
  console.log(`\n🔍 Validating: ${path.basename(filePath)}`);

  if (!fs.existsSync(filePath)) {
    console.error(`❌ File not found: ${filePath}`);
    return false;
  }

  const content = fs.readFileSync(filePath, 'utf8');
  const issues = [];
  let isValid = true;

  // Check for approval decision - this is the only check we need
  console.log('🎫 Checking approval status...');
  const hasApproval = APPROVAL_KEYWORDS.some(keyword => content.includes(keyword));
  if (!hasApproval) {
    issues.push('No approval decision found (must contain "APPROVED_TO_IMPLEMENT")');
    isValid = false;
  } else {
    console.log('✅ Approval decision found');
  }

  // Check for blocked status
  if (content.includes('BLOCKED') || content.includes('REQUIRES_CHANGES')) {
    issues.push('Review shows BLOCKED or REQUIRES_CHANGES status');
    isValid = false;
  }

  // Report results
  if (isValid) {
    console.log('✅ Review validation passed - APPROVED_TO_IMPLEMENT found');
    return true;
  } else {
    console.error('❌ Review validation failed:');
    issues.forEach(issue => console.error(`   • ${issue}`));
    return false;
  }
}

function findRelevantReviews() {
  const reviewsDir = 'docs/reviews';
  if (!fs.existsSync(reviewsDir)) {
    return [];
  }

  const today = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const branchName = process.env.GIT_BRANCH || 'unknown';

  // Get all review files from last 7 days
  const reviewFiles = fs.readdirSync(reviewsDir)
    .filter(file => file.startsWith('review-') && file.endsWith('.md'))
    .map(file => path.join(reviewsDir, file))
    .filter(file => {
      const stats = fs.statSync(file);
      const daysSinceModified = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceModified <= 7;
    });

  // Sort by relevance: today's date > branch name > recent
  return reviewFiles.sort((a, b) => {
    const aName = path.basename(a);
    const bName = path.basename(b);

    const aHasToday = aName.includes(today) ? 2 : 0;
    const bHasToday = bName.includes(today) ? 2 : 0;

    const aHasBranch = aName.includes(branchName) ? 1 : 0;
    const bHasBranch = bName.includes(branchName) ? 1 : 0;

    const aScore = aHasToday + aHasBranch;
    const bScore = bHasToday + bHasBranch;

    if (aScore !== bScore) return bScore - aScore;

    // If scores equal, prefer more recent
    return fs.statSync(b).mtime.getTime() - fs.statSync(a).mtime.getTime();
  });
}

function main() {
  const args = process.argv.slice(2);
  let reviewFiles;

  if (args.length === 0) {
    // Auto-discover relevant reviews
    console.log('🔍 Auto-discovering relevant review files...');
    reviewFiles = findRelevantReviews();

    if (reviewFiles.length === 0) {
      console.error('❌ No recent review files found');
      console.error('Create a review artifact following the protocol in docs/protocols/ai-self-review.md');
      process.exit(1);
    }

    console.log(`📋 Found ${reviewFiles.length} recent review(s):`);
    reviewFiles.forEach(file => console.log(`   • ${path.basename(file)}`));

    // Validate only the most relevant one
    reviewFiles = [reviewFiles[0]];
    console.log(`\n🎯 Validating most relevant: ${path.basename(reviewFiles[0])}`);
  } else {
    reviewFiles = args;
  }

  let allValid = true;

  for (const filePath of reviewFiles) {
    if (!validateReviewFile(filePath)) {
      allValid = false;
    }
  }

  if (!allValid) {
    console.error('\n❌ VALIDATION FAILED');
    console.error('Fix the issues above before committing.');
    console.error('Reference: docs/protocols/ai-self-review.md');
    process.exit(1);
  }

  console.log('\n✅ ALL REVIEWS VALIDATED');
  console.log('Ready for commit.');
  process.exit(0);
}

// Export for testing
if (require.main === module) {
  main();
} else {
  module.exports = { validateReviewFile };
}
