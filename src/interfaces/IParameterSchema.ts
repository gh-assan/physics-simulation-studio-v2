export interface IParameterSchema {
  [key: string]: {
    type: "number" | "boolean" | "string" | "color" | "select";
    label: string;
    min?: number;
    max?: number;
    step?: number;
    options?: string[]; // For 'select' type
    group?: string; // For UI grouping
    default: any;
  };
}
