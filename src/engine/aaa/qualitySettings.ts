import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

export type QualityLevel = "low" | "medium" | "high" | "ultra";

export type TechSectionId =
  | "performance"
  | "geometry"
  | "materials"
  | "lighting"
  | "shadows"
  | "atmosphere"
  | "reflections"
  | "raytracing"
  | "water"
  | "foliage"
  | "postprocessing"
  | "antialiasing"
  | "animation"
  | "vfx_physics"
  | "game_feel"
  | "audio"
  | "world_building";

export interface QualityTierParams {
  ddgiRaysPerProbe: number;
  ssgiExtraRays: number;
  csmAtlasSize: number;
  pcssFilterTaps: number;
  aoQualityStep: number;
  ssrSteps: number;
  pomLayers: number;
  tessellationFactor: number;
  grassDistanceStep: number;
  droppedTextureMips: number;
  volumetricFogSteps: number;
  volumetricCloudSteps: number;
  fftOceanSize: number;
  grassDensity: number;
  dofSamples: number;
}

export const QUALITY_LEVEL_PARAMS: Record<QualityLevel, QualityTierParams> = {
  low: {
    ddgiRaysPerProbe: 32,
    ssgiExtraRays: 0,
    csmAtlasSize: 1024,
    pcssFilterTaps: 14,
    aoQualityStep: 0,
    ssrSteps: 16,
    pomLayers: -1,
    tessellationFactor: 8,
    grassDistanceStep: 0,
    droppedTextureMips: 2,
    volumetricFogSteps: 12,
    volumetricCloudSteps: 16,
    fftOceanSize: 128,
    grassDensity: 0.3,
    dofSamples: 28,
  },
  medium: {
    ddgiRaysPerProbe: 48,
    ssgiExtraRays: 1,
    csmAtlasSize: 2048,
    pcssFilterTaps: 20,
    aoQualityStep: 1,
    ssrSteps: 32,
    pomLayers: 0,
    tessellationFactor: 16,
    grassDistanceStep: 1,
    droppedTextureMips: 1,
    volumetricFogSteps: 22,
    volumetricCloudSteps: 28,
    fftOceanSize: 128,
    grassDensity: 0.55,
    dofSamples: 42,
  },
  high: {
    ddgiRaysPerProbe: 64,
    ssgiExtraRays: 2,
    csmAtlasSize: 4096,
    pcssFilterTaps: 26,
    aoQualityStep: 2,
    ssrSteps: 48,
    pomLayers: 2,
    tessellationFactor: 32,
    grassDistanceStep: 2,
    droppedTextureMips: 0,
    volumetricFogSteps: 32,
    volumetricCloudSteps: 40,
    fftOceanSize: 256,
    grassDensity: 1.0,
    dofSamples: 56,
  },
  ultra: {
    ddgiRaysPerProbe: 128,
    ssgiExtraRays: 4,
    csmAtlasSize: 8192,
    pcssFilterTaps: 32,
    aoQualityStep: 3,
    ssrSteps: 64,
    pomLayers: 4,
    tessellationFactor: 64,
    grassDistanceStep: 4,
    droppedTextureMips: 0,
    volumetricFogSteps: 52,
    volumetricCloudSteps: 64,
    fftOceanSize: 256,
    grassDensity: 1.0,
    dofSamples: 84,
  },
};

export interface AAATechSpec {
  id: string;
  name: string;
  sectionId: TechSectionId;
  sectionLabel: string;
  minLevel: QualityLevel;
  budgetMs: number;
  file: string;
  paramKey?: keyof QualityTierParams;
  implementation: "native" | "web_equivalent";
  replacementNote?: string;
}

type RawTechTuple = [
  id: string,
  name: string,
  minLevel: QualityLevel,
  budgetMs: number,
  file: string,
  paramKey?: keyof QualityTierParams,
  replacementNote?: string,
];

function buildSection(
  sectionId: TechSectionId,
  sectionLabel: string,
  items: RawTechTuple[]
): AAATechSpec[] {
  return items.map(([id, name, minLevel, budgetMs, file, paramKey, replacementNote]) => ({
    id,
    name,
    sectionId,
    sectionLabel,
    minLevel,
    budgetMs,
    file,
    paramKey,
    implementation: replacementNote ? "web_equivalent" : "native",
    replacementNote,
  }));
}

