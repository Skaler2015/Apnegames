<?php
/* PHP versions of the helpers in js/prelude.js. */
namespace SandRangoli;
function len($a){return count($a);}
function push(&$a,$x){$a[]=$x;}
function shift(&$a){array_shift($a);}
function unshift(&$a,$x){array_unshift($a,$x);}
function removeAt(&$a,$i){array_splice($a,$i,1);}
function fill($n,$v){return array_fill(0,$n,$v);}
function lists($n){return array_fill(0,$n,[]);}
function sortPairs(&$a){usort($a,fn($x,$y)=>($x[0]<=>$y[0])?:($x[1]<=>$y[1]));}
function rng($s){return (object)['s'=>((int)$s)&0xffffffff];}
function imul($a,$b){$a&=0xffffffff;$b&=0xffffffff;return ($a*($b&0xffff)+((($a*($b>>16))&0xffff)<<16))&0xffffffff;}
function rnd($r){
  $s=$r->s=($r->s+0x6D2B79F5)&0xffffffff;
  $t=imul($s^($s>>15),1|$s);
  $t=(($t+imul($t^($t>>7),61|$t))&0xffffffff)^$t;
  return (($t^($t>>14))&0xffffffff)/4294967296;
}
function qsin($x){return floor(sin($x)*1e9+.5)/1e9;}
function qcos($x){return floor(cos($x)*1e9+.5)/1e9;}
function qatan($y,$x){return floor(atan2($y,$x)*1e9+.5)/1e9;}
function qacos($x){return floor(acos(max(-1,min(1,$x)))*1e9+.5)/1e9;}
function rgb($h){return [hexdec(substr($h,1,2)),hexdec(substr($h,3,2)),hexdec(substr($h,5,2))];}
