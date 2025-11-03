export class FrameLoopManager {
  private animationFrameId: number | null = null;
  private renderCallbacks: ((deltaTime: number) => void)[] = [];
  private lastFrameTime: number = 0; // To calculate deltaTime

  public start(): void {
    if (this.animationFrameId !== null) {
      return; // Already running
    }

    const animate = (timestamp: number) => {
      const deltaTime = (timestamp - this.lastFrameTime) / 1000; // Convert to seconds
      this.lastFrameTime = timestamp;

      this.renderCallbacks.forEach((callback) => callback(deltaTime));

      // Request next frame AFTER all current frame's work is done
      this.animationFrameId = requestAnimationFrame(animate);
    };

    this.lastFrameTime = performance.now(); // Initialize lastFrameTime
    this.animationFrameId = requestAnimationFrame(animate); // Initial call to start the loop
  }

  public stop(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  public addRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks.push(callback);
  }

  public removeRenderCallback(callback: (deltaTime: number) => void): void {
    this.renderCallbacks = this.renderCallbacks.filter((cb) => cb !== callback);
  }
}
