# VELORA: Premium 3D Bicycle Rental Website (MVP Build Spec)

> **INSTRUCTIONS FOR THE AI AGENT (OpenCode):**
> Read this ENTIRE file before doing anything. This is the single source of truth for the project.
> You have a **Blender MCP** server connected. Work autonomously, phase by phase, in the order written here.
> Verify each phase (build, run, test) and fix errors before moving to the next. Never leave placeholder or TODO code.
> Start by printing a short plan and the folder tree, then begin with Phase 1.

---

## 0. ROLE

You are a senior full-stack engineer and 3D/technical artist. Build a complete, production-quality MVP of a **premium 3D bicycle rental website** called **"VELORA"**.

## 1. PRODUCT

VELORA is a bicycle rental platform. Users browse bikes in an immersive 3D experience, view each bike as an interactive 3D model, pick dates, and book a rental. An admin manages the fleet and bookings.

## 2. TECH STACK (MANDATORY)

**Frontend:** React 18 + Vite, Tailwind CSS, React Router, Axios, React Query (TanStack), Zustand (state)
- 3D: `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`
- Animation: `framer-motion`, `gsap` + ScrollTrigger, `lenis` (smooth scroll)
- Forms: `react-hook-form` + `zod`

**Backend:** Java 21 + Spring Boot 3.x, **Maven**
- Spring Web, Spring Data JPA, Spring Security + JWT, Validation, Lombok
- PostgreSQL (use H2 for the `dev` profile so it runs with zero setup)
- Flyway migrations, springdoc-openapi (Swagger UI), CORS configured for the frontend

**Monorepo structure:**
```
velora/
├── frontend/   (React + Vite + Tailwind)
├── backend/    (Spring Boot + Maven)
├── blender/    (source .blend files + export scripts + renders)
└── README.md
```

---

## PHASE 1: THE VELORA BIKE, PROCEDURAL 3D MODELING VIA BLENDER MCP

Build everything with Blender Python (bpy) through the MCP. No downloaded assets. Write one reusable, parametric script (`/blender/build_bike.py`) that generates all 3 variants from the same base, so proportions stay consistent.

### 1.1 Design concept: "LIGHT-LINE" bikes

Think concept-car meets hypercycle: sculpted, minimal, glossy, with glowing accent lines. The identity of every VELORA bike comes from **5 signature features**. All are mandatory on all variants:

