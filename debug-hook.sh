#!/bin/bash

# Debug script to test AI review enforcement logic

echo "=== DEBUG AI REVIEW LOGIC ==="

# Simulate what the hook does
echo "// Testing mandatory AI review enforcement" >> src/core/Logger.ts

# Stage the file
git add src/core/Logger.ts

# Get modified files like the hook does
modified_files=$(git diff --cached --name-only)
has_test_files=false
has_source_changes=false

echo "Modified files:"
for file in $modified_files; do
    echo "  • $file"
    if [[ $file == *".test."* ]] || [[ $file == *".spec."* ]]; then
        has_test_files=true
        echo "    → Test file detected"
    fi
    if [[ $file == src/* ]] && [[ $file == *".ts" ]] && [[ $file != *".test."* ]] && [[ $file != *".spec."* ]]; then
        has_source_changes=true
        echo "    → Source change detected"
    fi
done

echo ""
echo "has_test_files: $has_test_files"
echo "has_source_changes: $has_source_changes"

# Check the condition
if [ "$has_source_changes" = true ]; then
    echo "✅ AI Review enforcement SHOULD be triggered"
else
    echo "❌ AI Review enforcement will NOT be triggered"
fi

# Clean up
git reset HEAD~0 > /dev/null 2>&1
git checkout src/core/Logger.ts > /dev/null 2>&1
