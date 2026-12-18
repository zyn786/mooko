# Menu (guest)

| Route | Portal | Status | Verified | Flag state | Roles used |
|---|---|---|---|---|---|
| `/b/[slug]/menu` | customer | complete | 2026-12-18 | all V2 flags on (port 3100) | anonymous |

**Status:** complete


Evidence: **browser** = local production build (`next start`), Chromium via Playwright, widths 320/390/768/1440 (heights 844/844/1024/900), measured with `getComputedStyle` and `getBoundingClientRect`; **code** = file:line on branch `v2-milestones`.

## 1. Identity

| Item | Value | Source |
|---|---|---|
| Page file | `src/app/b/[slug]/menu/page.tsx`, browser `src/features/menu/components/public/menu-browser.tsx`, item sheet `item-sheet.tsx`, `back-to-top.tsx` | code |
| Who can open it | anyone; 404 content when the café's `menu` section is off (`page.tsx:45`) | code |
| Flags | none on this page (flags-off identical) | browser |
| Redirects in | scans whose code destination is `menu` (302) | code `scan.ts:59` |
| Metadata | title "Menu · <café>", description "Browse the menu at <café>, <city>.", canonical `/b/<slug>/menu` | code `page.tsx:14-24` |
| Title | "Menu · Caffé Praha · Mooko" | browser |
| Description | "Browse the menu at Caffé Praha, Islamabad." | browser |
| Canonical | https://www.mooko.app/b/cafe-praha/menu | browser |
| Robots | none (indexable) | browser |
| Social image | https://www.mooko.app/b/cafe-praha/opengraph-image | browser |
| Twitter card | summary_large_image | browser |
| Status code | 200 | browser |
| Cache-Control | private, no-cache, no-store, max-age=0, must-revalidate | browser (local build; Vercel may differ) |
| Framing | SAMEORIGIN / CSP frame-ancestors 'self' | browser |

## 2. Purpose and journey

Let a guest browse, search and read every dish with prices. Primary action: open an item for details.

|  |  |
|---|---|
| Arrives from | café page menu card, Featured items, swipe left, scans with menu destination |
| Exits | back arrow → café page, "Powered by Mooko" → `/` |

Every link on the page (390 and 1440 combined):

| Text | Goes to | Region | Opens |
|---|---|---|---|
| Back to Caffé Praha | /b/cafe-praha | header |  |
| Breakfast | #menu-<uuid> | main |  |
| Small Plates | #menu-<uuid> | main |  |
| Salads | #menu-<uuid> | main |  |
| Mains | #menu-<uuid> | main |  |
| Burger | #menu-<uuid> | main |  |
| Chimney | #menu-<uuid> | main |  |
| Pasta | #menu-<uuid> | main |  |
| Pizza | #menu-<uuid> | main |  |
| Loaded Fries | #menu-<uuid> | main |  |
| Sandwiches | #menu-<uuid> | main |  |
| Dessert | #menu-<uuid> | main |  |
| French Toast | #menu-<uuid> | main |  |
| Pancake | #menu-<uuid> | main |  |
| Hot Coffee | #menu-<uuid> | main |  |
| Cold Coffee | #menu-<uuid> | main |  |
| Refreshers | #menu-<uuid> | main |  |
| Tea | #menu-<uuid> | main |  |
| Powered by | / | footer |  |

## 3. Layout

Sticky bar (56px): back button, centred h1 "<café> · Menu · <n> items", search button that fades in after scrolling. Search field (pill, 44px) under the bar (not sticky). Optional "Show only" dietary chips (only when items carry dietary tags; none in the sample café). Optional promo note. Sticky, sideways-scrolling **category chips** (32px tall, 44px tap area; arrows and edge fades from 640px). **Featured** carousel. One section per category (`id="menu-<id>"`, h2 + optional description) with item rows: name, description, price (sale price and % off when a regular price is higher), photo 88px on the right or none, "Sold out" badge and grey photo for unavailable items (sorted to the end of their category). Footer line "Prices in PKR. Ask staff about allergens." and "Powered by Mooko". `BackToTop` button after scrolling. From 1024px the card widens to 1024px (`lg:max-w-5xl`).

| Width | Page height | Horizontal overflow | Fixed / sticky elements | Screenshot |
|---|---|---|---|---|
| 320px | 13941px | none | sticky header 320×57px top 0px z30; sticky div 320×48px top 117px z20 | [default-320.webp](../screenshots/customer/b-slug-menu/default-320.webp) (scaled 0.64, original 13941px tall) |
| 390px | 13791px | none | sticky header 390×57px top 0px z30; sticky div 390×48px top 117px z20 | [default-390.webp](../screenshots/customer/b-slug-menu/default-390.webp) (scaled 0.64, original 13791px tall) |
| 768px | 11389px | none | sticky header 574×57px top 25px z30; sticky div 574×56px top 142px z20 | [default-768.webp](../screenshots/customer/b-slug-menu/default-768.webp) (scaled 0.64, original 11389px tall) |
| 1440px | 11240px | none | sticky header 1022×57px top 25px z30; sticky div 1022×56px top 142px z20 | [default-1440.webp](../screenshots/customer/b-slug-menu/default-1440.webp) (scaled 0.51, original 11240px tall) |

Regions top to bottom (landmarks; top and height in px):

| 390px | 1440px |
|---|---|
| main @0/13791 | main @0/11240 |
| header @0/57 | header @25/57 |
| nav "Menu categories" @117/48 | nav "Menu categories" @142/56 |
| section "Featured" @181/288 | section "Featured" @214/382 |
| section "Breakfast" #menu-<uuid> @485/971 | section "Breakfast" #menu-<uuid> @612/638 |
| section "Small Plates" #menu-<uuid> @1472/1079 | section "Small Plates" #menu-<uuid> @1266/940 |
| section "Salads" #menu-<uuid> @2567/395 | section "Salads" #menu-<uuid> @2222/335 |
| section "Mains" #menu-<uuid> @2978/741 | section "Mains" #menu-<uuid> @2573/638 |
| section "Burger" #menu-<uuid> @3735/381 | section "Burger" #menu-<uuid> @3226/335 |
| section "Chimney" #menu-<uuid> @4132/856 | section "Chimney" #menu-<uuid> @3577/638 |
| section "Pasta" #menu-<uuid> @5004/619 | section "Pasta" #menu-<uuid> @4231/638 |
| section "Pizza" #menu-<uuid> @5639/856 | section "Pizza" #menu-<uuid> @4884/638 |
| section "Loaded Fries" #menu-<uuid> @6510/395 | section "Loaded Fries" #menu-<uuid> @5538/335 |
| section "Sandwiches" #menu-<uuid> @6922/964 | section "Sandwiches" #menu-<uuid> @5888/638 |
| section "Dessert" #menu-<uuid> @7902/1086 | section "Dessert" #menu-<uuid> @6542/940 |
| section "French Toast" #menu-<uuid> @9004/395 | section "French Toast" #menu-<uuid> @7498/335 |
| section "Pancake" #menu-<uuid> @9415/280 | section "Pancake" #menu-<uuid> @7849/335 |
| section "Hot Coffee" #menu-<uuid> @9711/619 | section "Hot Coffee" #menu-<uuid> @8200/638 |
| section "Cold Coffee" #menu-<uuid> @10346/1403 | section "Cold Coffee" #menu-<uuid> @8853/940 |
| section "Refreshers" #menu-<uuid> @11765/1346 | section "Refreshers" #menu-<uuid> @9810/882 |
| section "Tea" #menu-<uuid> @13127/489 | section "Tea" #menu-<uuid> @10707/335 |
| footer @13706/85 | footer @11130/85 |

