# Task 40 – Application Startup Error Handling & Detection

**Status**: 📋 Planning  
**Owner**: GitHub Copilot  
**Priority**: 🔴 HIGH - Blocking user experience  
**Target Branch**: `task-40-startup-error-handling`  
**Document Date**: 2025-11-04  
**Breaking Change**: ❌ NO - Improves existing error handling  
**Risk Level**: 🟢 LOW (Additive error handling only)

---

## � Initial Investigation (2025-11-04)

**Reported Issue**: Application stuck on "Loading Physics Simulation Studio..." - does not complete loading.

**Investigation Steps**:
1. ✅ Checked dev server - Running on port 5174 (port 5173 was in use)
2. ✅ Checked TypeScript compilation - No errors
3. ✅ Checked file structure - All plugins and descriptors present
4. ✅ Checked main.ts error handling - Present but doesn't update UI
5. ✅ Checked bootstrap.ts - Silent failure handling (catches but continues)

**Findings**:
- **Server is running correctly**: Vite dev server is healthy
- **No build errors**: TypeScript compiles successfully
- **Loading screen never removed**: No code path removes `.loading` element on success
- **Error handling present but silent**: Errors logged to console only, not shown to user
- **Need to check browser console**: Actual error may be visible there

**Likely Root Causes**:
1. **Loading Screen Not Removed**: Even on successful init, loading div stays visible
2. **Runtime Error During Initialization**: Plugin registration or physics init may be failing silently
3. **Missing DOM Manipulation**: `Studio.start()` succeeds but UI never updates

**Immediate Fix Needed**:
- Add `errorHandler.showSuccess()` call after successful `studio.start()`
- Update DOM to remove loading screen
- Add visible error messages for failures

---

## �📊 Executive Summary

**Problem**: Application shows "Loading Physics Simulation Studio..." indefinitely when startup fails. No error messages visible to user, requiring console inspection to debug.

**Current Behavior**:
- Loading screen remains visible forever on startup failure
- No user-facing error messages
- Silent failures in plugin registration and initialization
- Difficult to diagnose issues without dev tools

**Root Causes Identified**:
1. **No UI Error Feedback**: `main.ts` catches errors but doesn't update DOM
2. **Silent Plugin Failures**: Plugin registration failures logged but don't halt initialization
3. **Missing Initialization Timeout**: No timeout to detect hung initialization
4. **No Health Checks**: No way to verify critical services are working
5. **Loading Screen Never Removed**: No success path to remove loading indicator

**Goal**: Robust startup error handling with clear user feedback and comprehensive integration tests

**Estimated Effort**: 2-3 days
- Phase 1: Error UI & Feedback (0.5 days)
- Phase 2: Health Checks & Validation (1 day)
- Phase 3: Integration Tests (1 day)
- Phase 4: Documentation (0.5 days)

**Expected Impact**:
- User sees clear error messages on startup failure
- Timeout protection prevents infinite loading
- Integration tests catch startup failures in CI/CD
- Better diagnostics for production issues
- Graceful degradation when non-critical services fail

---

## 🔍 Problem Analysis

### Current Startup Flow

```
index.html (Loading screen visible)
    ↓
main.ts → studio.start()
    ↓
Studio.start() → bootstrapCore()
    ↓
bootstrapCore() → physics init, plugin registration
    ↓
[IF SUCCESS] → Loading screen NEVER removed ❌
[IF FAILURE] → Error logged, loading screen stays ❌
```

### Issues Found

#### 1. main.ts Error Handling (src/studio/main.ts)
```typescript
async function main() {
  try {
    logger.info("📱 Initializing studio...");
    await studio.start();
    logger.info("✅ Studio started successfully!");
  } catch (error) {
    logger.error("❌ Failed to start studio:", error);
    // ❌ Error only goes to console, not visible to user
  }
}
```

**Problems**:
- ✅ Error is caught and logged
- ❌ No DOM update to show error to user
- ❌ Loading screen never replaced with error UI
- ❌ No retry mechanism
- ❌ No graceful degradation

#### 2. Bootstrap Silent Failures (src/studio/bootstrap.ts)

```typescript
export async function bootstrapCore(studio: Studio) {
  // Physics initialization
  try {
    if (studio.physics) {
      await studio.physics.init();
      // ❌ If this fails, continues anyway
    }
  } catch (error) {
    logger.error("Studio: Failed to initialize physics/plugin registry (bootstrap)", error);
    // ❌ Logs but doesn't propagate error
    // ❌ Application continues in broken state
  }

  // Plugin registration
  try {
    const reg: any = (studio as any)._pluginRegistry;
    if (reg?.registerGenerated) {
      reg.registerGenerated(GENERATED_PLUGINS);
      // ❌ Individual plugin failures are swallowed
    }
  } catch (e) {
    logger.error("Studio: Static plugin registration failed (bootstrap)", e);
    // ❌ Doesn't propagate failure
  }
}
```

