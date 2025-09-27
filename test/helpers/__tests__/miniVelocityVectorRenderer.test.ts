import { createMiniVelocityVectorRenderer } from "../renderers/miniVelocityVectorRenderer";
import { Entity } from "@core/Entity";

describe("miniVelocityVectorRenderer", () => {
  function makeWorld() {
    const entities: any[] = [];
    return {
      add(e: any) {
        entities.push(e);
      },
      getEntities: () => entities,
    };
  }
  function makeScene() {
    return {
      children: [] as any[],
      add(obj: any) {
        this.children.push(obj);
      },
    };
  }

  it("creates a line for entity with velocity and updates endpoints", () => {
    const { Position, Rotation, Velocity } = require("@plugins/rigid-body/components/Position");
    // dynamic requires for components
    const world = makeWorld();
    const scene = makeScene();
    const renderer = createMiniVelocityVectorRenderer({
      components: {
        Position: require("@plugins/rigid-body/components/Position").Position,
        Rotation: require("@plugins/rigid-body/components/Rotation").Rotation,
        Velocity: require("@plugins/rigid-body/components/Velocity").Velocity,
      },
    });

    const e = new Entity();
    const Pos = require("@plugins/rigid-body/components/Position").Position;
    const Rot = require("@plugins/rigid-body/components/Rotation").Rotation;
    const Vel = require("@plugins/rigid-body/components/Velocity").Velocity;
    e.addComponent(new Pos(0, 0, 0));
    e.addComponent(new Rot(0, 0, 0, 1));
    e.addComponent(new Vel(1, 2, 3));
    (world as any).add(e);

    renderer.update(world, scene);
    const line = scene.children.find(
      (c: any) => c.userData && c.userData.__velocityVector === e.id,
    );
    expect(line).toBeDefined();
    const attr = line.geometry.getAttribute("position");
    expect(attr.getX(0)).toBe(0);
    expect(attr.getY(0)).toBe(0);
    expect(attr.getZ(0)).toBe(0);

    // mutate velocity and update again
    const velComp: any = e.getComponent(Vel);
    velComp.linearX = 2;
    velComp.linearY = 0;
    velComp.linearZ = 1;
    renderer.update(world, scene);
    expect(attr.getX(1)).toBeCloseTo(0 + 2);
    expect(attr.getY(1)).toBeCloseTo(0 + 0);
    expect(attr.getZ(1)).toBeCloseTo(0 + 1);
  });

  it("removes line after velocity component removed", () => {
    const world = makeWorld();
    const scene = makeScene();
    const renderer = createMiniVelocityVectorRenderer({
      components: {
        Position: require("@plugins/rigid-body/components/Position").Position,
        Rotation: require("@plugins/rigid-body/components/Rotation").Rotation,
        Velocity: require("@plugins/rigid-body/components/Velocity").Velocity,
      },
    });
    const Pos = require("@plugins/rigid-body/components/Position").Position;
    const Rot = require("@plugins/rigid-body/components/Rotation").Rotation;
    const Vel = require("@plugins/rigid-body/components/Velocity").Velocity;

    const e = new Entity();
    e.addComponent(new Pos(0, 0, 0));
    e.addComponent(new Rot(0, 0, 0, 1));
    e.addComponent(new Vel(1, 0, 0));
    (world as any).add(e);

    renderer.update(world, scene);
    expect(
      scene.children.find((c: any) => c.userData?.__velocityVector === e.id),
    ).toBeDefined();

    // remove velocity component (simulate)
    e.removeComponent(Vel);
    renderer.update(world, scene);
    expect(
      scene.children.find((c: any) => c.userData?.__velocityVector === e.id),
    ).toBeUndefined();
  });
});