Header controls by width:

| Width | Items in order (w×h px) |
|---|---|
| 320px | Back to Caffé Praha → /b/cafe-praha (44×44) |
| 390px | Back to Caffé Praha → /b/cafe-praha (44×44) |
| 768px | Back to Caffé Praha → /b/cafe-praha (44×44) |
| 1440px | Back to Caffé Praha → /b/cafe-praha (44×44) |

## 4. Style

| Element | Sample | Font size/line-height weight | Colour | Background | Border | Radius | Padding | Shadow | Size at 390 |
|---|---|---|---|---|---|---|---|---|---|
| body | Caffé Praha · Menu · 106 items Breakfast | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×13791 |
| main | Caffé Praha · Menu · 106 items Breakfast | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px | none | 390×13791 |
| h1 | Caffé Praha · Menu · 106 items | Plus Jakarta Sans 16px/24px 400 ls -0.4px | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 238×36 |
| h2 | Featured | Plus Jakarta Sans 20px/28px 700 ls -0.5px (1440: 16px/24px) | #111111 (brand black / --foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 84×28 |
| bodyText | Prices in PKR. Ask staff about allergens | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×18 |
| mutedText | Prices in PKR. Ask staff about allergens | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | none | 0px | 0px | none | 350×18 |
| limeButton | Breakfast | Inter 13px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #C7F36B (brand lime) | 3.35544e+07px | 0px 14px | none | 90×32 |
| outlineButton | Breakfast | Inter 13px/22px 600 (1440: 14px/20px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 1px solid #C7F36B (brand lime) | 3.35544e+07px | 0px 14px | none | 90×32 |
| input | Search the menu | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 1px solid #D4D4CE (--input) | 3.35544e+07px | 4px 48px 4px 44px | rgba(0, 0, 0, 0.05) 0px 1px 2px 0px | 350×44 |
| headerBar | Caffé Praha · Menu · 106 items | Inter 16px/24px 400 | #111111 (brand black / --foreground) | #F7F7F5 (--background) | none | 0px | 0px 20px | none | 390×57 |
| footer | Powered by | Inter 13px/18px 400 (1440: 12px/16px) | #6B6B6B (--muted-foreground) | #000000 @0 (transparent) | 1px solid #E7E7E3 (--border) | 0px | 24px 0px 16px | none | 390×85 |
| badge | New | Inter 13px/18px 600 (1440: 12px/16px) | #111111 (brand black / --foreground) | #C7F36B (brand lime) | none | 3.35544e+07px | 2px 8px | none | 62×22 |

Icons (lucide, rendered size, count at 390): arrow-left 20px ×1, search 20px ×1, sparkles 14px ×1.

Images at 390:

| Tag | Source | Natural | Shown | Alt | Loading |
|---|---|---|---|---|---|
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | eager |
| img | https://res.cloudinary.com/… | 273x129 | 271x128 | "" (decorative) | eager |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… |  | 271x128 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | eager |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | eager |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |
| img | https://res.cloudinary.com/… | 88x88 | 88x88 | "" (decorative) | lazy |

Motion at 390 (computed after load): `article.push-in.mx-auto.min-h-dvh` push-in 0.46s cubic-bezier(0.2, 0, 0, 1) ×1; `header.menu-bar.safe-px.safe-pt` menu-bar-line auto linear ×1; `button.menu-bar-search.pressable.grid` menu-bar-search-in auto linear ×1. Transitions: color, background-color, border-color, outline-color, text-d 0.15s cubic-bezier(0.4, 0, 0.2, 1) (139); color, box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); box-shadow 0.15s cubic-bezier(0.4, 0, 0.2, 1) (1); all 0.15s cubic-bezier(0.4, 0, 0.2, 1) (15). With `prefers-reduced-motion: reduce`: no animation with a duration runs.

Hover, focus and pressed looks come from the shared components (`02-components.md`: Button, Input, links): see focus rings measured in section 12.

## 5. Copy

Verbatim at 390px, in reading order, one line per text block.

**header**

- Caffé Praha
- ·
- Menu · 106 items

**main**

