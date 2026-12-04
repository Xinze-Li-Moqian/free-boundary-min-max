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

/-- Card: `filling-path`. A filling path from `A` to `B`: a continuous path of fillings in the
topology of `(sw2)`, parametrized by the unit interval. -/
@[tex "#0_{#1}^{#2}"] abbrev FillingPath (A B : F) := Path A B

/-- Card: `set-interval`. `[A,B]`: the fillings that contain `A` and lie in `B`. -/
@[tex "[#1,#2]"] abbrev fillingInterval (A B : F) : Set F := Set.Icc A B

/-- Card: `path-interval`. `Ω ∈ [A,B]_I`: the path starts at `A`, ends at `B`, and every
filling lies in `[A,B]`. -/
@[tex "[#1,#2]_I"] def pathInterval (A B : F) : Set (FillingPath A B) :=
  {Ω | ∀ t, Ω t ∈ fillingInterval A B}

/-- Card: `monotone-path-interval`. `[A,B]_I^mon`: additionally `Ω_s ⊆ Ω_t` for `s ≤ t`. -/
@[tex "[#1,#2]_I^{\\mathrm{mon}}"] def monPathInterval (A B : F) : Set (FillingPath A B) :=
  {Ω | Ω ∈ pathInterval A B ∧ Monotone Ω}

/-- Card: `inside-sweepout`. `𝒮_I^in(U) = [∅,U]_I`. -/
@[tex "\\mathcal S_I^{\\mathrm{in}}(#1)"] def insideSweepouts [OrderBot F] (U : F) : Set (FillingPath (⊥ : F) U) :=
  pathInterval ⊥ U

card_symbol "filling-path" => fun (A B : F) (Ω : FillingPath A B) => Ω
card_symbol "set-interval" => fun (A B E : F) => E ∈ fillingInterval A B
card_symbol "path-interval" => fun (A B : F) (Ω : FillingPath A B) => Ω ∈ pathInterval A B
card_symbol "monotone-path-interval" => fun (A B : F) (Ω : FillingPath A B) => Ω ∈ monPathInterval A B

theorem monPathInterval_subset (A B : F) : monPathInterval A B ⊆ pathInterval A B :=
  fun _ h ↦ h.1

end FBMinMax
