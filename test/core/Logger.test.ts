import { Logger } from '../../src/core/Logger';
import { ILogger } from '../../src/interfaces/ILogger';

describe('Logger', () => {
  let logger: ILogger;

  beforeEach(() => {
    logger = new Logger();
  });

  it('should be initialized', () => {
    expect(logger).toBeDefined();
  });
});
