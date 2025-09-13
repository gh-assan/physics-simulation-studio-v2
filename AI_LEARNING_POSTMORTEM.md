# AI Learning Postmortem

This document tracks mistakes and lessons learned to improve future performance.

## 📚 **COMMON MISTAKES & CORRECT SOLUTIONS**


### **Entry 1 - Date: 2025-09-13**
**Issue:** I was not using the project's path aliases for imports.
**Root Cause:** I failed to use the defined path aliases in tsconfig.json and jest.config.js.
**Solution:** I will now use path aliases (e.g., @core, @plugins) for all new imports.
**Prevention:** I will always check for and use existing path aliases when adding new imports.

---

**Remember:**

