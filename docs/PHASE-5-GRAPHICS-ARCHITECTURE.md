# Lighting and surfaces

One WebGL renderer and one animation loop render both vehicles. ACES output, sRGB color, clearcoat paint and transparent tinted windows remain. Material names survive conversion so controls can find Sprint yellow, Smoke, Piano black, Titanium and Polished. Rim tint can also tint other components using the same finish.

A prefiltered RoomEnvironment supplies garage light bands. Beyond station 20, the sky uses a locally decoded 1K Venice Sunset map with a generated fallback. Storm intensity attenuates the outdoor environment. The indoor change is a discrete switch and can be visible. The maps approximate reflections. Moving actors and nearby walls are absent from them. No live cubemap or screen-space reflections.

Asphalt roughness includes irregular pools, aggregate and repairs. Architecture uses merged garage fixtures and instanced district elements. Existing adaptive resolution and shadow tiers remain. Startup currently allocates both environment maps. The HDR download is local but synchronous with boot.
