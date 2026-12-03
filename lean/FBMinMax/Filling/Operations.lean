import FBMinMax.Filling.Height

/-!
# Path operations

Cards: `path-concatenation`, `path-reversal`, `path-restriction`, `path-reparametrization`.
Each operation is a named Lean operation on filling paths, so that a card can show its symbol
as an elaborated term. Concatenation, reversal and reparametrization are Mathlib's
`Path.trans`, `Path.symm` and `Path.reparam`; restriction is `Path.truncate`, which extends the
path constantly outside the unit interval.
-/

open scoped ENNReal

namespace FBMinMax

open FillingModel

variable {F Region : Type*} [PartialOrder F] [TopologicalSpace F] [Preorder Region]
  [FillingModel F Region]
variable {A B C : F}

/-- Card: `path-concatenation`. Join two paths at their common filling `B`. -/
@[tex "#1\\star #2"] noncomputable abbrev FillingPath.concat (Ω : FillingPath A B) (Ω' : FillingPath B C) :
    FillingPath A C :=
  Path.trans Ω Ω'

/-- Card: `path-reversal`. Run a chosen path backwards. -/
@[tex "#reversed"] abbrev FillingPath.reverse (Ω : FillingPath A B) : FillingPath B A :=
  Path.symm Ω

/-- Card: `path-restriction`. Restrict a path to the parameters between `c` and `d`. -/
@[tex "#1|_{[#2,#3]}"] noncomputable abbrev FillingPath.restrict (Ω : FillingPath A B) (c d : ℝ) :
    FillingPath (Ω.extend (min c d)) (Ω.extend d) :=
  Path.truncate Ω c d

/-- Card: `path-reparametrization`. Change the parameter by a continuous map of the unit
interval fixing its endpoints. -/
@[tex "#1\\circ #2"] abbrev FillingPath.reparametrize (Ω : FillingPath A B)
    (σ : unitInterval → unitInterval) (hσ : Continuous σ) (h₀ : σ 0 = 0) (h₁ : σ 1 = 1) :
    FillingPath A B :=
  Path.reparam Ω σ hσ h₀ h₁

card_symbol "path-concatenation" => fun (A B C : F) (Ω : FillingPath A B) (Ω' : FillingPath B C) =>
  Ω.concat Ω'
card_symbol "path-reversal" => fun (A B : F) (Ω : FillingPath A B) => Ω.reverse
card_symbol "path-restriction" => fun (A B : F) (Ω : FillingPath A B) (c d : ℝ) => Ω.restrict c d
card_symbol "path-reparametrization" => fun (A B : F) (Ω : FillingPath A B)
  (σ : unitInterval → unitInterval) (hσ : Continuous σ) (h₀ : σ 0 = 0) (h₁ : σ 1 = 1) =>
  Ω.reparametrize σ hσ h₀ h₁

/-- Card: `path-restriction-height`. A restriction visits only fillings of the path, so its
height is at most the height of the path. -/
theorem height_restrict_le (R : Region) (Ω : FillingPath A B) (c d : ℝ) :
    height R (Ω.restrict c d) ≤ height R Ω := by
  simp only [height_eq_iSup_range]
  exact biSup_mono fun _ h ↦ Path.truncate_range Ω h

end FBMinMax
