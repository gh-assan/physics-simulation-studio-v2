/**
 * Flag Simulation Scenario Provider
 *
 * Provides preset configurations for flag simulations with different
 * physical characteristics and visual effects.
 */

export interface IFlagScenario {
  /** Unique scenario identifier */
  id: string;

  /** Human-readable scenario name */
  name: string;

  /** Description of the scenario behavior */
  description: string;
}

export interface IFlagScenarioProvider {
  /**
   * Get list of available scenarios
   */
  getAvailableScenarios(): IFlagScenario[];

  /**
   * Get parameter values for a specific scenario
   * Returns null if scenario not found
   */
  getScenarioParameters(scenarioId: string): Record<string, unknown> | null;

  /**
   * Get the default scenario ID
   */
  getDefaultScenario?(): string;
}

const SCENARIOS: IFlagScenario[] = [
  {
    id: "calm-breeze",
    name: "Calm Breeze",
    description: "Gentle, natural motion with soft wind and light fabric",
  },
  {
    id: "strong-wind",
    name: "Strong Wind",
    description: "Vigorous flapping and dynamic movement in sustained strong winds",
  },
  {
    id: "heavy-fabric",
    name: "Heavy Fabric",
    description: "Slow, deliberate motion of dense, weighted material",
  },
  {
    id: "delicate-ripple",
    name: "Delicate Ripple",
    description: "Sensitive, responsive oscillations with minimal damping",
  },
  {
    id: "billow-effect",
    name: "Billow Effect",
    description: "Billowing wave patterns with high bending stiffness",
  },
  {
    id: "stormy",
    name: "Stormy",
    description: "Chaotic, turbulent motion with high wind variation",
  },
];

const SCENARIO_PARAMETERS: Record<string, Record<string, unknown>> = {
  "calm-breeze": {
    windSpeed: 2.5,
    windVariation: 0.1,
    damping: 0.02,
    mass: 0.1,
    gravityScale: 1.0,
    stiffnessStructural: 800,
    stiffnessShear: 600,
    stiffnessBend: 300,
    iterations: 8,
  },
  "strong-wind": {
    windSpeed: 20.0,
    windVariation: 0.2,
    damping: 0.05,
    mass: 0.12,
    gravityScale: 1.0,
    stiffnessStructural: 600,
    stiffnessShear: 450,
    stiffnessBend: 250,
    iterations: 8,
  },
  "heavy-fabric": {
    windSpeed: 3.0,
    windVariation: 0.05,
    damping: 0.5,
    mass: 0.5,
    gravityScale: 1.2,
    stiffnessStructural: 1000,
    stiffnessShear: 800,
    stiffnessBend: 400,
    iterations: 12,
  },
  "delicate-ripple": {
    windSpeed: 1.5,
    windVariation: 0.15,
    damping: 0.01,
    mass: 0.05,
    gravityScale: 0.8,
    stiffnessStructural: 600,
    stiffnessShear: 400,
    stiffnessBend: 200,
    iterations: 10,
  },
  "billow-effect": {
    windSpeed: 8.0,
    windVariation: 0.2,
    damping: 0.08,
    mass: 0.15,
    gravityScale: 0.9,
    stiffnessStructural: 700,
    stiffnessShear: 500,
    stiffnessBend: 800, // High bend stiffness for wave patterns
    iterations: 10,
  },
  stormy: {
    windSpeed: 35.0,
    windVariation: 0.6,
    damping: 0.1,
    mass: 0.1,
    gravityScale: 1.3,
    stiffnessStructural: 500,
    stiffnessShear: 350,
    stiffnessBend: 200,
    iterations: 6,
  },
};

/**
 * Create a flag scenario provider with preset configurations
 */
export function createFlagScenarioProvider(): IFlagScenarioProvider {
  return {
    getAvailableScenarios(): IFlagScenario[] {
      return [...SCENARIOS];
    },

    getScenarioParameters(scenarioId: string): Record<string, unknown> | null {
      const params = SCENARIO_PARAMETERS[scenarioId];
      return params ? { ...params } : null;
    },

    getDefaultScenario(): string {
      return "calm-breeze";
    },
  };
}
