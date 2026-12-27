# Layouts that work with the presenter

## Shorts (1080x1920)

Title at the top, chart between y 330 and 850, presenter below it, caption strip at y 1396 to 1620. In a scene title, ` | ` splits it into two lines.

`tall` areas are cut out of the normal 1920x1080 drawing: `box` is `[x, y, width, height]` there, and `y`, `w` and optional `x` say where it goes. The new height is `w * height / width`. Below a `w / width` of about 0.65, text gets too small for a phone.

With `"side": "left"`, the presenter moves over and x 550 to 1050, y 900 to 1385 is free for a second area.

| Scene type | Main area | Beside the presenter (`side: left`) |
|---|---|---|
| `temperature` | `[110,150,1030,720]` y 330 w 740 | `[1220,150,610,250]` y 930 w 500 x 550, `[1220,470,610,170]` y 1175 w 500 x 550 |
| `temperature`, no slider | `[60,150,1080,720]` y 330 w 800 | none, presenter in the middle |
| `study` (habits: wait, recall, ask, link, sort) | `[100,150,1080,560]` y 330 w 1000 | none, presenter in the middle |
| `fit` | `[115,150,1080,755]` y 330 w 740 | `[1255,195,560,290]` y 900 w 460 x 570, `[1255,515,560,290]` y 1148 w 460 x 570 |

For other types, find the boxes in the matching `projects/short-*` project, then make them smaller to fit the space above and check a still. Charts with a lot of small text, such as `list` and `lanes`, suit wide lessons better.

## Wide lessons (1920x1080)

The presenter stands in the bottom right corner, about x 1590 to 1910 from y 570 down. Captions move left to make room. `title`, `bars` and `rings` with `steps` need nothing else.

Every other scene type reaches that corner, so set `"room": true` on it. That shrinks the drawing to 83% and clears the corner. `new.mjs --from` does this for you; add it yourself on scenes you write. A `list` with short lines also fits without it.

A `talk` scene shows the presenter large in the middle under its title. Use one at the start and one at the end; in a lesson over three minutes, one more before a quiz or a new part keeps it lively.
