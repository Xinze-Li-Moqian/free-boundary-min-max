import FBMinMax.Filling.Model

/-!
# Set and path intervals

Card: `path-interval`. For `A ⊆ B`, the interval `[A,B]` consists of the fillings between them,
and `[A,B]_I` of the filling paths from `A` to `B` whose fillings all lie in `[A,B]`.
Paths are Mathlib's `Path`, parametrized by the unit interval. The paper keeps a general
`I = [a,b]`; `FBMinMax.height_reparam` shows that heights do not see the parametrization.
Mathlib's `Path.trans` is the paper's formula on the unit interval: `Ω(2t)` for `t ≤ 1/2`, then
`Ω'(2t - 1)`. Continuity of a `Path` is continuity in the topology of `(sw2)`.
-/

namespace FBMinMax

variable {F : Type*} [PartialOrder F] [TopologicalSpace F]

/-- Card: `path-interval`. `Ω ∈ [A,B]_I`: the path starts at `A`, ends at `B`, and every
filling contains `A` and lies in `B`. -/
def pathInterval (A B : F) : Set (Path A B) :=
  {Ω | ∀ t, Ω t ∈ Set.Icc A B}

/-- Card: `path-interval`. `[A,B]_I^mon`: additionally `Ω_s ⊆ Ω_t` for `s ≤ t`. -/
def monPathInterval (A B : F) : Set (Path A B) :=
  {Ω | Ω ∈ pathInterval A B ∧ Monotone Ω}

/-- Card: `inside-sweepout`. `𝒮_I^in(U) = [∅,U]_I`. -/
def insideSweepouts [OrderBot F] (U : F) : Set (Path (⊥ : F) U) :=
  pathInterval ⊥ U

theorem monPathInterval_subset (A B : F) : monPathInterval A B ⊆ pathInterval A B :=
  fun _ h ↦ h.1

/-- Card: `path-concatenation`. `[A,B]_I ⋆ [B,C]_I ⊆ [A,C]_I`. The card assumes `A ⊆ B ⊆ C`;
here it follows from the endpoints of the two paths. Compact support and monotonicity of the
joined path are not formalized here. -/
theorem trans_mem_pathInterval {A B C : F} {Ω : Path A B} {Ω' : Path B C}
    (hΩ : Ω ∈ pathInterval A B) (hΩ' : Ω' ∈ pathInterval B C) :
    Ω.trans Ω' ∈ pathInterval A C := by
  have hAB : A ≤ B := by simpa using (hΩ 1).1
  have hBC : B ≤ C := by simpa using (hΩ' 0).2
  intro t
  have ht : (Ω.trans Ω') t ∈ Set.range (Ω.trans Ω') := ⟨t, rfl⟩
  rw [Path.trans_range] at ht
  rcases ht with ⟨s, hs⟩ | ⟨s, hs⟩
  · rw [← hs]; exact ⟨(hΩ s).1, (hΩ s).2.trans hBC⟩
  · rw [← hs]; exact ⟨hAB.trans (hΩ' s).1, (hΩ' s).2⟩

end FBMinMax
