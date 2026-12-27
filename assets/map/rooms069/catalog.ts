import { roomArt } from '../roomart069/art.ts';
import type { Art } from './rooms.ts';
import boots from '../in-boots-broom.webp';
import books from '../in-book-pile.webp';
import press from '../in-book-press.webp';
import bench from '../in-door-bench.webp';
import rack from '../in-drying-rack.webp';
import dishes from '../in-hall-shelf.webp';
import jars from '../in-home-shelf.webp';
import ladles from '../in-ladle-board.webp';
import winch from '../in-loft-winch.webp';
import paper from '../in-paper-stacks.webp';
import rope from '../in-rope-ends.webp';
import sewing from '../in-sewing-basket.webp';
import shelf from '../in-shelf-a.webp';
import mail from '../in-slot-rack.webp';
import shoes from '../in-spare-boots.webp';
import wool from '../in-thread-rack.webp';
import basin from '../in-wash-basin.webp';
import barrel from '../prop-barrel.webp';
import crate from '../prop-crate.webp';
import net from '../prop-net.webp';
import anchor from '../prop-anchor.webp';
import hay from '../prop-haystack.webp';
import lantern from '../traces/hanging-lantern-iron.webp';
import cloak from '../traces/cloak-hook.webp';
import bales from '../traces/straw-bales.webp';
import quilt from '../traces/stool-blanket.webp';
import yarn from '../traces/dyed-yarn.webp';
import pots from '../traces/two-pots.webp';

const existing = {
  boots, books, press, bench, rack, dishes, jars, ladles, winch, paper, rope, sewing, shelf,
  mail, shoes, wool, basin, barrel, crate, net, anchor, hay, lantern, cloak, bales, quilt, yarn, pots,
};
export const catalog: Record<Art, { url: string; foot: number }> = {
  ...Object.fromEntries(Object.entries(existing).map(([id,url]) => [id,{ url, foot:.95 }])) as Record<keyof typeof existing, { url:string; foot:number }>,
  ...roomArt,
};
