/**
 * A card is 7 rows (photo, label, warmth, name, price, stock note, colors). Put this on the card's list item inside a
 * grid so every card in a row shares the row heights: names, prices and card bottoms line up across the row.
 * The grid itself must have no row gap (it would open up between every line of every card): space card rows apart
 * with bottom padding on the list item instead.
 */
export const CARD_ROWS = "row-span-7 grid grid-rows-subgrid gap-y-0";
/** A swipeable row of cards that still lines up (a grid flowing sideways, not flex). */
export const CARD_SCROLLER = "no-scrollbar grid grid-flow-col auto-cols-[46%] sm:auto-cols-[31%] lg:auto-cols-[23%] snap-x snap-mandatory gap-x-3 overflow-x-auto pb-2 md:gap-x-6";
