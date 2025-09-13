
import { Position } from '../../../../src/plugins/rigid-body/components/Position';

describe('Position Component', () => {
  it('should create a Position component with default values', () => {
    const position = new Position();
    expect(position.x).toBe(0);
    expect(position.y).toBe(0);
    expect(position.z).toBe(0);
  });

  it('should create a Position component with specified values', () => {
    const position = new Position(1, 2, 3);
    expect(position.x).toBe(1);
    expect(position.y).toBe(2);
    expect(position.z).toBe(3);
  });
});
