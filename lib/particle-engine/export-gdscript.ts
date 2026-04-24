import type { EmitterConfig, ProcessMaterial } from "./types";

/**
 * Emit Godot 4.6 GDScript that builds an equivalent GPUParticles2D +
 * ParticleProcessMaterial. Gradient/curve resources are emitted as comments
 * pointing the reader toward the inspector — that's where curves/ramps
 * actually live in a real project.
 */
export function toGDScript(cfg: EmitterConfig): string {
  const m = cfg.material;
  const lines: string[] = [];

  lines.push("# --- GPUParticles2D ---");
  lines.push('var particles := GPUParticles2D.new()');
  lines.push(`particles.amount = ${cfg.amount}`);
  lines.push(`particles.lifetime = ${fmt(cfg.lifetime)}`);
  lines.push(`particles.one_shot = ${cfg.oneShot ? "true" : "false"}`);
  lines.push(`particles.explosiveness = ${fmt(cfg.explosiveness)}`);
  lines.push(`particles.preprocess = ${fmt(cfg.preprocess)}`);
  lines.push(`particles.amount_ratio = ${fmt(m.amountRatio)}`); // 4.2+
  lines.push(`particles.interp_to_end = ${fmt(m.interpToEnd)}`); // 4.2+
  lines.push("");

  lines.push("# --- ParticleProcessMaterial ---");
  lines.push("var material := ParticleProcessMaterial.new()");
  lines.push(`material.emission_shape = ${emissionShapeEnum(m)}`);
  if (m.emissionShape === "sphere" && m.emissionSphereRadius != null) {
    lines.push(`material.emission_sphere_radius = ${fmt(m.emissionSphereRadius)}`);
  }
  if (m.emissionShape === "box" && m.emissionBoxExtents) {
    lines.push(
      `material.emission_box_extents = Vector3(${fmt(m.emissionBoxExtents.x)}, ${fmt(m.emissionBoxExtents.y)}, 0.0)`,
    );
  }
  if (m.emissionShape === "ring" && m.emissionRingRadius) {
    lines.push(`material.emission_ring_inner_radius = ${fmt(m.emissionRingRadius.inner)}`);
    lines.push(`material.emission_ring_radius = ${fmt(m.emissionRingRadius.outer)}`);
  }
  lines.push("");

  lines.push("# Direction & velocity");
  lines.push(
    `material.direction = Vector3(${fmt(m.direction.x)}, ${fmt(m.direction.y)}, 0.0)`,
  );
  lines.push(`material.spread = ${fmt(m.spread)}`);
  lines.push(`material.initial_velocity_min = ${fmt(m.initialVelocity.min)}`);
  lines.push(`material.initial_velocity_max = ${fmt(m.initialVelocity.max)}`);
  lines.push("");

  lines.push("# Dynamics");
  lines.push(
    `material.gravity = Vector3(${fmt(m.gravity.x)}, ${fmt(m.gravity.y)}, 0.0)`,
  );
  lines.push(`material.damping_min = ${fmt(m.damping.min)}`);
  lines.push(`material.damping_max = ${fmt(m.damping.max)}`);
  lines.push(
    `material.damping_as_friction = ${m.dampingAsFriction ? "true" : "false"}`,
  );
  lines.push(`material.angular_velocity_min = ${fmt(m.angularVelocity.min)}`);
  lines.push(`material.angular_velocity_max = ${fmt(m.angularVelocity.max)}`);
  lines.push(`material.linear_accel_min = ${fmt(m.linearAccel.min)}`);
  lines.push(`material.linear_accel_max = ${fmt(m.linearAccel.max)}`);
  lines.push(`material.radial_accel_min = ${fmt(m.radialAccel.min)}`);
  lines.push(`material.radial_accel_max = ${fmt(m.radialAccel.max)}`);
  lines.push(`material.tangential_accel_min = ${fmt(m.tangentialAccel.min)}`);
  lines.push(`material.tangential_accel_max = ${fmt(m.tangentialAccel.max)}`);
  lines.push("");

  lines.push("# Appearance");
  lines.push(`material.scale_min = ${fmt(m.scale.min)}`);
  lines.push(`material.scale_max = ${fmt(m.scale.max)}`);
  lines.push(
    "# TODO: Wire scale_curve (CurveTexture), color_ramp (GradientTexture1D), alpha_curve",
  );
  lines.push("# — create these in the inspector and drag them onto the material.");
  lines.push("");

  lines.push("particles.process_material = material");
  lines.push("add_child(particles)");

  return lines.join("\n");
}

function fmt(n: number): string {
  if (!Number.isFinite(n)) return "0.0";
  // Keep trailing zero so GDScript reads it as a float (e.g. `1.0` not `1`).
  const rounded = Math.round(n * 1000) / 1000;
  return Number.isInteger(rounded) ? `${rounded}.0` : String(rounded);
}

function emissionShapeEnum(m: ProcessMaterial): string {
  switch (m.emissionShape) {
    case "point":
      return "ParticleProcessMaterial.EMISSION_SHAPE_POINT";
    case "sphere":
      return "ParticleProcessMaterial.EMISSION_SHAPE_SPHERE";
    case "box":
      return "ParticleProcessMaterial.EMISSION_SHAPE_BOX";
    case "ring":
      return "ParticleProcessMaterial.EMISSION_SHAPE_RING";
  }
}
