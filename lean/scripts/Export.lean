import FBMinMax

/-!
Write `notation-tex.json` for the reader: the TeX symbol of every card declared with
`card_symbol`, and the rendered statement of every theorem whose docstring names a card.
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

#eval show MetaM Unit from do
  let env ← getEnv
  let mut statements : Array Json := #[]
  let mut skipped : Array Json := #[]
  let modules := env.header.moduleNames
  for i in [0:modules.size] do
    unless (`FBMinMax).isPrefixOf modules[i]! do continue
    for name in env.header.moduleData[i]!.constNames do
      let some (.thmInfo info) := env.find? name | continue
      let some doc ← findDocString? env name | continue
      let cards := cardIds doc
      if cards.isEmpty then continue
      match ← statementTex info.type with
      | some tex =>
        for card in cards do
          statements := statements.push <| Json.mkObj
            [("card", card), ("name", toString name), ("tex", tex)]
      | none => skipped := skipped.push (toString name)
  let symbols := (symbolExt.getState env).toList.map fun (card, tex) => (card, Json.str tex)
  let out := Json.mkObj
    [("symbols", Json.mkObj symbols), ("statements", Json.arr statements), ("skipped", Json.arr skipped)]
  IO.FS.writeFile "notation-tex.json" (out.pretty ++ "\n")
  IO.println s!"{symbols.length} symbols, {statements.size} statements, {skipped.size} skipped"
