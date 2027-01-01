module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Work out why a CSS declaration loses: selector matching, cascade origin, layers, specificity counting, inheritance, and when !important is the only lever.",
  "standfirst": "The cascade resolves conflicts in a fixed order, and specificity is only the fourth tiebreaker. Here is how to find which step is beating your rule.",
  "keywords": [
    "css specificity",
    "cascade layers",
    "css important",
    "css rule not applying",
    "specificity calculator"
  ],
  "cardDesc": "Find out which step of the cascade is overriding your declaration, then fix it without reaching for !important.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Confirm the rule matches the element at all. If DevTools does not list it under Styles for that node, specificity is not your problem.",
        "Specificity is three numbers compared left to right: IDs, then classes/attributes/pseudo-classes, then elements/pseudo-elements. `0,1,0` beats `0,0,11`, and there is no carrying between columns.",
        "For normal declarations, unlayered styles beat anything inside an `@layer`. For `!important` declarations, layer order reverses and the first layer declared wins.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument.",
        "An inherited value loses to any rule that matches the element directly, no matter how weak that rule is.",
        "`!important` is a reasonable answer to someone else's `!important`, and a poor answer to your own selector problem."
      ]
    },
    {
      "t": "p",
      "x": "Open DevTools, select the element, and look at the Styles panel before theorizing. Three outcomes, three different bugs. If your selector is not in the list at all, it never matched. If it is listed with the declaration struck through and a warning triangle beside it, the value is invalid and the browser dropped it. If it is struck through with no warning, something else won the cascade, and only then does the rest of this article apply."
    },
    {
      "t": "h2",
      "x": "Rule out the boring causes first"
    },
    {
      "t": "p",
      "x": "Most reports of broken specificity are not about specificity. The usual suspects:"
    },
    {
      "t": "ul",
      "items": [
        "**The selector does not match.** A descendant combinator where you needed a child, a class name that differs by one character, or a framework that renamed `.title` to `.title_a8f3b` at build time.",
        "**The property or value is invalid.** `font-size: 16` with no unit, `colour`, a CSS variable that resolved to nothing. Invalid declarations are discarded at parse time and never enter the cascade.",
        "**A shorthand later in the file reset it.** `background: red` wipes `background-image`. `font: 1rem/1.4 sans-serif` resets `font-weight` to `normal`. The shorthand does not need to beat your longhand on specificity if it simply comes after it with equal weight.",
        "**You are styling the wrong node.** Padding on a wrapper when the visual box is the child, or a `::before` that sits under an opaque background.",
        "**The stylesheet is not the one being served.** A stale build, a different bundle for that route, or a service worker handing back last week's CSS.",
        "**The element is not in the light DOM.** Web components and some embedded widgets are styled through a shadow boundary that your selectors cannot cross."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Two quick console checks",
      "x": "With the element selected in the Elements panel, `$0` refers to it. `$0.matches('#card .title')` tells you whether your selector really matches this node, and `document.querySelectorAll('#card .title').length` tells you whether it matches anything at all."
    },
    {
      "t": "h2",
      "x": "How the cascade decides, in order"
    },
    {
      "t": "p",
      "x": "When two declarations set the same property on the same element, the browser walks a fixed list of tiebreakers and stops at the first one that separates them. Specificity is step five. People reach for it first because it is the step they were taught, which is why a stubborn override so often resists being made more specific."
    },
    {
      "t": "table",
      "head": [
        "Step",
        "What is compared",
        "Notes"
      ],
      "rows": [
        [
          "1. Origin and importance",
          "User agent, user and author styles, with `!important` inverting their order",
          "An `!important` in a user stylesheet beats anything an author can write"
        ],
        [
          "2. Context",
          "Outer document versus a shadow tree",
          "For normal declarations the outer context wins; for `!important` the inner one does"
        ],
        [
          "3. Element-attached styles",
          "A `style` attribute against declarations in stylesheets",
          "Inline wins at this step, before layers or specificity are ever looked at"
        ],
        [
          "4. Cascade layers",
          "The order the layers were declared, with unlayered styles last",
          "Reversed for `!important` declarations"
        ],
        [
          "5. Specificity",
          "IDs, then classes and attributes, then element names",
          "Compared column by column, left to right"
        ],
        [
          "6. Order of appearance",
          "The last matching declaration in source order",
          "Reached only when every step above ties"
        ]
      ],
      "caption": "Cascade sorting order, strongest consideration first."
    },
    {
      "t": "p",
      "x": "Two things sit outside that list. A running CSS transition overrides every other declaration, including `!important`, for as long as it runs. An animation's declarations override normal rules but lose to `!important`. If a value flickers into place and then reverts, look for a transition or a keyframe animation before auditing selectors."
    },
    {
      "t": "h2",
      "x": "Counting specificity correctly"
    },
    {
      "t": "p",
      "x": "Write it as three numbers. The first counts ID selectors. The second counts class selectors, attribute selectors and pseudo-classes. The third counts type selectors and pseudo-elements. Universal selectors and combinators count for nothing."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0,0,1 */\np { color: black; }\n\n/* 0,0,2  two type selectors, the combinator is free */\nul > li { color: black; }\n\n/* 0,1,0 */\n.intro { color: teal; }\n\n/* 0,1,1 */\np.intro { color: navy; }\n\n/* 0,2,0  an attribute selector counts the same as a class */\n.intro[data-variant=\"lead\"] { color: purple; }\n\n/* 0,2,1  :hover is a pseudo-class, ::before is a pseudo-element */\na.btn:hover::before { color: purple; }\n\n/* 1,0,0 */\n#main { color: red; }\n\n/* 0,0,1  :where() always contributes zero, whatever is inside it */\n:where(#main, .intro) p { color: green; }\n\n/* 1,0,1  :is() takes its most specific argument, so #main counts */\n:is(#main, .intro) p { color: orange; }"
    },
    {
      "t": "p",
      "x": "Comparison runs left to right and stops at the first difference. A single ID outranks any number of classes, because the second column is never consulted once the first column differs. Older tutorials describe specificity as a base-10 number like 100, 10 and 1, which produces the right answer often enough to be believed and then fails the moment you stack eleven classes against one ID."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Specificity is computed from the selector, not from the match",
      "x": "`:is(#main, .intro) p` scores `1,0,1` even when it matched through `.intro` and no ID was involved. This is a common surprise in code that uses `:is()` to shorten long selector lists. Use `:where()` when you want grouping without the weight, which is why reset and normalize stylesheets now lean on it."
    },
    {
      "t": "p",
      "x": "The `style` attribute is not part of this arithmetic. It is resolved at step three, above every selector, which is why component libraries that merge an inline `style` prop can quietly defeat a stylesheet rule carrying three IDs."
    },
    {
      "t": "h2",
      "x": "Cascade layers change the answer"
    },
    {
      "t": "p",
      "x": "Layers let you order whole blocks of CSS independently of how specific their selectors are. A rule in a later layer beats a rule in an earlier layer even if the earlier one has twenty IDs. Layer order is fixed by the first `@layer` statement that names them, so declaring the order up front in one line is the habit worth having."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, vendor, components, utilities;\n\n@layer components {\n  /* 1,1,0, but in an earlier layer */\n  #card .title { font-size: 1.5rem; }\n}\n\n@layer utilities {\n  /* 0,1,0 and it wins: later layer */\n  .text-sm { font-size: 0.875rem; }\n}\n\n/* Unlayered. Beats every normal declaration above, at any specificity. */\n.title { font-size: 1.25rem; }"
    },
    {
      "t": "p",
      "x": "The last rule is the part that catches people. Unlayered normal declarations are treated as a final, highest layer, so once a codebase adopts layers, every stray unlayered file becomes an override of everything. That is occasionally what you want for a page-level patch and usually not what you want from a file someone imported without noticing."
    },
    {
      "t": "p",
      "x": "`@import url(\"vendor.css\") layer(vendor);` pulls third-party CSS into a layer you control, which is the cleanest way to demote a stylesheet whose selectors you cannot edit. Layers shipped in Chrome, Edge, Firefox and Safari during the first half of 2022; confirm current support against caniuse before relying on them in a product that still supports older browser versions."
    },
    {
      "t": "h2",
      "x": "!important, and when it is the right call"
    },
    {
      "t": "p",
      "x": "`!important` moves a declaration into a separate, higher bucket at step one and inverts the ordering of origins, contexts and layers. Among author `!important` declarations, the normal rules resume: inline wins first, then earlier layers, then specificity, then source order. Two important declarations of equal weight are still decided by which comes last."
    },
    {
      "t": "p",
      "x": "The inversion produces results that look backwards until you know the rule. Within the author origin, an `!important` in your first declared layer beats an `!important` in your last, and an `!important` in any layer beats an unlayered one. So the strongest place to put an emergency override under a layered architecture is the earliest layer, not the latest."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "An !important you do not control cannot be out-specified",
      "x": "If a vendor stylesheet ships `.widget { display: none !important }`, no selector you write will beat it with a normal declaration. Your options are to import that stylesheet into a late layer and use `!important` in an earlier one, to match with your own `!important` placed later in source order at equal or higher specificity, or to set the value inline with `!important`. Adding IDs is wasted effort."
    },
    {
      "t": "p",
      "x": "The honest trade-off: `!important` works, and it removes the property from the cascade for everyone downstream, including the next person debugging a theme override. Used to neutralize someone else's `!important`, it is proportionate. Used to win against your own stylesheet, it is a note to your future self saying the architecture lost."
    },
    {
      "t": "h2",
      "x": "Inheritance is not the cascade"
    },
    {
      "t": "p",
      "x": "Inherited values only apply when no declaration targets the element directly. A rule of specificity `0,0,1` on `a` beats an inherited `color` from `body` carrying an ID, because inheritance is the fallback used when the cascade produced nothing for that element. This is the real reason links ignore the text color you set on a container: the user agent stylesheet matched the anchor directly and you did not."
    },
    {
      "t": "p",
      "x": "When you want to opt back in, the keywords are explicit. `inherit` takes the parent's computed value. `unset` means inherit for inherited properties and initial for the rest. `revert` rolls back to what the previous origin would have produced, so `color: revert` on a link returns the user agent blue. `revert-layer` rolls back to the value from the previous cascade layer, which is handy for disabling one layer's contribution without guessing what it was."
    },
    {
      "t": "p",
      "x": "Custom properties follow the same cascade, then resolve where they are used. If `--accent` is set on `.theme-dark` and your component sits outside that subtree, the fallback in `var(--accent, #333)` is what you get, and no amount of specificity on the component changes that. Check which element the variable is actually set on before blaming the rule that reads it."
    },
    {
      "t": "h2",
      "x": "A debugging order that converges"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the selector matches this node",
          "x": "Use the console rather than reading the selector again. If `matches()` returns false, stop here and fix the selector. Hashed class names from CSS Modules and scoped attributes from single-file components are frequent culprits.",
          "code": "$0.matches('#card .title');   // false means it never matched\n$0.className;                 // what the class list actually is"
        },
        {
          "title": "Read the computed value, not the one you expect",
          "x": "The Computed tab shows the winning value and links to the rule that produced it. That link is the fastest way to identify the real competitor, which is often a file you did not know was loaded.",
          "code": "getComputedStyle($0).fontSize;\n$0.style.fontSize;            // non-empty means an inline style is in play"
        },
        {
          "title": "Ask which tiebreaker you lost on",
          "x": "Compare the winner against your rule down the list in order: importance, inline, layer, specificity, source order. Only one of those is the answer, and knowing which one tells you the fix. Losing on layer order cannot be fixed by adding a class."
        },
        {
          "title": "Fix at the step you lost",
          "x": "Lost on source order: move the rule or the import. Lost on layers: change the layer order or the layer the rule lives in. Lost on specificity: match the winner's shape rather than inflating past it, for example by repeating a class. Lost to an inline style or a vendor `!important`: use the narrowest override you can and leave a comment saying why.",
          "code": "/* 0,2,0 without introducing an ID or a parent dependency */\n.btn.btn { background: var(--btn-bg); }"
        },
        {
          "title": "Leave the codebase easier to debug than you found it",
          "x": "If the same fight keeps recurring in one area, the durable fix is usually layers plus `:where()` in the low-level styles, so that component rules start at a low weight and utilities can win without escalation."
        }
      ]
    },
    {
      "t": "p",
      "x": "Layout bugs that survive all of this are often not cascade bugs at all. If the declaration is applying and the box still looks wrong, the question is which layout algorithm is in charge, which is covered in [CSS Grid vs. Flexbox](/guides/css-grid-vs-flexbox/)."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even though the selector looks right?",
          "a": "Check in this order: does the rule appear in the Styles panel for that element, is the declaration struck through with a warning (invalid value), and is something later or stronger overriding it. A rule that is absent from the panel never matched, and no amount of specificity work will help."
        },
        {
          "q": "Does !important override inline styles?",
          "a": "An author `!important` in a stylesheet overrides a plain inline `style` attribute, because importance is compared before element-attached styles. An inline declaration that itself carries `!important` wins back, and only a user or user agent `!important` can override that."
        },
        {
          "q": "How do I override an !important I cannot edit?",
          "a": "Import the offending stylesheet into a cascade layer and put your own `!important` in an earlier layer, since layer order reverses for important declarations. Failing that, match it with an `!important` of equal or higher specificity that appears later in source order, or set the property inline with `!important`."
        },
        {
          "q": "Do a hundred classes beat one ID in CSS?",
          "a": "No. The three specificity components are compared left to right and the comparison stops at the first difference, so `1,0,0` beats `0,100,0`. The base-10 model taught in older tutorials gives the wrong answer here."
        },
        {
          "q": "What does :where() do to specificity?",
          "a": "It contributes zero, regardless of what it contains, so `:where(#app) .card` scores `0,1,0`. That makes it the standard tool for writing reset and base styles that are trivially easy to override. `:is()` looks similar but adopts the specificity of its most specific argument."
        },
        {
          "q": "Why does my utility class not override the component style?",
          "a": "Usually because the component rule is more specific, appears later in the bundle, or sits in a later cascade layer. Check which of those three it is before changing the utility, since each has a different fix, and only the specificity case is helped by making the selector stronger."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox: How to Choose",
          "desc": "Which layout module fits the problem, and the sizing traps in each.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color Contrast Checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState Not Updating",
          "desc": "For when the styles are fine and the component is not re-rendering.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2027-01-01",
  "updated": "2027-01-01",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
