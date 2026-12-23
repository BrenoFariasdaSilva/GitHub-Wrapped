import type {Stats} from './stats.mjs';
export interface Theme {id:string;name:string;bg:string;panel:string;fg:string;muted:string;accent:string;second:string;third:string}
export interface Size {id:string;name:string;ratio:string;width:number;height:number}
export const THEMES:Theme[], STYLES:string[], SIZES:Size[];
export function escapeXml(v:unknown):string;
export function cardSvg(s:Stats,style?:string,theme?:string,size?:string,avatar?:string):string;