**Problems**:
- ✅ Try/catch blocks present
- ❌ Errors logged but not propagated
- ❌ No validation of critical vs optional services
- ❌ Application continues in partially initialized state
- ❌ No rollback on failure

#### 3. Plugin Registration Silent Failures (src/core/PluginRegistry.ts)

```typescript
public registerPlugin(plugin: ISimulationPlugin): void {
  this.plugins.push(plugin);
  const bag = this.getServiceBag();
  
  if (typeof (plugin as any).registerWithServices === "function") {
    try {
      (plugin as any).registerWithServices(bag);
    } catch (e) {
      const pluginName = plugin.getName?.() ?? "unknown plugin";
      this.studio.logger.warn?.(`PluginRegistry: plugin.registerWithServices threw for ${pluginName}`, e);
      // ❌ Plugin added to list even though registration failed
      // ❌ Only a warning, not an error
    }
  }
}
```

**Problems**:
- ❌ Failed plugins still added to registry
- ❌ Warnings instead of errors
- ❌ No health check after registration
- ❌ No way to know if critical plugins failed

#### 4. No Loading Screen Removal

```html
<!-- index.html -->
<div id="app">
    <div class="loading">Loading Physics Simulation Studio...</div>
    <button id="start-sim-btn" ...>Start Simulation</button>
</div>
```

**Problems**:
- ❌ No code path removes loading screen on success
- ❌ No code path replaces loading screen with error message
- ❌ Button visible during loading (confusing UX)

---

## 🗺️ Implementation Plan

### Phase 1: Error UI & Feedback (0.5 days)

#### 1.1: Create Error Display System

**File**: `src/studio/StartupErrorHandler.ts` (NEW)

```typescript
/**
 * StartupErrorHandler - Manages startup error display and user feedback
 * 
 * Responsibilities:
 * - Show loading state
 * - Display error messages
 * - Provide retry mechanism
 * - Show detailed diagnostics (expandable)
 */
export class StartupErrorHandler {
  private loadingElement: HTMLElement | null = null;
  private appElement: HTMLElement | null = null;
  
  constructor() {
    this.loadingElement = document.querySelector('.loading');
    this.appElement = document.getElementById('app');
  }
  
  /**
   * Update loading message (e.g., "Initializing physics...")
   */
  updateLoadingMessage(message: string): void {
    if (this.loadingElement) {
      this.loadingElement.textContent = message;
    }
  }
  
  /**
   * Show success and remove loading screen
   */
  showSuccess(): void {
    if (this.loadingElement) {
      this.loadingElement.remove();
    }
  }
  
  /**
   * Show error message to user with details and retry option
   */
  showError(error: Error, context?: {
    phase?: string;
    details?: string[];
    canRetry?: boolean;
  }): void {
    if (!this.appElement) return;
    
    // Create error UI
    const errorHtml = `
      <div class="startup-error">
        <div class="error-icon">⚠️</div>
        <h2>Failed to Start Application</h2>
        <p class="error-message">${this.escapeHtml(error.message)}</p>
        ${context?.phase ? `<p class="error-phase">During: ${this.escapeHtml(context.phase)}</p>` : ''}
        
        ${context?.details && context.details.length > 0 ? `
          <details class="error-details">
            <summary>Technical Details</summary>
            <ul>
              ${context.details.map(d => `<li>${this.escapeHtml(d)}</li>`).join('')}
            </ul>
          </details>
        ` : ''}
        
        <div class="error-stack">
          <details>
            <summary>Stack Trace</summary>
            <pre>${this.escapeHtml(error.stack || 'No stack trace available')}</pre>
          </details>
        </div>
        
        ${context?.canRetry !== false ? `
          <button class="retry-btn" onclick="window.location.reload()">
            Retry
          </button>
        ` : ''}
        
        <p class="error-help">
          If the problem persists:
          <ul>
            <li>Check the browser console (F12) for more details</li>
            <li>Clear browser cache and reload</li>
            <li>Report the issue with the stack trace above</li>
          </ul>
        </p>
      </div>
    `;
    
    // Replace loading screen with error
    this.appElement.innerHTML = errorHtml;
  }
  
  /**
   * Show timeout error (special case)
   */
  showTimeout(timeoutMs: number): void {
    const error = new Error(
      `Application failed to initialize within ${timeoutMs / 1000} seconds`
    );
    
    this.showError(error, {
      phase: 'Initialization Timeout',
      details: [
        'The application took too long to start',
        'This might indicate a network issue or a problem with required resources',
        'Check your internet connection and try again'
      ],
      canRetry: true
    });
  }
  
  private escapeHtml(str: string): string {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}
```

