import FBMinMax.Filling.Height

/-!
# Sweepout classes

Card: `sweepout-classes`. A sweepout class is a family of filling paths with prescribed
endpoint conditions and a prescribed measured perimeter.

The analytic conditions that select the classes are kept abstract:
the sweepout conditions beyond `(sw2)`, smoothness and finite perimeter of a filling, the
Morse sublevel condition, the end-interval bound of good sweepouts and general position with
respect to a target. Everything else — the classes, their widths, their inclusions and the
width inequalities — is defined and proved from these. The two fields that carry content are
the facts the papers state: Morse sublevel families increase, and paths in `[∅,U]_I` are
sweepouts.

The abstract conditions are the fields of `SweepoutConditions`; the region of a target is given
by `TargetRegion`. Fillings now form a generalized Boolean algebra (sets up to volume zero), so that the
inclusion condition `U ⊆ Ω_b ∖ Ω_a` can be stated. Classes with varying endpoints are sets of
`AnyPath`, a filling path together with its two endpoints.
-/

open scoped ENNReal

namespace FBMinMax

open FillingModel

/-- The conditions selecting the sweepout classes, kept abstract. -/
class SweepoutConditions (F : Type*) [GeneralizedBooleanAlgebra F] [TopologicalSpace F] where
  /-- The sweepout conditions beyond `(sw2)`: `(sw1)`, `(sw3)` and common compact support. -/
  IsSweepout : ∀ {A B : F}, FillingPath A B → Prop
  /-- The filling is a smooth domain, through its open representative. -/
  IsSmooth : F → Prop
  /-- The filling has finite perimeter. -/
  HasFinitePerimeter : F → Prop
  /-- The path is a Morse sublevel family with regular endpoints. -/
  IsNested : ∀ {A B : F}, FillingPath A B → Prop
  /-- The path satisfies the perimeter bound on both end intervals. -/
  IsGood : ∀ {A B : F}, FillingPath A B → Prop
  /-- The path is in general position with respect to the boundary of the target. -/
  InGeneralPosition : ∀ {A B : F}, FillingPath A B → F → Prop
  /-- Card: `sweepout-class-inclusions`. The sublevel condition implies monotonicity. -/
  nested_monotone : ∀ {A B : F} {Ω : FillingPath A B}, IsNested Ω → Monotone Ω
  /-- Card: `sweepout-class-inclusions`. Every inside path is a sweepout with exact endpoints. -/
  inside_sweepout : ∀ {U : F} {Ω : FillingPath ⊥ U}, Ω ∈ pathInterval ⊥ U → IsSweepout Ω

/-- The region of a target, in which a local perimeter is measured. -/
class TargetRegion (F Region : Type*) where
  region : F → Region

open SweepoutConditions TargetRegion

tex_notation SweepoutConditions.IsSweepout "#1\\text{ is a sweepout}"
tex_notation SweepoutConditions.IsNested "#1\\text{ is a Morse sublevel family}"
tex_notation Monotone "#1\\text{ is increasing}"

variable {F Region : Type*} [GeneralizedBooleanAlgebra F] [TopologicalSpace F] [Preorder Region]
  [OrderTop Region] [FillingModel F Region] [SweepoutConditions F] [TargetRegion F Region]

/-- A filling path together with its two endpoints. -/
@[tex "#0"] abbrev AnyPath (F : Type*) [PartialOrder F] [TopologicalSpace F] :=
  Σ A B : F, FillingPath A B

/-- The width of a family of paths whose endpoints may vary. -/
@[tex "W_g(#2;#1)"] noncomputable def widthOf (R : Region) (𝒜 : Set (AnyPath F)) : ℝ≥0∞ :=
  ⨅ p ∈ 𝒜, height R p.2.2

theorem widthOf_anti (R : Region) {𝒜 ℬ : Set (AnyPath F)} (h : 𝒜 ⊆ ℬ) :
    widthOf R ℬ ≤ widthOf R 𝒜 :=
  biInf_mono fun _ hx ↦ h hx

