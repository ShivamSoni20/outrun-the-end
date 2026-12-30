# Wheel transforms

The visual hierarchy runs from the vehicle through suspension, steering, rolling and the imported wheel. Measure world bounds before attachment and transform each bind center into car coordinates. Object3D.attach preserves the original wheel frame. Each update writes absolute Y travel, front-only Y steering and signed X rotation. Spin follows travel distance divided by measured radius. The simulation maintains separate previous angle, travel and spin for each wheel. Rendering interpolates all three and offsets travel for body pitch and lean.

The Ranger regression test compares the complete front-left bind matrix after 2,001 updates per wheel and a return to rest. VX-8 uses a measured 0.38 m radius, Ranger 0.34 m. Diagnostic captures use commanded angles and speeds. They cannot establish absence of jitter on every physical device.

Doors and detachable parts still use the existing release and deployment controllers. A general editor for arbitrary hinge locations and automatic pivot discovery on unknown GLBs remain outside this implementation.
