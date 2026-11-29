# Blender / 3D asset notes

## Status: R3F fallback (Blender MCP unavailable)

The Blender MCP server at `localhost:9876` refused connections during the build,
so the Phase 1 fallback from the project README was used. All three LIGHT-LINE
bikes are generated procedurally at runtime with React Three Fiber primitives
in `frontend/src/components/three/BikeModel.tsx`.

The fallback deliberately preserves the glTF handoff contract:

| Spec name | Fallback implementation |
| --- | --- |
| `VeloraBike_<Variant>` root | Root `<group>` named `VeloraBike_CITY`, etc. |
| `Frame`, `Fork`, `WheelFront`, `WheelRear`, `Crankset`, `ChainRing`, `PedalLeft`, `PedalRight`, `Saddle`, `Seatpost`, `Handlebar`, `Stem`, `Grips`, `BrakeLevers`, `Fender_*`, `Battery`, `MotorHub`, `Display`, `Headlight` | Same object names in the scene graph |
| `HS_Frame`, `HS_Wheel`, `HS_Saddle`, `HS_Drivetrain`, `HS_Handlebar`, `HS_Battery` | Named hotspot groups; tooltips via drei `<Html>` |
| `MAT_Frame_Paint`, `MAT_Accent`, `MAT_Carbon`, `MAT_Tire`, `MAT_RimBrushed`, `MAT_Leather`, `MAT_LightLine`, `MAT_HaloRim`, `MAT_Glass` | Named Three.js materials; frame color animated with GSAP |
| Wheel / crank pivots | Wheel groups at axle centers rotate on Z; pedals are children of `Crankset` and counter-rotate to stay level |
| Variants | Different geometry per variant (step-through + fenders; high top tube + suspension + discs; hex battery tube + hub motor + display) |

`colors.json` holds the variant colors and the four alternate paint options.

## Re-enabling the Blender pipeline

When Blender with the MCP add-on is running (`3D Viewport sidebar → MCP for Blender → Connect to MCP server`):

1. Write a parametric `build_bike.py` (through MCP `execute_blender_code`) following Phase 1 of the build spec; save `velora_<variant>.blend`.
2. Render the five verification views per variant into `renders/`.
3. Write `export.py`: `.glb`, Draco on, +Y up, modifiers applied, materials + emission + custom properties.
4. Drop `city.glb`, `mountain.glb`, `electric.glb` into `frontend/public/models/`.
5. Swap `BikeModel` for a `useGLTF` loader that finds the same material and object names; the rest of the app needs no changes.
