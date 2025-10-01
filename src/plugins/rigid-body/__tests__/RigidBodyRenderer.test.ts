import { Entity } from "@core/Entity";
import { GraphicsManager } from "@core/GraphicsManager";
import { World as ECSWorld } from "@core/World";
import { Position } from "@plugins/rigid-body/components/Position";
import { Rotation } from "@plugins/rigid-body/components/Rotation";
import { Shape } from "@plugins/rigid-body/components/Shape";
import { RigidBodyRenderer } from "@plugins/rigid-body/RigidBodyRenderer";
import * as THREE from "three";

jest.mock("@core/World");

describe("RigidBodyRenderer (decoupled)", () => {
  let gm: GraphicsManager;
  let world: jest.Mocked<ECSWorld>;
  let renderer: RigidBodyRenderer;
  let scene: jest.Mocked<THREE.Scene>;

  beforeEach(() => {
    gm = new GraphicsManager();
    gm.addMesh = jest.fn(gm.addMesh.bind(gm)) as any;
    gm.removeMesh = jest.fn(gm.removeMesh.bind(gm)) as any;
    gm.updateMesh = jest.fn(gm.updateMesh?.bind(gm)) as any;
    world = new ECSWorld() as jest.Mocked<ECSWorld>;
    world.getEntities.mockReturnValue([]);
    scene = { add: jest.fn(), remove: jest.fn(), getObjectByName: jest.fn() } as any;
    renderer = new RigidBodyRenderer(gm, world);
  });

  it("creates meshes for entities with Position+Rotation", () => {
    const a = new Entity();
    a.addComponent(new Position(1, 2, 3));
    a.addComponent(new Rotation(0, 0, 0, 1));
    const b = new Entity();
    b.addComponent(new Position(4, 5, 6));
    b.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([a, b]);
    renderer.update(scene, 16);
    expect(gm.addMesh).toHaveBeenCalledTimes(2);
  });

  it("adds sphere geometry when Shape.kind==='sphere'", () => {
    const s = new Entity();
    s.addComponent(new Position(0, 1, 0));
    s.addComponent(new Rotation(0, 0, 0, 1));
    s.addComponent(new Shape("sphere", { radius: 0.5 }));
    world.getEntities.mockReturnValue([s]);
    renderer.update(scene, 16);
    expect(gm.addMesh).toHaveBeenCalledWith(s.id, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, "sphere");
  });

  it("clear removes existing meshes", () => {
    const e = new Entity();
    e.addComponent(new Position(1, 2, 3));
    e.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([e]);
    renderer.update(scene, 16);
    renderer.clear();
    expect(gm.removeMesh).toHaveBeenCalledWith(e.id);
  });

  it("dispose calls clear", () => {
    const spy = jest.spyOn(renderer, "clear");
    renderer.dispose();
    expect(spy).toHaveBeenCalled();
  });

  it("mixed shapes produce expected geometry calls", () => {
    const cube = new Entity();
    cube.addComponent(new Position(0, 0, 0));
    cube.addComponent(new Rotation(0, 0, 0, 1));
    const sphere = new Entity();
    sphere.addComponent(new Position(1, 0, 0));
    sphere.addComponent(new Rotation(0, 0, 0, 1));
    sphere.addComponent(new Shape("sphere", { radius: 0.5 }));
    const cube2 = new Entity();
    cube2.addComponent(new Position(2, 0, 0));
    cube2.addComponent(new Rotation(0, 0, 0, 1));
    world.getEntities.mockReturnValue([cube, sphere, cube2]);
    renderer.update(scene, 16);
    expect(gm.addMesh).toHaveBeenCalledTimes(3);
  });
});