**CSS Additions** (in `index.html`):
```css
.startup-error {
  max-width: 600px;
  margin: 50px auto;
  padding: 30px;
  background: #2a2a2a;
  border-radius: 8px;
  border-left: 4px solid #ff4444;
}

.error-icon {
  font-size: 48px;
  text-align: center;
  margin-bottom: 20px;
}

.error-message {
  font-size: 18px;
  color: #ff6666;
  margin: 15px 0;
}

.error-phase {
  color: #999;
  font-size: 14px;
  margin: 10px 0;
}

.error-details {
  margin: 20px 0;
  padding: 15px;
  background: #1a1a1a;
  border-radius: 4px;
}

.error-details summary {
  cursor: pointer;
  font-weight: bold;
  margin-bottom: 10px;
}

.error-details ul {
  margin: 10px 0 0 20px;
}

.error-stack {
  margin: 20px 0;
}

.error-stack pre {
  background: #1a1a1a;
  padding: 15px;
  border-radius: 4px;
  overflow-x: auto;
  font-size: 12px;
  max-height: 300px;
  overflow-y: auto;
}

.retry-btn {
  background: #4CAF50;
  color: white;
  border: none;
  padding: 12px 24px;
  font-size: 16px;
  border-radius: 4px;
  cursor: pointer;
  margin: 20px 0;
}

.retry-btn:hover {
  background: #45a049;
}

.error-help {
  margin-top: 30px;
  padding-top: 20px;
  border-top: 1px solid #444;
  color: #aaa;
  font-size: 14px;
}

.error-help ul {
  margin: 10px 0 0 20px;
}
```

#### 1.2: Update main.ts with Error Handler

**File**: `src/studio/main.ts`

```typescript
import { Logger } from "../core/Logger";
import { Studio } from "./Studio";
import { StartupErrorHandler } from "./StartupErrorHandler";

const logger = new Logger();
const errorHandler = new StartupErrorHandler();

// Timeout protection
const STARTUP_TIMEOUT_MS = 30000; // 30 seconds

async function main() {
  let timeoutId: number | undefined;
  
  try {
    logger.info("🚀 Starting Simulation Studio...");
    
    // Set timeout to catch hung initialization
    const timeoutPromise = new Promise<never>((_, reject) => {
      timeoutId = window.setTimeout(() => {
        reject(new Error(`Startup timeout after ${STARTUP_TIMEOUT_MS}ms`));
      }, STARTUP_TIMEOUT_MS);
    });
    
    // Race between startup and timeout
    const studio = new Studio();
    
    errorHandler.updateLoadingMessage("Initializing physics engine...");
    
    await Promise.race([
      studio.start(),
      timeoutPromise
    ]);
    
    // Success!
    clearTimeout(timeoutId);
    logger.info("✅ Studio started successfully!");
    errorHandler.showSuccess();
    
    // Make studio available globally for debugging
    (window as any).__studio = studio;
    
  } catch (error) {
    // Clear timeout if set
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
    
    logger.error("❌ Failed to start studio:", error);
    
    // Determine error context
    const errorObj = error as Error;
    const isTimeout = errorObj.message.includes('timeout');
    
    if (isTimeout) {
      errorHandler.showTimeout(STARTUP_TIMEOUT_MS);
    } else {
      errorHandler.showError(errorObj, {
        phase: 'Application Startup',
        details: extractErrorDetails(errorObj),
        canRetry: true
      });
    }
  }
}

/**
 * Extract useful debugging details from error
 */
function extractErrorDetails(error: Error): string[] {
  const details: string[] = [];
  
  // Check for common error patterns
  if (error.message.includes('RenderingContext')) {
    details.push('Graphics initialization failed');
    details.push('Check if WebGL is supported in your browser');
  }
  
  if (error.message.includes('physics')) {
    details.push('Physics engine initialization failed');
    details.push('This might be a WASM loading issue');
  }
  
  if (error.message.includes('plugin')) {
    details.push('Plugin registration failed');
    details.push('One or more simulation plugins failed to load');
  }
  
  // Add error name if different from "Error"
  if (error.name && error.name !== 'Error') {
    details.push(`Error type: ${error.name}`);
  }
  
  return details;
}

void main();
```

**Test File**: `test/studio/StartupErrorHandler.test.ts`