/-- Card: `sweeps-out`. `𝒮_I(U)`: sweepouts with smooth inclusion endpoints. -/
@[tex "\\mathcal S_I(#1)"] def ordinaryClass (U : F) : Set (AnyPath F) :=
  {p | IsSweepout p.2.2 ∧ IsSmooth p.1 ∧ IsSmooth p.2.1 ∧ U ≤ p.2.1 \ p.1}

/-- Card: `inclusion-width`. `𝒮_I^fp(U)`: inclusion endpoints of finite perimeter. -/
@[tex "\\mathcal S_I^{\\mathrm{fp}}(#1)"] def finitePerimeterClass (U : F) : Set (AnyPath F) :=
  {p | IsSweepout p.2.2 ∧ HasFinitePerimeter p.1 ∧ HasFinitePerimeter p.2.1 ∧ U ≤ p.2.1 \ p.1}

/-- Card: `exact-endpoint-width`. `𝒮_I^ex(U)`: sweepouts from `∅` to `U`. -/
@[tex "\\mathcal S_I^{\\mathrm{ex}}(#1)"] def exactClass (U : F) : Set (FillingPath (⊥ : F) U) :=
  {Ω | IsSweepout Ω}

/-- Card: `monotone-sweepout-class`. `𝒮_I^mon(U)`: ordinary sweepouts whose fillings increase. -/
@[tex "\\mathcal S_I^{\\mathrm{mon}}(#1)"] def monotoneClass (U : F) : Set (AnyPath F) :=
  {p | p ∈ ordinaryClass U ∧ Monotone p.2.2}

/-- Card: `nested-sweepout-class`. `𝒮_I^nest(U)`: ordinary sweepouts given by Morse
sublevels with regular endpoints. -/
@[tex "\\mathcal S_I^{\\mathrm{nest}}(#1)"] def nestedClass (U : F) : Set (AnyPath F) :=
  {p | p ∈ ordinaryClass U ∧ IsNested p.2.2}

/-- Card: `def-good-sweepout`. `𝒮_I^good(U)`: ordinary sweepouts with the perimeter bound on
both end intervals. -/
@[tex "\\mathcal S_I^{\\mathrm{good}}(#1)"] def goodClass (U : F) : Set (AnyPath F) :=
  {p | p ∈ ordinaryClass U ∧ IsGood p.2.2}

/-- Card: `boundary-sweepout-class`. `𝒮_I^rel(U)`: nested sweepouts in general position with
respect to `∂U`. Their restricted slices are measured by the local perimeter in `U`, which is
the region of the width `W_∂(U)`. -/
@[tex "\\mathcal S_I^{\\mathrm{rel}}(#1)"] def boundaryClass (U : F) : Set (AnyPath F) :=
  {p | p ∈ nestedClass U ∧ InGeneralPosition p.2.2 U}

/-- Card: `endpoint-gap`. Both endpoint perimeters lie at least `δ` below the width `w`. -/
@[tex "\\max\\{\\Per(\\Omega_0),\\Per(\\Omega_1)\\}\\le #2-#3"]
def HasEndpointGap (p : AnyPath F) (w δ : ℝ≥0∞) : Prop :=
  per (⊤ : Region) p.1 ⊔ per (⊤ : Region) p.2.1 ≤ w - δ

/-- Card: `sweeps-out`. The ordinary width `W(U)`. -/
@[tex "W(#1)"] noncomputable def ordinaryWidth (U : F) : ℝ≥0∞ :=
  widthOf (⊤ : Region) (ordinaryClass U)

/-- Card: `gap-sweepout-class`. `𝒮_I^gap(U)`: finite-perimeter inclusion endpoints with an
endpoint gap of size `δ > 0` below `W(U)`. -/
@[tex "\\mathcal S_I^{\\mathrm{gap}}(#1)"] def gapClass (U : F) (δ : ℝ≥0∞) : Set (AnyPath F) :=
  {p | p ∈ finitePerimeterClass U ∧ 0 < δ ∧
    HasEndpointGap (Region := Region) p (ordinaryWidth (Region := Region) U) δ}

