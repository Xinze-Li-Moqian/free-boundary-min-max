import FBMinMax.Filling.Operations

/-!
# Height and width

Cards: `path-height`, `family-width`. For a metric and a region `R`,

  `𝓗(Ω; R) = sup_t Per(Ω_t; R)`,   `W(𝒜; R) = inf_{Ω ∈ 𝒜} 𝓗(Ω; R)`.

The rules of the card `path-operations` follow from these definitions alone. The infimum of
an empty family is `∞`, so no family needs to be assumed nonempty.
-/

open scoped ENNReal

namespace FBMinMax

open FillingModel

variable {F Region : Type*} [PartialOrder F] [TopologicalSpace F] [Preorder Region]
  [FillingModel F Region]
variable {A B C : F}

/-- Card: `path-height`. The height `𝓗(Ω; R) = sup_t Per(Ω_t; R)`. -/
@[tex "\\mathcal H_g(#2;#1)"] noncomputable def height (R : Region) (Ω : FillingPath A B) : ℝ≥0∞ :=
  ⨆ t, per R (Ω t)

/-- Card: `family-width`. The width `W(𝒜; R) = inf_{Ω ∈ 𝒜} 𝓗(Ω; R)`. -/
@[tex "W_g(#2;#1)"] noncomputable def width (R : Region) (𝒜 : Set (FillingPath A B)) : ℝ≥0∞ :=
  ⨅ Ω ∈ 𝒜, height R Ω

card_symbol "path-height" => fun (R : Region) (A B : F) (Ω : FillingPath A B) => height R Ω
card_symbol "family-width" => fun (R : Region) (A B : F) (𝒜 : Set (FillingPath A B)) => width R 𝒜

/-- The height depends only on the fillings the path visits. -/
theorem height_eq_iSup_range (R : Region) (Ω : FillingPath A B) :
    height R Ω = ⨆ E ∈ Set.range Ω, per R E :=
  iSup_range.symm

/-- Card: `path-concatenation-height`. `𝓗(Ω ⋆ Ω') = max {𝓗(Ω), 𝓗(Ω')}`. -/
theorem height_trans (R : Region) (Ω : FillingPath A B) (Ω' : FillingPath B C) :
    height R (Ω.concat Ω') = height R Ω ⊔ height R Ω' := by
  simp only [height_eq_iSup_range, FillingPath.concat, Path.trans_range, iSup_union]

/-- Card: `path-reversal-height`. Reversal preserves the height. -/
theorem height_symm (R : Region) (Ω : FillingPath A B) : height R Ω.reverse = height R Ω := by
  simp only [height_eq_iSup_range, FillingPath.reverse, Path.symm, Path.coe_mk_mk]
  rw [unitInterval.symm_bijective.surjective.range_comp]

/-- Card: `path-reparametrization-height`. A continuous reparametrization fixing the endpoints
preserves the height. The card asks for a nondecreasing surjection; continuity and fixed
endpoints already suffice. -/
theorem height_reparam (R : Region) (Ω : FillingPath A B) {f : unitInterval → unitInterval}
    (hf : Continuous f) (hf₀ : f 0 = 0) (hf₁ : f 1 = 1) :
    height R (Ω.reparametrize f hf hf₀ hf₁) = height R Ω := by
  simp only [height_eq_iSup_range, FillingPath.reparametrize, Path.range_reparam]

/-- Card: `path-endpoint-bound`. Every filling of the path has perimeter at most the height. -/
theorem per_le_height (R : Region) (Ω : FillingPath A B) (t : unitInterval) : per R (Ω t) ≤ height R Ω :=
  le_iSup (fun t ↦ per R (Ω t)) t

/-- Card: `path-endpoint-bound`. `max {Per(A), Per(B)} ≤ 𝓗(Ω_A^B)`. -/
theorem per_endpoints_le_height (R : Region) (Ω : FillingPath A B) : per R A ⊔ per R B ≤ height R Ω :=
  sup_le (by simpa using per_le_height R Ω 0) (by simpa using per_le_height R Ω 1)

/-- Card: `height-region-monotone`. `R₁ ⊆ R₂` implies `𝓗(Ω; R₁) ≤ 𝓗(Ω; R₂)`. -/
theorem height_mono_region {R₁ R₂ : Region} (h : R₁ ≤ R₂) (Ω : FillingPath A B) :
    height R₁ Ω ≤ height R₂ Ω :=
  iSup_mono fun _ ↦ per_mono h _

/-- Card: `path-competitor-inclusion`. `𝒜 ⊆ ℬ` implies `W(ℬ) ≤ W(𝒜)`. -/
theorem width_anti (R : Region) {𝒜 ℬ : Set (FillingPath A B)} (h : 𝒜 ⊆ ℬ) : width R ℬ ≤ width R 𝒜 :=
  biInf_mono fun _ hx ↦ h hx

/-- Card: `path-singleton-width`. `W({Ω}) = 𝓗(Ω)`. -/
theorem width_singleton (R : Region) (Ω : FillingPath A B) : width R {Ω} = height R Ω := by
  simp [width]

/-- Card: `path-fixed-join-width`. Joining every path of `𝒜` with every path of `ℬ` at the
common filling `B` gives `W(𝒜 ⋆ ℬ) = max {W(𝒜), W(ℬ)}`. No family needs to be nonempty,
since `inf ∅ = ∞`. Here all paths of `𝒜` start at one filling `A`
and all paths of `ℬ` end at one filling `C`; the card allows varying outer endpoints. -/
theorem width_join (R : Region) (𝒜 : Set (FillingPath A B)) (ℬ : Set (FillingPath B C)) :
    width R (Set.image2 FillingPath.concat 𝒜 ℬ) = width R 𝒜 ⊔ width R ℬ := by
  simp only [width, iInf_image2, height_trans, iInf_sup_eq, sup_iInf_eq]
  exact iInf₂_comm _

/-- Card: `path-fixed-join-width`. Applied to path intervals:
`W([A,B]_I ⋆ [B,C]_I) = max {W([A,B]_I), W([B,C]_I)}`, and the joined family lies in
`[A,C]_I`, so `W([A,C]_I) ≤ max {W([A,B]_I), W([B,C]_I)}`. -/
theorem width_pathInterval_le (R : Region) :
    width R (pathInterval A C) ≤ width R (pathInterval A B) ⊔ width R (pathInterval B C) := by
  rw [← width_join]
  apply width_anti
  rintro _ ⟨Ω, hΩ, Ω', hΩ', rfl⟩
  exact trans_mem_pathInterval hΩ hΩ'

/-- Card: `path-restriction-height`. A restriction visits only fillings of the path, so its
height is at most the height of the path. -/
theorem height_restrict_le (R : Region) (Ω : FillingPath A B) (c d : ℝ) :
    height R (Ω.restrict c d) ≤ height R Ω := by
  simp only [height_eq_iSup_range]
  exact biSup_mono fun _ h ↦ Path.truncate_range Ω h

end FBMinMax