- Caffé Praha
- ·
- Menu · 106 items
- Breakfast
- Small Plates
- Salads
- Mains
- Burger
- Chimney
- Pasta
- Pizza
- Loaded Fries
- Sandwiches
- Dessert
- French Toast
- Pancake
- Hot Coffee
- Cold Coffee
- Refreshers
- Tea
- Featured
- Scrambled Eggs with Mushroom & Truffle Oil
- Toasted bread, scrambled eggs, mushroom sauce, truffle oil.
- PKR 1,456
- Breakfast
- Salmon on Toast
- Smoked salmon, apple and celery slaw, toasted bread, capers.
- PKR 1,895
- Small Plates
- Nashville Chicken Tenders
- 4 chicken fingers in a signature flavour, served with fries and coleslaw.
- PKR 1,575
- Small Plates
- Praha's Caesar
- Mixed greens, grilled chicken, croutons, parmesan cheese, boiled eggs mixed with our homemade dressing.
- PKR 1,545
- Salads
- Crispy Beef Bowl
- Crispy beef tossed in home-made sauce, served with garlic rice, garnished with sesame seeds.
- PKR 2,095
- Mains
- Praha BeefSmash
- Smashed beef patty burger.
- PKR 2,095
- Burger
- Creamy Parmesan Chicken
- Classic grilled chicken with parmesan cheese, filled in a chimney.
- PKR 2,295
- Chimney
- Cajun Parmesan
- Pasta with Cajun spices and parmesan.
- PKR 2,045
- Pasta
- Spinach & Feta
- Tomato sauce, parmesan cheese, reggiano, wilted spinach, black olives, sundried tomato, feta cheese and fresh basil.
- PKR 2,045
- Pizza
- Mexican Fries
- Not your regular loaded fries! Topped with Sriracha mayo, cheese sauce, black beans, bolognese sauce, tomato salsa, jalapeños, sour cream.
- PKR 1,595
- Loaded Fries
- The Monster Fudge
- Three massive layers of chocolate sponge cake with decadent chocolate ganache in between.
- PKR 1,995
- Dessert
- Lotus - French Toast
- Lotus sauce and whipped cream on a bed of brioche bread, topped with Lotus biscuit crumbs and ice cream.
- PKR 1,595
- French Toast
- Nutella Pancake
- Fluffy pancakes topped with Nutella, caramelized popcorn, sliced bananas, maple syrup and ice cream.
- PKR 1,645
- Pancake
- Blueberry Bourbon Matcha
- Iced matcha drink with blueberry and bourbon notes.
- PKR 1,145
- Cold Coffee
- Strawberry Mango Cobbler
- Strawberry and mango refresher.
- PKR 895
- Refreshers
- Breakfast
- 8 items
- Scrambled Eggs with Mushroom & Truffle Oil
- Toasted bread, scrambled eggs, mushroom sauce, truffle oil.
- PKR 1,456
- Healthy Granola Bowl
- Yogurt, seasonal fruits, homemade granola, honey.
- PKR 1,445
- Salmon Avocado Brioche
- Grilled brioche bread, smoked salmon, poached egg and guacamole, topped with hollandaise sauce.
- PKR 2,295
- Breakfast Chick Croissant
- Grilled chicken and scrambled eggs complemented with mushroom sauce, cheese and a fresh croissant.
- PKR 1,945
- Steak on Toast
- Grilled beef on toast with scrambled eggs, served with mushroom sauce.
- PKR 2,745
- American Breakfast
- Grilled brioche bread, scrambled egg, sautéed sausages and mushroom, topped with mushroom sauce.
- PKR 1,645
- Old Town Omelet
- Egg stuffed with cheese, spinach and mushroom, topped with parmesan cheese.
- PKR 1,545
- Mediterranean Omelet
- Bell peppers, onion, mushrooms, feta cheese and sundried tomatoes.
- PKR 1,495
- Small Plates
- 9 items
- Salmon on Toast
- Smoked salmon, apple and celery slaw, toasted bread, capers.
- PKR 1,895
- Prawn to be Wild
- Buttermilk fried prawns tossed in spicy mayo.
- PKR 1,995
- Korean Fried Wings
- 9 pcs.
- PKR 1,445
- Nashville Chicken Tenders
- 4 chicken fingers in a signature flavour, served with fries and coleslaw.
- PKR 1,575
- Salsa Chicken Tacos
- Soft shell tacos, spicy grilled chicken, pineapple salsa, hot sauce.
- PKR 1,645
- Tangy Beef Tacos
- 3 soft shell tacos, beef tenderloin slices, tangy sauce, sour cream, pickles.
- PKR 1,795
- Gambas Al Ajillo
- Succulent prawns in a garlicky chilli oil that you will need to dip your bread into!
- PKR 1,795
- Crab and Cheese Dip
- Freshly picked crab with lemon juice and homemade sauce, with broiled parmesan, served with crispy bread.
- PKR 1,795
- Sesame Butter Beef
- Beef cooked in a sesame butter sauce.
- PKR 1,995
- Salads
- 3 items
- Praha's Caesar
- Mixed greens, grilled chicken, croutons, parmesan cheese, boiled eggs mixed with our homemade dressing.
- PKR 1,545
- New
- Garden of Praha
- Mixed greens and grilled chicken topped with our in-house dressing and finished with sour cream.
- PKR 1,495
- Quinoa, Cranberry and Feta
- Salad of quinoa, cranberries and feta cheese.
- PKR 1,695
- Mains
- 6 items
- Crispy Beef Bowl
- Crispy beef tossed in home-made sauce, served with garlic rice, garnished with sesame seeds.
- PKR 2,095
- Roasted Chilis Grilled Chicken
- Grilled chicken with roasted chillies.
- PKR 1,945
- Moroccan Chicken Bowl
- Grilled chicken breast with full exotic Moroccan flavours, served with sautéed vegetables and garlic rice.
- PKR 1,945
- Arugula Steak
- Grilled beef steak on a bed of beans and sweet potatoes, topped with grilled chillies.
- PKR 3,495
- Chimichurri Steak & Fries
- Thinly sliced tenderloin beef served with potato frites and chimichurri sauce.
- PKR 3,445
- The Roulade Chicken
- Rolled and stuffed chicken roulade.
- PKR 2,045
- Burger
- 3 items
- Nashville Chick & Boom
- Buttermilk fried chicken, coleslaw, sliced cheese, pickles and house mayo.
- PKR 1,945
- Crispy Fried Chicken
- Crispy fried chicken burger.
- PKR 1,895
- Praha BeefSmash
- Smashed beef patty burger.
- PKR 2,095
- Chimney
- 7 items
- Creamy Tuscan Chicken
- Chicken in a creamy Tuscan-style sauce, filled in a chimney.
- PKR 1,995
- Jalapeno Spice Chicken
- Classic grilled chicken with jalapeño, filled in a chimney.
- PKR 2,045
- Creamy Parmesan Chicken
- Classic grilled chicken with parmesan cheese, filled in a chimney.
- PKR 2,295
- Creamy Grilled Tikka
- Grilled tikka-style chicken with creamy sauce, filled in a chimney.
- PKR 1,995
- Beef Tenderloin Cubes
- Meaty tenderloin cut cooked to perfect temperature with cheese and garlic mayo sauce.
- PKR 2,495
- Original Pesto Chicken
- Classic grilled chicken with a fusion of herbed pesto sauce, filled in a chimney.
- PKR 2,045
- Korean Fried Chicken
- Classic fried chicken made with Korean BBQ sauce in a chimney.
- PKR 2,045
- Pasta
- 5 items
- Truffle Rigatoni
- Rigatoni pasta with truffle.
- PKR 2,195
- Cajun Parmesan
- Pasta with Cajun spices and parmesan.
- PKR 2,045
- Praha's Prawn Linguine
- Olive oil based spicy, tangy clear sauce, prawns and linguine pasta.
- PKR 2,195
- Creamy Tomato Rigatoni
- Rigatoni pasta with creamy sundried tomato, Italian herbs, served with grilled chicken.
- PKR 2,095
- Buffalo Cheese
- Spaghetti pasta, grilled chicken made with our own cheesy hot creamy sauce.
- PKR 2,045
- Pizza
- 7 items
- Chicken Mushroom & Truffle Oil
- Homemade white sauce, fresh mushrooms, caramelized onion, black olives, marrow, mozzarella and parmesan cheese, truffle oil.
- PKR 2,195
- Spinach & Feta
- Tomato sauce, parmesan cheese, reggiano, wilted spinach, black olives, sundried tomato, feta cheese and fresh basil.
- PKR 2,045
- Praha's Pesto
- Homemade pesto sauce, mozzarella cheese, black olives, sundried tomato, onion, parmesan cheese, fresh basil.
- PKR 1,995
- Classical Tuscany
- Tomato sauce, bresaola slice, jalapeños, mushrooms, black olives, Thai chilli, sundried tomato, mozzarella cheese, parmesan cheese and tangy chimichurri sauce.
- PKR 1,995
- Margherita
- Tomato sauce, mozzarella and parmesan cheese, reggiano and fresh basil.
- PKR 1,845
- Pepperoni and Cheese - Pizza
- Tomato sauce, beef pepperoni, black olives, onions, mushrooms, mozzarella and parmesan cheese and fresh basil.
- PKR 2,095
- Old School Fajita
- Tomato sauce, creamy tikka chicken, black olives, jalapeños, onion, cherry tomato, mozzarella and parmesan cheese.
- PKR 2,045
- Loaded Fries
- 3 items
- Okonomiyaki Fries
- Fries topped Japanese okonomiyaki-style.
- PKR 1,595
- Mexican Fries
- Not your regular loaded fries! Topped with Sriracha mayo, cheese sauce, black beans, bolognese sauce, tomato salsa, jalapeños, sour cream.
- PKR 1,595
- Truffle Mushroom
- Cheese sauce, mushroom sauce, truffle oil.
- PKR 1,695
- Sandwiches
- 8 items
- Truffle Theory Sourdough
- Sourdough sandwich with truffle.
- PKR 2,345
- Ciabatta Feta & Spinach
- Ciabatta sandwich with feta and spinach.
- PKR 2,045
- Praha's Euro Club
- Sliced bread, grilled chicken, cheese, lettuce, tomatoes, mayonnaise, fried egg, smoked turkey, turkey bacon, pickles.
- PKR 2,295
- Praha's Tangy Chicken
- Ciabatta bread with grilled chicken, sambal mayo, rocket leaves and cheese.
- PKR 1,945
- Cubano Beef
- Cuban beef with mustard mayo, sliced beef, pickles and cheese.
- PKR 2,145
- Chimichurri Croissant Beef
- Croissant filled with beef undercut and rocket leaves, mixed with chimichurri sauce.
- PKR 2,245
- The Cheesy Chicken
- Grilled chicken, cheese and homemade sauce.
- PKR 1,945
- Dynamite Chicken Brioche
- Fried chicken cubes, dynamite sauce, stuffed in our homemade brioche bread.
- PKR 2,045
- Dessert
- 9 items
- Chocomelt Brownie
- Layers of chocolate brownie, chocolate fudge, vanilla ice cream and peanut butter caramel ice cake, served with hot milk chocolate sauce.
- PKR 1,545
- Chocolate Dome Flourless
- Flourless Lindt dark chocolate brownie with ice cream on top.
- PKR 1,495
- Creme de la Creme
- Dulce de leche, vanilla ice cream slab and brownie crumble.
- PKR 1,345
- Molten Skillet Cookie
- Warm cookie baked in a skillet with a molten centre.
- PKR 1,895
- Banoffee
- Bananas, cream and toffee combined with buttery biscuit crumbs.
- PKR 1,395
- Tres Leches
- Sponge cake soaked in a mixture of condensed milk, evaporated milk and cream.
- PKR 1,295
- Lotus Circus Signature
- Signature Lotus brownies with Lotus sauce, soft serve ice cream and Lotus crumbs.
- PKR 1,545
- The Monster Fudge
- Three massive layers of chocolate sponge cake with decadent chocolate ganache in between.
- PKR 1,995
- Classic Tiramisu
- Classic Italian dessert of coffee-soaked sponge layered with mascarpone cream and cocoa.
- PKR 1,445
- French Toast
- 3 items
- Apple Cinnamon - French Toast
- Battered cinnamon bread topped with cream, sliced apple, apple jam and ice cream.
- PKR 1,395
- Lotus - French Toast
- Lotus sauce and whipped cream on a bed of brioche bread, topped with Lotus biscuit crumbs and ice cream.
- PKR 1,595
- Nutella - French Toast
- Battered bread, topped with Nutella, cream, house-made granola and ice cream.
- PKR 1,595
- Pancake
- 2 items
- Lotus Pancake
- Fluffy pancakes topped with Lotus sauce, Lotus biscuit crumbs and ice cream.
- PKR 1,645
- Nutella Pancake
- Fluffy pancakes topped with Nutella, caramelized popcorn, sliced bananas, maple syrup and ice cream.
- PKR 1,645
- Hot Coffee
- 5 items
- Matcha Spanish Latte
- Matcha whisked with steamed milk and sweetened condensed milk, a rich, velvety twist on the classic.
- PKR 995
- Praha's Special Hot Chocolate
- Rich hot chocolate, Praha's house special.
- PKR 995
- Christmas Cookie Latte
- Lotus spread, cream, condensed milk, chocolate and signature Praha blend.
- PKR 945
- Americano
- Espresso diluted with hot water.
- PKR 625
- Caffe Mocha
- Espresso with chocolate and steamed milk.
- PKR 795
- Cold Coffee
- 12 items
- Blueberry Bourbon Matcha
- Iced matcha drink with blueberry and bourbon notes.
- PKR 1,145
- Honeycomb Iced Latte
- Iced latte flavoured with honeycomb.
- PKR 945
- Vietnamese Iced Coffee
- Strong coffee sweetened with condensed milk, served over ice.
- PKR 945
- Iced Americano
- Espresso with cold water over ice.
- PKR 725
- Iced Mocha
- Espresso, chocolate and milk over ice.
- PKR 895
- Praha's Vanilla Espresso
- Iced espresso with vanilla.
- PKR 945
- Hazelnut Frappe
- Blended iced coffee with hazelnut flavour.
- PKR 895
- Affogato
- Vanilla ice cream topped with a shot of hot espresso.
- PKR 895
- Iced Latte
- Espresso with cold milk over ice.
- PKR 845
- Iced Caramel Macchiato
- Espresso and milk over ice with caramel.
- PKR 895
- Iced Spanish Latte
- Iced latte made with sweetened condensed milk.
- PKR 895
- Secret Mocha
- Praha's house-special iced mocha.
- PKR 1,045
- Refreshers
- 12 items
- Ocean Blue
- Blue iced refresher drink.
- PKR 845
- Mineral Water - Large
- Large bottle of mineral water.
- PKR 275
- Mineral Water - Small
- Small bottle of mineral water.
- PKR 195
- Cucumber Cooler
- Chilled cucumber cooler.
- PKR 745
- Raspberry Iced Tea
- Iced tea flavoured with raspberry.
- PKR 795
- Strawberry Mango Cobbler
- Strawberry and mango refresher.
- PKR 895
- The Blue Butterfly Cooler
- Blue-coloured iced cooler.
- PKR 845
- Peach Iced Tea
- Iced tea flavoured with peach.
- PKR 745
- Fresh Lime
- Freshly squeezed lime drink.
- PKR 545
- Strawberry Cooler
- Chilled strawberry cooler.
- PKR 795
- Peach Cooler
- Chilled peach cooler.
- PKR 795
- Mint Lemonade
- Lemonade with fresh mint.
- PKR 745
- Tea
- 4 items
- English Breakfast Tea
- Classic black tea.
- PKR 295
- Green Tea
- Green tea.
- PKR 195
- Cardamom Tea
- Tea infused with cardamom.
- PKR 295
- Doodh Patti
- Strong milk tea brewed with tea leaves, milk and sugar, South Asian style.
- PKR 395
- Prices in PKR. Ask staff about allergens.
- Powered by

