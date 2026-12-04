import FBMinMax.Filling.Sweepout

/-!
# Monotone filling paths with volume-dependent height bounds (Sharp, Proposition 5.3): the statement

The statement is a Lean theorem whose proof is left as `sorry`; the proof is in the paper. The setting adds two
things to the filling model, kept abstract: the volume of a filling, and common compact
support of a path. The target `U` is itself a filling, and the metric `g` is the one fixed by
the model.
-/

open scoped ENNReal NNReal

namespace FBMinMax.Sharp

open FillingModel

/-- The volume of fillings and common compact support of paths, kept abstract. -/
class VolumeSetting (F : Type*) [GeneralizedBooleanAlgebra F] [TopologicalSpace F] where
  /-- `Vol(E)`. -/
  vol : F → ℝ≥0∞
  /-- The fillings of the path lie in one compact set. -/
  HasCommonCompactSupport : ∀ {A B : F}, FillingPath A B → Prop

open VolumeSetting

variable {F : Type*} (Region : Type*) [GeneralizedBooleanAlgebra F] [TopologicalSpace F]
  [Preorder Region] [OrderTop Region] [FillingModel F Region] [VolumeSetting F]

/-- Card: `sharp-localization:prop-monotone-filling-paths`. **Monotone filling paths with volume-dependent height bounds.** For every `ε > 0` there is a constant
`c(U, g, ε) > 0` such that every filling `E` admits a monotone filling path
`Ω_{E∖U}^E ∈ [E ∖ U, E]_I^mon` and a monotone filling path `Ω_E^{E∪U} ∈ [E, E ∪ U]_I^mon`, both with
common compact support, of heights at most `Per(E) + c Vol(E ∩ U) + ε` and
`Per(E) + c Vol(U ∖ E) + ε`. The proof is in the paper. -/
theorem monotoneFillingPaths (U : F) (ε : ℝ≥0) (hε : 0 < ε) :
    ∃ c : ℝ≥0, 0 < c ∧ ∀ E : F,
      (∃ Ω : FillingPath (E \ U) E, Ω ∈ monPathInterval (E \ U) E ∧ HasCommonCompactSupport Ω ∧
        height (⊤ : Region) Ω ≤ per (⊤ : Region) E + c * vol (E ⊓ U) + ε) ∧
      (∃ Ω : FillingPath E (E ⊔ U), Ω ∈ monPathInterval E (E ⊔ U) ∧ HasCommonCompactSupport Ω ∧
        height (⊤ : Region) Ω ≤ per (⊤ : Region) E + c * vol (U \ E) + ε) := by
  sorry

end FBMinMax.Sharp
