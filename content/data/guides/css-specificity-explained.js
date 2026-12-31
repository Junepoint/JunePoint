module.exports = {
  "slug": "css-specificity-explained",
  "title": "Why Your CSS Rule Is Not Applying",
  "h1": "Why your CSS rule is not applying",
  "eyebrow": "Guides",
  "description": "Specificity, cascade layers and !important decide which CSS declaration wins. Here is the order the browser checks them in, and how to debug the rest.",
  "standfirst": "The browser resolves conflicts in a fixed order, and specificity sits further down that list than most people think. This walks the order, then covers the half of these bugs that are not about the cascade at all.",
  "keywords": [
    "css specificity",
    "cascade layers",
    "css important override",
    "css rule not applying",
    "specificity calculation"
  ],
  "cardDesc": "Work out which declaration won, why layers outrank specificity, and when the problem is not the cascade.",
  "featured": false,
  "blocks": [
    {
      "t": "takeaways",
      "items": [
        "Open the inspector before editing anything. A rule missing from the Styles pane does not match the element, and specificity is irrelevant. A rule that is there with a line through it lost to something the browser can name for you.",
        "Specificity is three numbers compared left to right: IDs, then classes and attributes and pseudo-classes, then elements and pseudo-elements. There is no carrying. Eleven classes lose to one ID.",
        "Cascade layers are checked *before* specificity. A single class in a later layer beats an ID selector in an earlier one, and rules outside any layer beat every layer.",
        "`!important` reverses layer order. An important declaration in your first layer outranks one in your last, and an important declaration outside all layers is the weakest of the three.",
        "A large share of these bugs are not cascade bugs: an invalid value, a shorthand resetting a longhand, a non-inherited property set on a parent, or a property that does not apply to that element's display type."
      ]
    },
    {
      "t": "h2",
      "x": "Prove it is a cascade problem first"
    },
    {
      "t": "p",
      "x": "Chrome, Firefox and Safari all list every author rule whose selector matches the selected element, in cascade order, with losing declarations struck through. Reading that pane answers the question faster than reading your stylesheet, and it rules out two thirds of the possible causes in about five seconds. There are three outcomes, and they point in completely different directions."
    },
    {
      "t": "ul",
      "items": [
        "**The rule is not listed at all.** The selector does not match this element. Inspect the DOM you actually shipped rather than the template you wrote: a wrapper component may have swallowed `className`, the element may sit inside a shadow root your sheet never reaches, or the stylesheet may have failed to load (check the Network tab for a 404 and the Sources tab for the file).",
        "**The rule is listed and the property is struck through.** Something else won. In Chrome, hovering a struck declaration shows which rule overrode it; the Computed tab is more reliable, because expanding a property there lists every declaration that tried to set it, winner first, each linked to its source line.",
        "**The rule is listed and the property has a warning icon.** The declaration was invalid and was discarded at parse time, before the cascade ever ran. Usually a unit the property does not accept, a misspelled keyword, or a value that is valid elsewhere (`display: center` is a common one)."
      ]
    },
    {
      "t": "p",
      "x": "That third case has a nastier variant. A `var()` reference that resolves to nothing makes the declaration invalid at computed-value time, which is not the same as being ignored. The property is treated as `unset`: it inherits if it is an inherited property, and otherwise falls back to its initial value. The declaration you expected to win when yours was discarded does not come back. So a typo in one custom property name can produce a `color` that comes from three ancestors up and matches nothing in your stylesheet."
    },
    {
      "t": "note",
      "kind": "tip",
      "title": "A faster isolation test",
      "x": "Toggle the declaration on and off with the checkbox in the Styles pane, then add it by hand in the `element.style` box at the top of the pane. Inline styles sit above every author rule except important ones, so if the property still does nothing from there, the cascade was never your problem."
    },
    {
      "t": "h2",
      "x": "How specificity is actually counted"
    },
    {
      "t": "p",
      "x": "Specificity is a triple, often written `A,B,C`. `A` counts ID selectors. `B` counts class selectors, attribute selectors and pseudo-classes. `C` counts type selectors and pseudo-elements. The universal selector `*` and combinators (`>`, `+`, `~`, descendant whitespace) contribute nothing. Compare two selectors by reading left to right and stopping at the first difference. Nothing carries, so no quantity of `B` ever reaches `A`."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "/* 0,1,0 */  .card { }\n/* 0,2,0 */  .card:hover { }\n/* 0,1,1 */  a.card { }\n/* 0,1,0 */  [data-state=\"open\"] { }      /* attributes count as classes */\n/* 0,1,1 */  li:nth-child(2) { }\n/* 0,0,1 */  p::first-line { }             /* pseudo-elements count as elements */\n/* 1,0,0 */  #promo { }\n/* 0,11,0 */ .a.b.c.d.e.f.g.h.i.j.k { }    /* still loses to #promo */\n\n/* Functional pseudo-classes take the specificity of their most specific argument */\n/* 1,0,1 */  :is(#promo, .card) a { }\n/* 0,0,1 */  :where(#promo, .card) a { }   /* :where() is always 0,0,0 */\n/* 1,0,0 */  :not(.a, #b) { }\n/* 0,1,1 */  .card:has(> img) { }\n\n/* Nesting behaves like :is() on the parent selector list */\n#app {\n  .button { }                            /* 1,1,0, not 0,1,0 */\n}"
    },
    {
      "t": "p",
      "x": "The nesting case catches people who move a flat stylesheet into nested syntax and find that overrides stop working. The `&` in a nested rule is equivalent to `:is(<parent list>)`, so every descendant inherits the parent's weight, including the parent's worst selector. If one branch of your parent list has an ID in it, every nested rule under it now carries that ID. Wrapping the parent in `:where()` is the usual fix, and it costs nothing at runtime."
    },
    {
      "t": "table",
      "head": [
        "Construct",
        "Specificity",
        "Notes"
      ],
      "rows": [
        [
          "Inline `style` attribute",
          "Not scored",
          "Handled by an earlier cascade step; beats all normal author rules, loses to important author rules."
        ],
        [
          "`:where(...)`",
          "0,0,0",
          "Deliberately weightless. Use it for defaults you expect to be overridden."
        ],
        [
          "`:is(...)`, `:not(...)`, `:has(...)`",
          "Most specific argument",
          "Mixing `#id` and `.class` in one `:is()` makes every branch as heavy as the ID branch."
        ],
        [
          "Duplicated class, e.g. `.btn.btn`",
          "0,2,0",
          "Raises weight by exactly one class without inventing a selector that lies about the DOM."
        ],
        [
          "`@media`, `@supports`, `@container`",
          "No effect",
          "Conditional groups do not change specificity, only whether the rule applies at all."
        ],
        [
          "`@layer`",
          "Outranks specificity",
          "Layer order is compared first, so specificity only breaks ties inside one layer."
        ]
      ],
      "caption": "Things that change the outcome without changing the three numbers you counted."
    },
    {
      "t": "h2",
      "x": "Cascade layers are checked before specificity"
    },
    {
      "t": "p",
      "x": "This is the part that surprises people who learned the cascade before layers shipped. The browser resolves a conflict in this order: origin and importance, then encapsulation context, then element-attached styles, then layer order, then specificity, then source order. Specificity is fifth. If two declarations are in different layers, the comparison ends at step four and the numbers you carefully counted are never consulted."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer reset, base, components, utilities;\n\n@layer components {\n  #sidebar .btn { background: navy; }   /* 1,1,0 */\n}\n\n@layer utilities {\n  .bg-white { background: white; }      /* 0,1,0, and it wins */\n}\n\n/* Anything outside a layer behaves as the final, strongest layer */\n.btn { background: pink; }              /* beats both of the above */"
    },
    {
      "t": "p",
      "x": "Declaring the layer names up front in one statement, as above, is worth doing even if you populate them later, because the order of that statement is the order that counts. A layer declared implicitly by its first `@layer` block lands wherever that block happens to appear, which makes the order sensitive to bundler output. The rule about unlayered styles winning is the lever most teams want: put vendor CSS into a layer at import time with `@import url(\"vendor.css\") layer(vendor);` and your own unlayered rules stop fighting it, no matter how many IDs the vendor used."
    },
    {
      "t": "note",
      "kind": "warn",
      "title": "Check what your framework emits",
      "x": "Tailwind 4 emits real `@layer` blocks, so plain CSS you write outside a layer will override utilities rather than the other way round, which is the opposite of what Tailwind 3 users expect from the same-looking code. Open the generated stylesheet and look for `@layer` rather than trusting either expectation. Checked December 2026; confirm against the version in your lockfile."
    },
    {
      "t": "h2",
      "x": "What !important actually does"
    },
    {
      "t": "p",
      "x": "`!important` does not add specificity. It moves the declaration into a different origin bucket, and the buckets are compared before anything else. From weakest to strongest the browser considers: normal user-agent styles, normal user styles, normal author styles, animation declarations, important author styles, important user styles, important user-agent styles, and finally transition declarations, which override everything including important. That last entry explains why a property that is mid-transition ignores an important rule for a few hundred milliseconds."
    },
    {
      "t": "p",
      "x": "Inside the important author bucket, layer order flips. The reasoning is consistent once you see it: layers exist so that later layers can override earlier ones, and `!important` exists so that a lower-level author can insist. Flipping the order means a reset layer can insist on something a utility layer cannot override. The implicit unlayered layer, being conceptually last, becomes the weakest once importance is involved."
    },
    {
      "t": "code",
      "lang": "css",
      "x": "@layer base, theme;\n\n@layer base  { .x { color: red !important; } }   /* wins */\n@layer theme { .x { color: blue !important; } }\n.x           { color: green !important; }        /* weakest of the three */\n\n/* Without !important the result is the exact opposite:\n   green wins, then blue, then red. */"
    },
    {
      "t": "p",
      "x": "There is one legitimate everyday use for `!important` that has nothing to do with winning arguments: overriding an inline style you cannot edit, because important author declarations beat the `style` attribute. Third-party widgets and some chart libraries write inline styles on every render, and an important rule is the only author-level answer short of a mutation observer. Outside that case, treat each `!important` as a note that the layer order or the selector strategy is wrong, and fix the cause while you still remember what it was."
    },
    {
      "t": "h2",
      "x": "When the cascade is not the problem"
    },
    {
      "t": "p",
      "x": "If the inspector shows your declaration winning and the page still looks wrong, stop thinking about specificity. These are the usual causes, roughly in order of how often they turn up."
    },
    {
      "t": "ul",
      "items": [
        "**A shorthand is resetting your longhand.** `background: #fff` later in the cascade wipes `background-image`, because a shorthand sets every one of its longhands, including the ones you did not mention. Same trap with `font`, `border`, `grid`, `flex`, `transition` and the whole-property nuclear option `all`.",
        "**The property does not inherit.** `color`, `font-*`, `line-height`, `visibility` and `list-style` inherit. `background`, `border`, `padding`, `display` and `box-shadow` do not. Setting a border on a container and expecting the children to show it is a category error, not a cascade failure.",
        "**The property does not apply to that element.** `width` and `height` do nothing on a non-replaced inline element. `z-index` does nothing without `position`, except on flex and grid children. `vertical-align` does nothing on a flex item. The inspector will happily show these winning while they change nothing.",
        "**Link states are in the wrong order.** `:link`, `:visited`, `:hover`, `:focus` and `:active` all score 0,1,0, so source order decides. Writing `:hover` before `:link` makes hover look broken. The LVHA order exists for exactly this reason.",
        "**Source order inside the bundle, not inside the file.** Two rules of equal weight resolve by position in the final stylesheet, which is decided by import order, chunking and whether CSS modules got hoisted. A rule that wins in development can lose in a production build.",
        "**Shadow DOM boundaries.** For normal declarations the outer context wins, so a page rule beats a web component's internal rule; for important declarations the inner context wins instead. Custom properties and `::part()` cross the boundary, ordinary selectors do not."
      ]
    },
    {
      "t": "h2",
      "x": "A fix order that keeps the stylesheet honest"
    },
    {
      "t": "steps",
      "items": [
        {
          "title": "Confirm the declaration does anything at all",
          "x": "Type it into the `element.style` box in the inspector. If the element does not change, the problem is the property or the element, not the cascade, and every override you write next will be wasted."
        },
        {
          "title": "Find the winner, not a bigger hammer",
          "x": "Use the Computed tab to jump to the rule that beat yours. Often it is a rule you own and can simply narrow, which removes the conflict instead of layering another one on top."
        },
        {
          "title": "Raise specificity by one notch",
          "x": "If you genuinely need to outrank a rule in the same layer, repeat the class rather than reaching for an ID or a long descendant chain. It adds exactly one class of weight and still describes the element accurately.",
          "code": ".card.card { padding: 0; }"
        },
        {
          "title": "Put the code you do not control into a layer",
          "x": "Layering vendor CSS at import time is the cleanest structural fix available, because it makes all of your own unlayered rules win without touching a single selector.",
          "code": "@import url(\"vendor.css\") layer(vendor);\n@layer vendor, components, utilities;"
        },
        {
          "title": "Use revert-layer rather than guessing a value",
          "x": "When you need an element to fall back to what an earlier layer said, `revert-layer` says so directly. Guessing the previous value hard-codes a number that goes stale the moment the earlier layer changes.",
          "code": ".card :where(h2) {\n  font-size: revert-layer;\n}"
        },
        {
          "title": "Reach for !important last, and leave a comment",
          "x": "If an inline style from a third-party widget is the reason, write that in the comment. The next person will otherwise assume it was laziness and remove it."
        }
      ]
    },
    {
      "t": "faq",
      "items": [
        {
          "q": "Why is my CSS not working even with !important?",
          "a": "Three likely causes. The selector may not match, in which case the rule will be absent from the inspector's Styles pane entirely. Another important declaration may be beating yours, and in author CSS that contest is decided by layer order reversed, then specificity, then source order. Or the property is in a transition, since transition declarations outrank important ones while they are running."
        },
        {
          "q": "Does an ID always beat a class in CSS?",
          "a": "Within the same cascade layer and the same origin, yes. One ID beats any number of classes because the specificity components are compared independently and nothing carries over. Across layers the ID can lose easily: layer order is compared before specificity, so a single class in a later layer wins, and an unlayered class beats a layered ID."
        },
        {
          "q": "How do I override an inline style without editing the HTML?",
          "a": "Add `!important` to the author rule. Important author declarations are compared after element-attached styles in the cascade, so they beat the `style` attribute. This is the one case where `!important` is the correct tool rather than a workaround, and it is worth a comment saying which widget forced it."
        },
        {
          "q": "Do cascade layers override specificity?",
          "a": "Yes. Layer order is step four in the cascade and specificity is step five, so specificity only decides contests between declarations in the same layer. Declarations outside every layer act as a final, strongest layer for normal declarations, and as the weakest for important ones."
        },
        {
          "q": "What is the specificity of :is() and :where()?",
          "a": "`:where()` always contributes zero, whatever is inside it. `:is()`, `:not()` and `:has()` contribute the specificity of their most specific argument, which means a single `#id` in the list raises every branch. Nested CSS uses `:is()` semantics for the parent selector, so nesting inside an ID rule gives every child rule that ID's weight."
        },
        {
          "q": "Why does the inspector show my rule as applied when the page looks unchanged?",
          "a": "The rule won the cascade but the property is doing nothing. Common versions: a shorthand further down reset the longhand you set, the property does not apply to that element's display type (`width` on an inline element, `z-index` without positioning), or an undefined custom property made the declaration invalid at computed-value time and left the property at its inherited or initial value."
        }
      ]
    },
    {
      "t": "cards",
      "items": [
        {
          "title": "CSS Grid vs. Flexbox",
          "desc": "Which layout model fits the problem, and what each one does badly.",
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
          "desc": "The same debugging shape, applied to state that looks one render behind.",
          "href": "/guides/react-usestate-not-updating/",
          "eyebrow": "Guide"
        }
      ]
    }
  ],
  "schemaType": "TechArticle",
  "published": "2026-12-31",
  "updated": "2026-12-31",
  "author": "jackson",
  "related": []
};
