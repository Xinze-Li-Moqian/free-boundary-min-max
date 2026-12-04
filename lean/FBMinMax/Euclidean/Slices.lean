import FBMinMax.Filling.Slices
import FBMinMax.Euclidean.Perimeter
import TauCeti.Analysis.BoundedVariation.DeGiorgi

/-!
# Slices in the Euclidean model

Concrete `FillingCurrents` and `VarifoldWeights` for the Euclidean perimeter model, in dimension
`n ≥ 2`, through De Giorgi's representation of the perimeter measure.

* The mod-two current of integration over a filling `s` is represented by the measure `vol ⌊ s`.
* The geometric slice and the relative boundary cycle are multiplicity one on the reduced
  boundary `∂*s`; each is represented by its mass measure `Hⁿ⁻¹ ⌊ ∂*s`, the slice varifold by
  its weight. The tangent planes of the varifold are not used here.
* The mass of a varifold on a region is its weight measure of the region.

De Giorgi's theorem (`TauCeti.variationMeasure_eq_comap_restrict_reducedBoundary`) identifies
`Hⁿ⁻¹ ⌊ ∂*s` with the perimeter measure `|Dχ_s|`. Hence it only sees `s` up to null sets, and
its value on an open set `R` is the perimeter `P(s; R)` (`TauCeti.variationMeasure_preimage_coe`):
this is the identity `Per_g(E; R) = ‖V_E‖_g(R)` of `VarifoldWeights`.
-/

open MeasureTheory TopologicalSpace Module
open scoped ENNReal

namespace FBMinMax.Euclidean

variable {E : Type*} [NormedAddCommGroup E] [InnerProductSpace ℝ E] [FiniteDimensional ℝ E]
  [MeasurableSpace E] [BorelSpace E] [Fact (2 ≤ finrank ℝ E)]

/-- `Hⁿ⁻¹ ⌊ ∂*s`: the Hausdorff measure of the reduced boundary of `s` in `E`. -/
noncomputable def boundaryMeasure (s : Set E) : Measure E :=
  μHE[finrank ℝ E - 1].restrict (TauCeti.reducedBoundary volume ⊤ s)

/-- **De Giorgi.** `Hⁿ⁻¹ ⌊ ∂*s` is the perimeter measure `|Dχ_s|` of `s` in `E`. -/
theorem boundaryMeasure_eq (s : Set E) :
    boundaryMeasure s = (TauCeti.variationMeasure volume ⊤ (s.indicator 1)).map (↑) := by
  rw [TauCeti.variationMeasure_eq_comap_restrict_reducedBoundary Fact.out]
  erw [(MeasurableEmbedding.subtypeVal (⊤ : Opens E).isOpen.measurableSet).map_comap]
  simp [boundaryMeasure]

/-- The reduced boundary measure only sees `s` up to null sets. -/
theorem boundaryMeasure_congr {s t : Set E} (h : s =ᵐ[volume] t) :
    boundaryMeasure s = boundaryMeasure t := by
  rw [boundaryMeasure_eq, boundaryMeasure_eq, TauCeti.variationMeasure_congr_ae
    (indicator_ae_eq_of_ae_eq_set (h.filter_mono ae_restrict_le))]

/-- The currents, slices, cycles and varifolds of Euclidean fillings, represented by measures. -/
noncomputable instance instFillingCurrents : FillingCurrents (Filling E) where
  Current := Measure E
  current := Quotient.lift (fun s : Caccioppoli E ↦ volume.restrict s.1) fun _ _ h ↦
    Measure.restrict_congr_set (equiv_iff.1 h)
  Slice := Measure E
  geometricSlice := Quotient.lift (fun s : Caccioppoli E ↦ boundaryMeasure s.1) fun _ _ h ↦
    boundaryMeasure_congr (equiv_iff.1 h)
  Cycle := Measure E
  boundaryCycle := Quotient.lift (fun s : Caccioppoli E ↦ boundaryMeasure s.1) fun _ _ h ↦
    boundaryMeasure_congr (equiv_iff.1 h)
  Varifold := Measure E
  varifoldOf := id

/-- The mass of a varifold on a region, and `Per(s; R) = Hⁿ⁻¹(∂*s ∩ R)` by De Giorgi. -/
noncomputable instance instVarifoldWeights [TopologicalSpace (Filling E)] :
    VarifoldWeights (Filling E) (Opens E) where
  weight := fun (V : Measure E) (R : Opens E) ↦ V R
  per_eq_weight R := Quotient.ind fun s ↦ by
    show TauCeti.perimeter volume R s.1 = boundaryMeasure s.1 R
    rw [boundaryMeasure_eq, Measure.map_apply measurable_subtypeVal R.isOpen.measurableSet,
      TauCeti.variationMeasure_preimage_coe s.2.1 s.2.2 le_top, TauCeti.perimeter_def]

end FBMinMax.Euclidean
