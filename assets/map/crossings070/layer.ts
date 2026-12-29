import type { Realm } from '../../../src/engine/realm.ts';
import type { SpanArt } from './span.ts';

// 路網切換時用新 Realm，不把舊存檔或未開放道路當成全開。初版路網完全不載入新畫法。
type Paint=CanvasRenderingContext2D;
export interface CrossingLayer {
  clearance(X:number,Y:number,size:number):((p:{x:number;y:number;w:number;h:number})=>boolean)|undefined;
  nearby(x:number,y:number):string[];
  water(g:Paint,art:SpanArt,X:number,Y:number,size:number):void;
  mask(g:Paint,X:number,Y:number,size:number):void;
  finish(g:Paint,art:SpanArt,X:number,Y:number,size:number):void;
}
export const crossingLayers=new WeakMap<Realm,CrossingLayer>();