```typescript
import { StartupErrorHandler } from '@studio/StartupErrorHandler';

describe('StartupErrorHandler', () => {
  let handler: StartupErrorHandler;
  let appElement: HTMLElement;
  
  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="app">
        <div class="loading">Loading...</div>
      </div>
    `;
    
    handler = new StartupErrorHandler();
    appElement = document.getElementById('app')!;
  });
  
  afterEach(() => {
    document.body.innerHTML = '';
  });
  
  describe('updateLoadingMessage', () => {
    it('updates loading text', () => {
      handler.updateLoadingMessage('Initializing physics...');
      const loading = document.querySelector('.loading');
      expect(loading?.textContent).toBe('Initializing physics...');
    });
  });
  
  describe('showSuccess', () => {
    it('removes loading screen', () => {
      handler.showSuccess();
      const loading = document.querySelector('.loading');
      expect(loading).toBeNull();
    });
  });
  
  describe('showError', () => {
    it('displays error message', () => {
      const error = new Error('Test error');
      handler.showError(error);
      
      expect(appElement.innerHTML).toContain('Failed to Start Application');
      expect(appElement.innerHTML).toContain('Test error');
    });
    
    it('displays error phase', () => {
      const error = new Error('Test error');
      handler.showError(error, { phase: 'Plugin Loading' });
      
      expect(appElement.innerHTML).toContain('During: Plugin Loading');
    });
    
    it('displays technical details', () => {
      const error = new Error('Test error');
      handler.showError(error, {
        details: ['Detail 1', 'Detail 2']
      });
      
      expect(appElement.innerHTML).toContain('Technical Details');
      expect(appElement.innerHTML).toContain('Detail 1');
      expect(appElement.innerHTML).toContain('Detail 2');
    });
    
    it('shows retry button by default', () => {
      const error = new Error('Test error');
      handler.showError(error);
      
      expect(appElement.innerHTML).toContain('Retry');
    });
    
    it('hides retry button when canRetry is false', () => {
      const error = new Error('Test error');
      handler.showError(error, { canRetry: false });
      
      expect(appElement.innerHTML).not.toContain('retry-btn');
    });
    
    it('escapes HTML in error messages', () => {
      const error = new Error('<script>alert("xss")</script>');
      handler.showError(error);
      
      expect(appElement.innerHTML).toContain('&lt;script&gt;');
      expect(appElement.innerHTML).not.toContain('<script>alert');
    });
  });
  
  describe('showTimeout', () => {
    it('displays timeout error', () => {
      handler.showTimeout(30000);
      
      expect(appElement.innerHTML).toContain('failed to initialize within 30 seconds');
      expect(appElement.innerHTML).toContain('Initialization Timeout');
    });
  });
});
```

**Acceptance Criteria**:
- ✅ Error UI shows clear user-facing messages
- ✅ Stack trace available in expandable section
- ✅ Retry button reloads page
- ✅ HTML injection prevented (XSS safe)
- ✅ Timeout protection works
- ✅ All tests pass (≥95% coverage)

---

### Phase 2: Health Checks & Validation (1 day)

#### 2.1: Create Startup Health Check System

**File**: `src/studio/StartupHealthCheck.ts` (NEW)

```typescript
/**
 * StartupHealthCheck - Validates critical services during startup
 * 
 * Checks:
 * - Physics engine initialized
 * - Rendering context available
 * - Critical plugins loaded
 * - Event bus working
 * - World created
 */
export interface HealthCheckResult {
  name: string;
  success: boolean;
  error?: Error;
  details?: string;
  critical: boolean; // If true, failure blocks startup
}

export class StartupHealthCheck {
  private results: HealthCheckResult[] = [];
  
  constructor(private studio: Studio) {}
  
  /**
   * Run all health checks
   * Returns array of results
   */
  async runAll(): Promise<HealthCheckResult[]> {
    this.results = [];
    
    // Critical checks
    await this.checkWorld();
    await this.checkEventBus();
    await this.checkRenderingContext();
    await this.checkPhysicsEngine();
    await this.checkPluginRegistry();
    
    // Optional checks
    await this.checkScheduler();
    await this.checkUI();
    
    return this.results;
  }
  
  /**
   * Get only failed checks
   */
  getFailures(): HealthCheckResult[] {
    return this.results.filter(r => !r.success);
  }
  
  /**
   * Check if any critical checks failed
   */
  hasCriticalFailures(): boolean {
    return this.results.some(r => r.critical && !r.success);
  }
  
  /**
   * Get summary string for logging/display
   */
  getSummary(): string {
    const total = this.results.length;
    const passed = this.results.filter(r => r.success).length;
    const failed = total - passed;
    const critical = this.results.filter(r => r.critical && !r.success).length;
    
    return `Health Check: ${passed}/${total} passed${critical > 0 ? ` (${critical} critical failures)` : ''}`;
  }
  
  // Individual health checks
  
  private async checkWorld(): Promise<void> {
    try {
      if (!this.studio.world) {
        throw new Error('World not initialized');
      }
      
      // Verify world has basic functionality
      const entities = this.studio.world.getEntities();
      if (!Array.isArray(entities)) {
        throw new Error('World.getEntities() not working');
      }
      
      this.results.push({
        name: 'ECS World',
        success: true,
        critical: true,
        details: `${entities.length} entities`
      });
    } catch (error) {
      this.results.push({
        name: 'ECS World',
        success: false,
        critical: true,
        error: error as Error
      });
    }
  }
  
  private async checkEventBus(): Promise<void> {
    try {
      if (!this.studio.eventBus) {
        throw new Error('EventBus not initialized');
      }
      
      // Test publish/subscribe
      let testReceived = false;
      const unsub = this.studio.eventBus.subscribe('__health_check__' as any, () => {
        testReceived = true;
      });
      
      this.studio.eventBus.publish('__health_check__' as any, {});
      unsub();
      
      if (!testReceived) {
        throw new Error('EventBus publish/subscribe not working');
      }
      
      this.results.push({
        name: 'Event Bus',
        success: true,
        critical: true,
        details: 'Pub/sub working'
      });
    } catch (error) {
      this.results.push({
        name: 'Event Bus',
        success: false,
        critical: true,
        error: error as Error
      });
    }
  }
  
