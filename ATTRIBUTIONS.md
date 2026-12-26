# Open-Source Attributions & Licenses

DSH Ultimate 3.0.0 draws architectural inspiration from and integrates with the following open-source projects and authors. All referenced projects retain their respective copyrights and licenses:

| Project / Author | License | Role / Inspiration in DSH Ultimate |
| :--- | :--- | :--- |
| **[Shouzhuo03/Shouzhuo-Video-Projects](https://github.com/Shouzhuo03/Shouzhuo-Video-Projects)** | Open-Source Video Projects | Pure-code camera rig presets (`wide`/`medium`/`close`/`title`), AE influence easing (`aeInfluence`), Hermite spline interpolation, and frame-exact motion engineering patterns. |
| **Motion Canvas** | MIT | Generator/coroutine-style timeline composition (`createTimeline`, `sequence`, `all`, `stagger`, `waitFor`) in `lib/motion-coroutine.js`. |
| **Theatre.js** | Apache-2.0 | Keyframe cubic-bezier curve previewer & frame inspector UX in `production-dashboard.html`. |
| **Three.js** | MIT | WebGL 3D scene/camera/PBR lifecycle adapter (`lib/threejs-renderer.js`). |
| **GSAP / Anime.js / Matter.js / Rough.js / Lottie-web** | Standard / MIT | Optional external animation, 2D physics, hand-drawn vector, and Lottie adapters. |
| **rembg (`danielgatis/rembg`)** | MIT | Optional U2-Net foreground cutout backend with local `anime-grabcut` fallback in `lib/image-cutout.js`. |
| **FFmpeg** | LGPL / GPL | Video muxing, `signalstats` quality telemetry, and post-processing filter chains. |
| **Kiro Motion Studio (`KRYPT-123/kiro-motion-studio`)** | Reference | Post-FX parameter calibration and semantic transition matrix reference in `dsh-svg-motion`. |
| **[inlife/awesome-ae](https://github.com/inlife/awesome-ae)** (`Nexrender`, `adb-mcp`, `drAEw`) | CC0-1.0 / Open-Source | After Effects MCP bridge & distributed rendering ecosystem references. |
| **[DEmotion Kinetic Typography](https://trydemotion.com/blog/kinetic-typography-4)** | Educational Reference | Asymmetric AE speed-graph easing, semantic motion verbs, and secondary counter-motion principles distilled into `lib/graphic-ae-distillation.js`. |
| **Swiss Kinetic Typography / Forma** | Design Reference | Brutalist concrete-slab typography, active negative space, and Swiss grid hierarchy distilled into `lib/graphic-ae-distillation.js`. |
| **[EGSECDA/vocaloid-style-mv-pipeline](https://github.com/EGSECDA/vocaloid-style-mv-pipeline)** | Open-Source Pipeline | JIZURA lyric motion thesis, Variation Matrix anti-collapse rule, and deterministic Canvas2D/WebGL2 MV workflow. |
| **[Ikko Tanaka / TGDS](https://www.thegraphicdesignschool.com/design-history/ikko-tanaka/)** | Design History Reference | Japanese modernist synthesis of Swiss grid + ukiyo-e flat color blocks. |
| **[Vucifer Brutalist Poster](https://vucifer.com/blogs/design-dept/brutalist-poster-design)** | Design Reference | Exposed hairline scaffolding, technical micro-specs, and stencil/halftone contrast rules. |
| **[IBM Carbon Design System Motion](https://www.carbondesignsystem.com/building-blocks/foundations/motion)** | Design System Reference | Productive vs. Expressive motion curve duality. |
| **[Dan Ebberts / MotionIsland AE Expressions](https://blog.motionisland.com/after-effects-expressions-list-and-examples/)** | Expression Reference | Deterministic JS ports of `inertialBounce`, `delayByIndex`, `cameraDistanceFade`, and `loopPingPong`. |
| **[Ordinary Folk Play](https://www.ordinaryfolk.co/play)** | Open Studio Experiments | Mixed-media 2D/3D choreography reference. |
| **[Shouzhuo03/Shouzhuo-Video-Projects](https://github.com/Shouzhuo03/Shouzhuo-Video-Projects) (Assets & `postprocess.py`)** | CC BY 4.0 | 12 pixel props in `dsh-creative-orchestrator/assets/props/*.png` and physical linear-sRGB tilt-shift DOF algorithm in `lib/linear-dof-postprocess.js`. |
