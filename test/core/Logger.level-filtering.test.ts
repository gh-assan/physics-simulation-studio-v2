import { Logger } from "@core/Logger";

describe("Logger level filtering", () => {
  const original = {
    debug: console.debug,
    info: console.info,
    warn: console.warn,
    error: console.error,
  };
  let outputs: string[];

  beforeEach(() => {
    outputs = [];
    console.debug = (...args: any[]) => outputs.push("debug:" + args.join(" "));
    console.info = (...args: any[]) => outputs.push("info:" + args.join(" "));
    console.warn = (...args: any[]) => outputs.push("warn:" + args.join(" "));
    console.error = (...args: any[]) => outputs.push("error:" + args.join(" "));
  });
  afterEach(() => {
    console.debug = original.debug;
    console.info = original.info;
    console.warn = original.warn;
    console.error = original.error;
  });

  function exerciseAll(logger: Logger) {
    logger.debug("d");
    logger.info("i");
    logger.warn("w");
    logger.error("e");
  }

  it("emits all at debug level", () => {
    const logger = new Logger();
    logger.setLevel("debug");
    exerciseAll(logger);
    expect(outputs.map((o) => o.split(":")[0])).toEqual([
      "debug",
      "info",
      "warn",
      "error",
    ]);
  });

  it("suppresses debug at info level", () => {
    const logger = new Logger();
    logger.setLevel("info");
    exerciseAll(logger);
    expect(outputs.map((o) => o.split(":")[0])).toEqual([
      "info",
      "warn",
      "error",
    ]);
  });

  it("only warns+errors at warn level", () => {
    const logger = new Logger();
    logger.setLevel("warn");
    exerciseAll(logger);
    expect(outputs.map((o) => o.split(":")[0])).toEqual(["warn", "error"]);
  });

  it("only errors at error level", () => {
    const logger = new Logger();
    logger.setLevel("error");
    exerciseAll(logger);
    expect(outputs.map((o) => o.split(":")[0])).toEqual(["error"]);
  });

  it("emits nothing at silent level", () => {
    const logger = new Logger();
    logger.setLevel("silent");
    exerciseAll(logger);
    expect(outputs.length).toBe(0);
  });
});