  private async checkRenderingContext(): Promise<void> {
    try {
      if (!this.studio.rendering) {
        throw new Error('RenderingContext not initialized');
      }
      
      // Check critical properties
      if (!this.studio.rendering.scene) {
        throw new Error('Scene not available');
      }
      
      if (!this.studio.rendering.camera) {
        throw new Error('Camera not available');
      }
      
      this.results.push({
        name: 'Rendering Context',
        success: true,
        critical: true,
        details: 'Scene and camera available'
      });
    } catch (error) {
      this.results.push({
        name: 'Rendering Context',
        success: false,
        critical: true,
        error: error as Error
      });
    }
  }
  
  private async checkPhysicsEngine(): Promise<void> {
    try {
      if (!this.studio.physics) {
        throw new Error('Physics engine not initialized');
      }
      
      // Verify physics is initialized
      const gravity = this.studio.physics.getGravity();
      if (!gravity || typeof gravity.y !== 'number') {
        throw new Error('Physics engine not properly initialized');
      }
      
      this.results.push({
        name: 'Physics Engine',
        success: true,
        critical: true,
        details: `Gravity: ${gravity.y}`
      });
    } catch (error) {
      this.results.push({
        name: 'Physics Engine',
        success: false,
        critical: true,
        error: error as Error
      });
    }
  }
  
  private async checkPluginRegistry(): Promise<void> {
    try {
      const registry = this.studio.pluginRegistry;
      
      if (!registry) {
        throw new Error('PluginRegistry not initialized');
      }
      
      const plugins = registry.getPlugins();
      
      if (!Array.isArray(plugins)) {
        throw new Error('PluginRegistry.getPlugins() not working');
      }
      
      if (plugins.length === 0) {
        throw new Error('No plugins registered');
      }
      
      this.results.push({
        name: 'Plugin Registry',
        success: true,
        critical: true,
        details: `${plugins.length} plugins loaded`
      });
    } catch (error) {
      this.results.push({
        name: 'Plugin Registry',
        success: false,
        critical: true,
        error: error as Error
      });
    }
  }
  
  private async checkScheduler(): Promise<void> {
    try {
      const scheduler = this.studio.getRuntimeScheduler();
      
      if (!scheduler) {
        throw new Error('RuntimeScheduler not available');
      }
      
      this.results.push({
        name: 'Runtime Scheduler',
        success: true,
        critical: false,
        details: 'Available'
      });
    } catch (error) {
      this.results.push({
        name: 'Runtime Scheduler',
        success: false,
        critical: false,
        error: error as Error
      });
    }
  }
  
  private async checkUI(): Promise<void> {
    try {
      if (!this.studio.ui) {
        throw new Error('UIManager not initialized');
      }
      
      this.results.push({
        name: 'UI Manager',
        success: true,
        critical: false,
        details: 'Available'
      });
    } catch (error) {
      this.results.push({
        name: 'UI Manager',
        success: false,
        critical: false,
        error: error as Error
      });
    }
  }
}
```

#### 2.2: Integrate Health Checks into Startup

**Update**: `src/studio/main.ts`

```typescript
import { StartupHealthCheck } from "./StartupHealthCheck";

