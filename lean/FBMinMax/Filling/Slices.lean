import FBMinMax.Filling.Height

/-!
# From a filling to its slice

Cards: `filling-current`, `geometric-slice`, `boundary-cycle`, `slice-varifold`,
`perimeter-in-region`.

A filling determines its mod-two current, its geometric slice and its relative boundary cycle;
the cycle induces a varifold, whose mass measure gives the perimeter. The currents, cycles and
varifolds are kept abstract in `FillingCurrents`, and their mass measure in `VarifoldWeights`,
whose one law is the identity `Per_g(E; R) = ‖V_E‖_g(R)`. Since a filling is an element of `F`,
fillings up to volume zero, each of these objects depends only on the filling up to volume zero
by construction.
-/

open scoped ENNReal

universe u

namespace FBMinMax

open FillingModel

/-- The currents, slices, cycles and varifolds of fillings, kept abstract. -/
class FillingCurrents (F : Type u) where
  /-- Mod-two currents of integration. -/
  Current : Type u
  /-- Card: `filling-current`. The mod-two current of integration over the filling. -/
  current : F → Current
  /-- Geometric slices. -/
  Slice : Type u
  /-- Card: `geometric-slice`. The reduced boundary in the interior of `M`. -/
  geometricSlice : F → Slice
  /-- Relative boundary cycles. -/
  Cycle : Type u
  /-- Card: `boundary-cycle`. The canonical representative of the relative boundary cycle. -/
  boundaryCycle : F → Cycle
  /-- Varifolds. -/
  Varifold : Type u
  /-- The varifold induced by a cycle. -/
  varifoldOf : Cycle → Varifold

open FillingCurrents

tex_notation FillingCurrents.current "\\llbracket #1\\rrbracket"
tex_notation FillingCurrents.geometricSlice "\\partial^*#1\\cap\\operatorname{int}M"
tex_notation FillingCurrents.boundaryCycle "\\partial_I #1"
tex_notation FillingCurrents.varifoldOf "\\lvert #1\\rvert"

variable {F Region : Type u} [PartialOrder F] [TopologicalSpace F] [Preorder Region]
  [FillingModel F Region] [FillingCurrents F]
variable {A B : F}

/-- Card: `slice-varifold`. The varifold `V_E = |∂_I E|` induced by the slice. -/
@[tex "V_{#1}"] def sliceVarifold (E : F) : Varifold F :=
  varifoldOf (boundaryCycle E)

/-- The mass measure of varifolds, and the perimeter as the mass of the slice varifold. -/
class VarifoldWeights (F Region : Type u) [PartialOrder F] [TopologicalSpace F] [Preorder Region]
    [FillingModel F Region] [FillingCurrents F] where
  /-- `‖V‖_g(R)`: the mass measure of a varifold on a region. -/
  weight : Varifold F → Region → ℝ≥0∞
  /-- Card: `perimeter-in-region`. `Per_g(E; R) = ‖V_E‖_g(R)`. -/
  per_eq_weight : ∀ (R : Region) (E : F), per R E = weight (sliceVarifold E) R

open VarifoldWeights

tex_notation VarifoldWeights.weight "\\lVert #1\\rVert_g(#2)"

variable [VarifoldWeights F Region]

card_symbol "filling-current" => fun (E : F) => current E
card_symbol "slice-varifold" => fun (E : F) => sliceVarifold E = varifoldOf (boundaryCycle E)
card_symbol "perimeter-in-region" => fun (R : Region) (E : F) =>
  per R E = weight (Region := Region) (sliceVarifold E) R

/-- The cycle path `t ↦ ∂_I Ω(t)` of a filling path. -/
@[tex "\\partial_I #1(#2)"] def cyclePath (Ω : FillingPath A B) (t : unitInterval) : Cycle F :=
  boundaryCycle (Ω t)

/-- Card: `boundary-cycle`. The cycle path starts at `∂_I A`. -/
theorem cyclePath_zero (Ω : FillingPath A B) : cyclePath Ω 0 = boundaryCycle A := by
  simp [cyclePath]

/-- Card: `boundary-cycle`. The cycle path ends at `∂_I B`. -/
theorem cyclePath_one (Ω : FillingPath A B) : cyclePath Ω 1 = boundaryCycle B := by
  simp [cyclePath]

/-- Card: `path-height`, `perimeter-in-region`. The height is the largest mass of a slice
varifold along the path. -/
theorem height_eq_iSup_weight (R : Region) (Ω : FillingPath A B) :
    height R Ω = ⨆ t, weight (sliceVarifold (Ω t)) R := by
  simp only [height, per_eq_weight]

end FBMinMax
