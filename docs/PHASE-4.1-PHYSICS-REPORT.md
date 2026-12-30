# Phase 4.1 physics

GLB tyre vertices span ±0.38 m, confirmed by loaded bounds. Separate suspension, steering and rolling groups preserve authored wheels. Signed longitudinal displacement drives roll. The yaw-only chassis retains visual pitch and roll. Contact normals, travel, velocity and traction are sampled by four rays. Grip is averaged and damped. This remains an arcade model.

[Wheel frames](../artifacts/phase4.1-wheel-tests/) use angles equivalent to one second at the six requested speeds with opposite steering. They do not demonstrate actual 130 km/h driving. The [off-road trace](../artifacts/phase4.1-offroad-tests/) starts at a fixture and uses keyboard input. A separate test verifies support 59 m from the centreline and recovery after falling below the world.

Each solid hazard reuses a kinematic box and movable chunk. Damage uses relative normal speed, object class and existing door protection. Visual dust and glass are harmless. Water and lightning have no equivalent physical response. Complex objects use approximate boxes and distance-driven animation can pause when the car stops.
