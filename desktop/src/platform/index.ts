import { invoke, isTauri } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import type { Config, Session } from '../core';
export interface State {widgetMode:'dashboard'|'pet';mode:'standard'|'mini';privacy:boolean;alwaysOnTop:boolean;autostart:boolean;contentProtected:boolean;shortcut:string;config:(Partial<Config>&{session?:Session|null})|null}
const defaults:State={widgetMode:'dashboard',mode:'standard',privacy:false,alwaysOnTop:true,autostart:false,contentProtected:false,shortcut:'Alt+H',config:null};
const key='offwork.desk.v2';
export const desktop=isTauri();
function fromStorage():State {try{return {...defaults,...JSON.parse(localStorage.getItem(key)||'{}')}}catch{return {...defaults}}}
export async function read():Promise<State>{return desktop?invoke('get_state'):fromStorage()}
export async function patch(change:Partial<State>):Promise<State>{
 if(desktop)return invoke('patch_state',{patch:change});
 const next={...fromStorage(),...change};localStorage.setItem(key,JSON.stringify(next));window.dispatchEvent(new CustomEvent('offwork-change',{detail:next}));return next;
}
export async function subscribe(fn:(state:State)=>void){
 if(desktop){await listen<State>('state-changed',e=>fn(e.payload));return}
 window.addEventListener('storage',e=>{if(e.key===key||e.key===null)fn(fromStorage())});window.addEventListener('offwork-change',e=>fn((e as CustomEvent<State>).detail));
}
export function settings(){if(desktop)return invoke('open_settings');const url=new URL(location.href);url.hash='settings';const opened=window.open(url,'offwork-settings','width=440,height=640');if(!opened)location.href=url.href;else opened.focus()}
export function drag(){if(desktop)return invoke('start_drag')}
export function tooltip(text:string){if(desktop)return invoke('update_tooltip',{text});document.title=text}