export const AAA_TECH_CATALOG: AAATechSpec[] = [
  // 1. Performance (9)
  ...buildSection("performance", "1. Performance", [
    ["frame_budget", "Frame Budget", "low", 0.05, "src/engine/aaa/performanceEngine.ts"],
    ["gpu_profiling", "GPU Profiling", "low", 0.08, "src/engine/aaa/performanceEngine.ts", undefined, "WebGL2 EXT_disjoint_timer_query_webgl2 + CPU pass timers (replaces RenderDoc/Nsight native hooks)"],
    ["draw_call_batching", "Draw Call Batching", "low", 0.12, "src/engine/aaa/performanceEngine.ts"],
    ["async_compute", "Async Compute", "medium", 0.10, "src/engine/aaa/performanceEngine.ts", undefined, "Frame-staggered time-sliced WebGL2/JS compute queue (browsers expose a single GPU queue)"],
    ["shader_caching", "Shader Caching", "low", 0.03, "src/engine/aaa/performanceEngine.ts", undefined, "Driver+build keyed shader manifest & Three.js program cache (WebGL hides binary program blobs on disk)"],
    ["pso_precaching", "PSO Precaching", "low", 0.04, "src/engine/aaa/performanceEngine.ts", undefined, "Three.js compileAsync progressive pipeline warm-up behind loading/idle frames"],
    ["overdraw_reduction", "Overdraw Reduction", "low", 0.15, "src/engine/aaa/performanceEngine.ts"],
    ["memory_streaming", "Memory Streaming", "low", 0.06, "src/engine/aaa/performanceEngine.ts"],
    ["render_graph", "Render Graph", "low", 0.08, "src/engine/aaa/performanceEngine.ts"],
  ]),

  // 2. Geometry & Detail (21)
  ...buildSection("geometry", "2. Geometry & Detail", [
    ["lod", "Level of Detail (LOD)", "low", 0.12, "src/engine/aaa/geometryEngine.ts"],
    ["hlod", "HLOD (Hierarchical LOD)", "medium", 0.14, "src/engine/aaa/geometryEngine.ts"],
    ["instancing", "Instancing", "low", 0.18, "src/engine/aaa/geometryEngine.ts"],
    ["hierarchical_instanced_meshes", "Hierarchical Instanced Meshes", "medium", 0.16, "src/engine/aaa/geometryEngine.ts"],
    ["impostors", "Impostors", "medium", 0.12, "src/engine/aaa/geometryEngine.ts"],
    ["octahedral_impostors", "Octahedral Impostors", "high", 0.15, "src/engine/aaa/geometryEngine.ts"],
    ["billboards", "Billboards", "low", 0.08, "src/engine/aaa/geometryEngine.ts"],
    ["mesh_simplification", "Mesh Simplification", "low", 0.05, "src/engine/aaa/geometryEngine.ts"],
    ["bevel_chamfer_edges", "Bevel / Chamfer Edges", "medium", 0.06, "src/engine/aaa/geometryEngine.ts"],
    ["weighted_normals", "Weighted Normals", "medium", 0.04, "src/engine/aaa/geometryEngine.ts"],
    ["smoothing_groups", "Smoothing Groups", "low", 0.03, "src/engine/aaa/geometryEngine.ts"],
    ["silhouette_detail", "Silhouette Detail", "high", 0.08, "src/engine/aaa/geometryEngine.ts"],
    ["kitbashing", "Kitbashing", "low", 0.04, "src/engine/aaa/geometryEngine.ts"],
    ["modular_assets", "Modular Assets", "low", 0.04, "src/engine/aaa/geometryEngine.ts"],
    ["frustum_culling", "Frustum Culling", "low", 0.09, "src/engine/aaa/geometryEngine.ts"],
    ["occlusion_culling", "Occlusion Culling", "medium", 0.14, "src/engine/aaa/geometryEngine.ts"],
    ["hi_z_occlusion", "Hi-Z Occlusion", "high", 0.22, "src/engine/aaa/geometryEngine.ts"],
    ["distance_culling", "Distance Culling", "low", 0.06, "src/engine/aaa/geometryEngine.ts", "grassDistanceStep"],
    ["streaming", "Streaming", "low", 0.10, "src/engine/aaa/geometryEngine.ts"],
    ["mipmapping", "Mipmapping", "low", 0.04, "src/engine/aaa/geometryEngine.ts"],
    ["texture_streaming", "Texture Streaming", "low", 0.08, "src/engine/aaa/geometryEngine.ts", "droppedTextureMips"],
  ]),

  // 3. Materials & Surfaces (39)
  ...buildSection("materials", "3. Materials & Surfaces", [
    ["pbr", "PBR (Physically Based Rendering)", "low", 0.35, "src/engine/aaa/materialsEngine.ts"],
    ["metallic_roughness_workflow", "Metallic / Roughness Workflow", "low", 0.08, "src/engine/aaa/materialsEngine.ts"],
    ["albedo_base_color", "Albedo / Base Color", "low", 0.03, "src/engine/aaa/materialsEngine.ts"],
    ["normal_maps", "Normal Maps", "low", 0.12, "src/engine/aaa/materialsEngine.ts"],
    ["detail_normal_maps", "Detail Normal Maps", "medium", 0.14, "src/engine/aaa/materialsEngine.ts"],
    ["roughness_maps", "Roughness Maps", "low", 0.08, "src/engine/aaa/materialsEngine.ts"],
    ["height_maps", "Height Maps", "medium", 0.08, "src/engine/aaa/materialsEngine.ts"],
    ["pom", "Parallax Occlusion Mapping (POM)", "high", 0.38, "src/engine/aaa/materialsEngine.ts", "pomLayers"],
    ["displacement", "Displacement", "high", 0.18, "src/engine/aaa/materialsEngine.ts"],
    ["tessellation", "Tessellation", "high", 0.24, "src/engine/aaa/materialsEngine.ts", "tessellationFactor", "Subdivided patch instancing & vertex-shader displacement (WebGL2 lacks hardware hull/domain tessellation stages)"],
    ["triplanar_mapping", "Triplanar Mapping", "medium", 0.16, "src/engine/aaa/materialsEngine.ts"],
    ["layered_materials", "Layered Materials", "medium", 0.14, "src/engine/aaa/materialsEngine.ts"],
    ["material_blending", "Material Blending", "medium", 0.10, "src/engine/aaa/materialsEngine.ts"],
    ["vertex_color_blending", "Vertex Color Blending", "low", 0.06, "src/engine/aaa/materialsEngine.ts"],
    ["height_based_blending", "Height-Based Blending", "medium", 0.09, "src/engine/aaa/materialsEngine.ts"],
    ["clear_coat", "Clear Coat", "medium", 0.12, "src/engine/aaa/materialsEngine.ts"],
    ["anisotropy", "Anisotropy", "high", 0.14, "src/engine/aaa/materialsEngine.ts"],
    ["sheen", "Sheen", "medium", 0.09, "src/engine/aaa/materialsEngine.ts"],
    ["thin_film_iridescence", "Thin-Film Iridescence", "high", 0.12, "src/engine/aaa/materialsEngine.ts"],
    ["sss", "Subsurface Scattering (SSS)", "medium", 0.16, "src/engine/aaa/materialsEngine.ts"],
    ["screen_space_sss", "Screen-Space Subsurface Scattering", "high", 0.26, "src/engine/aaa/materialsEngine.ts"],
    ["translucency", "Translucency", "medium", 0.09, "src/engine/aaa/materialsEngine.ts"],
    ["two_sided_foliage_shading", "Two-Sided Foliage Shading", "low", 0.07, "src/engine/aaa/materialsEngine.ts"],
    ["transmission", "Transmission", "high", 0.28, "src/engine/aaa/materialsEngine.ts"],
    ["multi_scatter_energy_compensation", "Multi-Scatter Energy Compensation", "medium", 0.06, "src/engine/aaa/materialsEngine.ts"],
    ["ggx_microfacet_brdf", "GGX / Microfacet BRDF", "low", 0.12, "src/engine/aaa/materialsEngine.ts"],
    ["detail_textures", "Detail Textures", "medium", 0.08, "src/engine/aaa/materialsEngine.ts"],
    ["texture_atlases", "Texture Atlases", "low", 0.04, "src/engine/aaa/materialsEngine.ts"],
    ["trim_sheets", "Trim Sheets", "low", 0.04, "src/engine/aaa/materialsEngine.ts"],
    ["tileable_textures", "Tileable Textures", "low", 0.03, "src/engine/aaa/materialsEngine.ts"],
    ["stochastic_texturing", "Stochastic Texturing", "medium", 0.18, "src/engine/aaa/materialsEngine.ts"],
    ["decals", "Decals", "low", 0.09, "src/engine/aaa/materialsEngine.ts"],
    ["deferred_decals", "Deferred Decals", "high", 0.16, "src/engine/aaa/materialsEngine.ts", undefined, "Depth-projected screen-space / forward+ decal pass (WebGL2 forward+ architecture)"],
    ["mesh_decals", "Mesh Decals", "medium", 0.07, "src/engine/aaa/materialsEngine.ts"],
    ["wear_tear_edge_wear", "Wear & Tear / Edge Wear", "medium", 0.08, "src/engine/aaa/materialsEngine.ts"],
    ["weathering", "Weathering", "medium", 0.09, "src/engine/aaa/materialsEngine.ts"],
    ["grime_dirt_masks", "Grime / Dirt Masks", "medium", 0.07, "src/engine/aaa/materialsEngine.ts"],
    ["curvature_maps", "Curvature Maps", "medium", 0.06, "src/engine/aaa/materialsEngine.ts"],
    ["procedural_materials", "Procedural Materials", "low", 0.05, "src/engine/aaa/materialsEngine.ts"],
  ]),

  // 4. Lighting (30)
  ...buildSection("lighting", "4. Lighting", [
    ["global_illumination", "Global Illumination (GI)", "low", 0.30, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["realtime_gi", "Real-time GI", "medium", 0.35, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["irradiance_volumes", "Irradiance Volumes", "medium", 0.18, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ddgi", "DDGI (Dynamic Diffuse Global Illumination)", "medium", 0.55, "src/engine/aaa/lightingShadowsEngine.ts", "ddgiRaysPerProbe"],
    ["radiance_cache", "Radiance Cache", "medium", 0.22, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ssgi", "Screen-Space GI (SSGI)", "medium", 0.52, "src/engine/aaa/lightingShadowsEngine.ts", "ssgiExtraRays"],
    ["lumen_hybrid_gi", "Lumen-style Hybrid GI", "high", 0.42, "src/engine/aaa/lightingShadowsEngine.ts", undefined, "Screen-space GI with world-space DDGI radiance-cache miss fallback"],
    ["multi_bounce_indirect", "Multi-Bounce Indirect Light", "medium", 0.16, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["color_bleeding", "Color Bleeding", "low", 0.08, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["sky_light", "Sky Light", "low", 0.06, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["skylight_occlusion", "Skylight Occlusion", "medium", 0.09, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["bent_normals", "Bent Normals", "high", 0.14, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["sh_lighting", "Spherical Harmonics (SH) Lighting", "low", 0.05, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ibl", "Image-Based Lighting (IBL)", "low", 0.14, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["physical_sun_sky", "Physical Sun & Sky", "low", 0.12, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["directional_light", "Directional Light", "low", 0.10, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["point_spot_rect_lights", "Point / Spot / Rect / Area Lights", "low", 0.22, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ltc_area_lights", "LTC Area Lights", "high", 0.26, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ies_light_profiles", "IES Light Profiles", "high", 0.11, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["light_functions_gobos", "Light Functions / Gobos / Cookies", "medium", 0.12, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["emissive_lighting", "Emissive Lighting", "low", 0.09, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["practical_lights", "Practical Lights", "low", 0.08, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["motivated_lighting", "Motivated Lighting", "low", 0.05, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["three_point_lighting", "Three-Point Lighting", "low", 0.06, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["rim_light", "Rim Light", "low", 0.05, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["bounce_card_fill_light", "Bounce Card / Fill Light", "medium", 0.06, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["clustered_forward_deferred", "Clustered Forward / Deferred Lighting", "medium", 0.28, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["light_leaking_prevention", "Light Leaking Prevention", "medium", 0.07, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["pbr_light_units", "Physically Based Light Units (Lux, Lumens, Candela)", "low", 0.03, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["kelvin_color_temperature", "Kelvin Color Temperature", "low", 0.02, "src/engine/aaa/lightingShadowsEngine.ts"],
  ]),

  // 5. Shadows & Occlusion (16)
  ...buildSection("shadows", "5. Shadows & Occlusion", [
    ["shadow_maps", "Shadow Maps", "low", 0.45, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["csm", "Cascaded Shadow Maps (CSM)", "low", 0.65, "src/engine/aaa/lightingShadowsEngine.ts", "csmAtlasSize"],
    ["cascade_blending", "Cascade Blending", "medium", 0.10, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["pcss", "PCSS (Percentage-Closer Soft Shadows)", "low", 0.48, "src/engine/aaa/lightingShadowsEngine.ts", "pcssFilterTaps"],
    ["contact_shadows", "Contact Shadows", "medium", 0.22, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["screen_space_shadows", "Screen-Space Shadows", "high", 0.28, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["capsule_shadows", "Capsule Shadows", "medium", 0.14, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ray_traced_shadows", "Ray-Traced Shadows", "ultra", 0.35, "src/engine/aaa/lightingShadowsEngine.ts", undefined, "Software BVH cone-traced shadow rays + SIGMA temporal denoise (WebGL2 lacks hardware RT cores)"],
    ["cloud_shadows", "Cloud Shadows", "medium", 0.12, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["shadow_bias_slope_bias", "Shadow Bias / Slope Bias", "low", 0.02, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["ambient_occlusion", "Ambient Occlusion (AO)", "low", 0.20, "src/engine/aaa/lightingShadowsEngine.ts", "aoQualityStep"],
    ["gtao", "GTAO", "medium", 0.42, "src/engine/aaa/lightingShadowsEngine.ts", "aoQualityStep"],
    ["baked_ao", "Baked AO", "low", 0.04, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["specular_occlusion", "Specular Occlusion", "medium", 0.06, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["micro_shadowing", "Micro-Shadowing", "low", 0.04, "src/engine/aaa/lightingShadowsEngine.ts"],
    ["horizon_based_occlusion", "Horizon-Based Occlusion", "medium", 0.05, "src/engine/aaa/lightingShadowsEngine.ts"],
  ]),

  // 6. Atmosphere & Sky (15)
  ...buildSection("atmosphere", "6. Atmosphere & Sky", [
    ["rayleigh_scattering", "Rayleigh Scattering", "low", 0.10, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["mie_scattering", "Mie Scattering", "low", 0.08, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["aerial_perspective", "Aerial Perspective", "medium", 0.12, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["exponential_height_fog", "Exponential Height Fog", "low", 0.10, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["volumetric_fog", "Volumetric Fog", "medium", 0.46, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "volumetricFogSteps"],
    ["froxel_fog", "Froxel Fog", "high", 0.34, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "volumetricFogSteps", "Temporal froxel slice volume integrated in WebGL2 fragment pass (replaces native compute dispatch)"],
    ["god_rays", "God Rays / Light Shafts", "medium", 0.18, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["crepuscular_rays", "Crepuscular Rays", "medium", 0.24, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["volumetric_clouds", "Volumetric Clouds", "medium", 0.52, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "volumetricCloudSteps"],
    ["sky_dome", "Sky Dome", "low", 0.09, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["star_field_night_sky", "Star Field / Night Sky", "low", 0.06, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["moonlight", "Moonlight", "low", 0.05, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["wind_system", "Wind System", "low", 0.04, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["dust_haze", "Dust / Haze", "medium", 0.14, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["heat_shimmer", "Heat Shimmer", "high", 0.16, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
  ]),

  // 7. Reflections (13)
  ...buildSection("reflections", "7. Reflections", [
    ["ssr", "Screen-Space Reflections (SSR)", "medium", 0.48, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "ssrSteps"],
    ["hi_z_ssr", "Hi-Z SSR", "high", 0.28, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "ssrSteps"],
    ["reflection_probes", "Reflection Probes", "low", 0.14, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["reflection_captures", "Reflection Captures", "medium", 0.12, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["box_projected_cubemaps", "Box-Projected / Parallax-Corrected Cubemaps", "medium", 0.10, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["planar_reflections", "Planar Reflections", "medium", 0.36, "src/components/three/ObuasiPlanarReflections.tsx"],
    ["ray_traced_reflections", "Ray-Traced Reflections", "ultra", 0.40, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", undefined, "BVH GGX cone-trace + radiance cache shading fallback (WebGL2 lacks hardware DXR/VK_KHR_ray_tracing)"],
    ["hybrid_reflections", "Hybrid Reflections (SSR + RT Fallback)", "high", 0.22, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["stochastic_ssr", "Stochastic SSR", "high", 0.24, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", "ssrSteps"],
    ["glossy_reflections", "Glossy Reflections", "low", 0.08, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["fresnel", "Fresnel", "low", 0.03, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["specular_highlights", "Specular Highlights", "low", 0.05, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["specular_aa", "Specular Anti-Aliasing", "medium", 0.06, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
  ]),

  // 8. Ray Tracing & Path Tracing (8)
  ...buildSection("raytracing", "8. Ray Tracing & Path Tracing", [
    ["bvh", "BVH (Bounding Volume Hierarchy)", "medium", 0.18, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["tlas_blas", "TLAS / BLAS", "medium", 0.14, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", undefined, "CPU/DataTexture two-level BVH (BLAS per mesh, TLAS rebuilt per frame for WebGL2 ray queries)"],
    ["rt_translucency", "RT Translucency", "ultra", 0.24, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", undefined, "Refractive Beer-Lambert multi-event analytic ray evaluation"],
    ["denoising", "Denoising", "medium", 0.20, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["svgf_temporal_denoiser", "SVGF / Temporal Denoiser", "high", 0.34, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["nrd_denoising", "NRD-style Denoising", "high", 0.28, "src/engine/aaa/atmosphereReflectionsRtEngine.ts", undefined, "WebGL2 ReBLUR/SIGMA-inspired variance-guided à-trous spatial-temporal filter (replaces native NVIDIA NRD SDK)"],
    ["importance_sampling", "Importance Sampling", "medium", 0.09, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
    ["blue_noise_sampling", "Blue Noise Sampling", "low", 0.04, "src/engine/aaa/atmosphereReflectionsRtEngine.ts"],
  ]),

  // 9. Water (11)
  ...buildSection("water", "9. Water", [
    ["fft_ocean", "FFT Ocean", "low", 0.42, "src/engine/aaa/waterFoliageEngine.ts", "fftOceanSize"],
    ["water_caustics", "Water Caustics", "medium", 0.14, "src/engine/aaa/waterFoliageEngine.ts"],
    ["underwater_fog", "Underwater Fog", "low", 0.06, "src/engine/aaa/waterFoliageEngine.ts"],
    ["water_refraction", "Refraction", "medium", 0.16, "src/engine/aaa/waterFoliageEngine.ts"],
    ["water_foam", "Foam", "low", 0.09, "src/engine/aaa/waterFoliageEngine.ts"],
    ["shoreline_waves", "Shoreline Waves", "low", 0.08, "src/engine/aaa/waterFoliageEngine.ts"],
    ["flow_maps", "Flow Maps", "medium", 0.07, "src/engine/aaa/waterFoliageEngine.ts"],
    ["depth_based_water_color", "Depth-Based Water Color", "low", 0.06, "src/engine/aaa/waterFoliageEngine.ts"],
    ["water_reflections", "Water Reflections", "low", 0.18, "src/engine/aaa/waterFoliageEngine.ts"],
    ["wet_surfaces", "Wet Surfaces", "medium", 0.10, "src/engine/aaa/waterFoliageEngine.ts"],
    ["ripples", "Ripples", "medium", 0.14, "src/engine/aaa/waterFoliageEngine.ts"],
  ]),

  // 10. Foliage & Nature (15)
  ...buildSection("foliage", "10. Foliage & Nature", [
    ["foliage_wind_animation", "Foliage Wind Animation", "low", 0.10, "src/engine/aaa/waterFoliageEngine.ts"],
    ["vertex_wind", "Vertex Wind", "low", 0.08, "src/engine/aaa/waterFoliageEngine.ts"],
    ["pivot_painter", "Pivot Painter", "medium", 0.09, "src/engine/aaa/waterFoliageEngine.ts"],
    ["grass_instancing", "Grass Instancing", "low", 0.34, "src/engine/aaa/waterFoliageEngine.ts", "grassDensity"],
    ["grass_interaction", "Grass Interaction", "medium", 0.12, "src/engine/aaa/waterFoliageEngine.ts"],
    ["foliage_translucency", "Foliage Translucency", "low", 0.07, "src/engine/aaa/waterFoliageEngine.ts"],
    ["leaf_backlighting", "Leaf Backlighting", "medium", 0.07, "src/engine/aaa/waterFoliageEngine.ts"],
    ["alpha_to_coverage", "Alpha-to-Coverage", "medium", 0.05, "src/engine/aaa/waterFoliageEngine.ts"],
    ["dithered_lod_transition", "Dithered LOD Transition", "medium", 0.06, "src/engine/aaa/waterFoliageEngine.ts"],
    ["procedural_scattering", "Procedural Scattering", "low", 0.08, "src/engine/aaa/waterFoliageEngine.ts"],
    ["biome_rules", "Biome Rules", "low", 0.05, "src/engine/aaa/waterFoliageEngine.ts"],
    ["ground_cover", "Ground Cover", "medium", 0.14, "src/engine/aaa/waterFoliageEngine.ts"],
    ["rocks_debris_scattering", "Rocks & Debris Scattering", "low", 0.10, "src/engine/aaa/waterFoliageEngine.ts"],
    ["terrain_blending", "Terrain Blending", "medium", 0.08, "src/engine/aaa/waterFoliageEngine.ts"],
    ["landscape_layers", "Landscape Layers", "low", 0.12, "src/engine/aaa/waterFoliageEngine.ts"],
  ]),

  // 11. Post-Processing & Camera (18)
  ...buildSection("postprocessing", "11. Post-Processing & Camera", [
    ["hdr_rendering", "HDR Rendering", "low", 0.18, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["tone_mapping", "Tone Mapping", "low", 0.05, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["agx", "AgX", "low", 0.06, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["color_grading", "Color Grading", "low", 0.08, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["auto_exposure", "Auto-Exposure / Eye Adaptation", "medium", 0.14, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["ev100_exposure", "EV100 Exposure", "low", 0.03, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["local_exposure", "Local Exposure", "high", 0.18, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["bloom", "Bloom", "low", 0.32, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["dof", "Depth of Field (DoF)", "high", 0.44, "src/engine/aaa/postProcessingCameraEngine.ts", "dofSamples"],
    ["bokeh", "Bokeh", "high", 0.24, "src/engine/aaa/postProcessingCameraEngine.ts", "dofSamples"],
    ["motion_blur", "Motion Blur", "medium", 0.22, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["per_object_motion_blur", "Per-Object Motion Blur", "high", 0.20, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["vignette", "Vignette", "low", 0.03, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["sharpening", "Sharpening", "low", 0.12, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["physical_camera", "Physical Camera (Aperture, Shutter, ISO)", "low", 0.03, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["focal_length_sensor_size", "Focal Length / Sensor Size", "low", 0.02, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["camera_shake", "Camera Shake", "low", 0.02, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["white_balance", "White Balance", "low", 0.04, "src/engine/aaa/postProcessingCameraEngine.ts"],
  ]),

  // 12. Anti-Aliasing & Upscaling (6)
  ...buildSection("antialiasing", "12. Anti-Aliasing & Upscaling", [
    ["taa", "TAA (Temporal Anti-Aliasing)", "medium", 0.34, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["fxaa", "FXAA", "low", 0.18, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["temporal_reprojection", "Temporal Reprojection", "medium", 0.14, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["jitter", "Jitter", "medium", 0.02, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["motion_vectors", "Motion Vectors", "medium", 0.16, "src/engine/aaa/postProcessingCameraEngine.ts"],
    ["dynamic_resolution", "Dynamic Resolution", "low", 0.03, "src/engine/aaa/postProcessingCameraEngine.ts"],
  ]),

  // 13. Animation & Characters (23)
  ...buildSection("animation", "13. Animation & Characters", [
    ["skeletal_animation", "Skeletal Animation", "low", 0.16, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["control_rig", "Control Rig", "medium", 0.09, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["ik", "IK (Inverse Kinematics)", "low", 0.08, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["full_body_ik", "Full-Body IK", "high", 0.14, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["foot_ik", "Foot IK / Foot Placement", "medium", 0.10, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["motion_matching", "Motion Matching", "high", 0.12, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["animation_blending", "Animation Blending", "low", 0.06, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["blend_spaces", "Blend Spaces", "low", 0.05, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["state_machines", "State Machines", "low", 0.04, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["root_motion", "Root Motion", "low", 0.04, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["motion_warping", "Motion Warping", "medium", 0.05, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["procedural_animation", "Procedural Animation", "low", 0.08, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["additive_animation", "Additive Animation", "low", 0.05, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["ragdoll", "Ragdoll", "medium", 0.12, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["physical_animation", "Physical Animation", "high", 0.11, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["cloth_simulation", "Cloth Simulation", "high", 0.18, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["hair_groom", "Hair / Groom", "high", 0.14, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["facial_animation", "Facial Animation", "medium", 0.08, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["blend_shapes", "Blend Shapes / Morph Targets", "low", 0.07, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["eye_shading", "Eye Shading", "medium", 0.06, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["skin_shading", "Skin Shading", "medium", 0.11, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["secondary_motion", "Secondary Motion", "medium", 0.07, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["retargeting", "Retargeting", "low", 0.04, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
  ]),

  // 14. VFX & Physics (15)
  ...buildSection("vfx_physics", "14. VFX & Physics", [
    ["particle_systems", "Particle Systems", "low", 0.16, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["gpu_particles", "GPU Particles", "medium", 0.22, "src/engine/aaa/animationVfxGameFeelEngine.ts", undefined, "Vertex-shader simulated instanced GPU particle pipeline with height/depth collision"],
    ["niagara_vfx", "Niagara-style VFX", "medium", 0.14, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["flipbook_textures", "Flipbook Textures", "low", 0.08, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["soft_particles", "Soft Particles", "medium", 0.10, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["fluid_simulation", "Fluid Simulation", "high", 0.26, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["smoke_fire_simulation", "Smoke / Fire Simulation", "medium", 0.18, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["destruction", "Destruction", "medium", 0.12, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["fracture", "Fracture", "medium", 0.10, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["rigid_body_physics", "Rigid Body Physics", "low", 0.14, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["vehicle_physics", "Vehicle Physics", "low", 0.12, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["soft_body", "Soft Body", "high", 0.14, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["debris", "Debris", "low", 0.09, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["impact_effects", "Impact Effects", "low", 0.08, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["screen_space_effects", "Screen-Space Effects", "medium", 0.12, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
  ]),

  // 15. Game Feel (14)
  ...buildSection("game_feel", "15. Game Feel", [
    ["hit_stop", "Hit Stop", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["screen_shake", "Screen Shake", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["camera_lag_smoothing", "Camera Lag / Smoothing", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["camera_look_ahead", "Camera Look-Ahead", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["coyote_time", "Coyote Time", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["input_buffering", "Input Buffering", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["animation_canceling", "Animation Canceling", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["juice", "Juice", "low", 0.03, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["haptics_rumble", "Haptics / Rumble", "low", 0.01, "src/lib/haptics.ts"],
    ["responsive_controls", "Responsive Controls", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["easing_curves", "Easing Curves", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["squash_stretch", "Squash & Stretch", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["anticipation", "Anticipation", "low", 0.01, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
    ["follow_through", "Follow-Through", "low", 0.02, "src/engine/aaa/animationVfxGameFeelEngine.ts"],
  ]),

  // 16. Audio (12)
  ...buildSection("audio", "16. Audio", [
    ["spatial_audio", "Spatial Audio", "low", 0.08, "src/engine/aaa/audioWorldEngine.ts"],
    ["hrtf", "HRTF", "medium", 0.12, "src/engine/aaa/audioWorldEngine.ts"],
    ["audio_occlusion", "Occlusion / Obstruction", "medium", 0.09, "src/engine/aaa/audioWorldEngine.ts"],
    ["reverb_zones", "Reverb Zones", "low", 0.06, "src/engine/aaa/audioWorldEngine.ts"],
    ["convolution_reverb", "Convolution Reverb", "low", 0.14, "src/engine/aaa/audioWorldEngine.ts"],
    ["ambisonics", "Ambisonics", "high", 0.12, "src/engine/aaa/audioWorldEngine.ts"],
    ["procedural_audio", "Procedural Audio", "low", 0.08, "src/engine/aaa/audioWorldEngine.ts"],
    ["adaptive_music", "Adaptive Music", "low", 0.07, "src/engine/aaa/audioWorldEngine.ts"],
    ["dynamic_mixing", "Dynamic Mixing", "low", 0.05, "src/engine/aaa/audioWorldEngine.ts"],
    ["footstep_surface_detection", "Footstep Surface Detection", "low", 0.04, "src/engine/aaa/audioWorldEngine.ts"],
    ["doppler_effect", "Doppler Effect", "medium", 0.04, "src/engine/aaa/audioWorldEngine.ts"],
    ["ambient_soundscapes", "Ambient Soundscapes", "low", 0.10, "src/lib/spatialAudioManager.ts"],
  ]),

  // 17. World Building (16)
  ...buildSection("world_building", "17. World Building", [
    ["world_partition_streaming", "World Partition / Streaming", "low", 0.10, "src/engine/aaa/audioWorldEngine.ts"],
    ["pcg", "Procedural Content Generation (PCG)", "low", 0.08, "src/engine/aaa/audioWorldEngine.ts"],
    ["data_layers", "Data Layers", "low", 0.04, "src/engine/aaa/audioWorldEngine.ts"],
    ["level_instances", "Level Instances", "low", 0.05, "src/engine/aaa/audioWorldEngine.ts"],
    ["landscape_sculpting", "Landscape Sculpting", "low", 0.06, "src/engine/aaa/audioWorldEngine.ts"],
    ["spline_tools", "Spline Tools", "low", 0.05, "src/engine/aaa/audioWorldEngine.ts"],
    ["road_generation", "Road Generation", "low", 0.06, "src/engine/aaa/audioWorldEngine.ts"],
    ["set_dressing", "Set Dressing", "low", 0.05, "src/engine/aaa/audioWorldEngine.ts"],
    ["environmental_storytelling", "Environmental Storytelling", "low", 0.03, "src/engine/aaa/audioWorldEngine.ts"],
    ["composition", "Composition", "low", 0.02, "src/engine/aaa/audioWorldEngine.ts"],
    ["leading_lines", "Leading Lines", "low", 0.02, "src/engine/aaa/audioWorldEngine.ts"],
    ["value_hierarchy", "Value Hierarchy", "low", 0.04, "src/engine/aaa/audioWorldEngine.ts"],
    ["color_scripting", "Color Scripting", "low", 0.03, "src/engine/aaa/audioWorldEngine.ts"],
    ["silhouette_readability", "Silhouette Readability", "low", 0.03, "src/engine/aaa/audioWorldEngine.ts"],
    ["scale_reference", "Scale Reference", "low", 0.02, "src/engine/aaa/audioWorldEngine.ts"],
    ["clutter_props", "Clutter / Props", "medium", 0.08, "src/engine/aaa/audioWorldEngine.ts"],
  ]),
];

export const AAA_TECH_BY_ID: Record<string, AAATechSpec> = Object.fromEntries(
  AAA_TECH_CATALOG.map((spec) => [spec.id, spec])
);

export const AAA_SECTIONS: Array<{ id: TechSectionId; label: string; count: number }> = (() => {
  const map = new Map<TechSectionId, { id: TechSectionId; label: string; count: number }>();
  for (const spec of AAA_TECH_CATALOG) {
    const existing = map.get(spec.sectionId);
    if (existing) existing.count += 1;
    else map.set(spec.sectionId, { id: spec.sectionId, label: spec.sectionLabel, count: 1 });
  }
  return Array.from(map.values());
})();

const LEVEL_RANK: Record<QualityLevel, number> = {
  low: 0,
  medium: 1,
  high: 2,
  ultra: 3,
};

export function buildSwitchesForPreset(level: QualityLevel): Record<string, boolean> {
  const rank = LEVEL_RANK[level];
  const switches: Record<string, boolean> = {};
  for (const spec of AAA_TECH_CATALOG) {
    // At Ultra every single one of the 281 technologies is ON by default.
    // Inspection overlay helpers (silhouette_readability / value_hierarchy) remain ON as engine systems
    // while their debug view mode is separately controlled via debugOverlayMode.
    switches[spec.id] = rank >= LEVEL_RANK[spec.minLevel];
  }
  return switches;
}

export type DebugOverlayMode = "none" | "greyscale_value" | "silhouette_black" | "gtao_only" | "normals";

export const AAA_QUALITY_STORAGE_KEY = "ge_aaa_quality_settings_v1";

const memoryFallback = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        return window.localStorage.getItem(name);
      }
    } catch {}
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(name, value);
        return;
      }
    } catch {}
    memoryFallback.set(name, value);
  },
  removeItem: (name) => {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.removeItem(name);
        return;
      }
    } catch {}
    memoryFallback.delete(name);
  },
};

function emitAAAChange(preset: QualityLevel) {
  try {
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("uw:aaa-quality-change", { detail: { preset } }));
    }
  } catch {}
}

export interface AAAQualityStoreState {
  preset: QualityLevel;
  switches: Record<string, boolean>;
  paramLevels: Record<keyof QualityTierParams, QualityLevel>;
  screenShakeIntensity: number;
  cameraApertureFStop: number;
  cameraShutterInv: number;
  cameraISO: number;
  cameraFocalLengthMm: number;
  cameraFocusDistance: number;
  whiteBalanceKelvin: number;
  whiteBalanceTint: number;
  debugOverlayMode: DebugOverlayMode;
  autoBudgetScale: boolean;
  lastDowngradedParam: keyof QualityTierParams | null;

  setPreset: (level: QualityLevel) => void;
  toggleTech: (id: string) => void;
  setTechEnabled: (id: string, enabled: boolean) => void;
  setParamLevel: (key: keyof QualityTierParams, level: QualityLevel) => void;
  setCameraTuning: (patch: Partial<Pick<
    AAAQualityStoreState,
    | "screenShakeIntensity"
    | "cameraApertureFStop"
    | "cameraShutterInv"
    | "cameraISO"
    | "cameraFocalLengthMm"
    | "cameraFocusDistance"
    | "whiteBalanceKelvin"
    | "whiteBalanceTint"
  >>) => void;
  setDebugOverlayMode: (mode: DebugOverlayMode) => void;
  setAutoBudgetScale: (enabled: boolean) => void;
  downgradeMostExpensiveParam: () => keyof QualityTierParams | null;
  upgradeCheapestDowngradedParam: () => keyof QualityTierParams | null;
  getEffectiveParams: () => QualityTierParams;
  isTechEnabled: (id: string) => boolean;
}

function buildParamLevels(level: QualityLevel): Record<keyof QualityTierParams, QualityLevel> {
  return {
    ddgiRaysPerProbe: level,
    ssgiExtraRays: level,
    csmAtlasSize: level,
    pcssFilterTaps: level,
    aoQualityStep: level,
    ssrSteps: level,
    pomLayers: level,
    tessellationFactor: level,
    grassDistanceStep: level,
    droppedTextureMips: level,
    volumetricFogSteps: level,
    volumetricCloudSteps: level,
    fftOceanSize: level,
    grassDensity: level,
    dofSamples: level,
  };
}

// Ordered from highest GPU cost to lowest GPU cost for rule #5 frame-budget tier stepping
const COST_ORDERED_PARAMS: Array<keyof QualityTierParams> = [
  "volumetricCloudSteps",
  "ssgiExtraRays",
  "ssrSteps",
  "dofSamples",
  "volumetricFogSteps",
  "csmAtlasSize",
  "pcssFilterTaps",
  "ddgiRaysPerProbe",
  "aoQualityStep",
  "pomLayers",
  "fftOceanSize",
  "grassDensity",
  "grassDistanceStep",
  "tessellationFactor",
  "droppedTextureMips",
];

const QUALITY_RANK: Record<QualityLevel, number> = { low: 0, medium: 1, high: 2, ultra: 3 };
const QUALITY_BY_RANK: QualityLevel[] = ["low", "medium", "high", "ultra"];

function stepLevelDown(level: QualityLevel): QualityLevel | null {
  if (level === "ultra") return "high";
  if (level === "high") return "medium";
  if (level === "medium") return "low";
  return null;
}

function stepLevelUp(level: QualityLevel, maxPreset: QualityLevel): QualityLevel | null {
  const cur = QUALITY_RANK[level] ?? 0;
  const cap = QUALITY_RANK[maxPreset] ?? 3;
  if (cur >= cap) return null;
  return QUALITY_BY_RANK[cur + 1] ?? null;
}

export const useAAAQualityStore = create<AAAQualityStoreState>()(
  persist(
    (set, get) => ({
      preset: "ultra",
      switches: buildSwitchesForPreset("ultra"),
      paramLevels: buildParamLevels("ultra"),
      screenShakeIntensity: 0.75,
      cameraApertureFStop: 4.0,
      cameraShutterInv: 120,
      cameraISO: 100,
      cameraFocalLengthMm: 32,
      cameraFocusDistance: 42,
      whiteBalanceKelvin: 5600,
      whiteBalanceTint: 0,
      debugOverlayMode: "none",
      autoBudgetScale: true,
      lastDowngradedParam: null,

      setPreset: (level: QualityLevel) => {
        set({
          preset: level,
          switches: buildSwitchesForPreset(level),
          paramLevels: buildParamLevels(level),
          lastDowngradedParam: null,
        });
        emitAAAChange(level);
      },

      toggleTech: (id: string) => {
        const cur = get().switches;
        const nextVal = !(cur[id] ?? true);
        set({ switches: { ...cur, [id]: nextVal } });
        emitAAAChange(get().preset);
      },

      setTechEnabled: (id: string, enabled: boolean) => {
        const cur = get().switches;
        if (cur[id] === enabled) return;
        set({ switches: { ...cur, [id]: enabled } });
        emitAAAChange(get().preset);
      },

      setParamLevel: (key, level) => {
        set({
          paramLevels: { ...get().paramLevels, [key]: level },
        });
        emitAAAChange(get().preset);
      },

      setCameraTuning: (patch) => {
        set(patch);
        emitAAAChange(get().preset);
      },

      setDebugOverlayMode: (mode) => {
        set({ debugOverlayMode: mode });
        emitAAAChange(get().preset);
      },

      setAutoBudgetScale: (enabled) => {
        set({ autoBudgetScale: enabled });
      },

      downgradeMostExpensiveParam: () => {
        const state = get();
        const levels = state.paramLevels;
        for (const key of COST_ORDERED_PARAMS) {
          const next = stepLevelDown(levels[key]);
          if (next) {
            set({
              paramLevels: { ...levels, [key]: next },
              lastDowngradedParam: key,
            });
            emitAAAChange(state.preset);
            return key;
          }
        }
        return null;
      },

      upgradeCheapestDowngradedParam: () => {
        const state = get();
        const levels = state.paramLevels;
        for (let i = COST_ORDERED_PARAMS.length - 1; i >= 0; i--) {
          const key = COST_ORDERED_PARAMS[i];
          const next = stepLevelUp(levels[key], state.preset);
          if (next) {
            set({
              paramLevels: { ...levels, [key]: next },
              lastDowngradedParam: null,
            });
            emitAAAChange(state.preset);
            return key;
          }
        }
        return null;
      },

      getEffectiveParams: () => {
        const levels = get().paramLevels;
        const out = { ...QUALITY_LEVEL_PARAMS.ultra };
        (Object.keys(out) as Array<keyof QualityTierParams>).forEach((k) => {
          const lvl = levels[k] || get().preset;
          out[k] = QUALITY_LEVEL_PARAMS[lvl][k];
        });
        return out;
      },

      isTechEnabled: (id: string) => {
        return Boolean(get().switches[id]);
      },
    }),
    {
      name: AAA_QUALITY_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        preset: state.preset,
        switches: state.switches,
        paramLevels: state.paramLevels,
        screenShakeIntensity: state.screenShakeIntensity,
        cameraApertureFStop: state.cameraApertureFStop,
        cameraShutterInv: state.cameraShutterInv,
        cameraISO: state.cameraISO,
        cameraFocalLengthMm: state.cameraFocalLengthMm,
        cameraFocusDistance: state.cameraFocusDistance,
        whiteBalanceKelvin: state.whiteBalanceKelvin,
        whiteBalanceTint: state.whiteBalanceTint,
        autoBudgetScale: state.autoBudgetScale,
      }),
      merge: (persisted, current) => {
        const p = (persisted as Partial<AAAQualityStoreState>) || {};
        const preset: QualityLevel =
          p.preset === "low" || p.preset === "medium" || p.preset === "high" || p.preset === "ultra"
            ? p.preset
            : "ultra";
        return {
          ...current,
          ...p,
          preset,
          switches: {
            ...buildSwitchesForPreset(preset),
            ...(p.switches || {}),
          },
          paramLevels: {
            ...buildParamLevels(preset),
            ...(p.paramLevels || {}),
          },
        };
      },
    }
  )
);

export function getAAAQualitySnapshot() {
  const s = useAAAQualityStore.getState();
  return {
    preset: s.preset,
    switches: s.switches,
    params: s.getEffectiveParams(),
    paramLevels: s.paramLevels,
    debugOverlayMode: s.debugOverlayMode,
  };
}
