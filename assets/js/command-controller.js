import {CONFIG,GESTURES} from './config.js';
// Pure deterministic state machine. A fresh neutral is required after arm, stop or movement change.
export class CommandController{
 constructor(emit=()=>{},cfg=CONFIG){this.emit=emit;this.cfg=cfg;this.armed=false;this.active=null;this.candidate=null;this.since=0;this.invalid=null;this.ready=false;this.stopHeld=false;}
 arm(){this.armed=true;this.ready=false;this.active=null;this.candidate=null;this.invalid=null;this.stopHeld=false;}
 stop(reason,force=false){const send=force||this.active!==null;this.active=null;this.ready=false;this.candidate=null;this.invalid=null;if(send)this.emit('DETENER',reason);}
 disarm(reason){this.stop(reason);this.armed=false;}
 update(command,now,reason=''){
  if(command==='DETENER'){if(this.armed&&!this.stopHeld){this.stop(reason||'STOP',true);this.stopHeld=true;}return;}
  this.stopHeld=false;
  if(!this.armed)return;
  if(command==='NEUTRO'){if(this.active)this.stop('Vuelta a neutral');this.invalid=null;this.candidate=null;this.ready=true;return;}
  if(!GESTURES.includes(command)) {this.candidate=null; if(this.invalid===null)this.invalid=now;if(now-this.invalid>=this.cfg.loss&&(this.ready||this.active))this.stop(reason||'Seguimiento perdido',true);return;}
  this.invalid=null;
  if(this.active){if(this.active!==command)this.stop('Cambio de movimiento',true);return;}
  if(!this.ready)return;
  if(this.candidate!==command){this.candidate=command;this.since=now;return;}
  if(now-this.since>=this.cfg.stability){this.active=command;this.ready=false;this.candidate=null;this.emit(command,'Gesto estable');}
 }
}
