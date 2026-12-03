import FBMinMax.Filling.Interval

/-!
# Height and width

Card: `sweepout-classes`. For a metric and a region `r`,

  `𝓗(Ω; r) = sup_t Per(Ω_t; r)`,   `W(𝒜; r) = inf_{Ω ∈ 𝒜} 𝓗(Ω; r)`.

The rules of the card `path-operations` follow from these definitions alone. The infimum of
an empty family is `∞`, so no family needs to be assumed nonempty.
-/

open scoped ENNReal

namespace FBMinMax

open FillingModel

variable {F R : Type*} [PartialOrder F] [TopologicalSpace F] [Preorder R] [FillingModel F R]
variable {A B C : F}

/-- Card: `sweepout-classes`. The height `𝓗(Ω; r) = sup_t Per(Ω_t; r)`. -/
noncomputable def height (r : R) (Ω : Path A B) : ℝ≥0∞ :=
  ⨆ t, per r (Ω t)

/-- Card: `sweepout-classes`. The width `W(𝒜; r) = inf_{Ω ∈ 𝒜} 𝓗(Ω; r)`. -/
noncomputable def width (r : R) (𝒜 : Set (Path A B)) : ℝ≥0∞ :=
  ⨅ Ω ∈ 𝒜, height r Ω

/-- The height depends only on the fillings the path visits. -/
theorem height_eq_iSup_range (r : R) (Ω : Path A B) :
    height r Ω = ⨆ E ∈ Set.range Ω, per r E :=
  iSup_range.symm

/-- Card: `path-concatenation-height`. `𝓗(Ω ⋆ Ω') = max {𝓗(Ω), 𝓗(Ω')}`. -/
theorem height_trans (r : R) (Ω : Path A B) (Ω' : Path B C) :
    height r (Ω.trans Ω') = height r Ω ⊔ height r Ω' := by
  simp only [height_eq_iSup_range, Path.trans_range, iSup_union]

/-- Card: `path-reversal`. Reversal preserves the height. -/
theorem height_symm (r : R) (Ω : Path A B) : height r Ω.symm = height r Ω := by
  simp only [height_eq_iSup_range, Path.symm, Path.coe_mk_mk]
  rw [unitInterval.symm_bijective.surjective.range_comp]

/-- Card: `path-restriction`. A continuous reparametrization fixing the endpoints preserves the
height. The card's restriction to a subinterval `[c,d]` is not formalized here. -/
theorem height_reparam (r : R) (Ω : Path A B) {f : unitInterval → unitInterval}
    (hf : Continuous f) (hf₀ : f 0 = 0) (hf₁ : f 1 = 1) :
    height r (Ω.reparam f hf hf₀ hf₁) = height r Ω := by
  simp only [height_eq_iSup_range, Path.range_reparam]

/-- Card: `path-endpoint-bound`. Every filling of the path has perimeter at most the height. -/
theorem per_le_height (r : R) (Ω : Path A B) (t : unitInterval) : per r (Ω t) ≤ height r Ω :=
  le_iSup (fun t ↦ per r (Ω t)) t

/-- Card: `path-endpoint-bound`. `max {Per(A), Per(B)} ≤ 𝓗(Ω_A^B)`. -/
theorem per_endpoints_le_height (r : R) (Ω : Path A B) : per r A ⊔ per r B ≤ height r Ω :=
  sup_le (by simpa using per_le_height r Ω 0) (by simpa using per_le_height r Ω 1)

/-- Card: `path-endpoint-bound`. `R₁ ⊆ R₂` implies `𝓗(Ω; R₁) ≤ 𝓗(Ω; R₂)`. -/
theorem height_mono_region {r r' : R} (h : r ≤ r') (Ω : Path A B) :
    height r Ω ≤ height r' Ω :=
  iSup_mono fun _ ↦ per_mono h _

/-- Card: `path-competitor-inclusion`. `𝒜 ⊆ 𝒝` implies `W(𝒝) ≤ W(𝒜)`. -/
theorem width_anti (r : R) {𝒜 𝒝 : Set (Path A B)} (h : 𝒜 ⊆ 𝒝) : width r 𝒝 ≤ width r 𝒜 :=
  biInf_mono fun _ hx ↦ h hx

/-- Card: `path-singleton-width`. `W({Ω}) = 𝓗(Ω)`. -/
theorem width_singleton (r : R) (Ω : Path A B) : width r {Ω} = height r Ω := by
  simp [width]

/-- Card: `path-fixed-join-width`. Joining every path of `𝒜` with every path of `𝒝` at the
common filling `B` gives `W(𝒜 ⋆ 𝒝) = max {W(𝒜), W(𝒝)}`. The card assumes both families
nonempty; with `inf ∅ = ∞` this is unnecessary. Here all paths of `𝒜` start at one filling `A`
and all paths of `𝒝` end at one filling `C`; the card allows varying outer endpoints. -/
theorem width_join (r : R) (𝒜 : Set (Path A B)) (𝒝 : Set (Path B C)) :
    width r (Set.image2 Path.trans 𝒜 𝒝) = width r 𝒜 ⊔ width r 𝒝 := by
  simp only [width, iInf_image2, height_trans, iInf_sup_eq, sup_iInf_eq]
  exact iInf₂_comm _

/-- Card: `inside-width`, `path-fixed-join-width`. Applied to path intervals:
`W([A,B]_I ⋆ [B,C]_I) = max {W([A,B]_I), W([B,C]_I)}`, and the joined family lies in
`[A,C]_I`, so `W([A,C]_I) ≤ max {W([A,B]_I), W([B,C]_I)}`. -/
theorem width_pathInterval_le (r : R) :
    width r (pathInterval A C) ≤ width r (pathInterval A B) ⊔ width r (pathInterval B C) := by
  rw [← width_join]
  apply width_anti
  rintro _ ⟨Ω, hΩ, Ω', hΩ', rfl⟩
  exact trans_mem_pathInterval hΩ hΩ'

end FBMinMax