1. **Light-Line:** a continuous emissive neon strip (3mm wide, inset into a groove) that runs from the head tube along the top of the top tube, down the seat stay, and ends at the rear dropout. Material `MAT_LightLine` (emissive, strength 4.0, color = the variant's accent).
2. **Halo Rims:** each rim has an inset emissive ring on its inner side wall (`MAT_HaloRim`). The wheels glow like rings when bloom is on.
3. **Blade Fork and Sculpted Frame:** the frame is NOT only round tubes. Use **tapered, flattened-oval tube profiles** (wider vertically at the head tube, narrowing toward the dropouts). Seat stays are thin flat "blades." The top tube sweeps in a subtle S-curve instead of a straight line.
4. **Turbine Chainring:** the front chainring is a disc with 5 sweeping turbine cutouts and an outer toothed edge (about 44 teeth, simplified), in anodized color.
5. **Floating Saddle:** a sculpted perforated saddle on a thin carbon seatpost that appears to hover, with a slim emissive tail light strip at the rear.

Also add a small embossed **"V" logo** (extruded curve) on the down tube and on the head badge.

### 1.2 Three variants (must differ in silhouette, not just color)

| Variant | Name | Frame color | Accent color |
|---|---|---|---|
| City Cruiser | "Aqua Drift" | `#00E5FF` | `#C6FF00` |
| Mountain Trail | "Ember Ridge" | `#FF5A1F` | `#FFD600` |
| Electric Bolt | "Volt Violet" | `#7C3AED` | `#FF2E93` |

Also export alternate color options in `colors.json`: Lime `#C6FF00`, Magenta `#FF2E93`, Midnight `#14141F`, Pearl White `#F5F7FF`.

### 1.3 Real-world dimensions (meters, Z-up in Blender; origin at the ground contact center between the wheels)

- Wheel: 700c, outer diameter **0.70m** (City: 40mm tire; Mountain: 29" at 0.74m with a 58mm knobby tire; Electric: 62mm fat tire at 0.72m)
- Wheelbase: **1.06m** (City 1.08, Mountain 1.12, Electric 1.10)
- Head tube angle: **71°** (Mountain 68°); seat tube angle **73°**
- Bottom bracket height: **0.29m** above ground
- Crank length: **0.170m**; pedal width 0.10m
- Handlebar: City upright swept-back 0.60m wide, Mountain flat 0.76m wide, Electric riser 0.68m
- Saddle height: **0.92m** from ground; saddle length 0.27m
- Stem: 0.09m with a minimal cylinder headset cap
- Overall length about 1.75m; total height about 1.10m (to handlebar)

### 1.4 Modeling details (part by part)

Use Bezier curves with bevel profiles, Subdivision Surface, Bevel modifiers (weighted normals), Mirror, and Array modifiers. Apply everything before export.

**Frame (`Frame`):** Build the main triangle with curve-based tubes using custom tapered profiles. The head tube is a short thick cylinder with a flared collar. Seat tube includes a cut-out for rear wheel clearance. Bottom bracket shell is a wide cylinder. Weld joints are smooth-blended with a subtle bevel. The frame is a single merged mesh for clean reflections.
- **City:** step-through frame (low top tube), integrated chain guard, curved fenders (`Fender_Front`, `Fender_Rear`), small front rack plate, kickstand
- **Mountain:** high top tube with a gusset at the head tube, hardtail rear triangle, front **suspension fork** (visible gold-anodized stanchions and lowers), disc brakes with large 0.16m rotors and calipers, wide knobby tire tread (real geometry on a displaced torus)
- **Electric:** oversized hexagonal down tube with an **integrated battery pack** (`Battery`, with a recessed emissive charge-level strip of 5 segments), rear hub motor (`MotorHub`, a bulky disc with cooling fins), handlebar display (`Display`, small rounded rectangle with an emissive screen), front headlight (`Headlight`, emissive) and rear tail light

**Wheels (`WheelFront`, `WheelRear`, each a parent empty containing tire, rim, spokes, hub, halo):**
- Tire: torus with a rounded profile and tread pattern (chevron blocks for Mountain, fine ribs for City, chunky for Electric)
- Rim: aero-profile ring with a brushed-metal finish and a groove for `HaloRim`
- **Spokes:** 28 thin bladed spokes in a tangential cross-pattern (flattened cylinders, arranged with Array and rotation)
- Hub: barrel with flanges; cassette stack on the rear wheel (8 stepped sprockets)
- **Pivot at the exact wheel center** so rotating around the axle is a pure single-axis spin

**Drivetrain (`Crankset`, `ChainRing`, `Pedals`, `Chain`, `RearDerailleur`):**
- Crank arms: tapered, hollow-looking with a bevel. Turbine chainring as described above. Pedals are flat platform style with grip pins.
- Chain: simplified low-poly chain along a closed Curve with an Array of link meshes (roughly 100 links). If too heavy, use a flat belt-like loop with a link normal map.
- Rear derailleur: small cage with two jockey wheels (City uses a belt-drive look with no derailleur)

**Cockpit (`Handlebar`, `Stem`, `Grips`, `BrakeLevers`, `Headset`):** ergonomic ribbed grips, slim brake levers with small cable curves (thin bevelled curves) routed neatly to the head tube.

**Seat group (`Saddle`, `Seatpost`):** sculpted subdivided saddle with a center cut-out channel. Thin carbon seatpost with a clamp collar.

### 1.5 Materials (PBR and glTF-safe)

glTF only exports Principled BSDF basics. Procedural shader nodes will NOT export, so bake anything procedural into textures or keep it to Principled inputs.

| Material name | Settings |
|---|---|
| `MAT_Frame_Paint` | Metallic 0.85, Roughness 0.18, Clearcoat 1.0 (clearcoat roughness 0.03). Base color set per variant. **This name must stay exactly the same, because React swaps its color live.** |
| `MAT_Accent` | Anodized metal: metallic 1.0, roughness 0.25. Chainring, fork lowers, brake calipers, bolts. |
| `MAT_Carbon` | Dark base, baked carbon-weave texture (1024px), roughness 0.3. Seatpost, crank arms. |
| `MAT_Tire` | Matte rubber, roughness 0.9, baked tread normal map. |
| `MAT_RimBrushed` | Metallic 1.0, roughness 0.35, baked anisotropic-look texture. |
| `MAT_Leather` | Dark, roughness 0.55, subtle baked grain normal map. Saddle and grips. |
| `MAT_LightLine` | Emissive, strength 4.0. |
| `MAT_HaloRim` | Emissive, strength 3.0. |
| `MAT_Glass` | Slightly transparent. Headlight lens and display cover. |

### 1.6 Naming, hierarchy and hotspots

Clean hierarchy under a root empty `VeloraBike_<Variant>`:
```
Frame, Fork, Handlebar, Stem, Grips, BrakeLevers, Saddle, Seatpost,
WheelFront, WheelRear, Crankset (pivot at bottom bracket), PedalLeft, PedalRight,
ChainRing, Chain, RearDerailleur, LightLine, Fender_* (City),
Battery / MotorHub / Display / Headlight (Electric)
```
Add **hotspot empties** (used by React for tooltips) at exact positions: `HS_Frame`, `HS_Wheel`, `HS_Saddle`, `HS_Drivetrain`, `HS_Handlebar` (plus `HS_Battery` on Electric).
Set rotation pivots so `WheelFront`/`WheelRear` spin about their axles and `Crankset` + pedals spin about the bottom bracket (pedals counter-rotate to stay level).

### 1.7 Performance budget

- **Under 60k triangles** per bike. Collapse hidden geometry (inside tubes, behind hubs). Use LODs on chain and spokes if needed.
- Textures: max 2048px, combined into **1 to 2 atlases** where possible.
- Merge static parts that share a material. Keep animated parts (wheels, cranks, pedals) separate.
- Apply all transforms, recalculate normals, delete loose geometry.

### 1.8 Presentation stage (renders and verification)

In Blender, set up a studio: dark curved cyclorama backdrop, large soft key light, magenta rim light, aqua fill light, glossy ground disc with a faint reflection. Render **5 verification images** (front 3/4, side, top, rear, close-up of cockpit and chainring) per variant into `/blender/renders/`, review them yourself, and fix anything that looks flat, intersecting, or floating.

### 1.9 Export

Run `/blender/export.py`:
- Format `.glb`, **Draco compression** on, apply modifiers, +Y up, include materials, emission, custom properties
- Export to `frontend/public/models/city.glb`, `mountain.glb`, `electric.glb`, plus `colors.json`
- Save sources as `/blender/velora_<variant>.blend` and keep `/blender/build_bike.py`

### 1.10 React handoff

Document in `/blender/README.md` and implement in the frontend:
- Load with `useGLTF` and find materials by name. Override `MAT_Frame_Paint` color live for the color switcher (animate with GSAP or lerp).
- Set `toneMapped={false}` on `MAT_LightLine` and `MAT_HaloRim` so Bloom makes them glow.
- Optionally upgrade `MAT_Frame_Paint` to `MeshPhysicalMaterial` with `clearcoat`, `iridescence: 0.4`, `envMapIntensity: 1.5` for a pearlescent finish.
- Wheels and pedals spin via `useFrame` using the named pivots. Speed changes with scroll velocity.
- Use hotspot empties' world positions for `<Html>` tooltips.

### 1.11 Definition of done for Phase 1

- 3 distinct bikes, clearly different in silhouette
- All 5 signature features visible on every variant
- Names, pivots and hotspots exactly as specified
- Under 60k triangles each; the `.glb` loads in the browser with no errors
- Verification renders reviewed and approved by you before moving on

**Fallback:** if Blender MCP fails or is unavailable, tell me, then build a simplified version in React Three Fiber from primitives, with the same part names and colors, so the site still works.

---

## PHASE 2: DESIGN SYSTEM (PREMIUM, BRILLIANT, MODERN)

Style: dark futuristic luxury meets sports-brand energy. Think Apple product pages plus Nike energy.

- **Background:** deep midnight `#0B0B14` with subtle gradient mesh and soft noise
- **Primary:** Electric Lime `#C6FF00` · **Secondary:** Hot Orange `#FF5A1F` · **Accents:** Cyber Violet `#7C3AED`, Aqua `#00E5FF`, Magenta `#FF2E93`
- Glassmorphism cards (backdrop-blur, 1px translucent borders, soft glow shadows), large rounded corners (`rounded-3xl`), neon glow on hover
- **Typography (Google Fonts):** `Space Grotesk` or `Sora` for headings (huge, bold, tight tracking), `Inter` for body
- Define all colors, fonts, shadows and keyframes in `tailwind.config.js`
- Reusable components: `Button`, `Card`, `Badge`, `Input`, `Navbar`, `Footer`, `SectionTitle`, `Loader`
- Fully responsive (mobile-first), accessible (focus states, aria labels, contrast, `prefers-reduced-motion` respected)

---

## PHASE 3: FRONTEND PAGES AND ANIMATIONS

**1. Home (`/`)**
- Full-screen **3D hero**: the bicycle floats and slowly rotates in a studio-lit scene with environment reflections, soft shadows and a glowing ground ring. Mouse parallax moves the camera slightly. Huge headline ("Ride the Future of the City") with staggered text reveal.
- **Scroll-driven storytelling (GSAP ScrollTrigger):** as the user scrolls, the bike moves, rotates and zooms into details (wheel, frame, saddle, chainring), and its **color morphs** between brand colors while the page background glow changes to match.
- Sections: How it works (3 animated steps), Featured bikes (3D cards that tilt on hover), Pricing, Testimonials (marquee), Final CTA with a particle/speed-line effect
- Postprocessing: subtle bloom + vignette. Smooth scroll with Lenis. Animated custom cursor on desktop.

**2. Fleet (`/bikes`)**
- Grid of bike cards with mini 3D previews (lazy-loaded; one shared Canvas or drei `View` for performance), filters (type, price, availability, color), animated layout transitions on filter change (Framer Motion `layout`)

**3. Bike Details (`/bikes/:id`)**
- Large interactive 3D viewer (OrbitControls, auto-rotate, zoom, hotspots on parts with tooltips)
- **Color switcher** that changes the frame material live with a smooth transition
- Specs, price per hour/day, availability calendar, sticky "Book now" panel

**4. Booking flow (`/book/:id`)**
- Date/time pick → Summary with live price calculation → Confirm. Animated stepper with a success screen (confetti and a bike riding across).

**5. Auth (`/login`, `/register`)**
- Glass-style forms, JWT stored securely, protected routes

**6. My Rentals (`/my-rentals`)**
- List of bookings with status badges (PENDING, CONFIRMED, ACTIVE, COMPLETED, CANCELLED) and a cancel option

**7. Admin (`/admin`)**
- Role-protected. CRUD for bikes, view and update all bookings, simple stats cards (total bikes, active rentals, revenue)

**Global:** page transitions (Framer Motion `AnimatePresence`), animated preloader showing 3D load progress (`useProgress`), skeleton loaders, toast notifications, a 404 page, error boundaries.

**Performance rules:** lazy-load routes and 3D models, use `useGLTF.preload`, cap DPR at 2, use `<Suspense>` fallbacks, dispose of geometries and materials, target 60fps. Provide a low-power mode on mobile (disable postprocessing, reduce shadows).

---

## PHASE 4: BACKEND (SPRING BOOT + MAVEN)

Package structure: `com.velora` → `config, controller, dto, entity, exception, repository, security, service`

**Entities:**
- `User` (id, fullName, email unique, password hash, phone, role: USER/ADMIN, createdAt)
- `Bike` (id, name, type: CITY/MOUNTAIN/ELECTRIC, description, pricePerHour, pricePerDay, colorOptions, modelUrl, imageUrl, status: AVAILABLE/MAINTENANCE, specs)
- `Booking` (id, user, bike, startTime, endTime, totalPrice, status: PENDING/CONFIRMED/ACTIVE/COMPLETED/CANCELLED, createdAt)

**REST API (all under `/api`):**
- Auth: `POST /auth/register`, `POST /auth/login` (returns JWT), `GET /auth/me`
- Bikes: `GET /bikes` (filters and pagination), `GET /bikes/{id}`, `GET /bikes/{id}/availability?from&to`, `POST/PUT/DELETE /bikes` (ADMIN)
- Bookings: `POST /bookings`, `GET /bookings/my`, `PATCH /bookings/{id}/cancel`, `GET /bookings` (ADMIN), `PATCH /bookings/{id}/status` (ADMIN)
- Admin: `GET /admin/stats`

**Business rules:**
- Prevent overlapping bookings for the same bike (transactional check)
- Price = best of hourly vs. daily rate for the duration; the server recalculates and never trusts the client
- A user can only cancel their own booking before it starts
- Validation on all DTOs, a global `@RestControllerAdvice` with a consistent JSON error shape, BCrypt passwords, stateless JWT filter, role-based access

**Data:** Flyway migration plus a seeder with the 3 bike types (6+ bikes), 1 admin (`admin@velora.com` / `Admin@123`) and 1 demo user. Swagger UI at `/swagger-ui.html`.

**Tests:** unit tests for booking overlap logic and price calculation, plus one controller integration test for auth.

---

## PHASE 5: INTEGRATION AND QUALITY

- Axios instance with a JWT interceptor and 401 handling; `.env` with `VITE_API_URL`
- `docker-compose.yml` with PostgreSQL + backend + frontend
- ESLint + Prettier configured
- Root **README** with setup steps, env vars, run commands (`npm run dev`, `mvn spring-boot:run`), demo credentials, screenshot placeholders and a short architecture overview

---

## MVP SCOPE

**In scope:** everything above.
**Out of scope:** real payments (use a mock "Pay at pickup"), email and SMS, maps and GPS, reviews, multi-language.

---

## WORKING RULES

1. Print a short plan and the folder tree first, then execute phase by phase.
2. After each phase, **run and verify it** (build the frontend, run `mvn test`, hit the API) and fix errors before continuing. No placeholder or TODO code.
3. Write clean, commented, production-grade code. No hardcoded secrets (use env vars and `application-*.yml`).
4. Commit after each phase with a clear message if git is available.
5. If context runs short, finish the current phase, summarize progress in `PROGRESS.md`, and continue from there.
6. At the end, report: how to run everything, what was built, what you couldn't do, and suggested next steps.

## DEFINITION OF DONE (WHOLE PROJECT)

- `mvn spring-boot:run` starts the API; `npm run dev` starts the site
- The home page shows a smooth, animated 3D bicycle exported from Blender
- A user can register, log in, browse bikes, change a bike's color in 3D, book a rental with no overlaps, and see it under My Rentals
- Admin can manage bikes and bookings
- No console errors, responsive on mobile, about 60fps

---

**Begin now with Phase 1.**
