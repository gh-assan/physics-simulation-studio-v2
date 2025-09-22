import { GraphicsManager } from './GraphicsManager';
import { IGraphicsManager } from '@interfaces/IGraphicsManager';

export function createDefaultGraphicsManager(): IGraphicsManager {
  return new GraphicsManager();
}
