# Visual and Interaction Plan

## Art direction proposal

**A city between worlds:** an imagined place suspended between a night sky and a distant horizon. Its architecture should feel strange enough to invite curiosity, but clear enough that visitors can read the story and recognize each chapter.

- **Mood:** moody cinematic atmosphere with warm, hopeful light in each district.
- **Palette:** deep ink blue and violet for the sky; cool blue-green shadows; amber and soft gold for activity, connection, and progress.
- **Forms:** floating foundations, curved bridges, tall geometric towers, distant moons, atmospheric haze, and sparse moving lights. Avoid recognizable real-world landmarks.
- **Project symbols:** abstract objects communicate the theme without pretending to depict a real clinic, school, or workplace. Examples: connected medicine containers and data lights for care; linked signals for response; branching pathways for learning; illuminated studios and routes for opportunity.
- **Final image:** a rocket rises from beyond the city, pauses at two possible routes, then climbs between them toward the stars.

The proposal uses stylized 3D geometry rather than photorealism. This keeps the city visually coherent, makes the first prototype achievable, and leaves room for distinct camera angles and lighting.

## Camera and navigation

- Keep the 3D city on screen as a full-viewport layer while ordinary page sections carry the story text.
- Use native vertical scrolling to move the camera along a gently curving route between chapter anchors. Scrolling must remain the dependable forward and backward control.
- Change camera height, orientation, focal length, and distance at selected moments so the journey feels filmed rather than like a rigid rail shot.
- Let pointer movement introduce bounded look-around within each scene. The camera stays near the story direction so visitors can explore without losing the next destination.
- Give every chapter a visible navigation label and an accessible way to jump between chapters.
- On touchscreens, keep one-finger vertical scrolling for story progression and allow a deliberate drag gesture to look around.
- Use smaller, simpler city details and a capped render resolution on phones and lower-powered devices.

## Scene rhythm

| Stop | Camera move | Visual cue | Emotional tone |
| --- | --- | --- | --- |
| City appears | High wide view, then a slow descent | Districts visible through the haze | Curious, quiet |
| Care | Lower pass through a connected district | Storage, records, and pathways link together | Grounded, attentive |
| Response | Turn across intersecting routes | Distant signal points connect | Focused, kinetic |
| Learning | Slow orbit around branching paths | Paths gently change and progress lights appear | Calm, encouraging |
| Energy | Rise alongside warm thermal towers | Sand-battery forms and a warm core | Curious, expansive |
| Opportunity | Rise through connected studios and bridges | Skills and opportunities converge | Warm, forward-moving |
| Wider horizons | Sweep across a transit commons | Multiple routes share a central hub | Expansive |
| Ascent | Pull back, pause at the fork, then tilt upward | Rocket and two futures beneath a star field | Reflective, open |

## Sound

- Begin muted. Visitors opt in through a persistent sound control.
- Give each district a distinct ambient texture and a shared musical motif that changes with the story.
- Crossfade between scenes instead of cutting abruptly.
- Keep sound supportive and quiet beneath narration and interface cues. No necessary information is delivered only through sound.
- Use original or properly licensed material; do not rely on copyrighted soundtrack clips.

## Technical approach

- **Application:** React with Vite for the page and its story content.
- **3D:** Three.js through React Three Fiber. Fiber lets the 3D scene use React components and provides a responsive canvas, camera, render loop, and pointer events. See the [React Three Fiber first-scene guide](https://r3f.docs.pmnd.rs/getting-started/your-first-scene) and [Canvas API](https://r3f.docs.pmnd.rs/api/canvas).
- **Camera path:** a small custom route tied to page scroll progress. Keep the story text in semantic HTML so it stays readable, indexable, and usable when 3D is unavailable.
- **Initial art assets:** procedural geometry, lights, and particles. Add authored models or audio later when the story and route feel right.
- **Performance:** cap pixel ratio, keep geometry and lighting restrained, and provide a 2D chapter fallback if WebGL is unavailable. Three.js documents responsive canvas sizing and the trade-offs of high device pixel ratios in its [responsive design guide](https://threejs.org/manual/pages/responsive.html); React Three Fiber supports a Canvas fallback in its [API](https://r3f.docs.pmnd.rs/api/canvas).
- **Motion and access:** respect reduced-motion settings, retain keyboard-operable chapter navigation, show visible focus, and never make mouse movement the only way to understand a scene.

## Build sequence

1. Put the approved story and chapter text into a responsive, readable page.
2. Add a simple full-height 3D city and test the scroll-linked camera path.
3. Add bounded look-around and chapter navigation.
4. Shape each district with its own lighting, landmark, and camera transition.
5. Add opt-in scene audio and crossfades.
6. Refine mobile behavior, reduced-motion behavior, and the non-WebGL fallback.

The first working version should establish the journey and camera feel with original geometric shapes. Detailed models, polished music, and fine visual effects can follow once the route reads well.
