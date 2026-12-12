# Cell Dive

Open [Cell Dive](https://tothur.github.io/cellsim/) directly in a modern desktop browser with WebGL 2 and hardware acceleration. Everything needed to play is inside that file. The game starts facing a mitochondrion. Press Space to collect the first spectrum.

Choose **EN** or **HU** in the toolbar or any menu. Switching languages keeps your current dive, camera, selected target and survey progress. The game uses your browser language on first launch and remembers your choice when local storage is available. The [Hungarian guide](README.hu.md) covers the same controls.

## Piloting

| Input | Action |
| --- | --- |
| W / S | Accelerate / slow down and reverse. Release to coast to a stop. |
| Shift + W | Boost |
| A / D or ← / → | Turn |
| ↑ / ↓ | Pitch up / down |
| Q / E | Descend / ascend |
| Z / X | Translate left / right without turning. Combine with thrust or vertical movement. |
| C or camera button | Cycle chase, side, overhead and pilot views |
| 1 / 2 / 3 / 4 | Jump directly to chase / side / overhead / pilot |
| Right-drag or Option-drag | Orbit the submarine without steering. Press C to return to chase. |
| Drag | Steer horizontally and vertically |
| Wheel or + / − | Zoom. Zooming in from chase enters orbit. |
| Click or tap | Scan at that point in any camera view |
| Space or Scan target | Scan forward, or repeat the locked scan |
| [ / ] or Layer | Cycle through different materials and structures along the selected line of sight |
| V or Cytosol | Sample the surrounding solution |
| Esc or Release | Clear the selection and restore forward aim |
| N | Turn toward another survey target |
| Tab or Survey | Choose a structure to face and see a short biological note |
| L | Toggle headlights |
| H / P | Controls / pause |
| F / R | Toggle instruments / return to the start, keeping scans |

Use the left stick to move forward, reverse or slide sideways. Push fully forward to boost. Steer with the right stick and use the arrows to rise or dive. Tap to scan and pinch to zoom. The survey tracks six structures for the current session. Survey guidance turns the submarine toward a structure. The camera can move independently. The Raman panel shows the selected target and distance when a scan is locked. The lock follows the selected object as it moves. Press Esc to release it. The compass uses an arbitrary local north.

## Membrane close-up

Press **M** or select **Membrane** to pause the dive and inspect a magnified 3D cross-section. Drag to rotate, scroll to zoom, and select a component or its color key to read about it. Press **M** or **Esc** to return. The central channel is cut open to reveal ion passage. Sizes, colors and motion are illustrative. In the dive, phospholipid heads, channel assemblies and cortical attachments become clearer as you approach the plasma membrane. [Cell membrane organization](https://www.ncbi.nlm.nih.gov/books/NBK9928/)

## What the model shows

A generalized human cell spans roughly 24 × 18 × 24 µm. A violet nuclear envelope with pore complexes surrounds chromatin and a nucleolus. Watch for cargo at the pores and motor-driven vesicles moving along cyan microtubules. The blue folds carry ribosomes, the pink stacks represent the Golgi apparatus, and golden spheres are lipid droplets. Translucent mitochondrial envelopes reveal a simplified representation of the inner membrane folds.

This is an explanatory 3D model. Colors, cutaways, crowding, motion and relative sizes of small structures are adjusted for visibility. Routes are prescribed and repeat. The submarine, its inertia, and its optical reach are fictional. Collision boundaries approximate the largest organelles and leave fine structures passable.

### Details to explore

- Click a mitochondrion and use **Layer** to move from the outer surface through the inner membrane into the cristae and matrix. The model shows lamellar cristae with narrow junctions and paired ATP synthases along their curved edges. Their identity is supplied by the model. The protein bands alone cannot identify ATP synthase. [Crista junctions and ATP synthase organization](https://pmc.ncbi.nlm.nih.gov/articles/PMC11412358/)
- Look for two nuclear membranes, eightfold pore assemblies and particles passing in both directions. The pore complexes are enlarged. Their central channels, rings and spokes are simplified. [Nuclear envelope and pore structure](https://pmc.ncbi.nlm.nih.gov/articles/PMC11834525/)
- Follow the ER from ribosome-studded sheets to branching tubules and the outer nuclear membrane. The model represents connections with tubes and does not simulate the flow of material through a continuous lumen. [ER network architecture](https://pmc.ncbi.nlm.nih.gov/articles/PMC8355327/)
- Follow a moving vesicle to see alternating motor heads. Each track represents a hollow microtubule with 13 longitudinal protofilaments. Their widths, subunits and motor steps are magnified for readability. [Microtubules and kinesin](https://pmc.ncbi.nlm.nih.gov/articles/PMC3093571/)

The renderer allows up to 8.29 million pixels on suitable displays and adjusts resolution to frame rate. Zooming lets you examine the smaller structures. The model uses selected examples of common cell structures, with repeated traffic paths and illustrative cutaways. Layer selection is a viewing aid.

## Propeller flow

Press **2** and hold **W** to watch the propeller entrain nearby suspended particles. Hold **S** through a stop to reverse the rotation and draw particles toward the stern. The bright specks trace the simulated flow. Free particles and vesicles also move through that field, while attached structures and motor-driven cargo follow their own paths.

The velocity field combines axial flow with rotation around the propeller shaft and decays with distance. This is a visual approximation of local stirring. It does not solve the hydrodynamics of a real cytosol.

## Selecting a sample

Clicking a structure starts a scan at any distance. Use Layer to reach a ribosome on the rough ER, the interior of a mitochondrion, cargo in a vesicle or another structure along the same sightline. Each category appears once per selection. When the line of sight passes through open fluid, the cytosol is selected first and the cell membrane is available as another layer. The bright flow tracers represent cytosol, not individually identifiable molecules.

The six original survey goals remain. Scanning a part such as a crista also credits its parent structure. Other samples are available for exploration without changing the six-goal total. Scanning the submarine identifies its modeled material category without inventing a spectrum. Distance limits, layer selection and target tracking are gameplay conventions.

## Reading the instrument

The green line is a visible aiming aid for a simulated 785 nm near-infrared instrument. The plot runs left to right from 650 to 1800 cm⁻¹ with arbitrary intensity. The cell model supplies the target identity. Each target has a preset mixture of representative peaks with synthetic intensities and noise. The readout interprets that mixture. It cannot independently identify the organelle or unambiguously distinguish individual molecules in a mixture.

The main references for the model are [Cooper on microtubule motors](https://ncbi.nlm.nih.gov/books/NBK9833/), [Raman peak assignments in live cells](https://www.mdpi.com/2076-3921/11/3/573) and [The Raman Map of the Human Cell](https://pmc.ncbi.nlm.nih.gov/articles/PMC12332844/).

## Source

The cell and its animations are in `src/bio.js`, the vehicle in `src/sub.js`, camera controls in `src/views.js`, propeller flow in `src/flow.js`, point selection and extra sample types in `src/scanner.js`, the instrument and flight logic in `src/game.js`, and the interface in `src/index.html`. Run `npm ci` and `npm run build` to rebuild the offline file using Three.js and esbuild.
