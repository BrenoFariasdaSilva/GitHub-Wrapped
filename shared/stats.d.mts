export interface Profile {login:string;name:string|null;avatarUrl:string;url:string;bio:string|null}
export interface Day {date:string;count:number;weekday:number}
export interface Count {name:string;count:number}
export interface Language {name:string;bytes?:number;repositories?:number;color:string;percent:number}
export interface Stats {languageBasis?:"repositories";profile:Profile;year:number;asOf:string;days:Day[];total:number;commitCount:number|null;activeDays:number;average:number;longestStreak:number;streakStart:string|null;streakEnd:string|null;currentStreak:number;months:Count[];weekdays:Count[];bestMonth:Count;bestDay:Count;stars:number;repositories:number;languages:Language[];rank:string|null;power:string;demo:boolean}
export const MONTHS:string[], WEEKDAYS:string[], DAY:number;
export function validLogin(v:unknown):v is string;
export function currentYear():number;
export function validYear(y:number,now?:Date):boolean;
export function bounds(year:number,now?:Date):{from:string;to:string};
export function fmt(n:number):string;
export function compact(n:number):string;
export function rankFor(n:number):string;
export function powerFor(n:number):string;
export function demoStats(year?:number,variant?:number,now?:Date):Stats;
export interface RawDay {date:string;contributionCount:number}
export interface Repository {stargazerCount?:number|null;languages?:{edges?:{size:number;node?:{name:string;color?:string|null}}[]}}
export function languageMix(repos:Repository[]):Language[];
export function summarize(args:{profile:Profile;rawDays:RawDay[];repos?:Repository[];commitCount?:number|null;year:number;now?:Date;demo?:boolean}):Stats;
