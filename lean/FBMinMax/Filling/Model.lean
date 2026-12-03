import Mathlib.Topology.Path
import FBMinMax.Tex
import Mathlib.Basic.ENNReal.Basic

/-!
# Fillings and their perimeter

The algebraic layer of the sweepout notation needs only three things from geometric measure
theory, so they are abstracted here:

* the fillings `F`, ordered by inclusion up to volume zero, with `⊥` the empty filling;
* the topology of `(sw2)` on `F`, so that a filling path is a `Path` in `F`;
* the perimeter `per r E = Per_g(E; r)` of a filling measured in a region `r`, which is monotone
  in the region.

A model fixes the metric `g`; comparing two metrics means comparing two models. A concrete model
(sets modulo null sets with TauCeti's `perimeter`) is a later step. Every statement proved from
this class then applies to it unchanged.
-/

open scoped ENNReal

namespace FBMinMax

/-- Card: `fillings-modulo-null-sets`, `sweepout-classes`.
The perimeter of a filling measured in a region, monotone in the region. -/
class FillingModel (F R : Type*) [PartialOrder F] [TopologicalSpace F] [Preorder R] where
  /-- `Per_g(E; r)`: the perimeter of the filling `E` measured in the region `r`. -/
  per : R → F → ℝ≥0∞
  /-- Card: `height-region-monotone`. Monotonicity of the perimeter measure in the region. -/
  per_mono : ∀ {R₁ R₂ : R}, R₁ ≤ R₂ → ∀ E, per R₁ E ≤ per R₂ E

tex_notation Eq "#1=#2"
tex_notation LE.le "#1\\le #2"
tex_notation Max.max "\\max\\{#1,#2\\}"
tex_notation Membership.mem "#2\\in #1"
tex_notation HasSubset.Subset "#1\\subseteq #2"
tex_notation Singleton.singleton "\\{#1\\}"
tex_notation FillingModel.per "\\Per_g(#2;#1)"
tex_notation Bot.bot "\\varnothing"
tex_notation DFunLike.coe "#1(#2)"
tex_notation Path.trans "#1\\star #2"
tex_notation Path.symm "#reversed"
tex_notation Path.reparam "#1\\circ #2"
tex_notation Continuous "#1\\text{ continuous}"
tex_notation Top.top "M"

end FBMinMax