async function main() {
  let timeoutId: number | undefined;
  
  try {
    logger.info("🚀 Starting Simulation Studio...");
    
    // ... timeout setup ...
    
    const studio = new Studio();
    
    errorHandler.updateLoadingMessage("Initializing physics engine...");
    await Promise.race([
      studio.start(),
      timeoutPromise
    ]);
    
    clearTimeout(timeoutId);
    
    // Run health checks before declaring success
    errorHandler.updateLoadingMessage("Running health checks...");
    const healthCheck = new StartupHealthCheck(studio);
    const results = await healthCheck.runAll();
    
    logger.info(healthCheck.getSummary());
    
    // Log all results
    for (const result of results) {
      if (result.success) {
        logger.info(`✅ ${result.name}: ${result.details || 'OK'}`);
      } else {
        logger.error(`❌ ${result.name}: ${result.error?.message}`);
      }
    }
    
    // Check for critical failures
    if (healthCheck.hasCriticalFailures()) {
      const failures = healthCheck.getFailures().filter(r => r.critical);
      const error = new Error(
        `Critical health checks failed: ${failures.map(f => f.name).join(', ')}`
      );
      
      errorHandler.showError(error, {
        phase: 'Health Check',
        details: failures.map(f => 
          `${f.name}: ${f.error?.message || 'Unknown error'}`
        )
      });
      
      return;
    }
    
    // Success!
    logger.info("✅ Studio started successfully!");
    errorHandler.showSuccess();
    
    (window as any).__studio = studio;
    
  } catch (error) {
    // ... error handling ...
  }
}
```

**Test File**: `test/studio/StartupHealthCheck.test.ts`

```typescript
describe('StartupHealthCheck', () => {
  let studio: Studio;
  let healthCheck: StartupHealthCheck;
  
  beforeEach(async () => {
    studio = new Studio();
    await studio.start();
    healthCheck = new StartupHealthCheck(studio);
  });
  
  it('runs all health checks', async () => {
    const results = await healthCheck.runAll();
    expect(results.length).toBeGreaterThan(0);
  });
  
  it('detects world availability', async () => {
    await healthCheck.runAll();
    const worldCheck = healthCheck['results'].find(r => r.name === 'ECS World');
    expect(worldCheck?.success).toBe(true);
  });
  
  it('detects event bus availability', async () => {
    await healthCheck.runAll();
    const ebCheck = healthCheck['results'].find(r => r.name === 'Event Bus');
    expect(ebCheck?.success).toBe(true);
  });
  
  it('identifies critical failures', async () => {
    // Break world
    (studio as any).world = null;
    
    await healthCheck.runAll();
    expect(healthCheck.hasCriticalFailures()).toBe(true);
  });
  
  it('generates summary', async () => {
    await healthCheck.runAll();
    const summary = healthCheck.getSummary();
    expect(summary).toContain('Health Check:');
    expect(summary).toContain('passed');
  });
});
```

**Acceptance Criteria**:
- ✅ All critical services validated
- ✅ Health checks run before declaring success
- ✅ Critical failures block application startup
- ✅ Non-critical failures logged but don't block
- ✅ Clear health check summary in logs
- ✅ All tests pass (≥90% coverage)

---

### Phase 3: Integration Tests (1 day)

#### 3.1: Startup Integration Test Suite

**File**: `test/integration/startup-error-handling.test.ts` (NEW)

```typescript
import { Studio } from '@studio/Studio';
import { StartupHealthCheck } from '@studio/StartupHealthCheck';
import { StartupErrorHandler } from '@studio/StartupErrorHandler';

