module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Troubleshooting",
  "description": "Specificity is only step five of the CSS cascade. How layers, !important, inline styles and shorthands decide which rule actually wins.",
  "standfirst": "A field guide to the cascade: what beats what, how specificity is counted, and the non-cascade reasons a perfectly good rule does nothing at all.",
  "keywords": [
    "css specificity",
    "css rule not applying",
    "cascade layers",
    "css important override",
    "specificity calculator"
  ],
  "cardDesc": "Specificity, cascade layers and !important, in the order a browser actually checks them.",
  "featured": false,
  "blocks": [
    {
      "t": "lede",
      "x": "Most of the time the rule is not losing a specificity fight. It is either not matching the element at all, or it is being beaten by something you have not thought to look for: a later declaration of equal weight, a shorthand that reset your longhand, a utility class in a higher cascade layer, an inline `style` attribute. Specificity is step five of the cascade, not step one."
    },
    {
      "t": "takeaways",
      "items": [
        "The browser compares origin and importance, then inline styles, then cascade layers, then specificity, then source order. It stops at the first step that separates two declarations.",
        "Specificity is three independent counters, not a single number. Thirteen classes never beat one ID.",
        "For normal declarations, later layers win and unlayered CSS wins over every layer. For `!important`, that order is reversed.",
        "`:where()` always contributes zero specificity. `:is()` and `:not()` take the specificity of their most specific argument.",
        "A rule that lost is struck through in DevTools. A rule that never matched is simply not in the panel at all. Those are different bugs with different fixes."
      ]
    },
    {
      "t": "h2",
      "x": "First check that the rule matches anything"
    },
    {
      "t": "p",
      "x": "A selector that never matches looks, from a distance, exactly like a selector that lost. Open the styles pane in Chrome or Firefox DevTools with the element selected. A losing declaration appears with a line through it, and you can read the rule above it that won. A non-matching rule is absent. So the first question is never how to raise specificity, it is whether your selector shows up in that list."
    },
    {
      "t": "p",
      "x": "The usual culprits are dull. A typo in the class name. `.parent.child` written where `.parent .child` was meant, which asks for one element carrying both classes rather than a descendant. A class that JavaScript adds later, under a name the stylesheet does not use. A hashed or scoped class name from a build tool, hand-written in its unhashed form. A stylesheet whose `<link>` is returning 404. Content inside a shadow root, which page-level CSS cannot reach without custom properties or `::part()`. None of these are cascade problems, and no amount of `!important` fixes any of them."
    },
    {
      "t": "code",
      "lang": "js",
      "x": "// Select the element in DevTools first, then in the console:\n$0.matches('#sidebar .btn');        // false means the rule never applied\n$0.className;                       // what classes does it really have?\ngetComputedStyle($0).backgroundColor; // what value actually resolved?\n\n// Or without DevTools:\ndocument.querySelectorAll('.card__title').length; // 0 means no matches"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "Invalid values are dropped, not corrected",
      "x": "`width: 100` without a unit, `color: #gggggg`, or a property your target browser does not implement are discarded while parsing. The declaration will not be struck through, because it was never a candidate. If a line is missing rather than crossed out, suspect the value, not the selector."
    },
    {
      "t": "h2",
      "x": "The cascade, in the order it actually runs"
    },
    {
      "t": "p",
      "x": "When two declarations set the same property on the same element, the browser works down this list and stops as soon as one step produces a winner."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Author `!important` beats author normal. But user `!important` and user-agent `!important` beat author `!important`, which is how a user stylesheet or forced-colors mode gets the last word.",
        "**Element-attached styles.** A `style` attribute beats any selector from a stylesheet of the same origin and importance, no matter how specific that selector is.",
        "**Cascade layers**, compared in declaration order. Unlayered styles behave as an implicit final layer, so for normal declarations they are the strongest.",
        "**Specificity**, compared as three separate numbers.",
        "**Order of appearance.** The last matching declaration in document order wins. This is the tiebreaker people rely on without realising it."
      ]
    },
    {
      "t": "p",
      "x": "That ordering explains the single most confusing failure mode in modern CSS. If a utility class lives in a layer declared after your component layer, specificity is never consulted. You can add classes to your component selector all afternoon. The layer decided it already."
    },
    {
      "t": "h2",
      "x": "How specificity is counted"
    },
    {
      "t": "p",
      "x": "Specificity is three counters, conventionally written `(A,B,C)`:"
    },
    {
      "t": "ul",
      "items": [
        "**A** counts ID selectors: `#main`.",
        "**B** counts classes, attribute selectors and pseudo-classes: `.btn`, `[data-open]`, `:hover`, `:nth-child(2)`.",
        "**C** counts type selectors and pseudo-elements: `div`, `::before`."
      ]
    },
    {
      "t": "p",
      "x": "The universal selector `*` adds nothing, and neither do combinators (`>`, `+`, `~`, or a space). Crucially the counters do not carry. A is compared first, and only if A is equal does B matter. There is no number of classes that adds up to an ID."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0,0,1 */  p            { color: #333; }\n/* 0,1,1 */  p.note       { color: #06c; }\n/* 0,2,0 */  .note:hover  { color: #c00; }   /* :hover counts in column B */\n/* 0,1,1 */  .note::after { color: #c00; }   /* ::after counts in column C */\n/* 1,0,0 */  #intro       { color: #000; }\n\n/* 0,13,0 and still loses to #intro above */\n.a.b.c.d.e.f.g.h.i.j.k.l.m { color: red; }\n\n/* Equal specificity: the later rule wins, so this is blue */\n.note { color: red; }\n.note { color: blue; }"
    },
    {
      "t": "h3",
      "x": "The functional pseudo-classes change the arithmetic"
    },
    {
      "t": "p",
      "x": "`:is()`, `:where()`, `:not()` and `:has()` each handle their arguments differently, and this is where hand-counting usually goes wrong."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "Specificity",
        "What it means in practice"
      ],
      "rows": [
        [
          "`:where(.card, #hero) a`",
          "0,0,1",
          "Only the `a` counts. Everything inside `:where()` is free."
        ],
        [
          "`:is(.card, #hero) a`",
          "1,0,1",
          "Takes the most specific argument, so one stray ID in the list inflates every branch."
        ],
        [
          "`div:not(#main)`",
          "1,0,1",
          "Same rule as `:is()`. The negation itself is free, its argument is not."
        ],
        [
          "`.card:has(> img)`",
          "0,1,1",
          "`:has()` adds nothing itself; the `img` inside counts."
        ],
        [
          "`a:nth-child(2)`",
          "0,1,1",
          "A pseudo-class with a numeric argument still costs one class."
        ]
      ],
      "caption": "Specificity of the functional pseudo-classes. Column order is (IDs, classes, types)."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Zero-specificity defaults: a single class can override these */\n:where(.prose) a      { color: var(--link); text-decoration: underline; }\n:where(button, .btn)  { font: inherit; }\n\n/* One class is enough to win, because the default cost nothing */\n.prose a.plain { color: inherit; text-decoration: none; }"
    },
    {
      "t": "p",
      "x": "Shipping defaults inside `:where()` is the cheapest anti-frustration measure available to anyone writing a shared component library. The default applies, and the consumer overrides it with one ordinary class instead of escalating."
    },
    {
      "t": "h2",
      "x": "Cascade layers reorder everything above specificity"
    },
    {
      "t": "p",
      "x": "Layers let you state precedence explicitly rather than encoding it in selector weight. Declare the order once near the top of your CSS. The position of that `@layer` statement is what counts, not where the blocks appear afterwards, so a component defined last still sits wherever its layer sits."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order once. This line decides everything below. */\n@layer reset, vendor, base, components, utilities;\n\n@layer components {\n  #sidebar .btn { background: steelblue; }   /* 1,1,0 */\n}\n\n@layer utilities {\n  .bg-crimson { background: crimson; }       /* 0,1,0 and it wins */\n}\n\n/* Unlayered. Beats both of the above for normal declarations. */\n.debug { background: magenta; }"
    },
    {
      "t": "p",
      "x": "The utility wins with a single class against an ID, because `utilities` was declared after `components` and the layer comparison happens before specificity. Inside a single layer, the normal rules resume as usual."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Layer order flips for !important",
      "x": "Among important declarations, the order of layers is reversed: the layer you declared first becomes the strongest, and unlayered `!important` becomes the weakest of all author important styles. Teams migrating legacy CSS hit this hard. Wrap a vendor reset in an early layer and anything it marked important suddenly outranks your own important overrides."
    },
    {
      "t": "p",
      "x": "Layers shipped in Chromium 99, Firefox 97 and Safari 15.4, all released in early 2022. Check current support against your own baseline before relying on them, because the failure mode is not graceful: a browser that does not understand `@layer` treats the whole at-rule as invalid and drops every rule inside it."
    },
    {
      "t": "h2",
      "x": "What !important really does"
    },
    {
      "t": "p",
      "x": "`!important` is not a specificity bonus. It moves the declaration into a separate, higher bucket, and within that bucket the whole comparison starts again from the top: layers in reverse order, then specificity, then source order. Two important declarations still compete, and the more specific one still wins. This is why adding `!important` to both sides of an argument settles nothing."
    },
    {
      "t": "p",
      "x": "The real cost is structural. Once a declaration is important, the only way to beat it from author CSS is another important declaration, so the next person inherits your problem with less room to manoeuvre. There are legitimate uses: a utility class whose entire purpose is to override, a print stylesheet, a patch over third-party CSS you cannot edit. Inside your own components it is usually a sign the layering is wrong."
    },
    {
      "t": "p",
      "x": "One author-level thing still beats author `!important`. A declaration applied by an in-flight CSS transition sits above everything else in the cascade, so a value can read as correct in DevTools and still paint differently for the duration of the transition. User and user-agent important declarations outrank author important too. Forced-colors mode will repaint your carefully protected button, and that is the point of it."
    },
    {
      "t": "h2",
      "x": "Two overrides that are not about the cascade at all"
    },
    {
      "t": "p",
      "x": "Shorthands expand to every longhand they own, including the ones you did not write. `background: red` sets `background-image` to `none`. If your gradient vanishes when someone adds a flat colour further down the file, that is the mechanism, and no specificity change will save you. The same trap exists in `font`, `border`, `inset`, `grid-area`, `transition` and `animation`. Order the shorthand first, then the longhand overrides after it."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* The gradient is gone: the shorthand reset background-image */\n.hero { background-image: linear-gradient(#000, #333); }\n.hero { background: #222; }\n\n/* Works: longhand after shorthand */\n.hero { background: #222; }\n.hero { background-image: linear-gradient(#000, #333); }"
    },
    {
      "t": "p",
      "x": "Inheritance is the other one. An inherited value is weaker than any declaration that matches the element directly, including a user-agent default. Set `color` on `body` and a `<button>` keeps its UA colour, because the UA stylesheet matches the button and inheritance does not compete. Comparing `getComputedStyle` on the child and the parent separates an inheritance problem from a cascade problem in about ten seconds."
    },
    {
      "t": "h2",
      "x": "A diagnostic order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the element matches",
          "x": "Select the element, then test the selector in the console. If it returns false, stop looking at the cascade and go fix the selector or the markup.",
          "code": "$0.matches('#sidebar .btn');"
        },
        {
          "title": "Look for the strikethrough",
          "x": "A crossed-out declaration lost a comparison. A missing declaration either never matched or had an invalid value. These point at different fixes, so note which one you are seeing before doing anything else."
        },
        {
          "title": "Read the winner, not the loser",
          "x": "The Computed tab lists the rule that actually supplied each value, with a link to its source line. That tells you what you are really fighting, which is often a file nobody remembered was loaded."
        },
        {
          "title": "Count specificity on both rules",
          "x": "Write out both as (A,B,C). If the winner has a higher A, adding classes is pointless. If the two are equal, you have a source-order problem and the answer is usually to move a file in the build, not to edit a selector."
        },
        {
          "title": "Check layer membership",
          "x": "Chrome's styles pane shows the layer each rule belongs to. If the winner is in a later layer, specificity was never consulted and the fix belongs in your `@layer` declaration.",
          "code": "/* Hover a rule's header in DevTools to see its @layer */"
        },
        {
          "title": "Only then consider revert-layer",
          "x": "When a component needs to drop back to whatever the layer beneath it said, `revert-layer` expresses that directly and leaves the rest of the cascade intact.",
          "code": ".btn.unstyled { all: revert-layer; }"
        }
      ]
    },
    {
      "t": "h2",
      "x": "Keeping it from happening again"
    },
    {
      "t": "ul",
      "items": [
        "Keep IDs out of stylesheets. Use them for fragment links and JavaScript hooks. A single `#id` in a selector outweighs every class you will ever add to compete with it.",
        "Put third-party CSS and resets in an early layer. Then plain class selectors override them, and you never reach for `!important` to beat a vendor bundle.",
        "Wrap library defaults in `:where()` so consumers override them with one class.",
        "Prefer one class per concern to long descendant chains. `.card__title` is far easier to override later than `.page .content .card h2`.",
        "Reach for `revert-layer` or `revert` before `!important` when you want to undo rather than outrank.",
        "Lint for `!important` and track the count instead of banning it. A number that trends upward tells you something; a rule everyone disables inline does not."
      ]
    },
    {
      "t": "p",
      "x": "The cascade is fully deterministic and DevTools shows you the entire chain. That is worth remembering when a layout fights back at the end of a long day. Usually the answer is in the first panel you open, and usually the fix is deleting a selector rather than adding one."
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and how they behave when you nest them.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA thresholds.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The other bug that looks like the framework ignoring you, and does not.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Check in this order. Does the selector match the element at all (`$0.matches(...)` in the console)? Is the value valid, or was it dropped at parse time? Is something else also important and more specific, since important declarations still compete with each other? Is the winning rule in an earlier cascade layer, which outranks yours among important declarations? Is an inline `style` attribute carrying its own `!important`? If all of those check out, you may be watching a CSS transition, which outranks author important while it runs."
        },
        {
          "q": "Do 10 classes beat an ID in CSS?",
          "a": "No. Specificity has three independent columns and they do not carry into one another. One ID is (1,0,0) and ten classes are (0,10,0); the ID column is compared first and decides it. Ten thousand classes would also lose. If you are counting classes to beat an ID, remove the ID from the stylesheet instead, or move your rule into a later cascade layer."
        },
        {
          "q": "What is the difference between :is() and :where()?",
          "a": "They match identically and differ only in specificity. `:is()` takes the specificity of its most specific argument, so `:is(.card, #hero)` costs a full ID for every branch. `:where()` always contributes zero, and only the selectors outside it count. Use `:where()` for defaults you want people to override easily, and `:is()` when you want the grouping to keep its normal weight."
        },
        {
          "q": "Does @layer order override specificity?",
          "a": "Yes, for declarations in different layers. The browser compares layers before it compares specificity, so a single class in a later layer beats an ID selector in an earlier one. Within one layer, specificity works as normal. For `!important` declarations the layer order is reversed, and unlayered important styles become the weakest rather than the strongest."
        },
        {
          "q": "How do I see which CSS rule is winning?",
          "a": "Select the element in DevTools and read the Styles pane from the top: rules are listed strongest first, with losing declarations struck through. The Computed tab is better when you only care about one property, since it links each resolved value to the rule and source line that produced it. From the console, `getComputedStyle($0).propertyName` gives you the final value without any of the chain."
        },
        {
          "q": "Is an inline style the strongest thing in CSS?",
          "a": "Not quite. Importance is compared before element-attached styles, so an author stylesheet rule with `!important` beats a normal inline style. An inline `!important` beats author stylesheets, but still loses to user and user-agent important declarations, and to an in-flight transition. Inline styles are strong enough to be a genuine nuisance when a framework writes them, which is the practical reason to care."
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-21",
  "updated": "2026-12-21",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