**footer**

- Powered by

**Only in other states** (errors, open menus, alternate tabs; see section 8)

- 2 dishes match “salmon”
- 1 found
- No dishes match
- Check the spelling or try a shorter word.
- Clear search
- Available
- Chai Adda
- · 7 items
- Chai & coffee
- Snacks
- Desserts
- Doodh Patti Chai
- Strong milky tea, brewed slow.
- 150
- Kashmiri Chai
- Pink tea with pistachio.
- 250
- 450
- Masala Fries
- Crispy fries with chaat masala.
- 300
- Chicken Samosa (2)
- 180
- Bun Kebab
- Shami kebab, egg, chutney.
- 350
- 1 item
- Gulab Jamun
- 200
- Bc Cafe
- Menu coming soon
- Ask our team what's on today.

**aria-labels**: `a: Back to Caffé Praha`, `button: Search the menu`, `input: Search the menu`, `nav: Menu categories`, `button: Earlier categories`, `button: More categories`, `section: Featured`, `button: Previous featured item`, `button: Next featured item`, `section: Breakfast`, `section: Small Plates`, `section: Salads`, `section: Mains`, `section: Burger`, `section: Chimney`, `section: Pasta`, `section: Pizza`, `section: Loaded Fries`, `section: Sandwiches`, `section: Dessert`, `section: French Toast`, `section: Pancake`, `section: Hot Coffee`, `section: Cold Coffee`, `section: Refreshers`, `section: Tea`, `button: Back to top`, `section: Notifications alt+T`

**Alt texts**: "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Mooko"

**Placeholders**: : Search dishes and drinks

## 6. Controls

