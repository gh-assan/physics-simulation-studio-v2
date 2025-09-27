import { ApplicationEventBus } from "@core/ApplicationEventBus";
import { IApplicationEventBus } from "@interfaces/IApplicationEventBus";

interface TestEventMap {
  "test-event": { value?: number };
}

describe("ApplicationEventBus", () => {
  let eventBus: IApplicationEventBus<TestEventMap>;

  beforeEach(() => {
    eventBus = new ApplicationEventBus<TestEventMap>();
  });

  it("should call a subscriber when an event is published", () => {
    const callback = jest.fn();
    eventBus.subscribe("test-event", callback);
    eventBus.publish("test-event", {});
    expect(callback).toHaveBeenCalled();
  });
});
