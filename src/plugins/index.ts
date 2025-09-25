import { IPluginManifest } from '@interfaces/IPluginManifest';

// Plugin manifests - this would typically be generated at build time
export const PLUGIN_MANIFESTS: IPluginManifest[] = [
  {
    id: 'rigid-body',
    main: '@plugins/rigid-body',
    exportName: 'RigidBodyPlugin',
    displayName: 'Rigid Body Physics'
  }
];

// Dynamic module resolver for plugin loading
export const createModuleResolver = () => {
  return async (spec: string): Promise<any> => {
    // Convert plugin alias to actual import path
    if (spec.startsWith('@plugins/')) {
      const pluginName = spec.replace('@plugins/', '');
      return await import(/* @vite-ignore */ `./src/plugins/${pluginName}/index.ts`);
    }

    // Fallback to regular dynamic import
    return await import(/* @vite-ignore */ spec);
  };
};
