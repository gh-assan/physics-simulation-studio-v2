#!/usr/bin/env node
/**
 * validate-review-artifact.js
 * Validates AI self-review artifacts for completeness and approval status
 */

const fs = require('fs');
const path = require('path');

// Configuration
const REQUIRED_SECTIONS = [
  'Executive Summary',
  'Change Scope Analysis', 
  'Design Review',
  'Functionality Assessment',
  'Complexity Analysis',
  'Test Strategy',
  'Code Quality Standards',
  'Risk & Mitigation',
  'Metrics Impact Forecast',
  'Actionable Recommendations Matrix',
  'Approval Gate Decision'
];

const REQUIRED_SCORES = [
  'Design Quality',
  'Functionality', 
  'Complexity',
  'Test Strategy',
  'Code Quality',
  'Risk Management'
];

const MIN_OVERALL_SCORE = 24; // Out of 30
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

  // Check required sections
  console.log('📋 Checking required sections...');
  const missingSections = [];
  for (const section of REQUIRED_SECTIONS) {
    const sectionRegex = new RegExp(`##\\s*\\d*\\.?\\s*${section.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i');
    if (!sectionRegex.test(content)) {
      missingSections.push(section);
    }
  }
  
  if (missingSections.length > 0) {
    issues.push(`Missing sections: ${missingSections.join(', ')}`);
    isValid = false;
  } else {
    console.log('✅ All required sections present');
  }

  // Check for approval decision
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

  // Check scoring (if present)
  console.log('⭐ Checking scoring system...');
  const scoreMatches = content.match(/(\d+)\/30/);
  if (scoreMatches) {
    const overallScore = parseInt(scoreMatches[1]);
    if (overallScore < MIN_OVERALL_SCORE) {
      issues.push(`Overall score too low: ${overallScore}/30 (minimum: ${MIN_OVERALL_SCORE})`);
      isValid = false;
    } else {
      console.log(`✅ Overall score acceptable: ${overallScore}/30`);
    }
  } else {
    console.log('⚠️  No overall score found (optional but recommended)');
  }

  // Check for P1 blocking issues
  console.log('🚫 Checking for blocking issues...');
  const p1Section = content.match(/### P1.*?Blocking.*?(?=###|$)/is);
  if (p1Section && p1Section[0].includes('|') && !p1Section[0].includes('None') && !p1Section[0].includes('N/A')) {
    // Has table content that's not "None" or "N/A"
    const rows = p1Section[0].split('\n').filter(line => line.includes('|') && !line.includes('--'));
    if (rows.length > 2) { // Header + separator + at least one data row
      issues.push('P1 blocking issues present - must be resolved before implementation');
      isValid = false;
    }
  }

  // Check for basic content completeness
  console.log('📝 Checking content completeness...');
  const placeholderPatterns = [
    /\[.*?\]/g,  // [Placeholder text]
    /\{.*?\}/g,  // {Placeholder text}
    /TODO:|FIXME:|XXX:/gi,
    /\(TODO\)|TODO\s*:/gi
  ];

  let placeholderCount = 0;
  for (const pattern of placeholderPatterns) {
    const matches = content.match(pattern) || [];
    placeholderCount += matches.length;
  }

  if (placeholderCount > 5) { // Allow some placeholders for optional sections
    issues.push(`Too many placeholders/TODOs: ${placeholderCount} (indicates incomplete review)`);
    isValid = false;
  } else if (placeholderCount > 0) {
    console.log(`⚠️  ${placeholderCount} placeholders found (acceptable level)`);
  }

  // Check minimum content length (basic completeness heuristic)
  const wordCount = content.split(/\s+/).length;
  if (wordCount < 500) {
    issues.push(`Review too brief: ${wordCount} words (minimum ~500 for thorough review)`);
    isValid = false;
  } else {
    console.log(`✅ Content length adequate: ${wordCount} words`);
  }

  // Check for test strategy evidence
  if (!content.match(/test|Test|TEST/g) || content.match(/test|Test|TEST/g).length < 5) {
    issues.push('Insufficient test strategy discussion');
    isValid = false;
  }

  // Report results
  if (isValid) {
    console.log('✅ Review validation passed');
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