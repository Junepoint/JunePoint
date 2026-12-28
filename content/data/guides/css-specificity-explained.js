module.exports = {
  "slug": "css-specificity-explained",
  "title": "CSS Specificity, Layers and !important Explained",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "How the cascade really decides: specificity triples, cascade layers, !important, and the non-specificity reasons a declaration gets ignored.",
  "standfirst": "A rule that looks correct and still does nothing is almost always losing the cascade, matching nothing, or being dropped at parse time. Here is how to tell which, in order.",
  "keywords": [
    "css specificity",
    "cascade layers",
    "css important",
    "css rule not applying",
    "specificity calculator"
  ],
  "cardDesc": "Read the cascade in the right order: origin, layers, specificity, source order, and the parse errors that look like specificity bugs.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity is a three-part tuple of (ID, class/attribute/pseudo-class, type/pseudo-element), compared left to right. It is not a number, so eleven classes `(0,11,0)` never beat one ID `(1,0,0)`.",
        "Specificity is only the fifth tiebreaker. Origin and importance come first, then cascade layers. A rule in a later layer wins over a far more specific rule in an earlier one.",
        "`!important` reverses the ordering it touches: important author declarations beat normal author declarations, and among layers the important order runs backwards.",
        "A declaration that matches the element always beats an inherited value, however weak the selector. Specificity never competes with inheritance.",
        "Before blaming the cascade, check the obvious: the selector may match nothing, or the value may be invalid and silently discarded at parse time.",
        "In DevTools, a struck-through declaration lost the cascade. A declaration that never appears at all was dropped or never matched."
      ]
    },
    {
      "t": "h2",
      "x": "Check in this order, not in the order that feels urgent"
    },
    {
      "t": "p",
      "x": "Open DevTools and select the element. If your declaration appears in the Styles pane with a line through it, you have a cascade problem and the sections below apply. If it is not listed at all, stop thinking about specificity: either the selector does not match this element, or the browser threw the declaration away. Those two symptoms have almost nothing in common, and conflating them is how people end up adding `!important` to a rule with a typo in it."
    },
    {
      "t": "p",
      "x": "The browser resolves a property by walking a fixed sequence. Origin and importance first, then context such as shadow DOM, then element-attached styles like the `style` attribute, then cascade layers, then scope proximity, then specificity, and finally source order. Most developers know only the last two steps, which is exactly why a correct specificity calculation sometimes gives the wrong prediction."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Count three buckets and keep them separate. Bucket A is ID selectors. Bucket B is classes, attribute selectors and pseudo-classes. Bucket C is type selectors and pseudo-elements. Universal selectors, combinators and the selector list comma contribute nothing. Compare A first; only if A ties do you look at B, and only if B ties do you look at C."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "Note"
      ],
      "rows": [
        [
          "`*`",
          "`(0,0,0)`",
          "Loses to any match, including a bare type selector"
        ],
        [
          "`li`",
          "`(0,0,1)`",
          "Type selector only"
        ],
        [
          "`ul > li::marker`",
          "`(0,0,3)`",
          "Pseudo-elements count in bucket C"
        ],
        [
          "`.card.card.card`",
          "`(0,3,0)`",
          "Repetition is legal and does raise specificity"
        ],
        [
          "`a:hover[data-x]`",
          "`(0,2,1)`",
          "Pseudo-class and attribute both land in B"
        ],
        [
          "`#nav a`",
          "`(1,0,1)`",
          "Beats `(0,50,0)` outright"
        ],
        [
          "`:is(#nav, p)`",
          "`(1,0,0)`",
          "Takes its most specific argument"
        ],
        [
          "`:where(#nav, p)`",
          "`(0,0,0)`",
          "Always zero, whatever is inside"
        ],
        [
          "`:not(.a, #b)`",
          "`(1,0,0)`",
          "`:not()` itself adds nothing; its argument does"
        ],
        [
          "`style=\"...\"`",
          "n/a",
          "Not a selector. Beats all normal author rules."
        ]
      ],
      "caption": "Specificity of common selectors. Buckets are compared left to right, never summed."
    },
    {
      "t": "p",
      "x": "The `:is()`, `:not()` and `:has()` functions all adopt the specificity of their most specific argument, which makes `:is(.btn, #submit)` behave like an ID selector even when it matched on the class. That is a genuine footgun. `:where()` exists precisely to avoid it and is the right tool for anything resembling a reset or a default."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* (0,1,0) for both branches: easy to override later */\n:where(.prose, .markdown) h2 { margin-block-start: 2rem; }\n\n/* (1,0,1): the #main poisons every match */\n:is(#main, .prose) h2 { margin-block-start: 2rem; }"
    },
    {
      "t": "p",
      "x": "Native CSS nesting follows the same rule. A nested selector is resolved as though the parent selector list were wrapped in `:is()`, so nesting inside `#app, .app` gives every child rule an ID-level weight. If you nest under a long selector list, check what you inherited before assuming the child rule is cheap."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Ties go to the last one",
      "x": "When two declarations have identical origin, layer and specificity, the one later in source order wins. With bundlers and CSS-in-JS that order is decided by import graph and injection time, not by what you see in your editor, which is why the same two files can resolve differently in development and in a production build."
    },
    {
      "t": "h2",
      "x": "Cascade layers outrank specificity entirely"
    },
    {
      "t": "p",
      "x": "`@layer` is the part people miss. Layers are compared before specificity, so a `(0,0,1)` rule in a later layer beats a `(0,10,0)` rule in an earlier one. Layer order is set by the first `@layer` statement that names them, which is why the convention is to declare the order once at the top of the entry stylesheet."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, vendor, components, utilities;\n\n@layer components {\n  .card .title.title { color: rebeccapurple; }  /* (0,3,0) */\n}\n\n@layer utilities {\n  .text-black { color: black; }                /* (0,1,0) */\n}\n\n/* .text-black wins: utilities is the later layer.\n   Specificity is never consulted, because the layer\n   comparison already resolved it. */"
    },
    {
      "t": "p",
      "x": "One asymmetry catches everyone: unlayered normal declarations beat every layered normal declaration. Anything you write outside a layer sits above the whole stack. That is useful when you are adopting layers gradually, because existing code keeps working, and it is confusing when you expected your new `utilities` layer to be the final word. If a third-party stylesheet is fighting you, import it into a layer of your own to demote it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Force a vendor stylesheet to the bottom of the order */\n@import url(\"vendor/widget.css\") layer(vendor);"
    },
    {
      "t": "h2",
      "x": "What !important really does"
    },
    {
      "t": "p",
      "x": "`!important` does not add specificity. It moves the declaration into a different band of the cascade, and inside several comparisons it flips the direction. The full ordering, strongest first, is: active transitions, important user agent styles, important user styles, important author styles, active animations, normal author styles, normal user styles, normal user agent styles."
    },
    {
      "t": "p",
      "x": "Two consequences matter in daily work. An important author declaration beats an inline `style` attribute, so a `!important` rule can override JavaScript that writes styles directly, which is occasionally the pragmatic fix for a widget you cannot patch. And among cascade layers the important order runs backwards: important declarations in the *earliest* layer win, and important unlayered declarations lose to important layered ones. A reset layer with `!important` becomes effectively unoverridable, which is almost never what the author intended."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The escalation trap",
      "x": "Two `!important` declarations fall back to the normal tiebreakers among themselves, so the team that reaches for it ends up in a specificity race with the same rules as before, just at a higher altitude and with no exit. If you need an escape hatch more than occasionally, the real problem is layer architecture, not weight."
    },
    {
      "t": "p",
      "x": "Legitimate uses do exist: overriding a vendor stylesheet you cannot edit, print stylesheets, accessibility overrides such as forced reduced motion, and utility classes in a design system that has deliberately decided utilities are final. Everything else is a loan against future debugging time."
    },
    {
      "t": "h2",
      "x": "Problems that look like specificity and are not"
    },
    {
      "t": "h3",
      "x": "The declaration was invalid and got dropped"
    },
    {
      "t": "p",
      "x": "CSS error handling discards what it cannot parse, declaration by declaration, with no console warning in most browsers. A missing unit, a misspelled keyword, a stray semicolon inside a value: the surrounding rule survives, the bad line vanishes. If your declaration is absent from the Styles pane rather than struck through, this is the first thing to check."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".box {\n  width: 20;              /* dropped: lengths need a unit (0 is the exception) */\n  color: #ff00gg;         /* dropped: not a valid hex colour */\n  margin: 10px 10px 10px 10px 10px;  /* dropped: too many components */\n  transition: all 300ms easy-out;    /* dropped: no such timing function */\n}"
    },
    {
      "t": "h3",
      "x": "A shorthand later in the rule reset your longhand"
    },
    {
      "t": "p",
      "x": "Shorthands expand to every longhand they cover, including the ones you did not mention, which get set to their initial value. Writing `background-image` and then `background: #fff` below it clears the image. The same applies to `font` resetting `line-height`, `grid` resetting `grid-auto-flow`, and `border` wiping a one-sided border colour. Source order within a single rule decides this."
    },
    {
      "t": "h3",
      "x": "You are fighting inheritance, not another rule"
    },
    {
      "t": "p",
      "x": "Inherited values are only used when no declaration at all applies to the element. That makes them weaker than any direct match. A user agent default on `<a>` or `<button>` will therefore beat the colour you set on the body, no matter how specific the body rule is, because the browser's rule targets the element and yours does not. Target the element directly, or use `color: inherit` to opt back in."
    },
    {
      "t": "h3",
      "x": "The property does not apply to that element"
    },
    {
      "t": "p",
      "x": "`width` and vertical padding on a non-replaced inline element, `gap` outside flex, grid and multi-column, `z-index` on a statically positioned box, `text-align` on a flex container expecting it to move the items: the declaration is valid, it wins the cascade, and it changes nothing. DevTools shows it as applied because it is applied, it just has no effect on this layout mode. Our [CSS Grid and Flexbox guide](/guides/css-grid-vs-flexbox/) covers which properties belong to which model."
    },
    {
      "t": "h3",
      "x": "Nothing matched"
    },
    {
      "t": "p",
      "x": "Hashed class names from CSS Modules, a scoped attribute that the build did not add, a descendant selector written for markup that has since been flattened, a state class applied by JavaScript that never ran. Select the element in DevTools and read its real class list rather than the one in your component source, then check whether the selector still describes the tree you have."
    },
    {
      "t": "h2",
      "x": "A debugging sequence that converges"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element",
          "x": "Inspect the exact node, not its wrapper. Pseudo-elements and portalled children are easy to mistake for the element you styled."
        },
        {
          "title": "Read the Computed pane",
          "x": "Expand the property. The winning declaration is listed first, with a link straight to the rule and file that set it. This answers 'what beat me' in one click.",
          "code": "// Same answer from the console, useful in automated checks\ngetComputedStyle(document.querySelector('.card')).color"
        },
        {
          "title": "Decide: struck through, or absent?",
          "x": "Struck through means you lost a comparison. Absent means a parse error or no match. These need different fixes."
        },
        {
          "title": "Compare in cascade order",
          "x": "Importance, then layer, then element-attached styles, then specificity, then source order. Chrome and Safari both label the originating layer in the Styles pane."
        },
        {
          "title": "Fix at the lowest level that works",
          "x": "Prefer matching the element more precisely, or moving the rule to the correct layer. Raising specificity with a doubled class is a tolerable second choice. `!important` is the last."
        }
      ]
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Newer tools worth knowing",
      "x": "`@scope` adds a proximity comparison that sits between layers and specificity, letting a nearer ancestor win without extra weight. `revert-layer` sends a property back to the value it had in the previous layer. Both are supported in current Chromium, Safari and Firefox as of December 2026, but check your own browser support targets before shipping them."
    },
    {
      "t": "h2",
      "x": "Keeping specificity low on purpose"
    },
    {
      "t": "ul",
      "items": [
        "Declare layer order once, at the top of the entry stylesheet, and put third-party CSS in a layer you control.",
        "Wrap reset and default rules in `:where()` so they sit at `(0,0,0)` and anything overrides them.",
        "Avoid ID selectors for styling. An ID raises the floor for every future override in that subtree.",
        "Keep selectors shallow. A long descendant chain buys specificity you will have to out-spend later.",
        "Check what the parent selector list contributes before nesting under it, since nesting behaves like `:is()`.",
        "Audit `!important` in review. Each one is a decision that the property is now final."
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Three common reasons. Something else also uses `!important` and beats you on layer order or specificity, and remember that among important declarations the earliest layer wins. Or the declaration is invalid and was dropped at parse time, in which case it will not appear in DevTools at all. Or the property simply does not apply to that element in its current layout mode."
        },
        {
          "q": "Does an ID really beat 100 classes?",
          "a": "Yes. Specificity is a tuple compared component by component, not a base-10 number, so `(1,0,0)` beats `(0,100,0)` on the first comparison. The old 100/10/1 teaching aid gives the right answer for small selectors and the wrong one at the boundaries, which is why the spec describes it as three independent buckets."
        },
        {
          "q": "What is the specificity of :is(), :where() and :has()?",
          "a": "`:is()` and `:has()` take the specificity of their most specific argument, so `:is(.a, #b)` counts as an ID selector regardless of which branch matched. `:where()` is always zero. `:not()` adds nothing itself but passes through its argument, so `:not(#x)` counts as an ID."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Layers are compared before specificity, so for normal declarations a later layer always wins no matter how weak its selector. The exception is that unlayered normal styles beat all layered ones, and for `!important` declarations the layer order reverses."
        },
        {
          "q": "How do I find out which rule is winning?",
          "a": "Use the Computed pane in DevTools rather than the Styles pane. Expanding a property lists the declarations that set it, winner first, each linked to its source. The Styles pane shows you candidates; the Computed pane shows you the outcome."
        },
        {
          "q": "Should I use ids, doubled classes, or !important to win?",
          "a": "In that order of preference, roughly reversed: doubled classes such as `.btn.btn` are the least damaging hack because they raise weight slightly without introducing an ID, ids raise the floor for everything in that subtree, and `!important` removes the property from normal competition entirely. Better than all three is moving the rule into the right cascade layer."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox: How to Choose",
          "desc": "Which layout model owns which properties, and why some declarations have no effect.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The same debugging instinct applied to state that looks one render behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        },
        {
          "title": "Node 'Cannot find module'",
          "desc": "Resolution order failures, read layer by layer in the order the runtime checks them.",
          "href": "/guides/cannot-find-module-node/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-28",
  "updated": "2026-12-28",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
