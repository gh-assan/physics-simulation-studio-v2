# ECS Serialization Contract

## Purpose
Provide a deterministic, JSON-friendly snapshot of world state supporting persistence, debugging, and potential networking features. Serialization is opt-in for components: they may supply a custom `toJSON()` or rely on reflective field capture.

## Snapshot Shape
```ts
interface WorldSnapshot {
  entities: Array<{
    id: string;
    components: Array<{
      type: string;         // Constructor name
      data: any;            // Component JSON payload
    }>;
  }>;
}
```

## Component Serialization Rules
1. If component implements `toJSON(): any`, that return value is used verbatim as `data`.
2. Otherwise, all own, non-function, non-constructor properties are copied into a plain object.
3. Transient fields (e.g., derived runtime caches) should be excluded either by not defining them as own enumerable properties or by overriding `toJSON`.

## Deserialization
`World.deserialize(snapshot, factories)` expects a `factories` map:
```ts
Record<string, (data: any) => Component>
```
For each component entry:
- If factory exists: it is invoked with `data`, the returned component is added to an `Entity` whose id is set to the snapshot `id`.
- If missing: a warning is logged via `ILogger` and the component is skipped.
- Factory errors are caught and silently skipped (future enhancement: accumulate structured error report).

## Entity ID Preservation
Entity IDs are restored by assigning to the internal id field (cast is localized & documented). This ensures references (e.g., selection state) remain consistent across round trips.

## Unknown Components
Unknown types are skipped; this is intentional forward-compatibility allowing clients with partial component sets to consume snapshots.

## Extending the Contract
Plugins adding new components should:
- Export a factory `(data) => new ComponentType(/* mapped fields */)`.
- Ensure stable constructor `name` OR provide a mapping layer if bundler minification alters names (future enhancement: explicit `type` property on component prototypes).

## Testing Recommendations
- Round-trip test: serialize world → clear → deserialize → serialize again; expect structural deep equality (ignoring ordering of components within entity if not guaranteed).
- Unknown component test: include a fabricated type with no factory and assert warning + absence in reconstructed world.
- Custom `toJSON` test: component with computed field excluded from output.

## Future Enhancements
- Versioning: embed `schemaVersion` at snapshot root for migrations.
- Selective serialization: filter out ephemeral systems or tag components with `transient` metadata.
- Incremental diff snapshots for large worlds.
- Binary serialization option (flatbuffers / protocol buffers) for performance-critical persistence.

## Open Items
- Provide a helper registry for factories to avoid manual map construction.
- Validate snapshot structure before ingest, returning structured errors instead of silent skips.

---
Document Status: Initial draft (Phase 10). Update after negative path tests are added (malformed data handling) and potential factory registry convenience API.
