import { IGraphicsManager } from '@interfaces/IGraphicsManager';
import { GraphicsManager } from './GraphicsManager';

export function createDefaultGraphicsManager(): IGraphicsManager {
  return new GraphicsManager();
}
