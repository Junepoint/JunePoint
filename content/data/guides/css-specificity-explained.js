module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Specificity, cascade layers and !important, in the order the browser evaluates them, plus a debugging sequence for rules that match but lose.",
  "standfirst": "Specificity is the first thing most people check and it explains the fewest failures. Here is how the cascade actually resolves a conflict, and how to tell a losing rule from one that never matched.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "css important override",
    "specificity calculation"
  ],
  "cardDesc": "Work out whether your rule never matched, lost the cascade, or won and did nothing.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open DevTools before theorising. A declaration with a line through it lost the cascade. A rule that is missing from the Styles pane never matched at all. Those are different bugs with different fixes.",
        "Specificity is a three-part tuple of (IDs, classes, elements) compared left to right. Ten classes beat nine classes and never beat one ID.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, which is where the surprises come from.",
        "Cascade layers outrank specificity entirely. A bare `p` selector in a later layer beats `#app .content p` in an earlier one.",
        "`!important` inverts layer order: among important declarations the *earliest* layer wins, and unlayered important declarations lose to layered ones.",
        "A declaration with an invalid value is thrown away while it is parsed. In the Styles pane that looks much like a rule that lost, but nothing you do to the selector will fix it."
      ]
    },
    {
      "t": "h2",
      "x": "Three failures that look identical from the outside"
    },
    {
      "t": "p",
      "x": "Something is wrong with your CSS and the element on screen is the wrong colour. Before counting classes, work out which of three things is happening. The rule never matched the element. The rule matched and lost to another declaration. Or the rule matched, won, and the property does not do what you expect it to do. Specificity only explains the middle case, and in ordinary work that is not the most common one."
    },
    {
      "t": "p",
      "x": "Selectors fail to match for dull reasons. A typo in a class name. A descendant space where you meant a child combinator. A stylesheet that returns 404, or a dev server serving a cached build. A `@media` query whose breakpoint you misremembered by a pixel. A component that renders `className` into a prop the library ignores. The tell is simple: the rule does not appear in the element's Styles pane at all. If DevTools cannot see it, the browser never considered it, and adding `!important` will change nothing."
    },
    {
      "t": "p",
      "x": "The third category is the sneakiest. Your rule wins, the Computed pane agrees with you, and the page still looks wrong. Usually the property is not inherited, so setting `border` on a wrapper does nothing for the children even though `color` would have worked. Sometimes a shorthand later in the same block quietly resets the longhand you set earlier. Sometimes the property has no meaning in the current layout: `vertical-align` on a flex item, `width` on a non-replaced inline element, `z-index` on something that is not positioned and is not a flex or grid child."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".btn {\n  background-color: rebeccapurple;\n  background: url(hero.png) no-repeat; /* shorthand resets background-color to transparent */\n  color: #fff;\n  padding: 10 20px;                    /* invalid: no unit, so this one declaration is dropped */\n  margin-inline: auto;\n}"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Invalid declarations are dropped, not repaired",
      "x": "A declaration the parser cannot understand is discarded and the rest of the block still applies, which is why one bad line produces one missing property rather than a broken page. The exception is a syntax error that unbalances a brace, because the parser then consumes the following rules while looking for the end of the block. If several unrelated rules stop working at once, look upward in the file for an unclosed brace or a stray semicolon after a selector."
    },
    {
      "t": "h2",
      "x": "How specificity is counted"
    },
    {
      "t": "p",
      "x": "Write specificity as three numbers in the form `A-B-C`. `A` counts ID selectors. `B` counts classes, attribute selectors and pseudo-classes. `C` counts element type selectors and pseudo-elements. Compare two selectors left to right and stop at the first column that differs. `1-0-0` beats `0-12-0` because the first column already decided it. There is no carrying between columns, so do not flatten the tuple into a single number: the old folklore about a class being worth 10 and an ID worth 100 gives the right answer often enough to be dangerous and the wrong answer at the margins."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "A",
        "B",
        "C"
      ],
      "rows": [
        [
          "`*`",
          "0",
          "0",
          "0"
        ],
        [
          "`li`",
          "0",
          "0",
          "1"
        ],
        [
          "`ul > li + li`",
          "0",
          "0",
          "3"
        ],
        [
          "`.card`",
          "0",
          "1",
          "0"
        ],
        [
          "`li.card`",
          "0",
          "1",
          "1"
        ],
        [
          "`[data-state=\"open\"]`",
          "0",
          "1",
          "0"
        ],
        [
          "`a:hover`",
          "0",
          "1",
          "1"
        ],
        [
          "`p::first-line`",
          "0",
          "0",
          "2"
        ],
        [
          "`#main`",
          "1",
          "0",
          "0"
        ],
        [
          "`:is(h1, #title)`",
          "1",
          "0",
          "0"
        ],
        [
          "`:where(#title)`",
          "0",
          "0",
          "0"
        ],
        [
          "`:not(.a, #b)`",
          "1",
          "0",
          "0"
        ],
        [
          "`a:has(> img)`",
          "0",
          "0",
          "2"
        ]
      ],
      "caption": "Specificity of common selectors. Combinators and the universal selector contribute nothing; an attribute selector counts the same whether it tests for presence or an exact long value."
    },
    {
      "t": "p",
      "x": "Two details catch people out regularly. Pseudo-elements count in the element column, not the class column, so `::before` is worth no more than a `div`. And when two declarations tie on specificity, the later one in source order wins. Source order means the order the declarations appear across the whole document, including the order of your `<link>` elements and the order of imports in your bundle. It does not mean the order of class names in the HTML attribute: `class=\"danger button\"` and `class=\"button danger\"` resolve identically, which is one of the most persistent misconceptions in CSS."
    },
    {
      "t": "h2",
      "x": "The selectors that break the mental model"
    },
    {
      "t": "p",
      "x": "Functional pseudo-classes changed how specificity behaves, and most of the confusing cases in modern codebases come from them. `:is()` and `:not()` take the specificity of their most specific argument, which means one ID hidden in a long list poisons the whole selector. `:has()` behaves the same way. `:where()` is the deliberate escape hatch: it always contributes zero, no matter what is inside it, so anything it matches can be overridden by a single class."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 1-0-0, because of the #legacy-root in the list */\n:is(.theme-dark, #legacy-root) .button { color: white; }\n\n/* 0-1-0, because :where() zeroes its argument */\n:where(.theme-dark, #legacy-root) .button { color: white; }\n\n/* 0-0-1: a reset you can override with any single class */\n:where(h1, h2, h3, h4) { margin-block: 0; font-size: inherit; }\n\n/* Native nesting: & carries the parent list's specificity like :is() */\n.card, #promo {\n  & .title { font-weight: 600; }   /* 1-0-1, not 0-1-1 */\n}"
    },
    {
      "t": "p",
      "x": "That last block is worth staring at. Native CSS nesting is convenient and it is also a specificity generator. The nested selector inherits the specificity of the most specific selector in the parent list, so a single legacy ID at the top of a component file inflates every rule nested beneath it. Sass has behaved differently here historically because it concatenated selectors textually rather than wrapping them, so output you reasoned about under a preprocessor may not transfer to the native syntax. Check the computed selector in DevTools rather than assuming."
    },
    {
      "t": "h2",
      "x": "Cascade layers sit above specificity"
    },
    {
      "t": "p",
      "x": "`@layer` is the part that most often explains a conflict that makes no sense on specificity grounds. Layers are compared before specificity, not after. If a declaration lives in a later layer, it wins against anything in an earlier layer regardless of how the two selectors are written. An ID selector in `reset` loses to a type selector in `components`, and that is the intended behaviour rather than a bug."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once, at the top, before any rules. */\n@layer reset, vendor, components, utilities;\n\n@layer reset {\n  #page h1 { font-size: 1rem; }    /* 1-0-1, and it still loses */\n}\n\n@layer components {\n  h1 { font-size: 2rem; }          /* 0-0-1, and it wins */\n}\n\n/* Pull a third-party sheet into a layer you control. */\n@import url(\"bootstrap.css\") layer(vendor);\n\n/* Unlayered rules beat every layer for normal declarations. */\nh1 { font-size: 3rem; }"
    },
    {
      "t": "p",
      "x": "Three rules govern layers in practice. Layer order is fixed by the first time a layer name is mentioned, which is why the `@layer a, b, c;` statement belongs at the top of your entry file. Later layers beat earlier ones. And unlayered styles beat every layer, for normal declarations, which is the mechanism that makes importing a CSS framework into a layer so useful: once Bootstrap or a design system lives inside `vendor`, its carefully escalated selectors cannot out-specify your plain unlayered code."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "revert-layer is the clean undo",
      "x": "Inside a layer, setting a property to `revert-layer` rolls the value back to whatever the previous layer computed, rather than to the initial value. That is a better tool than `unset` when you need a component to opt out of one framework rule without flattening everything else, and it reads as intent rather than as a hack."
    },
    {
      "t": "h2",
      "x": "Where !important actually sits"
    },
    {
      "t": "p",
      "x": "`!important` does not multiply specificity. It moves the declaration into a different bucket, and buckets are compared before anything else. That is why an important declaration on `p` beats a normal declaration on `#main .content p`, and why two important declarations then fall back to the usual comparison between themselves."
    },
    {
      "t": "p",
      "x": "The behaviour people forget is the inversion. Within the author origin, importance flips the layer ordering: among important declarations, the earliest layer wins, and unlayered important declarations have the lowest priority of all. So marking something `!important` in your own unlayered code can make it lose to a framework rule you imported into a layer, if that framework also used `!important`. This surprises almost everyone the first time."
    },
    {
      "t": "ol",
      "items": [
        "Transitions that are currently running (highest priority of all).",
        "`!important` declarations from the browser's own user agent stylesheet.",
        "`!important` declarations from a user stylesheet or accessibility setting.",
        "`!important` declarations from the author, meaning your CSS, with layer order reversed as described above.",
        "Animations that are currently running, via `@keyframes`.",
        "Normal author declarations, where unlayered beats layered and later layers beat earlier ones.",
        "Normal user declarations.",
        "Normal user agent declarations (lowest priority)."
      ]
    },
    {
      "t": "p",
      "x": "Two consequences follow from that list. A running CSS animation overrides your normal declarations, so a property that refuses to change mid-interaction may be owned by a `@keyframes` rule rather than by a selector conflict. And an accessibility override set by the reader, in the user origin, beats your `!important`, which is deliberate and should not be worked around."
    },
    {
      "t": "p",
      "x": "Within the author origin, the style attribute is handled before layers and specificity, which means a normal inline style beats every selector you can write. An `!important` declaration in your stylesheet does override a normal inline style, and that is the standard reason to reach for it: a third-party widget that writes `style=\"display: block\"` from JavaScript leaves you no selector-based option. When both sides use `!important` you are in a genuine corner case, and the honest advice is to test the specific combination in the browsers you support rather than trust a rule of thumb, because this is exactly where the spec's inversion rules and intuition part company."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "The arms race is the real cost",
      "x": "`!important` is not forbidden, but it removes the cheap escape route for the next person. Once a declaration is important, the only ways past it are another important declaration, an earlier layer, or editing the original. Teams that use it freely end up with `!important` on both sides of most conflicts, at which point the keyword carries no information and you are back to counting specificity anyway, just with fewer options."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the rule reached the browser",
          "x": "Select the element and look for your selector in the Styles pane. If it is absent, the problem is matching or delivery, not the cascade. Search the Sources or Network panel for the text of the declaration to confirm the file the browser received is the file you edited."
        },
        {
          "title": "Look for the line through it",
          "x": "A struck-out declaration lost. Hovering it in Chrome DevTools or Firefox shows which rule won, and the Computed pane lets you expand a property to see every declaration that targeted it, sorted by who won. Start from the winner and read its selector, its layer and its origin."
        },
        {
          "title": "Compare the two selectors properly",
          "x": "Write out both specificity tuples before adjusting anything. Chrome shows the tuple when you hover a selector in the Styles pane, which is faster than counting and less error-prone. If the tuples say you should have won, the answer is layers, inline styles, importance or an animation."
        },
        {
          "title": "Check the property, not just the rule",
          "x": "If your declaration is the winner and the page still disagrees, read the Computed value. A `var()` that resolves to nothing makes the property invalid at computed-value time, which resets it to inherited or initial rather than keeping your fallback, and that failure mode looks nothing like a cascade conflict.",
          "code": ":root { --brand: 16px; }\n.box { padding: var(--brand-color); } /* undefined var: padding falls back to its initial value */"
        },
        {
          "title": "Reduce it",
          "x": "When the answer still is not obvious, copy the element and the two competing rules into an empty HTML file. Most of the time the conflict disappears, which tells you the cause was a third rule, a layer declaration, or a build step rewriting your selectors."
        }
      ]
    },
    {
      "t": "h2",
      "x": "Fixes that do not rot"
    },
    {
      "t": "p",
      "x": "The quick fix for a losing rule is to add a class to the selector and move on. It works, it is cheap, and repeated a hundred times it is how a codebase ends up where nothing can be changed without an `!important`. A few habits keep specificity flat enough that the cascade stays predictable."
    },
    {
      "t": "ul",
      "items": [
        "Keep component rules at a single class of specificity, `0-1-0`, so they tie and resolve by source order. Source order you control; specificity escalation you do not.",
        "Put resets and third-party CSS into layers, and keep your own application code either unlayered or in the last layer.",
        "Wrap reset and base rules in `:where()` so they contribute nothing and anything can override them without escalation.",
        "Avoid IDs in selectors. Use them for anchors, labels and `getElementById`, where they are the right tool, and style with classes.",
        "Treat nesting depth as a specificity budget. Every nested level adds a column value you will have to beat later.",
        "When you must raise specificity on purpose, repeat the class (`.btn.btn`) rather than inventing an ancestor chain. It reads as deliberate and it does not break when the DOM is restructured."
      ]
    },
    {
      "t": "p",
      "x": "None of this makes conflicts impossible. It makes them cheap to resolve, which is the realistic goal. A stylesheet where most rules sit at the same specificity, with a declared layer order and a handful of audited `!important` declarations, is one where a conflict takes a minute to diagnose instead of an afternoon."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and where each one quietly fails.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA thresholds.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tools"
        },
        {
          "title": "React useState not updating",
          "desc": "The same kind of bug one layer up: your code ran, and the result still looks stale.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Most often because the rule never matched the element, in which case importance is irrelevant. Confirm the selector appears in the Styles pane first. If it does appear and still loses, the usual causes are a competing `!important` in an earlier cascade layer, which wins because importance inverts layer order, an important declaration in the user or user agent origin, or a running CSS animation or transition on the same property."
        },
        {
          "q": "What overrides !important in CSS?",
          "a": "Another `!important` declaration that sits higher in the cascade order: one from an earlier layer, one from a user stylesheet or accessibility setting, or one from the browser's own stylesheet. Running transitions also take priority over everything. Within your own CSS the practical answer is usually to move the rule into an earlier layer or to remove the competing `!important` rather than adding a third one."
        },
        {
          "q": "How is CSS specificity calculated?",
          "a": "Count three things in the selector: ID selectors, then classes plus attribute selectors plus pseudo-classes, then element types plus pseudo-elements. Compare the two selectors column by column from the left and stop at the first difference. Combinators and `*` count for nothing, and the columns never carry, so `0-12-0` loses to `1-0-0`."
        },
        {
          "q": "Does a class ever override an ID in CSS?",
          "a": "Not on specificity alone, no matter how many classes you stack. It can win on other grounds: if the class rule is in a later cascade layer, if it uses `!important` while the ID rule does not, if the ID selector is wrapped in `:where()`, or if the class is applied through an inline style attribute."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes. Layer order is compared before specificity, so any declaration in a later layer beats any declaration in an earlier layer regardless of selector. Unlayered normal declarations beat all layers. This reverses for `!important` declarations, where the earliest layer wins and unlayered importance ranks lowest."
        },
        {
          "q": "Why does my CSS have a line through it in DevTools?",
          "a": "That declaration was considered and lost, either to another rule or to a later declaration of the same property in the same block. Hover it to see the winner, or expand the property in the Computed pane for the full ordered list. A rule that is missing entirely is a different problem: the selector did not match, or the file never loaded."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-17",
  "updated": "2026-12-17",
  "author": "jackson",
  "related": []
};
