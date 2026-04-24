export interface NavItem {
  slug: string;
  title: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navigation: NavGroup[] = [
  {
    label: "Introduction",
    items: [
      { slug: "introduction/what-is-vfx", title: "What is VFX?" },
      { slug: "introduction/reading-this-guide", title: "Reading this guide" },
    ],
  },
  {
    label: "Foundations",
    items: [
      { slug: "foundations/good-vfx-principles", title: "What makes good VFX" },
      { slug: "foundations/gpu-vs-cpu", title: "GPU vs CPU particles" },
      { slug: "foundations/performance-baselines", title: "Performance baselines" },
      { slug: "foundations/coordinate-spaces", title: "Coordinate spaces" },
      { slug: "foundations/blend-modes", title: "Blend modes" },
    ],
  },
  {
    label: "Tweens",
    items: [
      { slug: "tweens/the-tween-node", title: "The Tween node" },
      { slug: "tweens/easing-gallery", title: "Easing gallery" },
      { slug: "tweens/chaining-parallel", title: "Chaining & parallel" },
      { slug: "tweens/tween-method", title: "tween_method" },
      { slug: "tweens/tween-callback", title: "tween_callback" },
      { slug: "tweens/recipes", title: "Tween recipes" },
      { slug: "tweens/pitfalls", title: "Common pitfalls" },
    ],
  },
  {
    label: "GPUParticles 2D",
    items: [
      { slug: "gpu-particles-2d/basics", title: "GPUParticles2D basics" },
      { slug: "gpu-particles-2d/process-material", title: "ParticleProcessMaterial" },
      { slug: "gpu-particles-2d/emission-shapes", title: "Emission shapes" },
      { slug: "gpu-particles-2d/lifetime-curves", title: "Lifetime, curves, gradients" },
      { slug: "gpu-particles-2d/sub-emitters", title: "Sub-emitters" },
      { slug: "gpu-particles-2d/attractors", title: "Attractors" },
      { slug: "gpu-particles-2d/collision", title: "Collision" },
      { slug: "gpu-particles-2d/trails", title: "Trails in 2D" },
      { slug: "gpu-particles-2d/manual-emission", title: "Manual emission" },
    ],
  },
  {
    label: "GPUParticles 3D",
    items: [
      { slug: "gpu-particles-3d/basics", title: "GPUParticles3D basics" },
      { slug: "gpu-particles-3d/emission-meshes", title: "Emission shapes & meshes" },
      { slug: "gpu-particles-3d/trails-3d", title: "Trails in 3D" },
      { slug: "gpu-particles-3d/visibility-culling", title: "Visibility & culling" },
      { slug: "gpu-particles-3d/particle-shaders", title: "Particle shaders" },
    ],
  },
  {
    label: "CPUParticles",
    items: [
      { slug: "cpu-particles/when-cpu", title: "When CPU still makes sense" },
      { slug: "cpu-particles/migrating", title: "Migrating to GPU" },
    ],
  },
  {
    label: "Particle Recipes",
    items: [
      { slug: "recipes/explosion", title: "Explosion" },
      { slug: "recipes/fire", title: "Fire" },
      { slug: "recipes/smoke", title: "Smoke" },
      { slug: "recipes/sparks", title: "Sparks" },
      { slug: "recipes/magic-sparkle", title: "Magic sparkle" },
      { slug: "recipes/pickup-poof", title: "Pickup poof" },
      { slug: "recipes/muzzle-flash", title: "Muzzle flash" },
      { slug: "recipes/footstep-dust", title: "Footstep dust" },
      { slug: "recipes/rain-snow", title: "Rain & snow" },
      { slug: "recipes/blood-spatter", title: "Blood spatter" },
      { slug: "recipes/portal-swirl", title: "Portal swirl" },
      { slug: "recipes/lightning", title: "Lightning strike" },
    ],
  },
  {
    label: "Shader VFX",
    items: [
      { slug: "shaders/intro", title: "A quick shader primer" },
      { slug: "shaders/hit-flash", title: "Hit flash" },
      { slug: "shaders/dissolve", title: "Dissolve" },
      { slug: "shaders/outline", title: "Outline" },
      { slug: "shaders/hologram", title: "Hologram" },
      { slug: "shaders/shield-bubble", title: "Shield bubble" },
      { slug: "shaders/water-surface", title: "Water surface" },
      { slug: "shaders/heat-haze", title: "Heat haze" },
      { slug: "shaders/damage-vignette", title: "Damage vignette" },
    ],
  },
  {
    label: "Post-Processing",
    items: [
      { slug: "post-processing/world-environment", title: "WorldEnvironment" },
      { slug: "post-processing/bloom", title: "Bloom tuning" },
      { slug: "post-processing/chromatic-aberration", title: "Chromatic aberration" },
      { slug: "post-processing/crt-retro", title: "CRT & scanlines" },
      { slug: "post-processing/lut-grading", title: "LUT color grading" },
    ],
  },
  {
    label: "Trails & Motion",
    items: [
      { slug: "trails/line2d", title: "Line2D trails" },
      { slug: "trails/mesh-trails", title: "Mesh trails" },
      { slug: "trails/afterimage", title: "Afterimage effect" },
      { slug: "trails/speed-lines", title: "Speed lines" },
    ],
  },
  {
    label: "Composition",
    items: [
      { slug: "composition/layering", title: "Layering effects" },
      { slug: "composition/animation-player", title: "AnimationPlayer orchestration" },
      { slug: "composition/signal-spawning", title: "Signal-driven spawning" },
      { slug: "composition/object-pooling", title: "Object pooling for VFX" },
    ],
  },
  {
    label: "Performance",
    items: [
      { slug: "performance/budgets", title: "Particle budgets & profiling" },
      { slug: "performance/culling-lod", title: "Culling & LOD" },
      { slug: "performance/baking", title: "Baking to spritesheets" },
    ],
  },
  {
    label: "Tips & Tricks",
    items: [
      { slug: "tips/make-it-juicy", title: "Make it feel juicy" },
      { slug: "tips/layering-like-a-pro", title: "Layering like a pro" },
      { slug: "tips/debugging-vfx", title: "Debugging VFX" },
      { slug: "tips/reference-watching", title: "Learning from other games" },
      { slug: "tips/common-mistakes", title: "Common mistakes" },
    ],
  },
];

export const allSlugs: string[] = navigation.flatMap((group) =>
  group.items.map((item) => item.slug),
);
