import { Logger } from '@core/Logger';
import { ILogger } from '@interfaces/ILogger';

describe('Logger', () => {
  let logger: ILogger;

  beforeEach(() => {
    logger = new Logger();
  });

  it('should be initialized', () => {
    expect(logger).toBeDefined();
  });
});
