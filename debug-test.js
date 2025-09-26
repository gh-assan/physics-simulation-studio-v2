#!/usr/bin/env node

// Simple Node.js script to test our Studio buildTower functionality
// This will help isolate the issue from Jest mocking

const { Studio } = require('./dist/src/studio/Studio.js');

console.log('Testing Studio buildTower functionality...');

async function test() {
  try {
    // Create a minimal DOM environment
    const { JSDOM } = require('jsdom');
    const dom = new JSDOM('<!DOCTYPE html><div id="app"></div>');
    global.document = dom.window.document;
    global.window = dom.window;
    global.HTMLElement = dom.window.HTMLElement;
    global.navigator = { userAgent: 'node.js' };

    console.log('1. Creating Studio instance...');
    const studio = new Studio();

    console.log('2. Starting Studio (this should register plugins)...');
    await studio.start();

    console.log('3. Checking plugin registry...');
    console.log('Plugin registry methods:', Object.getOwnPropertyNames(studio.pluginRegistry.__proto__));
    console.log('Has getActiveSceneBuilder:', typeof studio.pluginRegistry.getActiveSceneBuilder === 'function');

    if (typeof studio.pluginRegistry.getActiveSceneBuilder === 'function') {
      console.log('4. Checking active plugin...');
      const activePlugin = studio.pluginRegistry.getActivePlugin();
      console.log('Active plugin:', activePlugin?.getName());

      const sceneBuilder = studio.pluginRegistry.getActiveSceneBuilder();
      console.log('Scene builder:', sceneBuilder?.getName());

      console.log('5. Testing buildTower...');
      studio.buildTower({ rows: 2, blocksPerRow: 2, spacing: 1.0 });

      console.log('6. Checking entities...');
      const entities = studio.world.getEntities();
      console.log('Entity count:', entities.length);

      if (entities.length > 0) {
        console.log('✅ SUCCESS: buildTower created entities!');
      } else {
        console.log('❌ FAILURE: buildTower did not create entities');
      }
    } else {
      console.log('❌ FAILURE: PluginRegistry missing getActiveSceneBuilder method');
    }

  } catch (error) {
    console.error('❌ ERROR:', error.message);
    console.error(error.stack);
  }
}

test();