| Label | Kind | Region | Enabled | What it does | Tap size 390 | Size 1440 |
|---|---|---|---|---|---|---|
| Back to Caffé Praha | link | header | always | → café page | 44×44 | 44×44 |
| Search the menu | input (search) | main | always | search field: accent- and case-insensitive over name, description and tag labels; hides category chips; live count "<n> dishes match “<q>”" (`menu-browser.tsx:31, 93-131, 259`) | 350×44 | 974×44 |
| Breakfast | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 90×32 | 99×44 |
| Small Plates | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 106×32 | 116×44 |
| Salads | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 72×32 | 79×44 |
| Mains | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 68×32 | 75×44 |
| Burger | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 72×32 | 80×44 |
| Chimney | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 86×32 | 94×44 |
| Pasta | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 65×32 | 72×44 |
| Pizza | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 64×32 | 71×44 |
| Loaded Fries | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 111×32 | 121×44 |
| Sandwiches | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 107×32 | 117×44 |
| Dessert | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 79×32 | 87×44 |
| French Toast | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 111×32 | 122×44 |
| Pancake | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 84×32 | 92×44 |
| Hot Coffee | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 98×32 | 107×44 |
| Cold Coffee | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 104×32 | 114×44 |
| Refreshers | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 99×32 | 108×44 |
| Tea | link | main | always | opens the panel or section `#menu-<uuid>` on this page | 53×32 | 59×44 |
| Scrambled Eggs with Mushroom & Truffle Oil Toasted bread, scrambled eg | button | main | always |  | 273×248 | 481×326 |
| Salmon on Toast Smoked salmon, apple and celery slaw, toasted bread, c | button | main | always |  | 273×248 | 481×326 |
| Nashville Chicken Tenders 4 chicken fingers in a signature flavour, se | button | main | always |  | 273×248 | 481×326 |
| Praha's Caesar Mixed greens, grilled chicken, croutons, parmesan chees | button | main | always |  | 273×248 | 481×326 |
| Crispy Beef Bowl Crispy beef tossed in home-made sauce, served with ga | button | main | always |  | 273×248 | 481×326 |
| Praha BeefSmash Smashed beef patty burger. PKR 2,095 Burger | button | main | always |  | 273×248 | 481×326 |
| Creamy Parmesan Chicken Classic grilled chicken with parmesan cheese, | button | main | always |  | 273×248 | 481×326 |
| Cajun Parmesan Pasta with Cajun spices and parmesan. PKR 2,045 Pasta | button | main | always |  | 273×248 | 481×326 |
| Spinach & Feta Tomato sauce, parmesan cheese, reggiano, wilted spinach | button | main | always |  | 273×248 | 481×326 |
| Mexican Fries Not your regular loaded fries! Topped with Sriracha mayo | button | main | always |  | 273×248 | 481×326 |
| The Monster Fudge Three massive layers of chocolate sponge cake with d | button | main | always |  | 273×248 | 481×326 |
| Lotus - French Toast Lotus sauce and whipped cream on a bed of brioche | button | main | always |  | 273×248 | 481×326 |
| Nutella Pancake Fluffy pancakes topped with Nutella, caramelized popco | button | main | always |  | 273×248 | 481×326 |
| Blueberry Bourbon Matcha Iced matcha drink with blueberry and bourbon | button | main | always |  | 273×248 | 481×326 |
| Strawberry Mango Cobbler Strawberry and mango refresher. PKR 895 Refre | button | main | always |  | 273×248 | 481×326 |
| Healthy Granola Bowl Yogurt, seasonal fruits, homemade granola, honey. | button | main | always |  | 348×115 | 235×291 |
| Salmon Avocado Brioche Grilled brioche bread, smoked salmon, poached e | button | main | always |  | 348×115 | 235×291 |
| Breakfast Chick Croissant Grilled chicken and scrambled eggs complemen | button | main | always |  | 348×115 | 235×291 |
| Steak on Toast Grilled beef on toast with scrambled eggs, served with | button | main | always |  | 348×115 | 235×291 |
| American Breakfast Grilled brioche bread, scrambled egg, sautéed sausa | button | main | always |  | 348×115 | 235×291 |
| Old Town Omelet Egg stuffed with cheese, spinach and mushroom, topped | button | main | always |  | 348×115 | 235×291 |
| Mediterranean Omelet Bell peppers, onion, mushrooms, feta cheese and s | button | main | always |  | 348×115 | 235×291 |
| Prawn to be Wild Buttermilk fried prawns tossed in spicy mayo. PKR 1,9 | button | main | always |  | 348×115 | 235×291 |
| Korean Fried Wings 9 pcs. PKR 1,445 | button | main | always |  | 348×108 | 235×291 |
| Salsa Chicken Tacos Soft shell tacos, spicy grilled chicken, pineapple | button | main | always |  | 348×115 | 235×291 |
| Tangy Beef Tacos 3 soft shell tacos, beef tenderloin slices, tangy sau | button | main | always |  | 348×115 | 235×291 |
| Gambas Al Ajillo Succulent prawns in a garlicky chilli oil that you wi | button | main | always |  | 348×115 | 235×291 |
| Crab and Cheese Dip Freshly picked crab with lemon juice and homemade | button | main | always |  | 348×115 | 235×291 |
| Sesame Butter Beef Beef cooked in a sesame butter sauce. PKR 1,995 | button | main | always |  | 348×115 | 235×291 |
| Garden of Praha Mixed greens and grilled chicken topped with our in-ho | button | main | always |  | 348×115 | 235×291 |
| Quinoa, Cranberry and Feta Salad of quinoa, cranberries and feta chees | button | main | always |  | 348×115 | 235×291 |
| Roasted Chilis Grilled Chicken Grilled chicken with roasted chillies. | button | main | always |  | 348×115 | 235×291 |
| Moroccan Chicken Bowl Grilled chicken breast with full exotic Moroccan | button | main | always |  | 348×115 | 235×291 |
| Arugula Steak Grilled beef steak on a bed of beans and sweet potatoes, | button | main | always |  | 348×115 | 235×291 |
| Chimichurri Steak & Fries Thinly sliced tenderloin beef served with po | button | main | always |  | 348×115 | 235×291 |
| The Roulade Chicken Rolled and stuffed chicken roulade. PKR 2,045 | button | main | always |  | 348×115 | 235×291 |
| Nashville Chick & Boom Buttermilk fried chicken, coleslaw, sliced chee | button | main | always |  | 348×115 | 235×291 |
| Crispy Fried Chicken Crispy fried chicken burger. PKR 1,895 | button | main | always |  | 348×108 | 235×291 |
| Praha BeefSmash Smashed beef patty burger. PKR 2,095 | button | main | always |  | 348×108 | 235×291 |
| Creamy Tuscan Chicken Chicken in a creamy Tuscan-style sauce, filled i | button | main | always |  | 348×115 | 235×291 |
| Jalapeno Spice Chicken Classic grilled chicken with jalapeño, filled i | button | main | always |  | 348×115 | 235×291 |
| Creamy Grilled Tikka Grilled tikka-style chicken with creamy sauce, fi | button | main | always |  | 348×115 | 235×291 |
| Beef Tenderloin Cubes Meaty tenderloin cut cooked to perfect temperatu | button | main | always |  | 348×115 | 235×291 |
| Original Pesto Chicken Classic grilled chicken with a fusion of herbed | button | main | always |  | 348×115 | 235×291 |
| Korean Fried Chicken Classic fried chicken made with Korean BBQ sauce | button | main | always |  | 348×115 | 235×291 |
| Truffle Rigatoni Rigatoni pasta with truffle. PKR 2,195 | button | main | always |  | 348×108 | 235×291 |
| Cajun Parmesan Pasta with Cajun spices and parmesan. PKR 2,045 | button | main | always |  | 348×115 | 235×291 |
| Praha's Prawn Linguine Olive oil based spicy, tangy clear sauce, prawn | button | main | always |  | 348×115 | 235×291 |
| Creamy Tomato Rigatoni Rigatoni pasta with creamy sundried tomato, Ita | button | main | always |  | 348×115 | 235×291 |
| Buffalo Cheese Spaghetti pasta, grilled chicken made with our own chee | button | main | always |  | 348×115 | 235×291 |
| Chicken Mushroom & Truffle Oil Homemade white sauce, fresh mushrooms, | button | main | always |  | 348×115 | 235×291 |
| Praha's Pesto Homemade pesto sauce, mozzarella cheese, black olives, s | button | main | always |  | 348×115 | 235×291 |
| Classical Tuscany Tomato sauce, bresaola slice, jalapeños, mushrooms, | button | main | always |  | 348×115 | 235×291 |
| Margherita Tomato sauce, mozzarella and parmesan cheese, reggiano and | button | main | always |  | 348×115 | 235×291 |
| Pepperoni and Cheese - Pizza Tomato sauce, beef pepperoni, black olive | button | main | always |  | 348×115 | 235×291 |
| Old School Fajita Tomato sauce, creamy tikka chicken, black olives, ja | button | main | always |  | 348×115 | 235×291 |
| Okonomiyaki Fries Fries topped Japanese okonomiyaki-style. PKR 1,595 | button | main | always |  | 348×115 | 235×291 |
| Truffle Mushroom Cheese sauce, mushroom sauce, truffle oil. PKR 1,695 | button | main | always |  | 348×115 | 235×291 |
| Truffle Theory Sourdough Sourdough sandwich with truffle. PKR 2,345 | button | main | always |  | 348×108 | 235×291 |
| Ciabatta Feta & Spinach Ciabatta sandwich with feta and spinach. PKR 2 | button | main | always |  | 348×115 | 235×291 |
| Praha's Euro Club Sliced bread, grilled chicken, cheese, lettuce, toma | button | main | always |  | 348×115 | 235×291 |
| Praha's Tangy Chicken Ciabatta bread with grilled chicken, sambal mayo | button | main | always |  | 348×115 | 235×291 |
| Cubano Beef Cuban beef with mustard mayo, sliced beef, pickles and che | button | main | always |  | 348×115 | 235×291 |
| Chimichurri Croissant Beef Croissant filled with beef undercut and roc | button | main | always |  | 348×115 | 235×291 |
| The Cheesy Chicken Grilled chicken, cheese and homemade sauce. PKR 1,9 | button | main | always |  | 348×115 | 235×291 |
| Dynamite Chicken Brioche Fried chicken cubes, dynamite sauce, stuffed | button | main | always |  | 348×115 | 235×291 |
| Chocomelt Brownie Layers of chocolate brownie, chocolate fudge, vanill | button | main | always |  | 348×115 | 235×291 |
| Chocolate Dome Flourless Flourless Lindt dark chocolate brownie with i | button | main | always |  | 348×115 | 235×291 |
| Creme de la Creme Dulce de leche, vanilla ice cream slab and brownie c | button | main | always |  | 348×115 | 235×291 |
| Molten Skillet Cookie Warm cookie baked in a skillet with a molten cen | button | main | always |  | 348×115 | 235×291 |
| Banoffee Bananas, cream and toffee combined with buttery biscuit crumb | button | main | always |  | 348×115 | 235×291 |
| Tres Leches Sponge cake soaked in a mixture of condensed milk, evapora | button | main | always |  | 348×115 | 235×291 |
| Lotus Circus Signature Signature Lotus brownies with Lotus sauce, soft | button | main | always |  | 348×115 | 235×291 |
| Classic Tiramisu Classic Italian dessert of coffee-soaked sponge layer | button | main | always |  | 348×115 | 235×291 |
| Apple Cinnamon - French Toast Battered cinnamon bread topped with crea | button | main | always |  | 348×115 | 235×291 |
| Nutella - French Toast Battered bread, topped with Nutella, cream, hou | button | main | always |  | 348×115 | 235×291 |
| Lotus Pancake Fluffy pancakes topped with Lotus sauce, Lotus biscuit c | button | main | always |  | 348×115 | 235×291 |
| Matcha Spanish Latte Matcha whisked with steamed milk and sweetened co | button | main | always |  | 348×115 | 235×291 |
| Praha's Special Hot Chocolate Rich hot chocolate, Praha's house specia | button | main | always |  | 348×115 | 235×291 |
| Christmas Cookie Latte Lotus spread, cream, condensed milk, chocolate | button | main | always |  | 348×115 | 235×291 |
| Americano Espresso diluted with hot water. PKR 625 | button | main | always |  | 348×108 | 235×291 |
| Caffe Mocha Espresso with chocolate and steamed milk. PKR 795 | button | main | always |  | 348×115 | 235×291 |
| Honeycomb Iced Latte Iced latte flavoured with honeycomb. PKR 945 | button | main | always |  | 348×115 | 235×291 |
| Vietnamese Iced Coffee Strong coffee sweetened with condensed milk, se | button | main | always |  | 348×115 | 235×291 |
| Iced Americano Espresso with cold water over ice. PKR 725 | button | main | always |  | 348×108 | 235×291 |
| Iced Mocha Espresso, chocolate and milk over ice. PKR 895 | button | main | always |  | 348×115 | 235×291 |
| Praha's Vanilla Espresso Iced espresso with vanilla. PKR 945 | button | main | always |  | 348×108 | 235×291 |
| Hazelnut Frappe Blended iced coffee with hazelnut flavour. PKR 895 | button | main | always |  | 348×115 | 235×291 |
| Affogato Vanilla ice cream topped with a shot of hot espresso. PKR 895 | button | main | always |  | 348×115 | 235×291 |
| Iced Latte Espresso with cold milk over ice. PKR 845 | button | main | always |  | 348×108 | 235×291 |
| Iced Caramel Macchiato Espresso and milk over ice with caramel. PKR 89 | button | main | always |  | 348×115 | 235×291 |
| Iced Spanish Latte Iced latte made with sweetened condensed milk. PKR | button | main | always |  | 348×115 | 235×291 |
| Secret Mocha Praha's house-special iced mocha. PKR 1,045 | button | main | always |  | 348×108 | 235×291 |
| Ocean Blue Blue iced refresher drink. PKR 845 | button | main | always |  | 348×108 | 235×271 |
| Mineral Water - Large Large bottle of mineral water. PKR 275 | button | main | always |  | 348×108 | 235×271 |
| Mineral Water - Small Small bottle of mineral water. PKR 195 | button | main | always |  | 348×108 | 235×271 |
| Cucumber Cooler Chilled cucumber cooler. PKR 745 | button | main | always |  | 348×108 | 235×271 |
| Raspberry Iced Tea Iced tea flavoured with raspberry. PKR 795 | button | main | always |  | 348×108 | 235×271 |
| Strawberry Mango Cobbler Strawberry and mango refresher. PKR 895 | button | main | always |  | 348×108 | 235×271 |
| The Blue Butterfly Cooler Blue-coloured iced cooler. PKR 845 | button | main | always |  | 348×108 | 235×271 |
| Peach Iced Tea Iced tea flavoured with peach. PKR 745 | button | main | always |  | 348×108 | 235×271 |
| Fresh Lime Freshly squeezed lime drink. PKR 545 | button | main | always |  | 348×108 | 235×271 |
| Strawberry Cooler Chilled strawberry cooler. PKR 795 | button | main | always |  | 348×108 | 235×271 |
| Peach Cooler Chilled peach cooler. PKR 795 | button | main | always |  | 348×108 | 235×271 |
| Mint Lemonade Lemonade with fresh mint. PKR 745 | button | main | always |  | 348×108 | 235×271 |
| English Breakfast Tea Classic black tea. PKR 295 | button | main | always |  | 348×108 | 235×291 |
| Green Tea Green tea. PKR 195 | button | main | always |  | 348×108 | 235×291 |
| Cardamom Tea Tea infused with cardamom. PKR 295 | button | main | always |  | 348×108 | 235×291 |
| Doodh Patti Strong milk tea brewed with tea leaves, milk and sugar, So | button | main | always |  | 348×115 | 235×291 |
| Powered by | link | footer | always | navigates to `/` | 133×44 | 124×44 |
| More categories | button | main | 1440 only |  | hidden | 36×36 |

