module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "CSS specificity, cascade layers and !important",
  "eyebrow": "CSS",
  "description": "Your selector matches but the rule still loses. How specificity, cascade layers, inline styles and !important actually rank, and how to debug the loser.",
  "standfirst": "Specificity is three independent columns, cascade layers are compared before any of them, and !important runs the whole contest backwards. This is the order the browser really uses.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "The real precedence order behind a CSS rule that refuses to apply, from layers and specificity to !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity is three numbers, not one score: IDs, then classes and attributes and pseudo-classes, then types and pseudo-elements. The columns are compared left to right, so eleven classes still lose to one ID.",
        "Cascade layers are compared **before** specificity. An unlayered rule with a single class beats a layered rule with three IDs.",
        "`!important` is not a bigger number. It moves the declaration into a separate bucket where origin order and layer order both reverse.",
        "Plenty of rules fail for reasons the cascade never touches: the selector never matched, the value was invalid, or the property does not apply to that element.",
        "Check DevTools first. If the declaration is not listed at all, specificity is not your problem."
      ]
    },
    {
      "t": "h2",
      "x": "The order the browser actually uses"
    },
    {
      "t": "p",
      "x": "**Specificity is the fifth tiebreak, not the first.** When two declarations set the same property on the same element, the browser walks a fixed list of comparisons and stops at the first one that separates them. Most confusing cases are decided before specificity is ever counted."
    },
    {
      "t": "table",
      "head": [
        "Step",
        "What it compares",
        "Common surprise"
      ],
      "rows": [
        [
          "1. Origin and importance",
          "User agent, user and author styles, with important declarations ranked in reverse order",
          "A normal author rule with five IDs loses to an important author rule with one type selector."
        ],
        [
          "2. Context",
          "A shadow tree versus the outer document",
          "For normal declarations the outer document wins. For important declarations the shadow tree wins."
        ],
        [
          "3. Element-attached styles",
          "A `style` attribute against any selector",
          "An inline important declaration is the strongest author declaration available."
        ],
        [
          "4. Cascade layers",
          "Which `@layer` the rule belongs to, with unlayered counted as its own group",
          "Unlayered normal rules beat every layer. For important rules the order flips."
        ],
        [
          "5. Specificity",
          "The three-column count described below",
          "This is where most debugging starts, and it is the second-to-last tiebreak."
        ],
        [
          "6. Order of appearance",
          "Which rule comes later in the final stylesheet",
          "Bundler output order often differs from the import order you wrote."
        ]
      ],
      "caption": "The cascade from first comparison to last. A later step only matters when every earlier step ties."
    },
    {
      "t": "p",
      "x": "Two things sit outside this list entirely. A running CSS transition overrides everything, including important declarations, which is why a hover colour can appear stuck during the transition window. Animation declarations from a running `@keyframes` rule sit above normal author styles but below important author styles, and `!important` inside a keyframe block is ignored by design."
    },
    {
      "t": "h2",
      "x": "How specificity is counted"
    },
    {
      "t": "p",
      "x": "Write it as three numbers in the form `A-B-C`. `A` counts ID selectors. `B` counts classes, attribute selectors and pseudo-classes. `C` counts type selectors and pseudo-elements. Combinators such as `>`, `+` and the descendant space contribute nothing, and the universal selector `*` contributes nothing."
    },
    {
      "t": "p",
      "x": "The comparison is column by column, left to right, and it never carries. This matters more than it sounds. A selector with eleven classes is `0-11-0`, and it loses to `#save`, which is `1-0-0`, because the first column decides the match before the second is read. Very old browsers implemented this as a base-256 number that could overflow, which is where the folklore about stacking classes to beat an ID came from. It has not been true in shipping browsers for a long time."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1 */\nbutton { background: #eee; }\n\n/* 0-1-1 */\nbutton.primary { background: #0b5; }\n\n/* 0-2-1 */\n.toolbar button.primary { background: #07a; }\n\n/* 0-11-0 -- loses to the next rule, the ID column is read first */\n.a.b.c.d.e.f.g.h.i.j.k { background: red; }\n\n/* 1-0-0 -- wins against every rule above */\n#save { background: #333; }"
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "Why"
      ],
      "rows": [
        [
          "`*`",
          "0-0-0",
          "The universal selector is free."
        ],
        [
          "`li`",
          "0-0-1",
          "One type selector."
        ],
        [
          "`ul li::marker`",
          "0-0-3",
          "Two types plus one pseudo-element."
        ],
        [
          "`.card`",
          "0-1-0",
          "A class."
        ],
        [
          "`[type=\"text\"]`",
          "0-1-0",
          "Attribute selectors count as classes."
        ],
        [
          "`:hover`",
          "0-1-0",
          "Pseudo-classes count as classes."
        ],
        [
          "`:where(.a, #b)`",
          "0-0-0",
          "Always zero, whatever is inside it."
        ],
        [
          "`:is(.a, #b)`",
          "1-0-0",
          "Takes the specificity of its most specific argument."
        ],
        [
          "`:not(.a)`",
          "0-1-0",
          "Same rule as `:is()`. The parentheses themselves are free."
        ],
        [
          "`:has(> #main)`",
          "1-0-0",
          "Also takes its most specific argument."
        ],
        [
          "`style=\"...\"`",
          "not a selector",
          "Element-attached styles are compared at an earlier step."
        ]
      ],
      "caption": "Specificity of common selector forms, written as ID-class-type."
    },
    {
      "t": "p",
      "x": "`:where()` is the most useful entry in that table. It lets you ship defaults that any later author rule can override without an escalation war, which is how several component libraries now write their base styles. `:is()` does the opposite favour: it is convenient for grouping, but one ID hiding in the argument list silently raises the whole compound selector."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Native nesting inherits the parent's specificity",
      "x": "A nested selector resolves as though its parent selector list were wrapped in `:is()`. So `.card { & .title { ... } }` is `0-2-0`, but `#app { & .title { ... } }` is `1-1-0`. Nesting everything under a single ID wrapper quietly gives every rule in the file an ID-level score, and the first override you try will fail."
    },
    {
      "t": "h2",
      "x": "Cascade layers sit above specificity"
    },
    {
      "t": "p",
      "x": "`@layer` adds a comparison that happens before specificity is counted, and it is the explanation for a lot of rules that look like they should win. Declare the order once, at the top of your entry stylesheet, and the layers are ranked in that order no matter where the blocks themselves appear."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, vendor, components, utilities;\n\n@layer components {\n  #sidebar .nav a { color: rebeccapurple; }  /* 1-2-1 */\n}\n\n@layer utilities {\n  .text-slate { color: #475569; }            /* 0-1-0, but a later layer wins */\n}\n\n/* Unlayered styles beat every layer, regardless of specificity */\na { color: black; }                          /* 0-0-1, and this is the winner */"
    },
    {
      "t": "p",
      "x": "Read that last rule again. Unlayered normal declarations are treated as the final, highest-priority layer, so a bare type selector outranks an ID selector inside `@layer components`. If you adopt layers in an existing codebase one file at a time, the files you have not converted yet will keep winning, which usually looks like the new layered styles being ignored."
    },
    {
      "t": "p",
      "x": "The payoff is third-party CSS. Import a library into a low-priority layer and every one of your own rules outranks it without a single `!important`."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* A @layer statement may precede @import; other rules may not. */\n@layer vendor, app;\n\n@import url(\"vendor/bootstrap.min.css\") layer(vendor);\n\n@layer app {\n  .btn { border-radius: 2px; }  /* 0-1-0 and still wins */\n}"
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "revert-layer",
      "x": "`color: revert-layer` rolls a property back to the value it would have had from the previous layer, rather than to the initial or inherited value. It is the cleanest way to undo one property of a layered component style without re-specifying it."
    },
    {
      "t": "p",
      "x": "CSS also has a proximity tiebreak for `@scope`, which prefers the rule whose scope root is nearest the element. Browser support for `@scope` is still uneven, so check current support before you depend on it."
    },
    {
      "t": "h2",
      "x": "!important runs the comparison backwards"
    },
    {
      "t": "p",
      "x": "An important declaration does not get a higher specificity. It moves into a different bucket, and inside that bucket two orderings invert. Author styles now lose to user styles, which lose to user agent styles, the reverse of the normal case. That inversion exists so a user's accessibility overrides cannot be defeated by a site."
    },
    {
      "t": "p",
      "x": "Layer order inverts too, and this one catches people out. For important declarations, the earliest layer wins, and any important declaration inside a layer beats an important declaration that is unlayered. So `@layer reset { a { color: red !important } }` defeats an unlayered `a { color: blue !important }`. If you have added `!important` to a layered codebase and the wrong rule keeps winning, check which layer it is in before you add another one."
    },
    {
      "t": "p",
      "x": "There are defensible uses. Utility classes that must hold under any component style, overriding a vendor stylesheet you cannot modify, and user stylesheets are all reasonable. What is not reasonable is reaching for it to win a fight you could end by deleting an ID selector. Each `!important` raises the floor for the next override, and the only move left after that is a more specific important rule."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Inline important is the ceiling",
      "x": "Because element-attached styles are compared before layers and specificity, `style=\"color: red !important\"` cannot be overridden by any author stylesheet rule. If a framework writes that attribute, your options are to stop it writing the attribute, or to accept the value. No selector will do it."
    },
    {
      "t": "h2",
      "x": "When the rule never applied at all"
    },
    {
      "t": "p",
      "x": "A good share of \"specificity bugs\" are not about the cascade. The browser parses CSS forgivingly and discards what it cannot use, without a console warning. Work through these before counting anything."
    },
    {
      "t": "h3",
      "x": "The declaration was dropped as invalid"
    },
    {
      "t": "p",
      "x": "A declaration whose value is not valid for its property is thrown away at parse time. `width: 100px;` inside a rule that also reads `colour: red;` keeps the width and silently loses the misspelled property. DevTools usually marks these with a warning triangle, and that is worth looking for before anything else."
    },
    {
      "t": "h3",
      "x": "A custom property did not resolve"
    },
    {
      "t": "p",
      "x": "`var()` failures behave differently and more confusingly. If `--card-fg` is not defined anywhere, `color: var(--card-fg)` is invalid at computed-value time, and the property falls back to its inherited or initial value. It does **not** fall back to an earlier declaration in the same rule or to a lower-priority rule, which is what most people expect. Always give the fallback: `color: var(--card-fg, #222)`."
    },
    {
      "t": "h3",
      "x": "The property does not apply to that element"
    },
    {
      "t": "p",
      "x": "`width` and `height` are ignored on non-replaced inline elements, so setting a width on a `<span>` does nothing until you change its `display`. `vertical-align` has no effect on flex or grid items. `z-index` is ignored unless the element is positioned or is a flex or grid child. These produce exactly the same symptom as a lost cascade fight."
    },
    {
      "t": "h3",
      "x": "A shorthand later in the file reset it"
    },
    {
      "t": "p",
      "x": "Shorthands write every longhand they cover, including the ones you left out. `background: url(x.png)` after `background-color: navy` resets the colour to transparent, because the shorthand sets `background-color` to its initial value. The same trap applies to `font`, `border`, `grid-area` and `flex`."
    },
    {
      "t": "h3",
      "x": "The selector does not match what you think"
    },
    {
      "t": "p",
      "x": "Paste the selector into the console and count the results: `document.querySelectorAll('.toolbar > button.primary').length`. Zero means the structure is wrong, not the score. A direct child combinator where a descendant was needed, a hashed class name from CSS Modules, a dynamic class that arrives after hydration, and a stylesheet returning 404 all land here."
    },
    {
      "t": "h2",
      "x": "A debugging order that saves time"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Select the element and read the Styles pane top to bottom",
          "x": "Rules are listed in winning order, most specific match first, with inherited styles grouped below. The question you are answering is whether your declaration is listed at all."
        },
        {
          "title": "If it is not listed, the selector did not match",
          "x": "Confirm in the console, then check for a typo, a wrong combinator, a hashed class, or a stylesheet that never loaded. Check the Network panel for the file.",
          "code": "document.querySelectorAll('#sidebar .nav a').length"
        },
        {
          "title": "If it is listed but struck through, something beat it",
          "x": "Open the Computed tab, expand the property, and read the list of contributing declarations. The winner is at the top with a link to its source line, which tells you whether you are losing to a layer, an inline style or a higher count."
        },
        {
          "title": "If it is listed and not struck through but nothing changes, the value is the problem",
          "x": "Look for the invalid-value warning, an unresolved `var()`, or a property that does not apply to this element's display type."
        },
        {
          "title": "Only now fix the cascade",
          "x": "In order of preference: move the losing rule into a later layer, remove the ID selector or wrap it in `:where()`, or match the specificity of the winner. Adding `!important` is the last option, not the first."
        }
      ]
    },
    {
      "t": "p",
      "x": "One habit prevents most of this. Keep the specificity of your own stylesheets flat and low, around one class per rule, and use layers rather than selector weight to express priority. Then the last comparison, source order, does the work, and source order is the one thing you fully control. Choosing the right layout module helps too, since fighting a layout with overrides is usually a sign the structure is wrong: see [Grid or Flexbox](/guides/css-grid-vs-flexbox/) for that decision."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "A decision rule for layout, with the patterns that avoid override-heavy CSS.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA before you ship the override.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The same shape of problem one layer up: the change is correct, and the thing you are looking at is stale.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not applying even with !important?",
          "a": "Usually another important declaration is winning. Among important author declarations, an inline `style` attribute wins first, then the earliest cascade layer, then the higher specificity, then source order. Note the layer inversion: an important rule inside `@layer reset` beats an unlayered important rule. If no competing important rule exists, the problem is not the cascade. Check whether the value is invalid, whether the property applies to that element, and whether a running transition is holding the old value. `!important` inside a `@keyframes` block is ignored outright."
        },
        {
          "q": "Do ten classes beat one ID in CSS?",
          "a": "No. Specificity is compared one column at a time, starting with IDs, and the columns never carry. `0-10-0` loses to `1-0-0` because the ID column settles it before the class column is read. Old browsers stored specificity as a base-256 number that could overflow, which is the origin of this myth, but no current browser behaves that way. If you need to beat an ID selector without adding one, put the ID rule in a lower cascade layer or wrap it in `:where()` to zero it out."
        },
        {
          "q": "What is the specificity of :is(), :where() and :not()?",
          "a": "`:where()` is always `0-0-0`, no matter what is inside it, which makes it the right wrapper for overridable defaults. `:is()`, `:not()` and `:has()` each take the specificity of their most specific argument, so `:is(h2, #title)` counts as a full ID. The pseudo-class itself adds nothing in any of the three cases. The same \"most specific argument\" rule applies to the selector list in `:nth-child(2 of .item)`."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations layers are compared first and specificity only breaks ties within a layer. A `0-0-1` rule in a later layer beats a `1-2-1` rule in an earlier one. Unlayered styles act as the highest-priority group of all, so during a partial migration your unconverted files will keep winning. For important declarations the order reverses: earlier layers win, and layered beats unlayered."
        },
        {
          "q": "How do I override a third-party CSS library without !important?",
          "a": "Import it into a cascade layer and keep your own styles in a later layer, or unlayered: `@layer vendor, app;` followed by `@import url(\"lib.css\") layer(vendor);`. Every rule in your `app` layer then outranks every rule in the library regardless of how many IDs the library uses. If the build pipeline makes `@import` awkward, you can wrap the library's compiled output in a `@layer vendor { ... }` block at bundle time instead. This does not help against inline `style` attributes written by the library's JavaScript."
        },
        {
          "q": "Why is my CSS rule crossed out in DevTools?",
          "a": "A strikethrough means the declaration parsed correctly but lost the cascade to another declaration, or that the property is invalid or unknown. The two cases look similar, so check for a warning icon next to the line: that indicates an invalid property or value rather than a cascade loss. For a genuine cascade loss, open the Computed tab, expand the property, and read the ordered list of contributing declarations. The top entry links to the file and line that won, which is faster than counting selectors by hand."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-15",
  "updated": "2026-12-15",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