describe('Startup Error Handling Integration', () => {
  describe('Normal Startup', () => {
    it('initializes successfully with all services', async () => {
      const studio = new Studio();
      await studio.start();
      
      const healthCheck = new StartupHealthCheck(studio);
      const results = await healthCheck.runAll();
      
      expect(healthCheck.hasCriticalFailures()).toBe(false);
      expect(studio.world).toBeDefined();
      expect(studio.physics).toBeDefined();
      expect(studio.rendering).toBeDefined();
    });
    
    it('loads all plugins successfully', async () => {
      const studio = new Studio();
      await studio.start();
      
      const plugins = studio.pluginRegistry.getPlugins();
      expect(plugins.length).toBeGreaterThan(0);
      
      // Verify each plugin has systems
      for (const plugin of plugins) {
        const systems = plugin.getSystems();
        expect(systems).toBeDefined();
        expect(Array.isArray(systems)).toBe(true);
      }
    });
  });
  
  describe('Error Scenarios', () => {
    it('handles missing physics engine gracefully', async () => {
      // This should work - physics is optional
      const studio = new Studio(undefined);
      await studio.start();
      
      expect(studio.physics).toBeDefined(); // Auto-loaded
    });
    
    it('detects broken rendering context', async () => {
      const studio = new Studio();
      (studio as any).rendering = null;
      
      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();
      
      expect(healthCheck.hasCriticalFailures()).toBe(true);
      const failures = healthCheck.getFailures();
      expect(failures.some(f => f.name === 'Rendering Context')).toBe(true);
    });
    
    it('detects broken world', async () => {
      const studio = new Studio();
      (studio as any).world = null;
      
      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();
      
      expect(healthCheck.hasCriticalFailures()).toBe(true);
    });
    
    it('detects plugin registration failures', async () => {
      const studio = new Studio();
      
      // Mock plugin registry to simulate failure
      const mockRegistry = {
        getPlugins: jest.fn().mockReturnValue([]),
        isReady: jest.fn().mockReturnValue(false)
      };
      (studio as any)._pluginRegistry = mockRegistry;
      
      const healthCheck = new StartupHealthCheck(studio);
      await healthCheck.runAll();
      
      expect(healthCheck.hasCriticalFailures()).toBe(true);
    });
  });
  
  describe('Error UI', () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <div id="app">
          <div class="loading">Loading...</div>
        </div>
      `;
    });
    
    afterEach(() => {
      document.body.innerHTML = '';
    });
    
    it('displays error when startup fails', () => {
      const handler = new StartupErrorHandler();
      const error = new Error('Test startup failure');
      
      handler.showError(error, {
        phase: 'Plugin Loading',
        details: ['Plugin X failed to load']
      });
      
      const appElement = document.getElementById('app');
      expect(appElement?.innerHTML).toContain('Failed to Start Application');
      expect(appElement?.innerHTML).toContain('Test startup failure');
      expect(appElement?.innerHTML).toContain('Plugin Loading');
    });
    
    it('removes loading screen on success', () => {
      const handler = new StartupErrorHandler();
      handler.showSuccess();
      
      const loading = document.querySelector('.loading');
      expect(loading).toBeNull();
    });
  });
  
  describe('Timeout Protection', () => {
    it('detects hung initialization', async () => {
      const TIMEOUT_MS = 1000;
      
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => {
          reject(new Error(`Timeout after ${TIMEOUT_MS}ms`));
        }, TIMEOUT_MS);
      });
      
      const hungPromise = new Promise(() => {
        // Never resolves
      });
      
      await expect(
        Promise.race([hungPromise, timeoutPromise])
      ).rejects.toThrow('Timeout');
    }, 2000);
  });
});
```

**Acceptance Criteria**:
- ✅ Integration tests cover normal startup flow
- ✅ Integration tests cover error scenarios
- ✅ Integration tests validate health checks
- ✅ Integration tests validate error UI
- ✅ Integration tests validate timeout protection
- ✅ All tests pass
- ✅ Tests catch actual startup failures

---

### Phase 4: Documentation (0.5 days)

#### 4.1: Error Handling Guide

**File**: `docs/development/error-handling.md` (NEW)

```markdown
# Application Error Handling Guide

## Startup Error Handling

The application has comprehensive error handling during startup to provide clear feedback when initialization fails.

### Architecture

1. **StartupErrorHandler**: Manages error UI and user feedback
2. **StartupHealthCheck**: Validates critical services after initialization
3. **Timeout Protection**: Prevents infinite loading on hung initialization

### Error Flow

```
main.ts
  ↓
Studio.start() with timeout
  ↓
Health Checks
  ↓
[SUCCESS] → Remove loading screen
[FAILURE] → Show error UI with details
[TIMEOUT] → Show timeout error
```

### Critical vs Non-Critical Failures

**Critical** (block startup):
- ECS World initialization
- Event Bus initialization
- Rendering Context initialization
- Physics Engine initialization
- Plugin Registry initialization

**Non-Critical** (log warning, continue):
- Runtime Scheduler (optional)
- UI Manager (optional)

### Adding New Health Checks

```typescript
// In StartupHealthCheck.ts

private async checkMyService(): Promise<void> {
  try {
    if (!this.studio.myService) {
      throw new Error('MyService not initialized');
    }
    
    // Verify service works
    await this.studio.myService.test();
    
    this.results.push({
      name: 'My Service',
      success: true,
      critical: true, // or false for optional
      details: 'Working correctly'
    });
  } catch (error) {
    this.results.push({
      name: 'My Service',
      success: false,
      critical: true,
      error: error as Error
    });
  }
}

// Add to runAll():
async runAll(): Promise<HealthCheckResult[]> {
  // ... existing checks ...
  await this.checkMyService();
  return this.results;
}
```

### Testing Error Scenarios

```typescript
it('detects broken service', async () => {
  const studio = new Studio();
  (studio as any).myService = null;
  
  const healthCheck = new StartupHealthCheck(studio);
  await healthCheck.runAll();
  
  expect(healthCheck.hasCriticalFailures()).toBe(true);
});
```

### User-Facing Error Messages

Error messages shown to users should be:
- **Clear**: Explain what went wrong in plain language
- **Actionable**: Suggest what the user can try
- **Detailed**: Provide expandable technical details for debugging
- **Safe**: Escape HTML to prevent XSS

### Timeout Configuration

Default timeout: 30 seconds

To change:
```typescript
// In main.ts
const STARTUP_TIMEOUT_MS = 60000; // 60 seconds
```

### Debugging Startup Issues

1. Open browser console (F12)
2. Look for red error messages
3. Check health check results
4. Expand stack trace in error UI
5. Check network tab for failed resource loads

### Common Errors

**"RenderingContext is required but not available"**
- Cause: Graphics initialization failed
- Solution: Check WebGL support, try different browser

**"Physics engine initialization failed"**
- Cause: WASM loading failed
- Solution: Check network connection, disable ad blockers

**"No plugins registered"**
- Cause: Plugin loading failed
- Solution: Check console for specific plugin errors

**"Startup timeout after 30 seconds"**
- Cause: Network issue or resource loading problem
- Solution: Check internet connection, reload page
```

#### 4.2: Update Main README

**Update**: `README.md`

```markdown
## Troubleshooting

### Application Won't Start

If you see "Loading Physics Simulation Studio..." indefinitely:

1. **Check Browser Console** (F12 → Console tab)
   - Look for red error messages
   - Check for failed network requests

2. **Common Issues**:
   - **WebGL not supported**: Try a different browser (Chrome, Firefox, Edge)
   - **Ad blocker interference**: Temporarily disable ad blockers
   - **Network issues**: Check internet connection
   - **WASM loading failed**: Clear browser cache and reload

3. **Error UI**:
   - The application will show a detailed error message if startup fails
   - Click "Technical Details" to see more information
   - Click "Stack Trace" to see the full error trace
   - Click "Retry" to attempt startup again

4. **Still Having Issues**?:
   - Report the issue with the stack trace from the error UI
   - Include browser name and version
   - Describe what you were doing when the error occurred

### Development Mode

When running `npm run dev`, startup errors will be shown in:
1. **Browser Error UI**: User-friendly error message
2. **Browser Console**: Technical details and stack traces
3. **Terminal**: Build and server errors
```

**Acceptance Criteria**:
- ✅ Complete error handling guide
- ✅ Examples for adding health checks
- ✅ Troubleshooting section in README
- ✅ Common errors documented
- ✅ Clear instructions for users and developers

---

## 📊 Success Metrics

### User Experience
- **Error Visibility**: 100% of startup failures show error UI
- **Error Clarity**: Users understand what went wrong
- **Recovery**: Users can retry or get help

### Developer Experience
- **Detection**: All startup failures caught by integration tests
- **Diagnosis**: Clear error messages with actionable details
- **Prevention**: Health checks catch issues before they affect users

### Performance
- **Startup Time**: No increase in normal startup time
- **Timeout**: Appropriate timeout (30s) prevents infinite loading
- **Health Checks**: Complete in <500ms

---

## 🚨 Risks & Mitigations

| Risk | Impact | Probability | Mitigation |
|------|--------|-------------|------------|
| False positive health checks | MEDIUM | LOW | Thorough testing of health checks |
| Timeout too short | LOW | LOW | 30s is generous, adjustable |
| Error UI breaks rendering | HIGH | LOW | Use plain DOM manipulation, test thoroughly |
| Health checks add startup time | LOW | MEDIUM | Run in parallel where possible |

---

## 📝 Checklist

### Phase 1: Error UI & Feedback
- [ ] Create `StartupErrorHandler.ts`
- [ ] Add error CSS to `index.html`
- [ ] Update `main.ts` with error handling
- [ ] Add timeout protection
- [ ] Create comprehensive tests
- [ ] Achieve ≥95% coverage

### Phase 2: Health Checks & Validation
- [ ] Create `StartupHealthCheck.ts`
- [ ] Implement critical service checks
- [ ] Implement optional service checks
- [ ] Integrate health checks into startup
- [ ] Create health check tests
- [ ] Achieve ≥90% coverage

### Phase 3: Integration Tests
- [ ] Create startup integration test suite
- [ ] Test normal startup flow
- [ ] Test error scenarios
- [ ] Test health check detection
- [ ] Test error UI display
- [ ] Test timeout protection
- [ ] All tests pass

### Phase 4: Documentation
- [ ] Create error handling guide
- [ ] Document health check system
- [ ] Update README with troubleshooting
- [ ] Document common errors
- [ ] Add examples for developers

---

## 🔗 Related Files

**Core Files**:
- `src/studio/main.ts` - Entry point
- `src/studio/Studio.ts` - Main application class
- `src/studio/bootstrap.ts` - Initialization logic
- `src/core/PluginRegistry.ts` - Plugin management
- `index.html` - Loading screen

**New Files**:
- `src/studio/StartupErrorHandler.ts`
- `src/studio/StartupHealthCheck.ts`
- `test/studio/StartupErrorHandler.test.ts`
- `test/studio/StartupHealthCheck.test.ts`
- `test/integration/startup-error-handling.test.ts`
- `docs/development/error-handling.md`

**Test Files to Update**:
- `test/studio/Studio.test.ts` - Add health check tests

---

## 📅 Timeline

**Estimated Duration**: 2-3 days

**Day 1**: Phase 1 (Error UI) + Phase 2 start (Health Checks)
**Day 2**: Phase 2 complete + Phase 3 (Integration Tests)
**Day 3**: Phase 4 (Documentation) + polish

**Milestone**: Robust startup error handling with comprehensive tests
**Next**: User testing and feedback

---

## ✅ Acceptance Criteria

### Functionality
- [ ] Error UI displays on startup failure
- [ ] Loading screen removed on success
- [ ] Health checks validate all critical services
- [ ] Timeout protection prevents infinite loading
- [ ] Retry button works correctly
- [ ] Stack trace visible in error UI
- [ ] Technical details expandable

### Testing
- [ ] All unit tests pass
- [ ] All integration tests pass
- [ ] Coverage ≥90% for new code
- [ ] Tests catch actual startup failures
- [ ] Error scenarios well-covered

### Documentation
- [ ] Error handling guide complete
- [ ] README updated with troubleshooting
- [ ] Common errors documented
- [ ] Examples for developers provided

### User Experience
- [ ] Error messages are clear and actionable
- [ ] Technical details available but not overwhelming
- [ ] Retry mechanism works
- [ ] No HTML injection vulnerabilities

---

## 🎓 Learning Outcomes

After completing this task:
1. Robust error handling pattern for critical initialization
2. Health check system for validating services
3. User-friendly error reporting
4. Integration testing for error scenarios
5. Timeout protection for hung processes

---

**Status**: Ready for implementation
**Next Action**: Start Phase 1 - Create StartupErrorHandler.ts