Role required: none (anonymous). Keyboard: links and buttons activate with Enter (buttons also Space); category chips are links to `#menu-<id>`; the item sheet is a Radix dialog (Esc closes; `tests/e2e/responsive.spec.ts` checks it).

## 7. Forms

not applicable (no form on this page)

## 8. States

| State | Widths | Final URL / note | H1 | Screenshots |
|---|---|---|---|---|
| default | 320, 390, 768, 1440 | /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [default-320.webp](../screenshots/customer/b-slug-menu/default-320.webp) (scaled 0.64, original 13941px tall), [default-390.webp](../screenshots/customer/b-slug-menu/default-390.webp) (scaled 0.64, original 13791px tall), [default-768.webp](../screenshots/customer/b-slug-menu/default-768.webp) (scaled 0.64, original 11389px tall), [default-1440.webp](../screenshots/customer/b-slug-menu/default-1440.webp) (scaled 0.51, original 11240px tall) |
| search | 390, 1440 | 200 /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [search-390.webp](../screenshots/customer/b-slug-menu/search-390.webp), [search-1440.webp](../screenshots/customer/b-slug-menu/search-1440.webp) |
| search-no-match | 390, 1440 | 200 /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [search-no-match-390.webp](../screenshots/customer/b-slug-menu/search-no-match-390.webp), [search-no-match-1440.webp](../screenshots/customer/b-slug-menu/search-no-match-1440.webp) |
| item-sheet | 390, 1440 | 200 /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [item-sheet-390.webp](../screenshots/customer/b-slug-menu/item-sheet-390.webp), [item-sheet-1440.webp](../screenshots/customer/b-slug-menu/item-sheet-1440.webp) |
| category-chip | 390, 1440 | 200 /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [category-chip-390.webp](../screenshots/customer/b-slug-menu/category-chip-390.webp), [category-chip-1440.webp](../screenshots/customer/b-slug-menu/category-chip-1440.webp) |
| small-cafe | 390, 1440 | 200 /b/chai-adda-1797458327910/menu | Chai Adda · Menu · 7 items | [small-cafe-390.webp](../screenshots/customer/b-slug-menu/small-cafe-390.webp), [small-cafe-1440.webp](../screenshots/customer/b-slug-menu/small-cafe-1440.webp) |
| new-cafe | 390, 1440 | 200 /b/bc-cafe-1797451831912/menu | Bc Cafe · Menu | [new-cafe-390.webp](../screenshots/customer/b-slug-menu/new-cafe-390.webp), [new-cafe-1440.webp](../screenshots/customer/b-slug-menu/new-cafe-1440.webp) |
| flags-off | 390, 1440 | 200 /b/cafe-praha/menu | Caffé Praha · Menu · 106 items | [flags-off-390.webp](../screenshots/customer/b-slug-menu/flags-off-390.webp) (scaled 0.64, original 13791px tall), [flags-off-1440.webp](../screenshots/customer/b-slug-menu/flags-off-1440.webp) (scaled 0.51, original 11240px tall) |
| offline-cached | 390 | 200 /b/cafe-praha/menu (after one online visit, reloaded with the network off; title: Menu · Caffé Praha · Mooko) | Caffé Praha · Menu · 106 items | [offline-cached-390.webp](../screenshots/customer/b-slug-menu/offline-cached-390.webp) (scaled 0.64, original 13791px tall) |