/-- Card: `inclusion-width`. `W_ord(U)`. -/
@[tex "W_{\\mathrm{ord}}(#1)"] noncomputable def finitePerimeterWidth (U : F) : ℝ≥0∞ :=
  widthOf (⊤ : Region) (finitePerimeterClass U)

/-- Card: `exact-endpoint-width`. `W_ex(U)`. -/
@[tex "W_{\\mathrm{ex}}(#1)"] noncomputable def exactWidth (U : F) : ℝ≥0∞ :=
  width (⊤ : Region) (exactClass U)

/-- Card: `inside-width`. `W_in(U) = W([∅,U]_I)`. -/
@[tex "W_{\\mathrm{in}}(#1)"] noncomputable def insideWidth (U : F) : ℝ≥0∞ :=
  width (⊤ : Region) (insideSweepouts U)

/-- Card: `nested-sweepout-class`. `W_nest(U)`. -/
@[tex "W_{\\mathrm{nest}}(#1)"] noncomputable def nestedWidth (U : F) : ℝ≥0∞ :=
  widthOf (⊤ : Region) (nestedClass U)

/-- Card: `good-width`. `W_good(U)`: the width of the good sweepouts. -/
@[tex "W_{\\mathrm{good}}(#1)"] noncomputable def goodWidth (U : F) : ℝ≥0∞ :=
  widthOf (⊤ : Region) (goodClass U)

/-- Card: `boundary-sweepout-class`. `W_∂(U)`, measured in the region of `U`. -/
@[tex "W_\\partial(#1)"] noncomputable def boundaryWidth (U : F) : ℝ≥0∞ :=
  widthOf (region (F := F) (Region := Region) U) (boundaryClass U)

card_symbol "sweeps-out" => fun (U : F) => ordinaryClass U
card_symbol "inclusion-width" => fun (U : F) => finitePerimeterClass U
card_symbol "exact-endpoint-width" => fun (U : F) => exactClass U
card_symbol "inside-sweepout" => fun (U : F) => insideSweepouts U
card_symbol "monotone-sweepout-class" => fun (U : F) => monotoneClass U
card_symbol "nested-sweepout-class" => fun (U : F) => nestedClass U
card_symbol "def-good-sweepout" => fun (U : F) => goodClass U
card_symbol "good-width" => fun (U : F) => goodWidth (Region := Region) U
card_symbol "boundary-sweepout-class" => fun (U : F) => boundaryClass U
card_symbol "gap-sweepout-class" => fun (U : F) (δ : ℝ≥0∞) => gapClass (Region := Region) U δ

/-- Card: `sweepout-class-inclusions`. `𝒮_I^mon(U) ⊆ 𝒮_I(U)`. -/
theorem monotoneClass_subset (U : F) :
    monotoneClass U ⊆ ordinaryClass U :=
  fun _ h ↦ h.1

/-- Card: `sweepout-class-inclusions`. `𝒮_I^nest(U) ⊆ 𝒮_I^mon(U)`: the sublevel condition
implies monotonicity. -/
theorem nestedClass_subset (U : F) :
    nestedClass U ⊆ monotoneClass U :=
  fun _ h ↦ ⟨h.1, nested_monotone h.2⟩

/-- Card: `sweepout-class-inclusions`. `𝒮_I^in(U) ⊆ 𝒮_I^ex(U)`: inside sweepouts have exact
endpoints. -/
theorem insideSweepouts_subset (U : F) :
    insideSweepouts U ⊆ exactClass U :=
  fun _ h ↦ inside_sweepout h

/-- Card: `sweepout-class-inclusions`. `W(U) ≤ W_nest(U)`. -/
theorem ordinaryWidth_le_nestedWidth (U : F) :
    ordinaryWidth (Region := Region) U ≤ nestedWidth (Region := Region) U :=
  widthOf_anti _ ((nestedClass_subset U).trans (monotoneClass_subset U))

/-- Card: `sweepout-class-inclusions`, `path-competitor-inclusion`. `W_ex(U) ≤ W_in(U)`. -/
theorem exactWidth_le_insideWidth (U : F) :
    exactWidth (Region := Region) U ≤ insideWidth (Region := Region) U :=
  width_anti _ (insideSweepouts_subset U)

end FBMinMax
