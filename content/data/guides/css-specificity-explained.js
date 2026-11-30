module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guide",
  "description": "Specificity, cascade layers and !important decided your rule in a fixed order. Here is that order, how to read it in DevTools, and how to win without escalating.",
  "standfirst": "The browser already made this decision in a fixed order: matching, origin, layer, specificity, source order. Find the step where your rule lost and you know the fix.",
  "keywords": [
    "css specificity",
    "css not applying",
    "cascade layers",
    "important css override",
    "specificity calculator"
  ],
  "cardDesc": "Work out which cascade step your rule lost at, then override it without an !important arms race.",
  "featured": false,
  "blocks": [
    {
      "t": "lede",
      "x": "A rule that does not apply has lost at exactly one step, and there are only five steps. Either it never matched, or it was dropped as invalid, or it lost on origin, or it lost on layer order, or it lost on specificity and source order. Working through them in that sequence is faster than guessing, and much faster than adding `!important` and seeing what happens."
    },
    {
      "t": "takeaways",
      "items": [
        "Check that the rule appears in the DevTools Styles pane at all. If it is absent, specificity is not your problem: the selector did not match, or the declaration was discarded as invalid.",
        "Specificity is three independent counts, not one score. `0-11-0` loses to `1-0-0`. No number of classes ever outranks a single ID.",
        "The cascade compares origin and layer *before* specificity. A declaration in a later cascade layer beats a more specific one in an earlier layer.",
        "Unlayered styles beat layered styles for normal declarations. For `!important` declarations the order flips, and unlayered important declarations become the weakest.",
        "`!important` does not raise specificity. It moves the declaration into a separate, higher band of the cascade where the same comparisons run again.",
        "`:where()` has zero specificity. It is the cleanest way to write defaults that a single class can override."
      ]
    },
    {
      "t": "h2",
      "x": "Step zero: is the rule matching at all?"
    },
    {
      "t": "p",
      "x": "Select the element in DevTools and look at the Styles pane. Every rule that matched the element is listed there, winners and losers alike, with overridden declarations struck through. If your selector is not in that list, stop thinking about specificity. The rule never entered the competition."
    },
    {
      "t": "p",
      "x": "A silently discarded declaration is the sneakiest version of this. CSS error handling is forgiving on purpose: a declaration whose property or value the engine cannot parse is thrown away, and the rest of the rule still applies. `colour: red` disappears without a sound. So does `width: 100`, because a non-zero length needs a unit, and `transform: translateX(10)` for the same reason. Chrome and Firefox both show a small warning marker next to the offending line. It is easy to scroll straight past."
    },
    {
      "t": "p",
      "x": "The other reasons a rule looks ignored when it is really just not applying:"
    },
    {
      "t": "ul",
      "items": [
        "**The structure is not what you think.** `.card > .title` fails the moment a wrapper `div` appears between them. The descendant combinator (a space) would have worked.",
        "**The property does not inherit.** `color`, `font-family`, `line-height` and `visibility` inherit. `width`, `padding`, `border`, `background` and `display` do not. Setting a non-inherited property on an ancestor does nothing to the child.",
        "**The property does not apply to that box.** `width` and `height` are ignored on a non-replaced inline element. `gap` needs a flex, grid or multi-column container. `z-index` is ignored while `position` is `static`, and so are `top` and `left`.",
        "**A shorthand wiped it.** `background: #fff` after `background-image: url(...)` resets the image to `none`, because a shorthand sets every one of its longhands, including the ones you left out.",
        "**The at-rule is not matching.** A rule inside `@media (min-width: 900px)` or a failing `@supports` block is inert, and neither at-rule changes specificity when it does match.",
        "**Shadow DOM.** Selectors from the outer document do not reach inside a shadow root, apart from inherited properties and custom properties."
      ]
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is three numbers. For each selector, count the ID selectors into column A, the class selectors, attribute selectors and pseudo-classes into column B, and the type selectors and pseudo-elements into column C. Then compare left to right: A first, B only if A ties, C only if B ties."
    },
    {
      "t": "p",
      "x": "There is no carrying between columns. This is where most of the surprise lives. Eleven class selectors give you `0-11-0`, and `0-11-0` still loses to `1-0-0`, which is one measly ID. Combinators (`>`, `+`, `~` and the descendant space) contribute nothing. The universal selector `*` contributes nothing either."
    },
    {
      "t": "table",
      "head": [
        "Selector",
        "A (ID)",
        "B (class, attr, pseudo-class)",
        "C (type, pseudo-element)"
      ],
      "rows": [
        [
          "`*`",
          "0",
          "0",
          "0"
        ],
        [
          "`a`",
          "0",
          "0",
          "1"
        ],
        [
          "`a::before`",
          "0",
          "0",
          "2"
        ],
        [
          "`.btn`",
          "0",
          "1",
          "0"
        ],
        [
          "`[data-state=\"open\"]`",
          "0",
          "1",
          "0"
        ],
        [
          "`a.btn:hover`",
          "0",
          "2",
          "1"
        ],
        [
          "`#nav a`",
          "1",
          "0",
          "1"
        ],
        [
          "`.btn.btn`",
          "0",
          "2",
          "0"
        ],
        [
          "`:where(#nav) a`",
          "0",
          "0",
          "1"
        ],
        [
          "`:is(.btn, #cta)`",
          "1",
          "0",
          "0"
        ]
      ],
      "caption": "Compare column A first. A tie moves the comparison to B, then to C."
    },
    {
      "t": "note",
      "kind": "info",
      "title": "The functional pseudo-classes do not behave alike",
      "x": "`:is()`, `:not()` and `:has()` all take the specificity of their most specific argument, which is why `:is(.btn, #cta)` weighs a full ID even when it matched on the class. `:where()` is the exception and always contributes zero, no matter what you put inside it. `:nth-child(2n of .item)` follows the `:is()` rule for its `of` clause."
    },
    {
      "t": "p",
      "x": "When two declarations tie on specificity, the last one in source order wins. Source order means the order the browser assembled the stylesheets, not the order of files in your editor. A bundler that concatenates differently, a late `<link>`, or a CSS-in-JS block injected at runtime all change the answer without changing a single selector."
    },
    {
      "t": "h2",
      "x": "The cascade runs before specificity"
    },
    {
      "t": "p",
      "x": "Specificity is only one step, and it is a late one. The browser sorts declarations by origin and importance first, and a declaration that loses there is never compared on specificity at all. Highest priority at the top:"
    },
    {
      "t": "table",
      "head": [
        "Priority",
        "Declaration band"
      ],
      "rows": [
        [
          "1",
          "Transition declarations (the interpolated value while a transition is running)"
        ],
        [
          "2",
          "`!important` user-agent styles"
        ],
        [
          "3",
          "`!important` user styles (a user stylesheet or an accessibility setting)"
        ],
        [
          "4",
          "`!important` author styles (yours)"
        ],
        [
          "5",
          "Animation declarations (the interpolated value while a `@keyframes` animation is running)"
        ],
        [
          "6",
          "Normal author styles"
        ],
        [
          "7",
          "Normal user styles"
        ],
        [
          "8",
          "Normal user-agent styles (the browser default stylesheet)"
        ]
      ],
      "caption": "Cascade origin and importance order. Layer, inline, specificity and source order only break ties inside one band."
    },
    {
      "t": "p",
      "x": "Two practical consequences fall out of that table. A running transition outranks everything, including your `!important`, so a property that looks stuck at a value you never wrote may simply be mid-transition. A running animation outranks every normal author declaration, which is why a rule that behaves fine until the animation starts suddenly stops mattering. Adding `!important` genuinely does fix the animation case, because band 4 sits above band 5. It will not fix the transition case."
    },
    {
      "t": "p",
      "x": "Inline styles are absent from that list because they get their own step, between layer order and specificity. A `style` attribute beats any selector in the same origin and layer no matter how specific the selector is. A normal inline style still loses to an `!important` declaration in your stylesheet."
    },
    {
      "t": "h2",
      "x": "Cascade layers move the goalposts"
    },
    {
      "t": "p",
      "x": "`@layer` adds a sorting step that runs before specificity. Within one origin, a declaration in a later layer beats a declaration in an earlier layer, even when the earlier one is wildly more specific. Declare the order once, at the top of your entry stylesheet, and the order of the blocks below stops mattering."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Declares the order. Earliest layer first, so utilities win. */\n@layer reset, vendor, components, utilities;\n\n@layer components {\n  /* 0-2-1: by far the most specific rule here */\n  article.post h2.card-title { color: #333; }\n}\n\n@layer utilities {\n  /* 0-1-0, and it wins anyway, because its layer is later */\n  .text-brand { color: rebeccapurple; }\n}\n\n/* Unlayered. Beats both of the above for normal declarations. */\nh2 { color: black; }"
    },
    {
      "t": "p",
      "x": "That last rule is the part people trip over. Unlayered styles are treated as the final layer, so a bare `h2 { color: black }` at `0-0-1` overrides every normal declaration in every layer. If you adopt layers, put your own styles in a layer as well. Leaving some of them unlayered hands you a privileged tier that is invisible in the selectors."
    },
    {
      "t": "p",
      "x": "For `!important` declarations, layer order is reversed. Earlier layers win, and unlayered important declarations fall to the bottom of the important author band."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, theme;\n\n@layer base {\n  .title { color: red !important; }   /* wins */\n}\n\n@layer theme {\n  .title { color: blue !important; }  /* loses to base */\n}\n\n.title { color: green !important; }   /* unlayered: weakest important */\n\n/* Computed color: red */"
    },
    {
      "t": "p",
      "x": "That inversion is the point of the feature, not a quirk. It means a `reset` or `base` layer can hold a declaration nothing downstream can override, which is what you want for a forced-colors rule or a print override."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "revert-layer",
      "x": "`all: revert-layer` rolls a property back to the value it would have had from the previous layer, rather than to the browser default. It is the clean way to undo a theme layer for one component without hunting down which declaration to counter."
    },
    {
      "t": "p",
      "x": "Support for `@layer` landed across Chrome, Edge, Firefox and Safari during 2022, so it is safe in evergreen browsers as of November 2026. Verify against caniuse.com/css-cascade-layers for the baseline your project actually targets. The related `@scope` rule, which adds a proximity step to the cascade, has been landing more slowly, so check caniuse.com/css-cascade-scope before relying on it."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "On Tailwind v4, your plain CSS is already winning",
      "x": "Tailwind CSS v4 registers its own styles in native cascade layers. Because unlayered normal declarations beat layered ones, an ordinary rule of yours in a plain stylesheet overrides a utility class, which is the opposite of the v3 behaviour many people remember. Check the compiled output of the version you are on rather than trusting either description."
    },
    {
      "t": "h2",
      "x": "What !important actually buys you"
    },
    {
      "t": "p",
      "x": "It does not raise specificity. It moves the declaration into a different band of the cascade, and then every comparison runs again inside that band: layer order (reversed), inline styles, specificity, source order. Two `!important` declarations fight each other on exactly the same terms as two normal ones."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "#sidebar .widget a { color: red !important; }   /* 1-1-1, important */\n.widget a { color: blue !important; }            /* 0-1-1, important */\n\n/* Red wins. Adding !important to both just moved the fight upstairs. */"
    },
    {
      "t": "p",
      "x": "This is why the habit escalates. The first `!important` works, because it is the only declaration in the important band. The second needs a more specific selector than the first. Six months later the only thing that overrides anything is `#id .a .b .c { ... !important }`, and the stylesheet has no usable override mechanism left. The cost is not aesthetic. You have spent the one tier that was reserved for genuine emergencies."
    },
    {
      "t": "p",
      "x": "There are legitimate uses. A utility class whose entire purpose is to force a value, such as `.sr-only` or `.hidden`. A print stylesheet. A forced-colors override. Patching a third-party widget that ships its own important declarations. In each case you are deliberately claiming the top band, and in each case you should expect to be the only claimant."
    },
    {
      "t": "note",
      "kind": "danger",
      "title": "!important on a custom property is stickier than it looks",
      "x": "`--brand: red !important` wins the fight for the variable itself, so every `color: var(--brand)` downstream resolves to red without any of those declarations being important. Overriding the consumer does not help. You have to outrank the custom property declaration, and the places people usually look for an `!important` will not show it."
    },
    {
      "t": "h2",
      "x": "Better moves than escalating"
    },
    {
      "t": "p",
      "x": "Pick the smallest lever that actually reaches. In rough order of preference:"
    },
    {
      "t": "ol",
      "items": [
        "**Fix the source.** If you own both the losing rule and the winning rule, delete one. Most specificity problems are two people styling the same element from two directions.",
        "**Lower the incumbent instead of raising the challenger.** Wrapping a selector in `:where()` drops it to zero specificity, so `:where(.prose) :where(h2)` becomes trivially overridable. That is the right shape for anything that is a default rather than a decision.",
        "**Import third-party CSS into an early layer.** `@import url(\"vendor.css\") layer(vendor);` puts the whole file beneath your unlayered styles, and a single class of yours then beats all of it. Their `!important` declarations still win, because the inversion protects those.",
        "**Repeat the class.** `.btn.btn { ... }` is `0-2-0` and matches exactly the same elements as `.btn`. It is honest, greppable, and does not depend on an ID that may change.",
        "**Reach for `!important` last,** and leave a comment recording what you are overriding and why nothing else worked."
      ]
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* Zero specificity defaults: any single class beats these */\n:where(.prose) :where(h2, h3) {\n  margin-block-start: 2em;\n  text-wrap: balance;\n}\n\n/* Deliberate bump, no ID, same match set as .btn */\n.btn.btn { background: white; }\n\n/* Third-party CSS demoted to a layer you control */\n@layer vendor, app;\n@import url(\"datepicker.css\") layer(vendor);"
    },
    {
      "t": "note",
      "kind": "info",
      "title": "@import has to come first",
      "x": "`@import` rules must appear before any style rule in the sheet, though `@charset` and `@layer` statements may precede them. An `@import` placed after a rule is ignored, which looks exactly like a file that failed to load."
    },
    {
      "t": "h2",
      "x": "A triage order that works"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the rule matched",
          "x": "Select the element and look for your selector in the Styles pane. Absent means it did not match, the file did not load, or the enclosing at-rule is not active. Present but struck through means it matched and lost, which is the only case where the rest of this list applies."
        },
        {
          "title": "Check for a dropped declaration",
          "x": "Look for a warning marker on the line. A misspelled property or a unitless length is discarded on its own, leaving the surrounding rule intact and your attention in the wrong place."
        },
        {
          "title": "Find the winner, not the loser",
          "x": "The Computed tab lists the value that won and links straight to the rule that set it. That link answers the question you actually have: who beat me, and from which file?"
        },
        {
          "title": "Read the winner's band",
          "x": "Is it important? Inline? From the user-agent stylesheet? In a later layer? Each answer points at a different fix, and only one of them is about specificity.",
          "code": "const el = document.querySelector('.card-title');\ngetComputedStyle(el).color;\n// The computed value tells you what won, never why.\n// For the why, read the Styles pane top to bottom."
        },
        {
          "title": "Only now count specificity",
          "x": "If both rules sit in the same origin and layer and neither is important, count A, B and C on each selector. Equal counts mean source order decided it, so check the build output rather than the editor."
        },
        {
          "title": "Choose the smallest lever",
          "x": "Delete a rule, demote the incumbent with `:where()`, move the vendor file into an earlier layer, or duplicate a class. Keep `!important` for the cases where you own the top band on purpose."
        }
      ]
    },
    {
      "t": "p",
      "x": "One habit stops most of this recurring: decide, once, where specificity is allowed to live. A flat convention, single classes for components, zero-specificity `:where()` for defaults, one layer order declared at the top, means almost every conflict is settled by source order. That is the one rule everybody on the team can hold in their head."
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Three common reasons. Another `!important` declaration with higher specificity, or in an earlier cascade layer, is beating yours. Or the property is being set by a running transition, which outranks every `!important` in the cascade. Or the declaration is invalid and is discarded before any of this matters, because `!important` on a typo is still a typo."
        },
        {
          "q": "Do IDs always beat classes in CSS?",
          "a": "Within the same origin and the same cascade layer, yes. One ID selector beats any number of class selectors, because the specificity columns are compared left to right with no carrying. Across layers, no: a class in a later layer beats an ID in an earlier one. And `:where(#nav)` contributes zero, so an ID only counts when it counts."
        },
        {
          "q": "How do I override a third-party stylesheet without !important?",
          "a": "Import it into an early cascade layer: `@layer vendor, app;` then `@import url(\"vendor.css\") layer(vendor);`. Everything in that file now sits below your own styles no matter how specific their selectors are. The exception is their `!important` declarations, which the layer inversion actually strengthens, so those still need an important declaration from you in an earlier layer."
        },
        {
          "q": "Does an inline style beat an ID selector?",
          "a": "Yes. Inline styles are compared at a step above specificity, so a `style` attribute beats any selector in the same origin and layer. A normal inline style still loses to an `!important` declaration in a stylesheet, and `style=\"color: red !important\"` is the strongest author declaration available."
        },
        {
          "q": "What does :where() do to specificity?",
          "a": "It zeroes it. `:where()` always contributes `0-0-0` whatever selectors you pass it, which makes it the standard way to publish defaults that consumers can override with a single class. Its sibling `:is()` looks similar but takes the specificity of its most specific argument, so `:is(h1, #title)` weighs a full ID."
        },
        {
          "q": "Can I see a selector's specificity in DevTools?",
          "a": "Recent Chrome builds show the specificity weight in a tooltip when you hover a selector in the Styles pane, so check what your version does before relying on it. Whatever the version, the Styles pane already gives you the useful part: it orders matched rules and strikes through the declarations that lost, and the Computed tab links from a winning value to the rule that set it."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Once the rule applies, the next question is usually which layout model it belongs in.",
          "href": "/guides/css-grid-vs-flexbox/",
          "eyebrow": "Guide"
        },
        {
          "title": "Color contrast checker",
          "desc": "Check a color pair against WCAG AA and AAA before you commit it to a theme layer.",
          "href": "/tools/color-contrast-checker/",
          "eyebrow": "Tool"
        },
        {
          "title": "React useState not updating",
          "desc": "When a conditional class never appears, sometimes the CSS is fine and the state never changed.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Troubleshooting"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-11-30",
  "updated": "2026-11-30",
  "author": "jackson",
  "related": [
    "/tools/cloud-cost-calculator/",
    "/tools/color-contrast-checker/",
    "/tools/cron-expression-generator/"
  ]
};
