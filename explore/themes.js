/* Editorial map colors only. The archive's domains, evidence and links stay intact. */
(function () {
  'use strict';

  function index(groups) {
    const table = Object.create(null);
    for (const [group, keys] of Object.entries(groups)) {
      for (const key of keys.trim().split(/\s+/)) {
        if (table[key]) throw new Error('Duplicate map assignment for ' + key);
        table[key] = group;
      }
    }
    return table;
  }

  const sections = index({
    // Sound includes signal processing and oscillator models, even outside audible frequencies.
    sound: `
      acoustic_physics acoustic_controls reconstruction_benchmark nonlinear_wave_tests
      quadrature_trials plate_patterns acoustic_trapping amplitude_tests layered_acoustics
      clock_reconstruction phase_networks crest_factor_trials membrane_modes pendulum_inference
      tidal_constituents rectangular_cavity_tests dynamics_inference tone_discrimination
      acoustic_array_models sparse_acoustics resonant_chain_tests ringdown_tests
      beat_decay_comparison harmonic_packet_tests stiff_string_modes echo_path_tests window_calibration
    `,
    // Geometry includes abstract structure, reconstruction and astronomical alignments.
    // The seed hypotheses and research queue begin with questions of Giza scale and alignment.
    geometry: `
      seed giza_survey giza_complex e8_reproduction astronomy crop_geometry research_queue
      website_sources math_library crystal_library exceptional_library research_bibliography
      inverse_library geometry_quantum_library algebra_library modular_benchmark
      erasure_benchmark golay_benchmark leech_benchmark moonshine_benchmark cft_benchmark
      chiral_characters spectral_probes entanglement_benchmarks band_topology angular_sampling
      orion_registration diffraction_ambiguity giza_scale_tests polar_star_epochs associative_recall
      solar_calendar spiral_calibration eclipse_observations sea_horizon_tests fractal_mask_tests
      clifford_rotor_tests limited_view_tomography e8_graph_geometry e8_plane_stability
      e8_anchor_readout ripple_interference
    `,
    // Matter covers physical systems, constants and sources for observations. Classify
    // fluid and solid dispersion by the medium, molecular spectra by the molecule.
    matter: `
      constants science_library atomic_library field_library advanced_physics computational_library
      emergent_library emergent_datasets spectral_series external_observations quantum_matter_library
      dirac_spectrum quantum_geometry_tests acquisition_registry nist_line_samples nist_verified_tables
      spectral_audit vacuum_modes vibrational_atlas vibration_inference phonon_crosschecks
      gravitational_wave_observations alkali_spectroscopy planetary_transits transit_timing
      levitation_observations silicon_diffraction pyramid_muography chain_defect_modes
      carbon_monoxide_spectra viscoelastic_response rayleigh_surface_waves ripple_dispersion
    `
  });

  // In mixed sections use the specific question. For instance, nodal line shapes
  // belong with Geometry, camera sampling with Sound and measured cooling with Matter.
  const exceptions = index({
    sound: `
      STM-002 WEB-G01 WEB-G02 WEB-G03 WEB-G04 WEB-G05 WEB-G19 WEB-G20 WEB-SOURCE-3
      M05 M07 PHY-04 PHY-05 PHY-08 PHY-09 FL-10 ADV-1 ADV-2 ADV-3 ADV-25 ADV-31
      SIM-KDV-0.25 SIM-KDV-0.5 SIM-KDV-1 SIM-KDV-2 EM-9 REF-3 REF-4 INV-2
      MEM-10 PAT-07 PAT-08 PAT-09 PAT-10
    `,
    geometry: `
      FL-7 ADV-11 ADV-12 ADV-17 ADV-18 ADV-19 ADV-20 ADV-21 ADV-23 ADV-28 ADV-29 ADV-32
      SIM-LAP-01 EM-14 EM-15 EM-16 ACQ-9 ACQ-10 ACQ-11 PLT-03 PLT-09 GW-02
    `,
    matter: `
      STM-004 REF-5 REF-8 REF-9 REF-10 REF-11 REF-12 INV-4 INV-5 INV-6 INV-8 INV-9
      QG-8 QG-11 SOL-03 ECL-09 ECL-10
    `
  });

  function theme(record) {
    const group = exceptions[record.id] || sections[record.section];
    if (!group) throw new Error('Unmapped research section ' + record.section);
    return group;
  }

  const api = {theme};
  if (typeof window !== 'undefined') window.SoundThemes = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