| State | What shows | Source |
|---|---|---|
| search | matches grouped by category with "<n> found" (state search: "salmon" → 2 dishes) | browser |
| no match | "No dishes match" / "Check the spelling or try a shorter word." / "Clear search" (state search-no-match) | browser, `menu-browser.tsx:335-343` |
| dietary chips | not rendered: the sample café has no dietary tags; chips appear only for tags present (`src/features/menu/diet.ts` `dietaryOptions`) | code, browser |
| empty menu (new café) | bar "Bc Cafe · Menu" with no count and no sections (state new-cafe) | browser |
| full (106 items, 17 categories) | default state | browser |
| missing or unpublished café, or restaurant status suspended/pending/archived | `notFound()` → café 404 "This page isn't available" (`src/app/b/[slug]/not-found.tsx`) | code `queries.ts:62, 116`, browser states restaurant-suspended, unknown-slug |
| subscription lapsed past grace, or subscription suspended | redirect to `/unavailable` | code `queries.ts:65-66, 117`, browser state subscription-lapsed |
| loading | `MenuSkeleton`: bar, chips and four rows (`page.tsx:57-91`) | code |
| offline | the service worker keeps the last copy of `/b/<slug>` and `/b/<slug>/menu` (network-first, 3.5 s timeout, 20 pages); the browser reload with the network off showed the saved page (state offline-cached). The Wi-Fi password is never cached (`/api/wifi`). | code `public/sw.js:106-125`, browser |

## 9. Data in

`getPublicRestaurant` (`src/features/public-page/queries.ts:46-117`): `restaurants` row by slug (`status = 'active'` and `is_published`, else **not found**), then `has_active_subscription` via `getEntitlement` (`src/lib/subscriptions/entitlement.ts`; fails closed), then RPCs `restaurant_wifi_ssid` and `restaurant_public_rating`; `"use cache"` with `cacheLife({ stale: 30, revalidate: 60, expire: 86400 })` and tags per slug and restaurant id, so an owner's change or a status change shows within about a minute unless an action revalidates the tag. `getPublicMenu(r.id)`: categories and items with prices (minor units), currency, photos, tags, availability, featured flags and badges (`src/features/menu/queries.ts`). `preconnect` to Cloudinary.

## 10. Data out and side effects

`Tracker` posts one anonymous view per page load and delegated clicks on `data-track` elements to `/api/events` (`src/features/engagement/components/tracker.tsx`; no cookies, no identifiers).

## 11. Roles

Everyone sees the same page; there is no role check.

## 12. Accessibility

Heading order (390): h1 "Caffé Praha · Menu · 106 items" → h2 "Featured" → h2 "Breakfast" → h2 "Small Plates" → h2 "Salads" → h2 "Mains" → h2 "Burger" → h2 "Chimney" → h2 "Pasta" → h2 "Pizza" → h2 "Loaded Fries" → h2 "Sandwiches" → h2 "Dessert" → h2 "French Toast" → h2 "Pancake" → h2 "Hot Coffee" → h2 "Cold Coffee" → h2 "Refreshers" → h2 "Tea".

Landmarks: main, header, nav "Menu categories", section "Featured", section "Breakfast", section "Small Plates", section "Salads", section "Mains", section "Burger", section "Chimney", section "Pasta", section "Pizza", section "Loaded Fries", section "Sandwiches", section "Dessert", section "French Toast", section "Pancake", section "Hot Coffee", section "Cold Coffee", section "Refreshers", section "Tea", footer.

