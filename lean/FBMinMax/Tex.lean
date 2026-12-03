import Lean

/-!
# TeX as the front end of Lean declarations

A constant carries a TeX template, written `@[tex "[#1,#2]_I"]` on our own declarations and
`tex_notation c "..."` for constants from Mathlib or core. In a template, `#1`, `#2`, … stand for
the explicit arguments in order. A type whose template uses `#0` also names its elements: a
variable `Ω : FillingPath A B` renders through `#0_{#1}^{#2}` as `Ω_A^B`, with `#0` the
variable's own name.

`card_symbol "id" => fun … => term` gives a reader card its displayed symbol as an elaborated
term, so the symbol is typechecked against the definitions it shows. `texOf` renders any
expression from these templates; `scripts/Export.lean` writes the symbols and the rendered
statements of the formalized rules for the reader.
-/

open Lean Meta Elab Command

namespace FBMinMax.Tex

/-- TeX templates of constants. -/
initialize texExt : SimplePersistentEnvExtension (Name × String) (NameMap String) ←
  registerSimplePersistentEnvExtension {
    addEntryFn := fun m (n, t) => m.insert n t
    addImportedFn := fun as => as.foldl (fun m a => a.foldl (fun m (n, t) => m.insert n t) m) {}
  }

/-- Card symbols, rendered when declared. -/
initialize symbolExt : SimplePersistentEnvExtension (String × String) (Array (String × String)) ←
  registerSimplePersistentEnvExtension {
    addEntryFn := Array.push
    addImportedFn := fun as => as.foldl (· ++ ·) #[]
  }

syntax (name := tex) "tex " str : attr

