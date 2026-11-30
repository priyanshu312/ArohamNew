# Importing products from a CSV

Products → **Import CSV**. Pick a file, read what it says, then import.

Nothing is written until you press the import button, and imported products arrive
**switched off** (`is_active = false`), so you can check them before customers see them.

## Columns

One row per option a buyer can pick.

| Column | Needed | What it does |
| --- | --- | --- |
| `product` | yes | The listing name, e.g. `Baglamukhi Yantra`. Rows sharing this become **one listing with a picker**. |
| `category` | yes | Shop category: Yantra, Pendant, Mala, Vastu, Rudraksha, Bracelet, Idols… |
| `price_inr` | yes | Price in rupees. `2100` or `2,100` or `₹2,100`. |
| `photo_url` | yes | Link to the photo, e.g. `https://nakshra.in/images/products/....webp`. A pasted image is refused — it makes shop pages very slow. |
| `option` | when a product repeats | The choice in the picker, e.g. `Silver, 4 inch`. |
| `option_type` | no | What the picker asks, e.g. `Material & size`. |
| `item` | no | Full product name. Without it the name is `product – option`. |
| `mrp_inr` | no | Crossed-out price. Has to be at least the price. |
| `size`, `weight`, `material` | no | Shown in the product's details. |
| `short_desc`, `description` | no | Product text. |
| `stock` | no | Pieces available. Blank means 5. |
| `display_order` | no | Shop position; lower comes first. |

Extra columns are ignored, so the research sheet imports as it is: if the file has a
`dataset` column, only `Shop catalog` rows are read and the rest are reported as skipped.

## What it checks

Each row is checked before anything is written, and problems name the line, the column
and what to do:

- a missing or non-numeric price, an MRP below the price, stock that isn't a whole number
- a missing category or product name
- a missing photo link, a pasted image, or a link that isn't `https://`
- the same product and option twice in one file
- a product on several rows where a row has no option name
- a product name already on the shop (and a warning when the name is nearly the same)

Two things are **warnings**, not errors — the row still imports: a photo link that doesn't
open an image, and a name close to one already on the shop.

## What gets written

`rating` and `reviews` start at 0, badges are empty, and the image is stored as the link
you gave. Rows that share a `product` get `variant_group`/`variant_label`, which is what
makes the shop show them as one product with a picker.
