import { ApplicationEventBus } from '../../src/core/ApplicationEventBus';
import { IApplicationEventBus } from '../../src/interfaces/IApplicationEventBus';

describe('ApplicationEventBus', () => {
  let eventBus: IApplicationEventBus;

  beforeEach(() => {
    eventBus = new ApplicationEventBus();
  });

  it('should call a subscriber when an event is published', () => {
    const callback = jest.fn();
    eventBus.subscribe('test-event', callback);
    eventBus.publish('test-event');
    expect(callback).toHaveBeenCalled();
  });
});
