export interface DebugFlagInit {
  showAabb?: boolean;
  showVelocity?: boolean;
  showCenter?: boolean;
}

export class DebugFlags {
  public showAabb: boolean;
  public showVelocity: boolean;
  public showCenter: boolean;

  constructor(init: DebugFlagInit = {}) {
    this.showAabb = !!init.showAabb;
    this.showVelocity = !!init.showVelocity;
    this.showCenter = !!init.showCenter;
  }
}