Focus order (Tab from the top, 390, ring = computed outline or box-shadow on focus):

| # | Element | Name | Focus ring |
|---|---|---|---|
| 1 | a | Back to Caffé Praha | outline 1px #111111 @0.5 |
| 2 | button | Search the menu | outline 1px #111111 @0.5 |
| 3 | input | Search the menu | shadow #111111 @0.5 0px 0px 0px 3px, rgb |
| 4 | a | Breakfast | outline 1px #111111 @0.5 |
| 5 | a | Small Plates | outline 1px #111111 @0.5 |
| 6 | a | Salads | outline 1px #111111 @0.5 |
| 7 | a | Mains | outline 1px #111111 @0.5 |
| 8 | a | Burger | outline 1px #111111 @0.5 |
| 9 | a | Chimney | outline 1px #111111 @0.5 |
| 10 | a | Pasta | outline 1px #111111 @0.5 |
| 11 | a | Pizza | outline 1px #111111 @0.5 |
| 12 | a | Loaded Fries | outline 1px #111111 @0.5 |
| 13 | a | Sandwiches | outline 1px #111111 @0.5 |
| 14 | a | Dessert | outline 1px #111111 @0.5 |
| 15 | a | French Toast | outline 1px #111111 @0.5 |
| 16 | a | Pancake | outline 1px #111111 @0.5 |
| 17 | a | Hot Coffee | outline 1px #111111 @0.5 |
| 18 | a | Cold Coffee | outline 1px #111111 @0.5 |
| 19 | a | Refreshers | outline 1px #111111 @0.5 |
| 20 | a | Tea | outline 1px #111111 @0.5 |
| 21 | button | Scrambled Eggs with Mushroom & Truffle Oil Toasted | outline 2px #111111 |
| 22 | button | Salmon on Toast Smoked salmon, apple and celery sl | outline 2px #111111 |
| 23 | button | Nashville Chicken Tenders 4 chicken fingers in a s | outline 2px #111111 |
| 24 | button | Praha's Caesar Mixed greens, grilled chicken, crou | outline 2px #111111 |
| 25 | button | Crispy Beef Bowl Crispy beef tossed in home-made s | outline 2px #111111 |
| 26 | button | Praha BeefSmash Smashed beef patty burger. PKR 2,0 | outline 2px #111111 |
| 27 | button | Creamy Parmesan Chicken Classic grilled chicken wi | outline 2px #111111 |
| 28 | button | Cajun Parmesan Pasta with Cajun spices and parmesa | outline 2px #111111 |
| 29 | button | Spinach & Feta Tomato sauce, parmesan cheese, regg | outline 2px #111111 |
| 30 | button | Mexican Fries Not your regular loaded fries! Toppe | outline 2px #111111 |
| 31 | button | The Monster Fudge Three massive layers of chocolat | outline 2px #111111 |
| 32 | button | Lotus - French Toast Lotus sauce and whipped cream | outline 2px #111111 |
| 33 | button | Nutella Pancake Fluffy pancakes topped with Nutell | outline 2px #111111 |
| 34 | button | Blueberry Bourbon Matcha Iced matcha drink with bl | outline 2px #111111 |
| 35 | button | Strawberry Mango Cobbler Strawberry and mango refr | outline 2px #111111 |
| 36 | button | Scrambled Eggs with Mushroom & Truffle Oil Toasted | outline 2px #111111 |
| 37 | button | Healthy Granola Bowl Yogurt, seasonal fruits, home | outline 2px #111111 |
| 38 | button | Salmon Avocado Brioche Grilled brioche bread, smok | outline 2px #111111 |
| 39 | button | Breakfast Chick Croissant Grilled chicken and scra | outline 2px #111111 |
| 40 | button | Steak on Toast Grilled beef on toast with scramble | outline 2px #111111 |
| 41 | button | American Breakfast Grilled brioche bread, scramble | outline 2px #111111 |
| 42 | button | Old Town Omelet Egg stuffed with cheese, spinach a | outline 2px #111111 |
| 43 | button | Mediterranean Omelet Bell peppers, onion, mushroom | outline 2px #111111 |
| 44 | button | Salmon on Toast Smoked salmon, apple and celery sl | outline 2px #111111 |
| 45 | button | Prawn to be Wild Buttermilk fried prawns tossed in | outline 2px #111111 |

Contrast (text colour over the nearest solid background; text on images or gradients skipped), lowest first:

| Ratio | Pass AA | Text | Background | Size / weight | Sample | Uses |
|---|---|---|---|---|---|---|
| 4.97 | yes | #6B6B6B (--muted-foreground) | #F7F7F5 (--background) | 13px / 400 | Menu · 106 items | 20 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 600 | Small Plates | 16 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 13px / 400 | Toasted bread, scrambled eggs, mushroom sauce, tru | 136 |
| 5.33 | yes | #6B6B6B (--muted-foreground) | #FFFFFF (white / --card) | 12px / 600 | PKR | 121 |
| 14.8 | yes | #111111 (brand black / --foreground) | #C7F36B (brand lime) | 13px / 600 | Breakfast | 2 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 17px / 600 | Caffé Praha | 1 |
| 17.6 | yes | #111111 (brand black / --foreground) | #F7F7F5 (--background) | 20px / 700 | Featured | 18 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 17px / 600 | Scrambled Eggs with Mushroom & Truffle Oil | 121 |
| 18.88 | yes | #111111 (brand black / --foreground) | #FFFFFF (white / --card) | 16px / 700 | PKR 1,456 | 121 |

Controls under 44px in either dimension at 390: "Breakfast" 90×32, "Small Plates" 106×32, "Salads" 72×32, "Mains" 68×32, "Burger" 72×32, "Chimney" 86×32, "Pasta" 65×32, "Pizza" 64×32, "Loaded Fries" 111×32, "Sandwiches" 107×32, "Dessert" 79×32, "French Toast" 111×32, "Pancake" 84×32, "Hot Coffee" 98×32, "Cold Coffee" 104×32, "Refreshers" 99×32, "Tea" 53×32 (inline text links and controls with an invisible `hit-target` extension measure smaller than their tap area; see notes).

Reduced motion: no animation runs.

## 13. Performance

Server component page (the page file has no `"use client"`); client components only where sections 6-7 name them.

Largest contentful paint (local build, no throttling, first load): 390px 208 ms on span "Grilled brioche bread, smoked salmon, poached egg and guacam"; 1440px 280 ms on img "https://res.cloudinary.com/…".

Largest scripts loaded (encoded KB): 3bpfh95c-ol_i.js 72, 2ljnh9juvzgid.js 54, 159uqo7mb-fgu.js 43, 0-bv3-i-cdmfk.js 40, 0sr43olfo6l6t.js 35, 3s8rtw_40qwpw.js 31.

## 14. Tests

`tests/e2e/public-page.spec.ts` (menu), `tests/e2e/responsive.spec.ts` (Esc closes the item sheet; touch targets). Not covered: search folding, sale prices.

## 15. Known issues and open questions

- Category chips measure 32px tall at 390 (the comment says a 44px tap area is added around them).
- Unknown, unpublished and suspended cafés answer **HTTP 200** with the not-found content (browser: status 200 on `/b/no-such-cafe`), because `notFound()` runs inside a Suspense boundary after the response has started streaming. Search engines and link checkers see a normal page.
