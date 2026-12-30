module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying: specificity, layers and !important",
  "eyebrow": "Guides",
  "description": "Read specificity correctly, understand where cascade layers sit in the cascade, and recognise the failures that look like specificity but are not.",
  "standfirst": "A rule that loses is not always a rule that lost on specificity. Here is how the browser actually picks a winner, and how to tell which step rejected yours.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "important css",
    "specificity calculator"
  ],
  "cardDesc": "How the cascade really picks a winner, and the five failures that only look like specificity.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open DevTools first. A declaration with a line through it lost the cascade. A declaration that is missing entirely was never parsed, which is a different bug.",
        "Specificity is three numbers compared left to right: IDs, then classes and attributes and pseudo-classes, then elements and pseudo-elements. Eleven classes still lose to one ID.",
        "Cascade layers are resolved *before* specificity, so a `0-0-1` rule in a later layer beats a `1-0-1` rule in an earlier one.",
        "`:where()` always contributes zero. `:is()` and `:not()` take the specificity of their most specific argument, which surprises people.",
        "Shorthands resetting longhands, invalid values dropped at parse time, and inheritance losing to any directly matching rule all masquerade as specificity problems."
      ]
    },
    {
      "t": "h2",
      "x": "Confirm the rule is even in the fight"
    },
    {
      "t": "p",
      "x": "Before reasoning about selectors, look at what the browser did with your declaration. Select the element, open the Styles pane, and find your rule. There are three possibilities and they point at three different causes. The declaration is struck through, meaning it parsed fine and lost to another declaration. The declaration is struck through with a warning icon, meaning the property or value was not understood. Or the rule is not listed at all, meaning the selector never matched this element."
    },
    {
      "t": "p",
      "x": "That last case is the one people waste the most time on. A selector that does not match is invisible in the Styles pane, so it reads as absence rather than failure, and absence feels like a cascade problem. Check the element's actual class list in the Elements panel rather than the class you believe your template emitted. Then use the Computed pane: it shows the winning value for every property, and expanding a property lists the declarations that tried, in order, with a link to each source. If your file does not appear in that list, specificity is not your problem."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Check it matches at all",
      "x": "Run `document.querySelectorAll('.your .selector').length` in the console. Zero means the selector is wrong or the markup is not what you think. One or more means the selector is fine and you have a genuine cascade question. This takes five seconds and resolves the ambiguity above completely."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a tuple of three counts, usually written `1-2-0`. The first number counts ID selectors. The second counts classes, attribute selectors and pseudo-classes. The third counts type selectors and pseudo-elements. Browsers compare the numbers from left to right and stop at the first difference, so the columns never carry into each other. The old teaching trick of scoring 100, 10 and 1 and adding them up gives the right answer most of the time and the wrong answer exactly when it matters."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1 */\nbutton { background: grey; }\n\n/* 0-1-0 beats the element selector */\n.btn { background: blue; }\n\n/* 0-11-0 : eleven classes */\n.a.b.c.d.e.f.g.h.i.j.k { background: red; }\n\n/* 1-0-0 : still wins, because the ID column is compared first */\n#checkout { background: green; }"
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
          "`#nav`",
          "1-0-0",
          "One ID. Nothing in the lower columns can reach it."
        ],
        [
          "`.card.is-active`",
          "0-2-0",
          "Two classes in a single compound selector."
        ],
        [
          "`[data-state='open']`",
          "0-1-0",
          "Attribute selectors score in the class column."
        ],
        [
          "`a:hover`",
          "0-1-1",
          "Pseudo-classes are class-level, the element is type-level."
        ],
        [
          "`ul li::marker`",
          "0-0-3",
          "Pseudo-elements score as elements, not as classes."
        ],
        [
          "`:where(#app) .title`",
          "0-1-0",
          "`:where()` contributes zero no matter what is inside it."
        ],
        [
          "`:is(#app, .page) .title`",
          "1-1-0",
          "`:is()` takes the specificity of its most specific argument."
        ],
        [
          "`* > p + p`",
          "0-0-1",
          "The universal selector and all combinators are free."
        ],
        [
          "`style=\"color:red\"`",
          "Outside the tuple",
          "Element-attached styles are a separate cascade step above every selector."
        ]
      ],
      "caption": "Specificity of common selector shapes. Compare left to right, never by sum."
    },
    {
      "t": "p",
      "x": "The functional pseudo-classes deserve their own look, because they are where modern CSS quietly breaks old intuitions. `:where()` is specificity zero, which is what makes it the right tool for defaults a consumer should be able to override with a single class. `:is()` and `:not()` instead adopt the highest specificity in their argument list, so putting one ID in an `:is()` list raises the whole selector into the ID column. Native nesting works the same way: the `&` reference behaves like `:is()` of the parent selector list, so a nested rule under `.card, span` is `0-1-1` rather than `0-0-1`."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1 : the ID and the class are both discounted */\n:where(#app .sidebar) a { color: teal; }\n\n/* 1-0-1 : the ID inside :is() counts in full */\n:is(#app, .sidebar) a { color: hotpink; }\n\n/* 1-0-1 : :not() behaves the same way, which trips people up */\na:not(#app) { color: rebeccapurple; }\n\n/* 0-1-1 : & is :is(.card, span), so the class column is not zero */\n.card, span {\n  & a { text-decoration: none; }\n}"
    },
    {
      "t": "h2",
      "x": "The order the browser resolves things"
    },
    {
      "t": "p",
      "x": "Specificity is one step in a longer sort, and it is not the first. The browser works through the steps below in order and stops as soon as one of them separates two declarations. Most confusing cascade behaviour comes from an earlier step having already decided the question before specificity was consulted."
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Normal author styles lose to `!important` author styles, which lose to `!important` user styles, which lose to `!important` user-agent styles. Note the inversion: importance flips the usual origin order rather than just adding weight.",
        "**Element-attached styles.** A normal declaration in a `style` attribute beats any normal declaration from a stylesheet, whatever its selector.",
        "**Cascade layers.** Within one origin and importance level, layer order decides. Specificity never gets asked.",
        "**Specificity.** Only now do the three numbers matter.",
        "**Order of appearance.** Identical specificity means the last one in source order wins, which is why plain utility classes depend on stylesheet order."
      ]
    },
    {
      "t": "p",
      "x": "CSS transitions and animations sit outside this sort in their own band. An animation that targets `background-color` overrides normal author declarations for that property while it runs, and a running transition outranks almost everything. If a value is correct until some state change and then snaps back, look at keyframes and transitions before you touch a selector. The same goes for JavaScript writing to `element.style`, which lands in the element-attached step and therefore beats your stylesheet by construction."
    },
    {
      "t": "h2",
      "x": "Cascade layers move the goalposts"
    },
    {
      "t": "p",
      "x": "Layers exist to give you control over precedence without an arms race in selectors. You declare the order once, and from then on a rule's layer matters more than how it was written. Browser support landed across Chrome, Edge, Firefox and Safari during 2022, so layers are broadly usable in late 2026, but check caniuse.com against your own support floor before relying on them."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declare the order up front. Later layers win for normal declarations. */\n@layer reset, vendor, base, theme;\n\n@layer base {\n  #main a { color: grey; }   /* 1-0-1 */\n}\n\n@layer theme {\n  a { color: rebeccapurple; } /* 0-0-1, and it beats the rule above */\n}\n\n/* Unlayered normal declarations outrank every layer. */\na { color: black; }           /* the actual winner */"
    },
    {
      "t": "p",
      "x": "Two consequences catch people out. First, unlayered styles are not an implicit first layer; for normal declarations they sit above all layers, which means wrapping a third-party stylesheet in `@layer vendor` is enough to make your own unlayered CSS win without a single extra class. Second, layer order inverts for `!important`, exactly as origin order does. An `!important` declaration in an early layer beats an `!important` declaration in a late one, and layered `!important` beats unlayered `!important`. If you have reached for `!important` inside a layered design system and the result is backwards from what you expected, that inversion is why."
    },
    {
      "t": "p",
      "x": "`revert-layer` is the companion worth knowing. It rolls a property back to whatever the previous layer computed, rather than to the initial value, which makes it a precise way to opt an element out of one layer's opinion without guessing at the value underneath. `@scope` offers a different lever, adding proximity as a tiebreak within a subtree, but support arrived later in some engines than others. Verify it before shipping."
    },
    {
      "t": "h2",
      "x": "Where !important is the right answer"
    },
    {
      "t": "p",
      "x": "`!important` is not forbidden, it is just usually a symptom. It wins by changing the origin comparison, which means nothing in your own normal stylesheet can ever override it, including the fix you write next month. The honest uses are narrow: a utility whose entire contract is to win, such as a `.hidden` class; a patch against third-party CSS you cannot edit and cannot wrap in a layer; and user stylesheets or accessibility overrides, which is the case the mechanism was designed for in the first place."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "An !important war has no winner",
      "x": "Once two `!important` declarations collide, the cascade falls through to specificity and source order among them, so the next person adds a selector or a second ID and the ratchet turns again. Each turn is cheap and the cumulative result is a stylesheet nobody can reason about. If you are adding the second `!important` to the same property, stop and fix the layering instead."
    },
    {
      "t": "p",
      "x": "One corner is genuinely easy to get wrong from memory: an `!important` declaration in a stylesheet versus an `!important` declaration in a `style` attribute. The spec resolves this by inverting the element-attached step for important declarations, the same way it inverts origins and layers, but this is worth confirming in the browser you ship to rather than reasoning about in the abstract. A normal inline style losing to a stylesheet's `!important` is not in doubt."
    },
    {
      "t": "h2",
      "x": "Five failures that only look like specificity"
    },
    {
      "t": "p",
      "x": "If DevTools shows your declaration winning, or shows it with a warning, or does not show it at all, the cascade has already been settled and something else is wrong."
    },
    {
      "t": "ul",
      "items": [
        "**A later shorthand reset your longhand.** `background: #fff` sets `background-image` back to `none`, and `font` resets `line-height`. The shorthand need not be more specific, only later or stronger on some other axis. This is the single most common false specificity bug.",
        "**The value was invalid and got dropped.** An unparseable declaration never enters the cascade. `width: 100` without a unit, a malformed hex colour, or a property your target browser does not implement all vanish silently, so nothing is overriding anything.",
        "**Inheritance is not a rule.** An inherited value loses to *any* declaration that matches the element directly, regardless of specificity. `body { color: #333 }` is overridden by a `0-0-1` rule on `p`, because the `p` rule actually targets the element and inheritance only supplies a fallback.",
        "**The property does not apply to that element.** `width` and vertical margins do nothing on a non-replaced inline element. `gap` does nothing outside flex, grid or multi-column. `z-index` does nothing on a statically positioned box. The declaration wins the cascade and then has no effect.",
        "**Something is writing the value at runtime.** A transition mid-flight, a running animation, or a component library setting `element.style` all outrank normal stylesheet declarations. Check the Animations panel and the element's inline style before rewriting selectors."
      ]
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* The shorthand trap: this wipes the image, same specificity, just later */\n.hero { background-image: url(hero.jpg); }\n.hero { background: #fff; }\n\n/* Dropped at parse time. Never in the cascade at all. */\n.card {\n  width: 100;        /* no unit */\n  color: #ff;        /* not a valid hex */\n  transform: 10px;   /* not a transform function */\n}\n\n/* Custom property set to a value the property cannot use.\n   This is invalid at computed-value time, so color falls back to the\n   inherited value, not to anything you declared earlier in this rule. */\n:root { --brand: 16px; }\n.title {\n  color: red;\n  color: var(--brand, blue);  /* the fallback does NOT rescue this */\n}"
    },
    {
      "t": "p",
      "x": "That last block is worth sitting with. A `var()` fallback only applies when the custom property has no value, not when its value is the wrong type for the property. The substitution happens first and validity is checked afterwards, by which point the earlier `color: red` in the same rule has already been discarded. Inherited properties then fall back to the inherited value and non-inherited ones to their initial value, which is why a single typo in a design token can turn text black in a way no selector change will fix."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Does the selector match?",
          "x": "One console call settles it. Zero matches means the problem is in your markup or your selector text, not in the cascade.",
          "code": "document.querySelectorAll('.card .title').length"
        },
        {
          "title": "Read the Computed pane, not the Styles pane",
          "x": "Expand the property in question. It lists every declaration that competed and which one won, with a source link for each. This tells you what you are actually fighting, which is often not the rule you assumed."
        },
        {
          "title": "Identify which cascade step decided it",
          "x": "Different origin or importance? Inline style? Different layer? Only once those are ruled out are you looking at a specificity tie or a source-order tie. Compute the tuple for both selectors and compare left to right."
        },
        {
          "title": "Fix at the lowest step you can",
          "x": "Prefer moving the rule into the right layer, or lowering the opponent's specificity with `:where()`, over raising your own. Adding an ID or an `!important` solves today's conflict by guaranteeing a worse one later."
        }
      ]
    },
    {
      "t": "p",
      "x": "For a codebase, the structural fix is to keep the specificity range narrow and let order do the work. Utilities at one class each, components at one class each, and layers to declare which band wins, is a system you can hold in your head. Frameworks built on single-class utilities depend on precisely this, which is also why overriding one with a selector of equal specificity comes down to which stylesheet the bundler emitted last. If your [layout rules](/guides/css-grid-vs-flexbox/) and your theme rules keep fighting, the disagreement is usually about layer boundaries rather than about selectors."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Most often because the declaration is not actually competing. Check DevTools: if the rule is absent from the Styles pane the selector never matched, and if it has a warning icon the value was invalid and got dropped before the cascade ran. If it is present and struck through, you are losing to another important declaration, to an inline style, to an earlier cascade layer (layer order inverts for important declarations), or to a running animation or transition. A property that simply does not apply to that element, like width on an inline element, will also win the cascade and do nothing."
        },
        {
          "q": "Does !important override inline styles?",
          "a": "An important declaration in a stylesheet does override a normal inline style, which is the usual case. Important versus important across a stylesheet and a style attribute is the corner case: the spec inverts the element-attached step for important declarations, the same way it inverts origin and layer order, so the stylesheet rule is meant to win. Test it in your target browser rather than trusting a mental model, because this specific pairing is easy to misremember."
        },
        {
          "q": "How many classes does it take to beat an ID?",
          "a": "No number of classes beats an ID. Specificity is three separate counts compared left to right, so the browser looks at the ID column first and stops as soon as it finds a difference. A selector with eleven classes is 0-11-0 and still loses to a single 1-0-0 ID selector. The familiar 100/10/1 scoring is a simplification that produces the wrong answer in exactly this situation."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes, for normal declarations. Layer order is resolved before specificity, so a one-element selector in a later layer beats an ID selector in an earlier one. Unlayered normal styles sit above every layer, which is why wrapping third-party CSS in a layer is often enough to let your own unlayered rules win. For important declarations the order inverts: earlier layers win, and layered important beats unlayered important."
        },
        {
          "q": "How do I override a third-party stylesheet without !important?",
          "a": "Import it into a layer you declare first, for example @layer vendor, and leave your own styles unlayered or in a later layer. That beats everything normal inside it regardless of how specific its selectors are. If you cannot control the import, the next-best options are to match its specificity and load after it, or to raise yours minimally, for instance by repeating a class as .btn.btn rather than introducing an ID."
        },
        {
          "q": "Why does my style show in the stylesheet but not in DevTools?",
          "a": "Either the selector does not match the element you inspected, or the rule never reached the browser. Check the compiled output rather than the source file, since a build step may have scoped, hashed or purged the class. Verify the stylesheet loaded at all in the Network panel, confirm the element's real class list in the Elements panel, and check whether the rule sits inside a media query or @supports block whose condition is false. None of those are specificity problems, and no amount of selector rewriting fixes them."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Pick the right layout model before you start fighting the cascade over layout properties.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guides"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Once the right colour rule wins, confirm the pairing clears WCAG AA or AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "The same debugging shape in another layer: the value you wrote is there, something else decided what rendered.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-30",
  "updated": "2026-12-30",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