initialize registerBuiltinAttribute {
  name := `tex
  descr := "TeX template of a constant; #1, #2, … are its explicit arguments"
  add := fun decl stx _ => do
    let some template := stx[1].isStrLit? | throwError "tex: expected a string literal"
    modifyEnv (texExt.addEntry · (decl, template))
}

/-- Register the TeX template of a constant declared elsewhere. -/
elab "tex_notation " c:ident template:str : command => do
  let name ← liftCoreM <| realizeGlobalConstNoOverloadWithInfo c
  modifyEnv (texExt.addEntry · (name, template.getString))

/-- TeX for the characters of a Lean identifier. -/
def texChar : Char → String
  | 'Ω' => "\\Omega" | 'σ' => "\\sigma" | 'ε' => "\\varepsilon" | 'γ' => "\\gamma"
  | '𝒜' => "\\mathcal A" | 'ℬ' => "\\mathcal B" | '𝒮' => "\\mathcal S"
  | '₀' => "_0" | '₁' => "_1" | '₂' => "_2"
  | c => c.toString

def texName (s : String) : String :=
  let mapped := s.foldl (fun acc c => acc ++ texChar c) ""
  if mapped == s then s else "{" ++ mapped ++ "}"

/-- Substitute `#0`, …, `#9` in a template. -/
def fill (template : String) (args : Array String) : String := Id.run do
  let mut out := template
  for i in [0:args.size] do
    out := out.replace ("#" ++ toString i) args[i]!
  return out

/-- Rendering options: whether to keep primes on names whose type already distinguishes them,
and a flag recording that some constant had no template. -/
structure Render where
  keepPrimes : Bool := false
  incomplete : IO.Ref Bool

def templateOf (c : Name) : MetaM (Option String) :=
  return (texExt.getState (← getEnv)).find? c

mutual
/-- A variable renders through the `#0` template of its type, if any. -/
partial def texVar (opts : Render) (id : FVarId) (reversed := false) : MetaM String := do
  let raw := (← id.getUserName).eraseMacroScopes.toString
  let base := if opts.keepPrimes then raw else String.ofList (raw.toList.reverse.dropWhile (· == '\'')).reverse
  let name := texName base
  let ty ← instantiateMVars (← id.getType)
  if let .const c _ := ty.getAppFn then
    if let some t ← templateOf c then
      if (t.splitOn "#0").length > 1 then
        let args ← explicitArgs opts ty.getAppFn ty.getAppArgs
        return fill t (#[name] ++ if reversed then args.reverse else args)
  return texName raw

partial def explicitArgs (opts : Render) (f : Expr) (args : Array Expr) : MetaM (Array String) := do
  let info ← getFunInfoNArgs f args.size
  let mut out := #[]
  for i in [0:args.size] do
    if h : i < info.paramInfo.size then
      unless info.paramInfo[i].binderInfo.isExplicit do continue
    if ← isProof args[i]! then continue
    out := out.push (← texOf opts args[i]!)
  return out

/-- TeX of an expression, from the templates of its constants. -/
partial def texOf (opts : Render) (e : Expr) : MetaM String := do
  let e ← instantiateMVars e
  match e with
  | .fvar id => texVar opts id
  | .lit (.natVal n) => return toString n
  | _ =>
    let f := e.getAppFn
    let args := e.getAppArgs
    if let .fvar id := f then
      let rendered ← args.mapM (texOf opts)
      return (← texVar opts id) ++ "(" ++ ", ".intercalate rendered.toList ++ ")"
    let .const c _ := f | opts.incomplete.set true; return toString (← ppExpr e)
    if c == ``OfNat.ofNat && args.size ≥ 2 then return ← texOf opts args[1]!
    -- `⨆ t, f t` and `⨅ t, f t`: the bound variable becomes the subscript.
    if (c == `iSup || c == `iInf) && args.size > 0 then
      if let .lam n ty body _ := args.back! then
        return ← withLocalDeclD n ty fun x => do
          let op := if c == `iSup then "\\sup_{" else "\\inf_{"
          return op ++ (← texVar opts x.fvarId!) ++ "}" ++ (← texOf opts (body.instantiate1 x))
    -- Inclusion of sets is `≤` once elaborated; the paper writes `⊆`.
    if c == ``LE.le && args.size == 4 && args[0]!.isAppOf `Set then
      return (← texOf opts args[2]!) ++ "\\subseteq " ++ (← texOf opts args[3]!)
    -- The template `#reversed` writes a chosen path with its endpoints exchanged.
    if (← templateOf c) == some "#reversed" && args.size > 0 then
      if let .fvar id := args.back! then return ← texVar opts id (reversed := true)
    -- `image2 f 𝒜 ℬ` joins every pair; it renders through the template of `f`.
    if c == `Set.image2 && args.size == 6 then
      if let .const g _ := args[3]!.getAppFn then
        if let some t ← templateOf g then
          return fill t #["", ← texOf opts args[4]!, ← texOf opts args[5]!]
    let rendered ← explicitArgs opts f args
    -- A coercion to a function, not yet applied, is the function itself.
    if c == `DFunLike.coe && rendered.size == 1 then return rendered[0]!
    match ← templateOf c with
    | some t => return fill t (#["" ] ++ rendered)
    | none =>
      opts.incomplete.set true
      let head := "\\operatorname{" ++ (match c with | .str _ s => s | _ => c.toString) ++ "}"
      return if rendered.isEmpty then head else head ++ "(" ++ ", ".intercalate rendered.toList ++ ")"
end

/-- Render a statement: its propositional hypotheses, then `\implies`, then its conclusion.
Primes are dropped from names whose types already tell them apart, unless that would merge
two variables. Returns `none` when a constant had no template. -/
def statementTex (type : Expr) : MetaM (Option String) :=
  forallTelescope type fun xs body => do
    let incomplete ← IO.mkRef false
    let mut names := #[]
    for x in xs do
      unless (← x.fvarId!.getDecl).binderInfo.isInstImplicit do
        names := names.push (← texVar { incomplete } x.fvarId!)
    let keepPrimes := names.toList.eraseDups.length < names.size
    let opts : Render := { keepPrimes, incomplete }
    let mut hyps := #[]
    for x in xs do
      let ty ← inferType x
      if ← isProp ty then hyps := hyps.push (← texOf opts ty)
    let concl ← texOf opts body
    if ← incomplete.get then return none
    return some <| if hyps.isEmpty then concl else ",\\ ".intercalate hyps.toList ++ "\\implies " ++ concl

/-- Give a reader card its symbol as a typechecked term: the body of the given function. -/
elab "card_symbol " card:str " => " t:term : command => do
  let symbol ← runTermElabM fun _ => do
    let e ← Term.elabTerm t none
    Term.synthesizeSyntheticMVarsNoPostponing
    lambdaTelescope (← instantiateMVars e) fun _ body => do
      let incomplete ← IO.mkRef false
      let tex ← texOf { incomplete } body
      if ← incomplete.get then throwError "card_symbol: no TeX template for part of{indentExpr body}"
      return tex
  modifyEnv (symbolExt.addEntry · (card.getString, symbol))


end FBMinMax.Tex
