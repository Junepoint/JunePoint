module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Specificity is only step five of the cascade. How to tell a rule that lost from a rule that never matched, and what cascade layers change.",
  "standfirst": "How specificity is really counted, where cascade layers and inline styles outrank it entirely, and a debugging order that finds the cause before you reach for !important.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "css important override",
    "css cascade order"
  ],
  "cardDesc": "Tell a rule that lost the cascade from one that never matched, and fix the right thing.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Specificity is three numbers, not one: IDs, then classes and attributes and pseudo-classes, then element types and pseudo-elements. The columns are compared independently, so no quantity of classes ever catches a single `#id`.",
        "Specificity is a late step in the cascade. Origin, importance, inline `style` attributes and cascade layers are all resolved before any selector gets weighed.",
        "At normal importance an unlayered rule beats every layered rule, whatever the specificity. Add `!important` and the layer order reverses, so layered important rules beat unlayered ones.",
        "A declaration struck through in DevTools lost the cascade. A declaration missing from the rule entirely was discarded as invalid at parse time. Those are different bugs with different fixes.",
        "`:where()` contributes zero specificity. `:is()`, `:not()` and `:has()` contribute the specificity of their most specific argument, which is how one stray `#id` in a selector list outranks a whole stylesheet."
      ]
    },
    {
      "t": "lede",
      "x": "Before you reach for `!important`, work out which of five failures you actually have. The rule may not be matching the element at all. It may be matching and losing to something more specific. It may be losing to something that is not more specific in the slightest, such as an unlayered utility class or a `style` attribute written by JavaScript. The declaration may have been thrown away as invalid before the cascade ever ran. Or the property may be valid, winning, and simply inert on that element. Only one of those is a specificity problem, and it is not the most common one."
    },
    {
      "t": "h2",
      "x": "Confirm the rule matches before arguing about specificity"
    },
    {
      "t": "p",
      "x": "Select the element in DevTools. The Styles panel lists every author rule that matches it, most relevant first. If your selector is not in that list, specificity is beside the point: nothing matched. Work through the usual causes."
    },
    {
      "t": "ul",
      "items": [
        "A class name that the build renamed. CSS Modules compiles `.card` to something like `.card_x7f2q`, so a hand-written `.card` in a global sheet matches nothing. Styled-components and Vue scoped styles do their own versions of this.",
        "A structural assumption that is no longer true. `.menu > .item` needs a direct child, and a wrapper `div` added by a component library breaks it. `.menu .item` would have survived.",
        "The stylesheet did not load, or loaded in a different order than you expect. A 404 on a `<link>` is silent on the page itself and obvious in the Network panel.",
        "The rule sits inside an `@media` or `@supports` block that does not currently apply. Resize, or check the condition in the Styles panel header.",
        "A missing closing brace earlier in the file. The parser swallows whatever follows until it recovers, so the broken rule and the symptom can be hundreds of lines apart."
      ]
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "Firefox is better at this one thing",
      "x": "Firefox DevTools marks rules it considers unreachable and puts a warning icon next to declarations it dropped, with the reason. Chrome does not label unreachable rules. Opening a baffling case in the other browser is often faster than reading the stylesheet again."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "A selector's specificity is a triple, written `1-2-0` or `(1,2,0)`. The columns are filled by counting selector components, then compared from left to right. The first column that differs decides the winner, and the remaining columns are never consulted."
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
          "`#app`",
          "1-0-0",
          "An ID selector. One per selector is usually one too many."
        ],
        [
          "`.card`, `[href^=\"https\"]`, `:hover`",
          "0-1-0",
          "Classes, attribute selectors and pseudo-classes all land in the middle column."
        ],
        [
          "`a`, `::before`",
          "0-0-1",
          "Element types and pseudo-elements."
        ],
        [
          "`*`, `>`, `+`, `~`, `:where()`",
          "0-0-0",
          "The universal selector, combinators and `:where()` add nothing at all."
        ],
        [
          "`#app .card a:hover`",
          "1-2-1",
          "Components are summed within each column, not across them."
        ],
        [
          "`style=\"color: red\"`",
          "not applicable",
          "Inline styles are a separate cascade step above specificity, not a very large number."
        ]
      ],
      "caption": "Specificity components, as defined by CSS Selectors Level 4."
    },
    {
      "t": "p",
      "x": "There is no carrying between columns. Eleven classes are `0-11-0`, which still loses to `1-0-0`. This is the single most useful fact in the whole topic, because it tells you that an ID in a selector cannot be out-argued, only matched or removed."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-1-0 */\n.title { color: rebeccapurple; }\n\n/* 0-0-2. Two element types lose to one class. */\nsection h1 { color: black; }\n\n/* 0-1-1. Beats both of the above. */\nsection .title { color: teal; }\n\n/* 1-0-0. Beats anything without an ID, forever. */\n#page-title { color: red; }"
    },
    {
      "t": "h3",
      "x": "The functional pseudo-classes change the arithmetic"
    },
    {
      "t": "p",
      "x": "`:where()` is specificity zero by definition, which makes it the right wrapper for library defaults you want consumers to override. `:is()`, `:not()` and `:has()` take the specificity of their most specific argument, and that argument is easy to lose track of in a long list."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0-0-1. The :where() part contributes nothing,\n   so a single class anywhere else wins. */\n:where(article, section, aside) h2 { margin-block-start: 2rem; }\n\n/* 1-0-1. #main poisons the whole list: :is() takes\n   the specificity of its most specific argument. */\n:is(#main, article, section) h2 { margin-block-start: 2rem; }\n\n/* 0-1-1, from `a` plus `.promo` inside the :not(). */\na:not(.promo) { text-decoration: underline; }\n\n/* Native nesting behaves like :is() on the parent selector list,\n   so this inherits the worst case from above. */\n#main, .content {\n  & p { line-height: 1.6; }   /* 1-0-1, not 0-1-1 */\n}"
    },
    {
      "t": "h2",
      "x": "Specificity is step five, not step one"
    },
    {
      "t": "p",
      "x": "The cascade compares two competing declarations by walking a fixed list of tests and stopping at the first one that separates them. Reduced to the parts an author controls, the order is:"
    },
    {
      "t": "ol",
      "items": [
        "**Origin and importance.** Author `!important` beats author normal. A user stylesheet's `!important` beats both, and the browser's own `!important` rules beat everything, which is why some form control behaviour simply cannot be restyled.",
        "**Context.** At normal importance, declarations from outside a shadow tree win over declarations inside it.",
        "**Element-attached styles.** A `style` attribute beats any selector-matched author rule of the same importance. Specificity is not consulted. An author `!important` in a stylesheet does beat a normal inline style, because importance was sorted first.",
        "**Cascade layers.** Within one origin, unlayered normal declarations beat layered ones, and later layers beat earlier ones.",
        "**Specificity.** Only now does the triple matter.",
        "**Scope proximity, then order of appearance.** For `@scope`, the nearest scope root wins. Otherwise the declaration that appears last in source order takes the tie."
      ]
    },
    {
      "t": "p",
      "x": "Most confusing cases are decided before step five. If the Computed panel says the winner came from `element.style`, you are losing at step three and rewriting selectors is wasted effort: find the JavaScript that sets it. If the winner is a plain single class that your three-part selector should obviously beat, you are almost certainly losing at step four."
    },
    {
      "t": "h2",
      "x": "Cascade layers are usually the surprise"
    },
    {
      "t": "p",
      "x": "`@layer` separates priority from specificity, which is exactly what you want from a design system and exactly what trips people up the first time they meet it. Declare the order once, near the top of your entry stylesheet. The order of that declaration is what counts, not where the blocks appear later."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, vendor, base, components, utilities;\n\n/* Pull a third-party sheet into a low-priority layer. */\n@import url(\"bootstrap.css\") layer(vendor);\n\n@layer components {\n  #sidebar .nav-link { color: navy; }   /* 1-1-0 */\n}\n\n@layer utilities {\n  .text-red { color: red; }             /* 0-1-0, and it wins:\n                                           utilities is the later layer */\n}\n\n/* Not in any layer. Beats every normal declaration in every\n   layer, at any specificity. This is the rule people forget. */\n.text-red { color: red; }"
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "!important reverses layer order",
      "x": "Inside layers the important flag does not merely raise priority, it flips the comparison. An `!important` declaration in an earlier layer beats an `!important` declaration in a later one, and both beat an unlayered `!important`. A `reset` layer full of `!important` rules will therefore override your utilities, which is the opposite of the intent. Fix the layer order rather than escalating."
    },
    {
      "t": "p",
      "x": "`revert-layer` is the companion worth knowing. Setting `color: revert-layer` rolls the property back to the value it would have had from earlier layers, which is a cleaner way to undo a component default than guessing what the original value was."
    },
    {
      "t": "h2",
      "x": "Declarations the browser quietly threw away"
    },
    {
      "t": "p",
      "x": "If the property is absent from the rule in DevTools rather than struck through, it never entered the cascade. The parser discards any declaration it cannot understand and carries on with the next one."
    },
    {
      "t": "ul",
      "items": [
        "An unknown property name, including a vendor prefix this browser does not implement.",
        "A value of the wrong type for the property: `width: 100` with no unit, `z-index: 10px`, `color: #ff`.",
        "A value the property accepts in theory but not in that position, such as a keyword only one part of the shorthand allows.",
        "A mistyped important flag. `!importnat` kills the whole declaration, not just the flag."
      ]
    },
    {
      "t": "p",
      "x": "Custom properties behave differently, and the difference bites. A `var()` that resolves to something invalid for the property is not dropped at parse time, because the parser cannot know the value yet. It becomes invalid at computed-value time, and the property then falls back to its inherited or initial value rather than to the previous declaration in the cascade. The effect is a property that reads as unset even though your rule clearly won."
    },
    {
      "t": "code",
      "lang": "css",
      "x": ".card {\n  --pad: 16;              /* no unit: a perfectly valid custom property */\n  padding: 8px;\n  padding: var(--pad);    /* parses fine, then fails at computed-value time.\n                             padding becomes 0, not 8px. */\n}"
    },
    {
      "t": "p",
      "x": "Then there is the category where everything is valid, the rule wins, and nothing happens, because the property does not apply to that element. Width and vertical padding do nothing on a non-replaced inline element. `gap` does nothing without a flex, grid or multi-column container. `z-index` does nothing on a statically positioned element outside a flex or grid parent. `position: sticky` does nothing if an ancestor has `overflow` set to anything other than `visible`. None of these surface as an error anywhere."
    },
    {
      "t": "h2",
      "x": "!important, and the three things to try first"
    },
    {
      "t": "p",
      "x": "`!important` works, which is the problem. It settles the current argument at step one and guarantees that the next override has to be another `!important`, at which point you are resolving conflicts by source order inside a flag that was supposed to mean exceptional. Three alternatives cover most cases."
    },
    {
      "t": "ul",
      "items": [
        "**Put the opponent in a layer.** Importing a third-party stylesheet with `layer(vendor)` drops all of it below your unlayered CSS, whatever selectors it uses. This is the highest-leverage fix for fighting a widget you cannot edit.",
        "**Raise your own specificity deliberately and visibly.** `.btn.btn { }` is `0-2-0`, and it reads as a conscious signal that you are matching an opponent's weight. `:is(.btn.btn)` does the same with room for a comment.",
        "**Lower theirs, if the source is yours.** Wrapping a default in `:where()` makes it overridable by any single class. Library authors should be doing this for anything a consumer might reasonably restyle."
      ]
    },
    {
      "t": "p",
      "x": "There are honest uses. Utility classes in a design system that genuinely must win, accessibility overrides in a user stylesheet, and print styles are all reasonable. The test is whether the rule is meant to be an exception forever. If it is, say why in a comment, because the next person's only alternative is to guess."
    },
    {
      "t": "h2",
      "x": "A debugging order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Select the element and read the Styles panel from the top",
          "x": "Rules are listed most relevant first. If your rule is missing from the list entirely, you have a matching problem rather than a cascade problem, and the selector is where to look."
        },
        {
          "title": "Decide whether your declaration is struck through or absent",
          "x": "Struck through means it lost the cascade, so keep going. Absent means it was discarded as invalid, so fix the value and stop reading about specificity."
        },
        {
          "title": "Ask the Computed tab who won",
          "x": "Expanding a property in the Computed panel names the winning rule and its source file. `element.style` means an inline attribute. A rule from a layer means you have a layer ordering question. A rule containing an ID means you need to match it or remove it."
        },
        {
          "title": "Compare the two selectors column by column",
          "x": "Count IDs, then classes and attributes and pseudo-classes, then element types. Remember that `:is()` and `:not()` donate their worst argument, and that nesting behaves like `:is()` on the parent list.",
          "code": "/* yours:   0-2-0   .page .title\n   theirs:  0-1-1   section .title\n   yours wins on column two, so specificity is not the real fight */"
        },
        {
          "title": "Fix the cause you found, not the symptom",
          "x": "A layer ordering bug is fixed in the `@layer` statement. An inline style is fixed in JavaScript. A genuine specificity loss is fixed by removing an ID or matching weight on purpose. `!important` fixes all three and tells the next reader nothing."
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not applying even though the selector looks correct?",
          "a": "Check whether the rule appears at all in the DevTools Styles panel for that element. If it is absent, the selector is not matching, usually because of a build-time renamed class, an extra wrapper element breaking a child combinator, a stylesheet that failed to load, or a missing closing brace earlier in the file. If it is present but struck through, it matched and lost the cascade, and the Computed tab will name the rule that beat it."
        },
        {
          "q": "Do ten classes beat one ID in CSS?",
          "a": "No. The specificity columns are compared independently, so `0-10-0` still loses to `1-0-0`. Nothing carries from one column into the next. If you cannot delete the ID selector, your options are to match it, to move the opposing stylesheet into a lower cascade layer, or to use `!important` as a documented exception."
        },
        {
          "q": "Does an inline style attribute always win?",
          "a": "It beats every selector-matched author rule of the same importance, because element-attached styles are sorted ahead of both layers and specificity. It does not beat an author `!important` declaration in a stylesheet, since importance is compared first. So `color: red !important` in your CSS overrides `style=\"color: blue\"`, but a normal rule never will, no matter how many classes you stack."
        },
        {
          "q": "Why does my Tailwind utility get overridden by component CSS?",
          "a": "Two reasons, and they need different fixes. A utility is a single class at `0-1-0`, so any two-part selector such as `.card .title` outranks it. Separately, Tailwind v4 emits native cascade layers, which means your own unlayered CSS beats its utilities regardless of specificity. Look for `@layer` in the compiled output to see which situation you are in, and confirm against the version you actually ship rather than assuming."
        },
        {
          "q": "How do I lower the specificity of a selector I do not control?",
          "a": "You cannot change their selector, but you can change its priority. Import the stylesheet into a layer with `@import url(\"theirs.css\") layer(vendor);` and declare that layer before your own. Everything in it then loses to your unlayered rules whatever its specificity. If the sheet is injected by a script instead of imported, wrapping it is not possible, and matching weight or `!important` is the realistic fallback."
        },
        {
          "q": "Is !important ever acceptable?",
          "a": "Yes, for genuine exceptions: accessibility overrides, print styles, and utility classes meant to win by design. The failure mode is using it to settle an ordinary conflict, because the next override then has to be another `!important`, and conflicts between important declarations fall back to layer order and source order in ways few people predict correctly. Leave a comment saying why, every time."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and where the usual one-axis rule of thumb misleads you.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "React useState not updating",
          "desc": "The other flavour of \"my change had no effect\": five causes to check when state looks one step behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color contrast checker",
          "desc": "Check a foreground and background pair against WCAG AA and AAA before you commit the override.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-22",
  "updated": "2026-12-22",
  "author": "jackson",
  "related": [
    "/guides/postgres-connection-refused/"
  ]
};
