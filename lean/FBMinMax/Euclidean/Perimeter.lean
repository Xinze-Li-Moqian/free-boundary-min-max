import FBMinMax.Filling.Model
import TauCeti.Analysis.BoundedVariation.Perimeter

/-!
# The Euclidean perimeter model

A concrete model of `FillingModel` in a finite-dimensional real inner product space `E`, built
on TauCeti's perimeter:

* the fillings are the Caccioppoli sets of `E` (locally finite perimeter) up to Lebesgue-null
  sets (`Filling E`), ordered by inclusion almost everywhere;
* the regions are the open subsets of `E`;
* `per R s` is De Giorgi's perimeter `P(s; R)` (`TauCeti.perimeter`), which only sees `s` up to
  null sets (`TauCeti.perimeter_congr_ae`) and is monotone in the open set
  (`TauCeti.perimeter_mono`).

The topology of `(sw2)` on fillings is not constructed here: the instance holds for any
topology on `Filling E`, so every statement proved from `FillingModel` applies to this model
whatever that topology is.
-/

open MeasureTheory TopologicalSpace Filter
open scoped ENNReal

namespace FBMinMax.Euclidean

variable (E : Type*) [NormedAddCommGroup E] [InnerProductSpace ℝ E] [FiniteDimensional ℝ E]
  [MeasurableSpace E] [BorelSpace E]

/-- A Caccioppoli set: its indicator is locally integrable and it has locally finite perimeter
in `E`. These are the hypotheses of TauCeti's representation of the perimeter measure. -/
def IsCaccioppoli (s : Set E) : Prop :=
  LocallyIntegrableOn (s.indicator (1 : E → ℝ)) (⊤ : Opens E) volume ∧
    ∀ K, IsCompact K → K ⊆ (⊤ : Opens E) →
      ∃ U : Opens E, K ⊆ (U : Set E) ∧ TauCeti.totalVariationOn volume U (s.indicator 1) ≠ ∞

/-- The Caccioppoli sets of `E`. -/
abbrev Caccioppoli := {s : Set E // IsCaccioppoli E s}

/-- Two Caccioppoli sets are identified when they agree outside a Lebesgue-null set. -/
@[instance_reducible] def nullSetoid : Setoid (Caccioppoli E) where
  r s t := s.1 =ᵐ[volume] t.1
  iseqv := ⟨fun _ ↦ by rfl, fun h ↦ h.symm, fun h₁ h₂ ↦ h₁.trans h₂⟩

/-- Card: `fillings-modulo-null-sets`. Fillings: Caccioppoli sets of `E` up to Lebesgue-null
sets. -/
def Filling := Quotient (nullSetoid E)

variable {E}

attribute [local instance] nullSetoid in
theorem equiv_iff {s t : Caccioppoli E} : s ≈ t ↔ s.1 =ᵐ[volume] t.1 := Iff.rfl

/-- The filling represented by a Caccioppoli set. -/
def Filling.mk (s : Caccioppoli E) : Filling E := Quotient.mk (nullSetoid E) s

/-- Inclusion of fillings: `s ∖ t` is null. -/
instance : PartialOrder (Filling E) where
  le := Quotient.lift₂ (fun s t : Caccioppoli E ↦ volume (s.1 \ t.1) = 0) fun _ _ _ _ hs ht ↦ by
    rw [measure_congr (ae_eq_set_sdiff (equiv_iff.1 hs) (equiv_iff.1 ht))]
  le_refl := Quotient.ind fun s ↦ show volume (s.1 \ s.1) = 0 by simp
  le_trans := Quotient.ind fun s ↦ Quotient.ind fun t ↦ Quotient.ind fun u
      (h₁ : volume (s.1 \ t.1) = 0) (h₂ : volume (t.1 \ u.1) = 0) ↦
    show volume (s.1 \ u.1) = 0 from measure_mono_null
      (fun x hx ↦ by by_cases hxt : x ∈ t.1 <;> simp_all) (measure_union_null h₁ h₂)
  le_antisymm := Quotient.ind fun _ ↦ Quotient.ind fun _ h₁ h₂ ↦
    Quotient.sound (ae_eq_set.2 ⟨h₁, h₂⟩)

/-- The perimeter of a filling in an open set: De Giorgi's perimeter of any representative. -/
noncomputable def perimeterIn (R : Opens E) : Filling E → ℝ≥0∞ :=
  Quotient.lift (fun s : Caccioppoli E ↦ TauCeti.perimeter volume R s.1) fun _ _ h ↦
    TauCeti.perimeter_congr_ae ((equiv_iff.1 h).filter_mono ae_restrict_le)

/-- The Euclidean perimeter model, for any topology of `(sw2)` on fillings. -/
noncomputable instance instFillingModel [TopologicalSpace (Filling E)] :
    FillingModel (Filling E) (Opens E) where
  per := perimeterIn
  per_mono h := Quotient.ind fun _ ↦ TauCeti.perimeter_mono h

end FBMinMax.Euclidean
