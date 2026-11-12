/*
 * The knobs on how big things are drawn, in one place to turn them.
 */

/* A product is drawn the bigger the more is made from it, all the way
   down: as one more than that, to this power. At 0.55 a product with
   nothing under it is 1×, three under it about 2.1×, fifteen 4.6×. Higher
   and the great branch points stand out the more; towards 0, all alike.
   The picture is meant to be zoomed into: the great branch points read
   from afar, the ends of the branches close up. */
export const SIZE_EXPONENT = 0.50;
// Milk, the circle at the root, this many times what that makes it.
export const MILK = 2;

/* The world's most made and best known cheeses (see famous-cheeses.json)
   this many times bigger; the top ten and the top fifty more so again. */
export const FAME = 1.8;
export const FAME_TOP_10 = 2;
export const FAME_TOP_50 = 1.5;
/* On a type's table: its most significant cheeses a little bigger, its
   outliers a little smaller (see build/tables.ts); the famous as FAME. */
export const STANDING = { famous: FAME, pick: 1.35, outlier: 0.85 };

// How big the cards of processing steps on the arrows are drawn, 1 the size they were first made at.
export const CARD_SIZE = 1.5;

/* How thick any arrow is at the least, in the picture's units, so every
   small arrow is the same, cards on it or not (see leastWeight in
   layout/sizes.ts). */
export const ARROW_LEAST = 2.7;

/* At what zoom things show (see shownAt in render/canvas.ts): once they
   are this many pixels on the screen. Words once their letters are this
   tall; a photograph once it is this wide; a speech bubble, and a flag
   in the toolbar with it, once it is this tall, big enough to see and
   press. */
export const SHOWN = { text: 2.5, photo: 6, bubble: 8 };

/* A pill's toolbar (see toolbar.ts), a row over it that the layout keeps
   clear: its items, a speech bubble so wide and so high, its tail so
   long, in a little more than a fifteenth of the pill's height; so far
   apart; their tails' tips so far off the pill's top; its sections so far
   apart; each section's header over it in letters so high, with so much
   room kept for it over the row; and a caption, as a flag's country's
   name, under its item, on two lines at most, in letters so high at most,
   in the room the bubbles' tails take and so much more, kept under a row
   with captions. */
export const BUBBLE = { r: 1.3 / 15, w: 3, h: 2.1, tail: 0.6, between: 0.35, clear: 0.4, sectionGap: 2.4, header: 1, headerFont: 0.6, captionFont: 0.38, names: 0.4 };
