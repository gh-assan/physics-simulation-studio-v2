/**
 * Contract for ECS components that support custom (de)serialization.
 * Implementing this interface allows World.serialize/deserialize to call toJSON and fromJSON
 * in a type-aware manner instead of using reflection on object properties.
 */
export interface ISerializableComponent<TData = any> {
  /** Return plain data object – must be JSON-safe. */
  toJSON(): TData;
}

export interface ISerializableComponentStatic<
  C extends ISerializableComponent<TData>,
  TData = any,
> {
  new (...args: any[]): C;
  /** Reconstruct component from serialized data */
  fromJSON(data: TData): C;
}
