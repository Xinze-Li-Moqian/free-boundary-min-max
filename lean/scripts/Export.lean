import FBMinMax

/-!
Write `notation-tex.json` for the reader: the TeX symbol of every card declared with
`card_symbol`, the rendered statement of every theorem whose docstring names a card, and the
abstract model fields each such declaration rests on, and the fields that a concrete model in
`FBMinMax.Euclidean` realizes with Lean's standard axioms only.
Statements that use a constant without a TeX template are listed as skipped instead.

Run from `lean/` with `lake env lean scripts/Export.lean`.
-/

open Lean Meta FBMinMax.Tex

/-- Every second element, starting from the second. -/
def odds : List String → List String
  | _ :: x :: rest => x :: odds rest
  | _ => []

/-- The card ids named in a docstring as ``Card: `a`, `b`.`` -/
def cardIds (doc : String) : List String :=
  match doc.splitOn "Card:" with
  | _ :: rest :: _ => odds (((rest.splitOn ". ").headD rest).splitOn "`")
  | _ => []

/-- The fields of the abstract model that a declaration rests on: the analytic conditions of
`SweepoutConditions`, the currents and varifolds of `FillingCurrents` and `VarifoldWeights`,
and the monotonicity of the perimeter, found by following the
declaration's constants through this library. -/
def modelFields (env : Environment) (root : Name) : Array String := Id.run do
  let assumed := fun (c : Name) =>
    ([`FBMinMax.SweepoutConditions, `FBMinMax.FillingCurrents, `FBMinMax.VarifoldWeights,
        `FBMinMax.Sharp.VolumeSetting].any
        (·.isPrefixOf c) || c == `FBMinMax.FillingModel.per_mono) &&
      (env.getProjectionFnInfo? c).isSome
  let mut seen : NameSet := {}
  let mut stack := #[root]
  let mut out : Array String := #[]
  while !stack.isEmpty do
    let n := stack.back!
    stack := stack.pop
    if seen.contains n then continue
    seen := seen.insert n
    if assumed n then
      out := out.push (match n with | .str _ s => s | _ => toString n)
      continue
    let some info := env.find? n | continue
    for c in info.getUsedConstantsAsSet do
      if (`FBMinMax).isPrefixOf c then stack := stack.push c
  return out.qsort (· < ·)

/-- The abstract classes a concrete model can realize. -/
def abstractClasses : List Name :=
  [`FBMinMax.FillingModel, `FBMinMax.SweepoutConditions, `FBMinMax.FillingCurrents,
    `FBMinMax.VarifoldWeights]

/-- Fields realized by a concrete instance in `FBMinMax.Euclidean`: every field of a class that
has such an instance using only Lean's standard axioms, paired with the instance. -/
def realizedFields : MetaM (Array (String × String)) := do
  let env ← getEnv
  let standard := [``propext, ``Classical.choice, ``Quot.sound]
  let modules := env.header.moduleNames
  let mut out := #[]
  for i in [0:modules.size] do
    unless (`FBMinMax.Euclidean).isPrefixOf modules[i]! do continue
    for name in env.header.moduleData[i]!.constNames do
      unless ← isInstance name do continue
      let some info := env.find? name | continue
      let some cls ← forallTelescope info.type fun _ body ↦ pure body.getAppFn.constName? | continue
      unless abstractClasses.contains cls do continue
      unless (← collectAxioms name).all standard.contains do continue
      let some struct := getStructureInfo? env cls | continue
      for field in struct.fieldNames do
        out := out.push (toString field, toString name)
  return out

#eval show MetaM Unit from do
  let env ← getEnv
  let mut statements : Array Json := #[]
  let mut skipped : Array Json := #[]
  let mut assumptions : Array Json := #[]
  let mut stated : Array Json := #[]
  let mut uses : Array Json := #[]
  let modules := env.header.moduleNames
  for i in [0:modules.size] do
    unless (`FBMinMax).isPrefixOf modules[i]! do continue
    for name in env.header.moduleData[i]!.constNames do
      let some doc ← findDocString? env name | continue
      let cards := cardIds doc
      if cards.isEmpty then continue
      let fields := modelFields env name
      unless fields.isEmpty do
        for card in cards do
          assumptions := assumptions.push <| Json.mkObj
            [("card", card), ("name", toString name), ("fields", toJson fields)]
      -- A theorem resting on `sorry` is formalized as a statement, without its proof.
      if (← collectAxioms name).contains ``sorryAx then
        for card in cards do
          stated := stated.push <| Json.mkObj [("card", card), ("name", toString name)]
      let some (.thmInfo info) := env.find? name | continue
      -- The cards a theorem is about: the tagged definitions its statement mentions, in its
      -- conclusion and hypotheses; the types of its variables do not count.
      let mentioned ← forallTelescope info.type fun xs body ↦ do
        let mut found := body.getUsedConstants
        for x in xs do
          let type ← inferType x
          if ← isProp type then found := found ++ type.getUsedConstants
        return found
      for constant in mentioned.toList.eraseDups do
        if constant == name then continue
        let some cdoc ← findDocString? env constant | continue
        -- A type such as `FillingPath A B` is the setting of a statement, not what it is about.
        let some cinfo := env.find? constant | continue
        if cinfo matches .thmInfo _ then continue
        if ← forallTelescope cinfo.type fun _ body ↦ pure body.isSort then continue
        do
          for target in cardIds cdoc do
            for card in cards do
              uses := uses.push <| Json.mkObj [("rule", card), ("card", target), ("name", toString name)]
      match ← statementTex info.type with
      | some tex =>
        for card in cards do
          statements := statements.push <| Json.mkObj
            [("card", card), ("name", toString name), ("tex", tex)]
      | none => skipped := skipped.push (toString name)
  let symbols := (symbolExt.getState env).toList.map fun (card, tex) => (card, Json.str tex)
  let realized := (← realizedFields).map fun (field, inst) ↦
    Json.mkObj [("field", field), ("instance", inst)]
  let out := Json.mkObj
    [("symbols", Json.mkObj symbols), ("statements", Json.arr statements),
     ("assumptions", Json.arr assumptions), ("realized", Json.arr realized),
     ("stated", Json.arr stated), ("uses", Json.arr uses),
     ("skipped", Json.arr skipped)]
  IO.FS.writeFile "notation-tex.json" (out.pretty ++ "\n")
  IO.println s!"{symbols.length} symbols, {statements.size} statements, {assumptions.size} assumption records, {realized.size} realized fields, {skipped.size} skipped"
