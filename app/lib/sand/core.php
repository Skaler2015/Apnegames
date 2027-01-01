<?php
/* GENERATED from js/core.js by tools/build.js. Do not edit here. */
namespace SandRangoli;
require_once __DIR__.'/prelude.php';

const VERSION=6;
const HOPPER=1200;
const G=88;
const N=7744;
const BW=320;
const LOOP=778.24;
const S1=389.12;
const COLS=200;
const SLIDE=15;
const FLY=15;
const STUCK=54;
const PI2=6.283185307;
const NECK=160;
const NECKW=9;
function depthOf($cap){ return max(3,ceil($cap*1.1/COLS)); }
function create($lv,$capUp,$spUp,$relax,$limit){
$q=lists(5);
for($k=0;$k<4;$k++){ for($i=0;$i<len($lv->q[$k]);$i++){ $b=$lv->q[$k][$i]; push($q[$k],(object)['c'=>$b->c,'need'=>$b->need,'n'=>0,'got'=>0,'hid'=>$b->hid,'lock'=>$b->lock,'au'=>$b->au,'id'=>$k*100+$i,'link'=>$b->link,'any'=>$b->any]); } }
$hard=fill(N,0);
for($i=0;$i<len($lv->hard);$i++){ $hard[$lv->hard[$i]]=1; }
for($i=0;$i<len($lv->ice);$i++){ $hard[$lv->ice[$i]]=2; }
for($i=0;$i<len($lv->vault);$i++){ $hard[$lv->vault[$i]]=3; }
$bm=[];
for($i=0;$i<len($lv->bombs);$i++){ push($bm,[$lv->bombs[$i][0],$lv->bombs[$i][1]]); }
for($k=0;$k<4;$k++){ if(len($q[$k])>0){ $q[$k][0]->hid=0; } }
return (object)['iceN'=>$lv->iceN,'key'=>$lv->key,'bombs'=>$bm,'loose'=>$lv->loose,'zen'=>$lv->zen,'act'=>fill(G,0),'tick'=>0,'grid'=>copy($lv->grid),'hard'=>$hard,'hit'=>[],'belt'=>lists(COLS),'off'=>0,'fall'=>[],'buf'=>[],'fly'=>[],'q'=>$q,'nq'=>$lv->nq,'slide'=>fill(5,0),'cap'=>$lv->cap+$capUp,'sp'=>LOOP/252*(1+$spUp*0.08),'filt'=>0,'slow'=>0,'over'=>0,'peak'=>0,'stuck'=>0,'done'=>0,'relax'=>$relax,'limit'=>$limit,'acts'=>0,'used'=>0,'combo'=>0,'best'=>0,'last'=>-999,'pts'=>0,'au'=>0];
}
function beltCount($st){ $n=0; for($i=0;$i<COLS;$i++){ $n=$n+len($st->belt[$i]); } return $n; }
function occupancy($st){ return beltCount($st)+len($st->fall)+len($st->buf); }
function slots($st){ $o=[]; for($k=0;$k<$st->nq;$k++){ push($o,$k); } if(len($st->q[4])>0||$st->slide[4]>0){ push($o,4); } return $o; }
function wants($st,$c){
for($k=0;$k<5;$k++){ if(len($st->q[$k])>0){ $b=$st->q[$k][0]; if($b->lock==0&&$b->n<$b->need&&($b->c==$c||$b->any==1)){ return true; } } }
return false;
}
function tally($st,$nc){
$t=fill($nc,0);
for($i=0;$i<N;$i++){ if($st->grid[$i]>=0){ $t[$st->grid[$i]]=$t[$st->grid[$i]]+1; } }
for($i=0;$i<COLS;$i++){ for($j=0;$j<len($st->belt[$i]);$j++){ $t[$st->belt[$i][$j]]=$t[$st->belt[$i][$j]]+1; } }
for($i=0;$i<len($st->fall);$i++){ $t[$st->fall[$i][0]]=$t[$st->fall[$i][0]]+1; }
for($i=0;$i<len($st->buf);$i++){ $t[$st->buf[$i][0]]=$t[$st->buf[$i][0]]+1; }
for($i=0;$i<len($st->fly);$i++){ $t[$st->fly[$i][1]]=$t[$st->fly[$i][1]]+1; }
return $t;
}
function feed($st){
$dp=depthOf($st->cap);$n=0;$w=min(len($st->buf),$st->cap-beltCount($st));$i0=floor((NECK-NECKW-$st->off)/LOOP*COLS+COLS*2+1);$m=floor(2*NECKW/LOOP*COLS);
for($d=0;$d<$m&&$n<$w;$d++){ $c=($i0+$m-1-$d)%COLS; while($n<$w&&len($st->belt[$c])<$dp){ push($st->belt[$c],$st->buf[$n][0]); $n=$n+1; } }
return $n;
}
function slideTicks($i){ return 4+floor(abs($i+0.5-G/2)*0.3); }
function fallTicks($i,$j){ return floor(8+sqrt((G-$j)/2+6)*4.5)+slideTicks($i); }
function drop($st,$k){ $i=$k%G;$j=floor($k/G); push($st->fall,[$st->grid[$k],0,$st->tick+fallTicks($i,$j)]); $st->grid[$k]=-1; $st->hard[$k]=0; $st->act[$i]=1; }
function openVault($st){ $st->key=-1; for($i=0;$i<N;$i++){ if($st->hard[$i]==3){ $st->hard[$i]=0; } } }
function melt($st){ $st->iceN=0; for($i=0;$i<N;$i++){ if($st->hard[$i]==2){ $st->hard[$i]=0; } } }
function supply($st){
if(len($st->fly)>0||len($st->fall)>0){ return true; }
for($k=0;$k<5;$k++){ if($st->slide[$k]>0){ return true; } }
for($i=0;$i<N;$i++){ if($st->grid[$i]>=0&&$st->hard[$i]<2&&wants($st,$st->grid[$i])){ return true; } }
for($i=0;$i<COLS;$i++){ for($m=0;$m<len($st->belt[$i]);$m++){ if(wants($st,$st->belt[$i][$m])){ return true; } } }
for($i=0;$i<len($st->buf);$i++){ if(wants($st,$st->buf[$i][0])){ return true; } }
return false;
}
function hazards($st,$ev){
if($st->loose==1&&$st->tick%2==0){
$any=0;
for($i=0;$i<G;$i++){ if($st->act[$i]==1){ $mv=0; for($j=G-1;$j>0;$j--){ $k=$j*G+$i; if($st->grid[$k]<0&&$st->grid[$k-G]>=0){ $st->grid[$k]=$st->grid[$k-G]; $st->grid[$k-G]=-1; $mv=1; } } $st->act[$i]=$mv; $any=$any+$mv; } }
if($any>0){ push($ev,['slide',0,0,0]); }
}
if($st->key>=0&&$st->grid[$st->key]<0){ openVault($st); push($ev,['key',0,0,0]); }
if(len($st->bombs)>0&&$st->acts>0){
$keep=[];
for($b=0;$b<len($st->bombs);$b++){
$k=$st->bombs[$b][0];$t=$st->bombs[$b][1]-1;
if($st->grid[$k]<0){ continue; }
if($t>0){ push($keep,[$k,$t]); continue; }
$x=$k%G;$y=floor($k/G);$n=0;
for($j=max(0,$y-9);$j<=min(G-1,$y+9);$j++){ for($i=max(0,$x-9);$i<=min(G-1,$x+9);$i++){ if(($i-$x)*($i-$x)+($j-$y)*($j-$y)<=81&&$st->grid[$j*G+$i]>=0&&$st->hard[$j*G+$i]<2){ drop($st,$j*G+$i); $n=$n+1; } } }
push($ev,['boom',$k,$n,0]);
}
$st->bombs=$keep;
}
if(($st->iceN>0||$st->key>=0)&&$st->tick%30==0&&!supply($st)){ melt($st); openVault($st); push($ev,['melt',0,0,0]); }
}
function debit($st,$c){
$bk=-1;$bi=-1;
for($k=0;$k<5;$k++){ for($j=0;$j<len($st->q[$k]);$j++){ if($j>$bi&&$st->q[$k][$j]->any==0&&$st->q[$k][$j]->c==$c&&$st->q[$k][$j]->n<$st->q[$k][$j]->need){ $bi=$j; $bk=$k; } } }
$st->q[$bk][$bi]->need=$st->q[$bk][$bi]->need-1;
if($st->q[$bk][$bi]->need==0&&$bi>0){ $l=$st->q[$bk][$bi]->link; removeAt($st->q[$bk],$bi); if($l>0){ for($k=0;$k<5;$k++){ for($j=0;$j<len($st->q[$k]);$j++){ if($st->q[$k][$j]->link==$l){ $st->q[$k][$j]->link=0; } } } } }
}
function takes($st,$b,$c,$k){
if($b->any==0){ return $b->c==$c; }
if($st->zen==1){ return true; }
for($m=0;$m<5;$m++){ if($m!=$k&&len($st->q[$m])>0&&$st->q[$m][0]->any==0&&$st->q[$m][0]->lock==0&&$st->q[$m][0]->c==$c&&$st->q[$m][0]->n<$st->q[$m][0]->need){ return false; } }
return true;
}
function scratch($st,$u,$v,$r){
$out=[];$room=HOPPER-len($st->fall)-len($st->buf);
if($st->over!=0){ return $out; }
$j0=max(0,floor($v-$r));$j1=min(G-1,floor($v+$r));$i0=max(0,floor($u-$r));$i1=min(G-1,floor($u+$r));
for($j=$j0;$j<=$j1;$j++){ for($i=$i0;$i<=$i1;$i++){
$k=$j*G+$i;$c=$st->grid[$k];$dx=$i+0.5-$u;$dy=$j+0.5-$v;
if($c<0||$dx*$dx+$dy*$dy>$r*$r){ continue; }
if($st->filt>$st->tick&&!wants($st,$c)){ continue; }
if($st->hard[$k]>1){ if(len($out)==0){ push($out,[$k,$c,3]); } continue; }
if($st->hard[$k]==1){ $st->hard[$k]=0; push($st->hit,[$k,$st->tick+18]); push($out,[$k,$c,1]); continue; }
$skip=false;
for($h=0;$h<len($st->hit);$h++){ if($st->hit[$h][0]==$k&&$st->hit[$h][1]>$st->tick){ $skip=true; } }
if($skip){ continue; }
if($room<=0){ push($out,[$k,$c,2]); return $out; }
$room=$room-1;
drop($st,$k);
push($out,[$k,$c,0]);
if($k==$st->key){ openVault($st); push($out,[$k,$c,4]); }
for($h=0;$h<len($st->bombs);$h++){ if($st->bombs[$h][0]==$k){ removeAt($st->bombs,$h); push($out,[$k,$c,5]); break; } }
} }
if(len($out)>0){ $st->acts=$st->acts+1; }
return $out;
}
function step($st){
$ev=[];
if($st->over!=0){ return $ev; }
$st->tick=$st->tick+1;
$st->off=$st->off+($st->slow>$st->tick?$st->sp*0.5:$st->sp);
if($st->off>=LOOP){ $st->off=$st->off-LOOP; }
if(len($st->fall)>0){
$keep=[];
for($i=0;$i<len($st->fall);$i++){ if($st->fall[$i][2]>$st->tick){ push($keep,$st->fall[$i]); }else{ push($st->buf,[$st->fall[$i][0]]); } }
$st->fall=$keep;
}
if(len($st->buf)>0){
$n=feed($st);
if($n>0){ push($ev,['drop',$n,$st->buf[0][0],0]); $keep=[]; for($i=$n;$i<len($st->buf);$i++){ push($keep,$st->buf[$i]); } $st->buf=$keep; }
}
if(len($st->hit)>0){ $keep=[]; for($i=0;$i<len($st->hit);$i++){ if($st->hit[$i][1]>$st->tick){ push($keep,$st->hit[$i]); } } $st->hit=$keep; }
hazards($st,$ev);
$sl=slots($st);$nb=len($sl);$hw=BW/$nb*0.42;
for($i=0;$i<COLS;$i++){
if(len($st->belt[$i])==0){ continue; }
$s=$st->off+$i*LOOP/COLS;
if($s>=LOOP){ $s=$s-LOOP; }
if($s<S1||$s>=S1+BW){ continue; }
$x=BW-($s-S1);
for($z=0;$z<$nb;$z++){
$k=$sl[$z];
if(len($st->q[$k])==0||$st->slide[$k]>0||abs($x-($z+0.5)/$nb*BW)>$hw){ continue; }
$b=$st->q[$k][0];
if($b->lock>0){ continue; }
for($m=len($st->belt[$i])-1;$m>=0&&$b->n<$b->need;$m--){
$c=$st->belt[$i][$m]; if(takes($st,$b,$c,$k)){ removeAt($st->belt[$i],$m); $b->n=$b->n+1; if($b->any==1&&$st->zen==0){ debit($st,$c); } push($st->fly,[$b->id,$c,$st->tick+FLY]); push($ev,['take',$k,$c,$x]); }
}
}
}
if(len($st->fly)>0){
$keep=[];
for($i=0;$i<len($st->fly);$i++){
if($st->fly[$i][2]>$st->tick){ push($keep,$st->fly[$i]); }
else{ for($k=0;$k<5;$k++){ for($m=0;$m<len($st->q[$k]);$m++){ if($st->q[$k][$m]->id==$st->fly[$i][0]){ $st->q[$k][$m]->got=$st->q[$k][$m]->got+1; } } } }
}
$st->fly=$keep;
}
for($k=0;$k<5;$k++){
if($st->slide[$k]>0){ $st->slide[$k]=$st->slide[$k]-1; continue; }
if(len($st->q[$k])==0){ continue; }
$b=$st->q[$k][0];
$b->hid=0;
if($b->got<$b->need){ continue; }
if($b->link>0){ $p=-1; for($m=0;$m<5;$m++){ if($m!=$k&&len($st->q[$m])>0&&$st->q[$m][0]->link==$b->link&&$st->q[$m][0]->got>=$st->q[$m][0]->need&&$st->slide[$m]==0){ $p=$m; } } if($p<0){ continue; } $st->q[$p][0]->link=0; $b->link=0; }
shift($st->q[$k]);
$st->slide[$k]=SLIDE;
$st->done=$st->done+1;
$st->combo=($st->tick-$st->last<240?min(5,$st->combo+1):1);
$st->last=$st->tick;
$st->best=max($st->best,$st->combo);
$st->pts=$st->pts+$b->need*10*$st->combo;
if($b->au==1){ $st->au=$st->au+1; }
for($m=0;$m<5;$m++){ if($m!=$k&&len($st->q[$m])>0&&$st->q[$m][0]->lock>0){ $st->q[$m][0]->lock=$st->q[$m][0]->lock-1; } }
if(len($st->q[$k])>0){ $st->q[$k][0]->hid=0; }
push($ev,['box',$k,$b->c,$st->combo]);
if($st->iceN>0){ $st->iceN=$st->iceN-1; if($st->iceN==0){ melt($st); push($ev,['melt',0,0,0]); } }
}
$left=0;$open=0;$lk=-1;
for($k=0;$k<5;$k++){ if(len($st->q[$k])>0){ $left=$left+1; if($st->q[$k][0]->lock==0){ if($st->q[$k][0]->got<$st->q[$k][0]->need||$st->q[$k][0]->link==0){ $open=$open+1; } }else if($lk<0||$st->q[$k][0]->lock<$st->q[$lk][0]->lock){ $lk=$k; } } }
if($left==1&&$st->zen==0&&len($st->q[4])==1&&$st->q[4][0]->any==1&&len($st->fly)==0){ shift($st->q[4]); $left=0; }
if($left==0){ $st->over=1; push($ev,['win',0,0,0]); return $ev; }
if($open==0){ if($lk>=0){ $st->q[$lk][0]->lock=0; }else{ for($k=0;$k<5;$k++){ if(len($st->q[$k])>0){ $st->q[$k][0]->link=0; } } } }
$n=beltCount($st);
$st->peak=max($st->peak,$n/$st->cap);
if($st->limit>0&&$st->tick>=$st->limit){ $st->over=3; push($ev,['time',0,0,0]); return $ev; }
$jam=false;
if($n>=$st->cap&&len($st->fly)==0){
$jam=true;
for($k=0;$k<5;$k++){ if($st->slide[$k]>0){ $jam=false; } }
for($i=0;$i<COLS&&$jam;$i++){ for($m=0;$m<len($st->belt[$i]);$m++){ if(wants($st,$st->belt[$i][$m])){ $jam=false; } } }
}
$st->stuck=($jam?$st->stuck+1:0);
if($st->stuck>STUCK){
$st->stuck=0;
if($st->relax==1){ sweep($st); push($ev,['sweep',0,0,0]); }else{ $st->over=2; push($ev,['jam',0,0,0]); }
}
return $ev;
}
function sweep($st){
$moved=0;
for($i=0;$i<COLS;$i++){
for($m=0;$m<len($st->belt[$i]);$m++){
$c=$st->belt[$i][$m];$bk=-1;$bi=9999;
for($k=0;$k<5;$k++){ for($j=0;$j<len($st->q[$k])&&$j<$bi;$j++){ if($st->q[$k][$j]->n<$st->q[$k][$j]->need&&($st->q[$k][$j]->any==1?$st->zen==1:$st->q[$k][$j]->c==$c)){ $bi=$j; $bk=$k; } } }
$st->q[$bk][$bi]->n=$st->q[$bk][$bi]->n+1;
$st->q[$bk][$bi]->got=$st->q[$bk][$bi]->got+1;
$moved=$moved+1;
}
$st->belt[$i]=[];
}
return $moved;
}
function sweepAll($st){
$moved=sweep($st);
while(len($st->buf)>0){ $keep=[]; for($i=0;$i<len($st->buf);$i++){ if($i<COLS){ push($st->belt[$i],$st->buf[$i][0]); }else{ push($keep,$st->buf[$i]); } } $st->buf=$keep; $moved=$moved+sweep($st); }
return $moved;
}
function beltColours($st,$nc){
$t=fill($nc,0);$o=[];
for($i=0;$i<COLS;$i++){ for($j=0;$j<len($st->belt[$i]);$j++){ $t[$st->belt[$i][$j]]=$t[$st->belt[$i][$j]]+1; } }
for($c=0;$c<$nc;$c++){ if($t[$c]>0){ push($o,[-$t[$c],$c]); } }
sortPairs($o);
return $o;
}
function reorder($st,$nc){
$o=beltColours($st,$nc);$used=fill(5,0);$n=0;
for($i=0;$i<len($o);$i++){
$bk=-1;$bi=9999;
for($k=0;$k<$st->nq;$k++){ if($used[$k]==0){ for($j=0;$j<len($st->q[$k])&&$j<$bi;$j++){ if($st->q[$k][$j]->c==$o[$i][1]&&$st->q[$k][$j]->n<$st->q[$k][$j]->need){ $bi=$j; $bk=$k; } } } }
if($bk>=0){ $b=$st->q[$bk][$bi]; $b->lock=0; $b->hid=0; removeAt($st->q[$bk],$bi); unshift($st->q[$bk],$b); $st->slide[$bk]=SLIDE; $used[$bk]=1; $n=$n+1; }
}
return $n;
}
function extraBox($st,$nc){
if(len($st->q[4])>0||$st->slide[4]>0){ return 0; }
$o=beltColours($st,$nc);
for($i=0;$i<len($o);$i++){
$bk=-1;$bi=9999;
for($k=0;$k<$st->nq;$k++){ for($j=0;$j<len($st->q[$k])&&$j<$bi;$j++){ if(($j>0||$st->q[$k][$j]->lock>0)&&$st->q[$k][$j]->c==$o[$i][1]&&$st->q[$k][$j]->n<$st->q[$k][$j]->need){ $bi=$j; $bk=$k; } } }
if($bk>=0){ $b=$st->q[$bk][$bi]; $b->lock=0; $b->hid=0; removeAt($st->q[$bk],$bi); push($st->q[4],$b); $st->slide[4]=SLIDE; if($bi==0){ $st->slide[$bk]=SLIDE; } return 1; }
}
return 0;
}
function magnet($st){
$bk=-1;$room=0;$out=[];
for($k=0;$k<5;$k++){ if(len($st->q[$k])>0&&$st->q[$k][0]->lock==0){ $b=$st->q[$k][0];$have=0; for($i=0;$i<N;$i++){ if($st->grid[$i]==$b->c&&$st->hard[$i]<2){ $have=$have+1; } } $w=min($have,$b->need-$b->n); if($w>$room){ $room=$w; $bk=$k; } } }
if($bk<0){ return $out; }
$b=$st->q[$bk][0];
for($i=N-1;$i>=0&&$room>0;$i--){ if($st->grid[$i]==$b->c&&$st->hard[$i]<2){ $st->grid[$i]=-1; $st->hard[$i]=0; $st->act[$i%G]=1; $b->n=$b->n+1; $room=$room-1; push($st->fly,[$b->id,$b->c,$st->tick+30]); push($out,[$i,$b->c,$bk]); } }
return $out;
}
function hammer($st){ $n=0; for($i=0;$i<N;$i++){ if(($st->hard[$i]==1||$st->hard[$i]==2)&&$st->grid[$i]>=0){ $n=$n+1; $st->hard[$i]=0; } } $st->iceN=0; return $n; }
function colourBomb($st){
$out=[];$s=choose($st,rng($st->tick),3.8,40);$room=min(400,HOPPER-len($st->fall)-len($st->buf));
if($s<0){ return $out; }
$c=$st->grid[$s];$todo=[$s];$seen=fill(N,0);$p=0;
$seen[$s]=1;
while($p<len($todo)&&len($out)<$room){
$k=$todo[$p];$x=$k%G; $p=$p+1;
drop($st,$k); push($out,[$k,$c,0]);
if($x>0&&$seen[$k-1]==0&&$st->grid[$k-1]==$c&&$st->hard[$k-1]<2){ $seen[$k-1]=1; push($todo,$k-1); }
if($x<G-1&&$seen[$k+1]==0&&$st->grid[$k+1]==$c&&$st->hard[$k+1]<2){ $seen[$k+1]=1; push($todo,$k+1); }
if($k>=G&&$seen[$k-G]==0&&$st->grid[$k-G]==$c&&$st->hard[$k-G]<2){ $seen[$k-G]=1; push($todo,$k-G); }
if($k<N-G&&$seen[$k+G]==0&&$st->grid[$k+G]==$c&&$st->hard[$k+G]<2){ $seen[$k+G]=1; push($todo,$k+G); }
}
return $out;
}
function claimUnit($st,$c){ for($k=0;$k<5;$k++){ if(len($st->q[$k])>0){ $b=$st->q[$k][0]; if($b->any==0&&$b->lock==0&&$b->c==$c&&$b->n<$b->need){ $b->n=$b->n+1; push($st->fly,[$b->id,$c,$st->tick+FLY]); return true; } } } return false; }
function instantFill($st){
$n=0;$keep=[];
for($i=0;$i<COLS;$i++){ for($m=len($st->belt[$i])-1;$m>=0;$m--){ if(claimUnit($st,$st->belt[$i][$m])){ removeAt($st->belt[$i],$m); $n=$n+1; } } }
for($i=0;$i<len($st->buf);$i++){ if(claimUnit($st,$st->buf[$i][0])){ $n=$n+1; }else{ push($keep,$st->buf[$i]); } }
$st->buf=$keep;
return $n;
}
function rainbow($st){
if(len($st->q[4])>0||$st->slide[4]>0||$st->zen==1){ return 0; }
push($st->q[4],(object)['c'=>-1,'need'=>260,'n'=>0,'got'=>0,'hid'=>0,'lock'=>0,'au'=>0,'id'=>1000+$st->tick,'link'=>0,'any'=>1]); $st->slide[4]=SLIDE; return 1;
}
function balanced($st,$nc){
$t=tally($st,$nc);$w=fill($nc,0);$a=0;$b=0;$ids=[];
for($k=0;$k<5;$k++){ for($j=0;$j<len($st->q[$k]);$j++){ $q=$st->q[$k][$j]; if($q->any==1){ push($ids,$q->id); $a=$a+$q->need-$q->got; }else{ $w[$q->c]=$w[$q->c]+$q->need-$q->got; } } }
if($st->zen==1){ for($c=0;$c<$nc;$c++){ $b=$b+$t[$c]; } return $a==$b; }
for($i=0;$i<len($st->fly);$i++){ for($j=0;$j<len($ids);$j++){ if($st->fly[$i][0]==$ids[$j]){ $t[$st->fly[$i][1]]=$t[$st->fly[$i][1]]-1; } } }
for($c=0;$c<$nc;$c++){ if($t[$c]!=$w[$c]){ return false; } }
return true;
}
function choose($st,$rr,$r,$tries){
$best=-99;$bk=-1;$rad=ceil($r);$w=[];$keep=fill(16,0);
for($c=0;$c<16;$c++){ $keep[$c]=(wants($st,$c)?1:-1.5); }
for($k=0;$k<N;$k++){ if($st->grid[$k]>=0&&$st->hard[$k]<2&&$keep[$st->grid[$k]]>0){ push($w,$k); } }
$nw=len($w);
if($nw==0){ return -1; }
for($t=0;$t<$tries;$t++){
$k=$w[floor(rnd($rr)*$nw)];$x=$k%G;$y=floor($k/G);$s=0;
for($b=-$rad;$b<=$rad;$b++){ for($a=-$rad;$a<=$rad;$a++){
if($a*$a+$b*$b>$r*$r||$x+$a<0||$y+$b<0||$x+$a>=G||$y+$b>=G){ continue; }
$c=$st->grid[($y+$b)*G+$x+$a];
if($c>=0&&$st->hard[($y+$b)*G+$x+$a]<2){ $s=$s+$keep[$c]; }
} }
if($s>$best){ $best=$s; $bk=$k; }
}
return $bk;
}
function solve($lv,$seed,$mode){
$st=create($lv,0,0,0,0);$rr=rng($seed);$r=($mode==2?2.1:3.8);$lf=($mode==1?0.45:0.6);$acts=[];
while($st->over==0&&$st->tick<24000){
if($st->tick%5==0){
$n=occupancy($st);$go=$n<$st->cap*$lf;
if(!$go&&$n<$st->cap&&len($st->fall)==0){ $go=true; for($i=0;$i<COLS&&$go;$i++){ for($m=0;$m<len($st->belt[$i]);$m++){ if(wants($st,$st->belt[$i][$m])){ $go=false; } } } }
if($go){ $k=choose($st,$rr,$r,24); if($k>=0){ push($acts,[$st->tick,$k]); scratch($st,$k%G+0.5,floor($k/G)+0.5,$r); } }
}
step($st);
}
return (object)['ok'=>($st->over==1?1:0),'r'=>$r,'acts'=>$acts,'ticks'=>$st->tick,'peak'=>floor($st->peak*1000+0.5)/1000,'why'=>($st->over==1?'solved':($st->over==2?'belt jam':'tick budget'))];
}
function replay($lv,$sol){
$st=create($lv,0,0,0,0);$i=0;
while($st->over==0&&$st->tick<24001){
while($i<len($sol->acts)&&$sol->acts[$i][0]==$st->tick){ $k=$sol->acts[$i][1]; scratch($st,$k%G+0.5,floor($k/G)+0.5,$sol->r); $i=$i+1; }
step($st);
}
return $st->over==1;
}
function compose($a,$seed,$d,$ch,$ease){
$r=rng($seed*131+7);$nc=len($a->pal);$cnt=fill($nc,0);$bag=[];
for($i=0;$i<N;$i++){ $cnt[$a->g[$i]]=$cnt[$a->g[$i]]+1; }
$calm=($d%7==6&&($ch==0||$ch==3));$mix=max(0.45,1-$d*0.02);$soft=max(0,1-$ease*0.12);
if($calm){ $mix=1; }
for($c=0;$c<$nc;$c++){
$m=max(1,floor($cnt[$c]/190+0.5));
for($i=0;$i<$m;$i++){
$key=$mix*($i+rnd($r))/$m*($m<4?0.6:1)+(1-$mix)*rnd($r);
push($bag,[$key,len($bag),$c,floor($cnt[$c]*($i+1)/$m)-floor($cnt[$c]*$i/$m)]);
}
}
sortPairs($bag);
$nq=($d>100&&!$calm&&rnd($r)<0.35?3:4);$q=lists(4);$hd=[];$gd=[];$gold=0;$lk=-9;
for($i=0;$i<len($bag);$i++){
$hid=0;$lock=0;$au=0;
if($i>=$nq&&!$calm){
if($d>=4&&rnd($r)<min(0.35,0.12+$d*0.01)*$soft){ $hid=1; }
if($d>=7&&rnd($r)<min(0.18,0.07+$d*0.004)*$soft&&$i-$lk>=($d<30?8:5)){ $lock=2+floor(rnd($r)*2); $lk=$i; }
}
if($d>=5&&$gold<2&&rnd($r)<0.05){ $au=1; $gold=$gold+1; }
push($q[$i%$nq],(object)['c'=>$bag[$i][2],'need'=>$bag[$i][3],'hid'=>$hid,'lock'=>$lock,'au'=>$au,'link'=>0,'any'=>0]);
}
if($d>=10&&!$calm){
$mk=fill(N,0);$m=min(5,1+floor($d/10));
for($i=0;$i<$m;$i++){ $x=5+rnd($r)*34;$y=5+rnd($r)*34;$s=3+rnd($r)*3; for($k=0;$k<N;$k++){ $dx=($k%G)/2-$x;$dy=floor($k/G)/2-$y; if($dx*$dx+$dy*$dy<$s*$s){ $mk[$k]=1; } } }
for($k=0;$k<N;$k++){ if($mk[$k]==1){ push($hd,$k); } }
}
if($d>=2){ $mk=fill(N,0);$n=0; while($n<10){ $k=floor(rnd($r)*N); if($mk[$k]==0){ $mk[$k]=1; push($gd,$k); $n=$n+1; } } }
$cap=max(680,1056-$d*16)-($ch==1?120:0)+($nq==3?120:0)+$ease*24;
$has=fill(5,0);$ice=[];$iceN=0;$vault=[];$key=-1;$bombs=[];$loose=0;
if($d>=12&&!$calm&&$ch<2&&$ease<9){ $has[$d%5]=1; if($d>=45){ $has[($d*3+1)%5]=1; } }
if($ch==2&&$ease<12){ $has=fill(5,1); $has[3]=0; }
if($ch==3||$has[3]==1){ $loose=1; $hd=[]; $gd=[]; $has[1]=0; $has[2]=0; $has[4]=0; }
$mk=fill(N,0);
if($has[1]==1){
$iceN=3+floor(rnd($r)*3);
for($b=0;$b<1+floor($d/40)&&$b<2;$b++){ $x=8+rnd($r)*28;$y=8+rnd($r)*28;$s=5+rnd($r)*3; for($k=0;$k<N;$k++){ $dx=($k%G)/2-$x;$dy=floor($k/G)/2-$y; if($dx*$dx+$dy*$dy<$s*$s&&$mk[$k]==0){ $mk[$k]=2; push($ice,$k); } } }
}
if($has[4]==1){
$w=11+rnd($r)*6;$h=9+rnd($r)*5;$x=3+rnd($r)*(38-$w);$y=3+rnd($r)*(38-$h);
for($k=0;$k<N;$k++){ $u=($k%G)/2;$v=floor($k/G)/2; if($u>=$x&&$u<$x+$w&&$v>=$y&&$v<$y+$h&&$mk[$k]==0){ $mk[$k]=3; push($vault,$k); } }
$key=floor(rnd($r)*N); while($mk[$key]!=0){ $key=floor(rnd($r)*N); }
}
if($has[2]==1){ for($b=0;$b<1+floor($d/50)&&$b<3;$b++){ $k=(8+floor(rnd($r)*72))*G+8+floor(rnd($r)*72); if($mk[$k]==0&&$k!=$key){ $mk[$k]=9; push($bombs,[$k,2100+floor(rnd($r)*1500)]); } } }
if($has[0]==1){ $n=0; for($w=1;$w<len($q[1])-1&&$n<2;$w=$w+2){ $c=floor(rnd($r)*($nq-1)); if(len($q[$c])>$w&&len($q[$c+1])>$w&&$q[$c][$w]->lock==0&&$q[$c+1][$w]->lock==0){ $n=$n+1; $q[$c][$w]->link=$n; $q[$c+1][$w]->link=$n; } } }
if(len($ice)+len($vault)>0){ $h2=[]; for($i=0;$i<len($hd);$i++){ if($mk[$hd[$i]]==0){ push($h2,$hd[$i]); } } $hd=$h2; }
return (object)['ice'=>$ice,'iceN'=>$iceN,'vault'=>$vault,'key'=>$key,'bombs'=>$bombs,'loose'=>$loose,'zen'=>0,'boss'=>($ch==2?1:0),'v'=>VERSION,'grid'=>$a->g,'pal'=>$a->pal,'cat'=>$a->cat,'cap'=>$cap,'nq'=>$nq,'q'=>$q,'hard'=>$hd,'gold'=>$gd,'d'=>$d,'ease'=>$ease];
}
function zenLevel($a){
$q=lists(4);
for($k=0;$k<4;$k++){ push($q[$k],(object)['c'=>-1,'need'=>N/4,'hid'=>0,'lock'=>0,'au'=>0,'link'=>0,'any'=>1]); }
return (object)['ice'=>[],'iceN'=>0,'vault'=>[],'key'=>-1,'bombs'=>[],'loose'=>0,'zen'=>1,'boss'=>0,'v'=>VERSION,'grid'=>$a->g,'pal'=>$a->pal,'cat'=>$a->cat,'cap'=>1056,'nq'=>4,'q'=>$q,'hard'=>[],'gold'=>[],'d'=>1,'ease'=>0,'ok'=>1,'score'=>0,'sol'=>(object)['ok'=>1,'r'=>3.8,'acts'=>[],'ticks'=>6000,'peak'=>0,'why'=>'zen']];
}
function build($a,$seed,$d,$ch){
$lv=compose($a,$seed,$d,$ch,0);$s=solve($lv,$seed,0);$t=0;
while($s->ok==0&&$t<15){ $t=$t+1; $lv=compose($a,$seed+$t*1013,$d,$ch,$t*3); $s=solve($lv,$seed+$t,$t%3); }
$lv->ok=$s->ok; $lv->sol=$s;
$sp=0;
for($k=0;$k<4;$k++){ for($i=0;$i<len($lv->q[$k]);$i++){ if($lv->q[$k][$i]->lock>0){ $sp=$sp+3; } $sp=$sp+$lv->q[$k][$i]->hid; } }
$sp=$sp+len($lv->bombs)*4+(len($lv->ice)+len($lv->vault))/150+$lv->boss*12;
$lv->score=floor(len($lv->pal)*4+$s->peak*30+$sp+len($lv->hard)/100+$s->ticks/500+($lv->nq==3?10:0)+(1056-$lv->cap)/24);
return $lv;
}
function canvas($cat){ return (object)['g'=>fill(N,0),'pal'=>[],'cat'=>$cat]; }
function each($a,$f,$c){ for($j=0;$j<G;$j++){ for($i=0;$i<G;$i++){ if($f(($i+0.5)/2,($j+0.5)/2)){ $a->g[$j*G+$i]=$c; } } } }
function el($a,$x,$y,$rx,$ry,$c){ each($a,fn($u,$v)=>(($u-$x)/$rx)*(($u-$x)/$rx)+(($v-$y)/$ry)*(($v-$y)/$ry)<=1,$c); }
function box($a,$x,$y,$w,$h,$c){ each($a,fn($u,$v)=>$u>$x&&$u<$x+$w&&$v>$y&&$v<$y+$h,$c); }
function inPoly($u,$v,$p){ $o=false;$n=len($p);$j=$n-2; for($i=0;$i<$n;$i=$i+2){ if(($p[$i+1]>$v)!=($p[$j+1]>$v)&&$u<($p[$j]-$p[$i])*($v-$p[$i+1])/($p[$j+1]-$p[$i+1])+$p[$i]){ $o=!$o; } $j=$i; } return $o; }
function poly($a,$p,$c){ each($a,fn($u,$v)=>inPoly($u,$v,$p),$c); }
function segD($u,$v,$x,$y,$x2,$y2){ $t=max(0,min(1,(($u-$x)*($x2-$x)+($v-$y)*($y2-$y))/(($x2-$x)*($x2-$x)+($y2-$y)*($y2-$y))));$dx=$u-$x-$t*($x2-$x);$dy=$v-$y-$t*($y2-$y); return $dx*$dx+$dy*$dy; }
function line($a,$x,$y,$x2,$y2,$w,$c){ each($a,fn($u,$v)=>segD($u,$v,$x,$y,$x2,$y2)<=$w*$w,$c); }
function inPetal($u,$v,$x,$y,$an,$l,$w){ $s=qsin($an);$k=qcos($an);$p=($u-$x)*$s-($v-$y)*$k;$q=($u-$x)*$k+($v-$y)*$s; if($p<=0||$p>=$l){ return false; } return abs($q)<$w*qsin(3.14159265*sqrt($p/$l)*sqrt($p/$l)); }
function petal($a,$x,$y,$an,$l,$w,$c){ each($a,fn($u,$v)=>inPetal($u,$v,$x,$y,$an,$l,$w),$c); }
function ri($r,$n){ return floor(rnd($r)*$n); }
function rf($r,$x,$y){ return $x+rnd($r)*($y-$x); }
const VIV=['#e0274f','#ffd046','#0f8b8d','#fff1dc','#7a2e8e','#ff7f3f','#4cb963','#214e9c','#ff8fb8','#7cc6fe','#8a4a22','#2ec4b6','#b8e986','#2b2140','#c9a6f5','#a8123a'];
const SKY=['#8fd3f5','#ffc27a','#2d2a6e','#ffd9b0','#bfe8f2','#5a2a82','#ff9a6b','#c9ecb0','#f7c6d9','#17324d','#ffe59a','#a9e5d3'];
const LEAF=['#2f9e44','#2c8c57','#6cbf3f','#14645a','#a3c93a'];
const WARM=['#e0274f','#ff7f3f','#ffc42e','#ff5d8f','#c8552b','#ffe066','#a8123a'];
const COOL=['#1677a8','#23898f','#7b3f98','#4cc5e0','#214e9c','#6d8fc0'];
const EARTH=['#8a4a22','#c8855b','#a8622e','#5a3420','#e2b07a'];
const PALE=['#fff6e0','#ffffff','#fde2c8','#e6f4ff'];
const DARK=['#2b2140','#3a1020','#123238','#40210f'];
function cdist($p,$q){ $a=rgb($p);$b=rgb($q);$m=($a[0]+$b[0])/2;$x=$a[0]-$b[0];$y=$a[1]-$b[1];$z=$a[2]-$b[2]; return sqrt((2+$m/256)*$x*$x+4*$y*$y+(2+(255-$m)/256)*$z*$z); }
function hue($a,$r,$ls){
$bd=-1;$bc=$ls[0];
for($t=0;$t<14;$t++){ $c=$ls[ri($r,len($ls))];$m=999; for($i=0;$i<len($a->pal);$i++){ $m=min($m,cdist($c,$a->pal[$i])); } if($m>150){ $bc=$c; $bd=$m; break; } if($m>$bd){ $bd=$m; $bc=$c; } }
if($bd<110){ for($t=0;$t<len(VIV);$t++){ $m=999; for($i=0;$i<len($a->pal);$i++){ $m=min($m,cdist(VIV[$t],$a->pal[$i])); } if($m>$bd){ $bd=$m; $bc=VIV[$t]; } } }
push($a->pal,$bc);
return len($a->pal)-1;
}
function hues($a,$r,$ls,$n){ for($i=0;$i<$n;$i++){ hue($a,$r,$ls); } }
function ringIn($u,$v,$k,$rad,$am,$ph,$ty){
$an=qatan($v-22,$u-22);$d=sqrt(($u-22)*($u-22)+($v-22)*($v-22));$w=qcos($k*$an+$ph);$q=$w;
if($ty==1){ $q=abs($w)*2-1; }
if($ty==2){ $q=($w>0?0.7:-0.7); }
if($ty==3){ $q=1-2*qacos($w)/3.14159265; }
return $d<$rad*(1+$am*$q)/(1+$am*0.4);
}
const FOLDS=[5,6,7,8,9,10,12,14,16];
function gMandala($r,$nc){
$a=canvas('mandala');$k=FOLDS[ri($r,9)];$nl=5+ri($r,4);$last=0;
hues($a,$r,VIV,$nc);
for($i=0;$i<$nl;$i++){
$c=ri($r,$nc); while($c==$last){ $c=ri($r,$nc); } $last=$c;
$rad=22.5*(1-$i/$nl)+0.8;$am=($i==$nl-1?0:rf($r,0.06,0.32));$ph=ri($r,2)*3.14159265;$ty=ri($r,4);$kk=(rnd($r)<0.25&&$k<9?$k*2:$k);
each($a,fn($u,$v)=>ringIn($u,$v,$kk,$rad,$am,$ph,$ty),$c);
if(rnd($r)<0.4&&$i<$nl-2&&$k<13){ $c2=ri($r,$nc);$dr=$rad*rf($r,0.74,0.9);$s=rf($r,1.2,2); if($c2!=$c){ for($t=0;$t<$k;$t++){ $an=($t+0.5)*PI2/$k; el($a,22+$dr*qcos($an),22+$dr*qsin($an),$s,$s,$c2); } $last=(rnd($r)<0.5?$c:$c2); } }
}
return $a;
}
function bandOf($u,$v,$p,$q,$am,$f1,$f2,$bw,$n){ $x=abs($u-22);$y=abs($v-22);$mx=max($x,$y);$mn=min($x,$y); return floor(($mx*$p+$mn*$q+$am*qcos($mx*$f1)*qcos($mn*$f2)+60)/$bw)%$n; }
function gRangoli($r,$nc){
$a=canvas('rangoli');$p=rf($r,0.55,1);$q=rf($r,-0.35,0.75);$am=rf($r,1,5.5);$f1=rf($r,0.25,0.95);$f2=rf($r,0.25,0.95);$bw=rf($r,2.6,4.6);$n=$nc+ri($r,3);$m=[];$last=-1;
hues($a,$r,VIV,$nc);
for($i=0;$i<$n;$i++){ $c=($i<$nc?$i:ri($r,$nc)); if($c==$last){ $c=($c+1)%$nc; } push($m,$c); $last=$c; }
for($i=0;$i<$nc&&$i<$n;$i++){ each($a,fn($u,$v)=>$m[bandOf($u,$v,$p,$q,$am,$f1,$f2,$bw,$n)]==$i,$i); }
$s=rf($r,2.5,5);$c1=ri($r,$nc); each($a,fn($u,$v)=>abs($u-22)+abs($v-22)<$s*1.6,$c1); el($a,22,22,$s*0.7,$s*0.7,($c1+1)%$nc);
return $a;
}
function bloom($a,$x,$y,$np,$l,$w,$c,$c2,$cc,$off){ for($i=0;$i<$np;$i++){ petal($a,$x,$y,$off+$i*PI2/$np,$l,$w,$c); } if($c2>=0){ for($i=0;$i<$np;$i++){ petal($a,$x,$y,$off+($i+0.5)*PI2/$np,$l*0.68,$w*0.7,$c2); } } el($a,$x,$y,$l*0.24,$l*0.24,$cc); }
function gFlower($r,$nc){
$a=canvas('flowers');$bg=hue($a,$r,SKY);$gr=hue($a,$r,LEAF);$p1=hue($a,$r,WARM);$p2=hue($a,$r,VIV);$cc=hue($a,$r,WARM);$v3=ri($r,3);$np=5+ri($r,6);
if($nc>5){ box($a,0,rf($r,33,38),44,12,hue($a,$r,EARTH)); }
if($v3==0){ $l=rf($r,13,17);$x=rf($r,19,25); line($a,$x,16,rf($r,18,26),44,1.4,$gr); petal($a,$x,38,rf($r,0.7,1.3),14,4,$gr); petal($a,$x,36,rf($r,-1.3,-0.7),14,4,$gr); bloom($a,$x,17,$np,$l,rf($r,3,5),$p1,$p2,$cc,rnd($r)); }
else if($v3==1){ $h=[rf($r,10,16),rf($r,6,12),rf($r,12,18)]; for($i=0;$i<3;$i++){ line($a,8+$i*14,$h[$i]+3,22,46,1.2,$gr); } petal($a,22,43,-1,15,4,$gr); petal($a,22,43,1,15,4,$gr); for($i=0;$i<3;$i++){ bloom($a,8+$i*14,$h[$i]+3,$np,rf($r,7.5,9.5),rf($r,2.4,3.4),($i==1?$p2:$p1),-1,$cc,rnd($r)); } }
else{ for($i=0;$i<$np;$i++){ petal($a,22,22,($i+0.5)*PI2/$np,22,rf($r,3.5,5),$gr); } bloom($a,22,22,$np,rf($r,16,20),rf($r,4,7),$p1,$p2,$cc,0); if($nc>5){ el($a,22,22,2,2,$bg); } }
return $a;
}
function pair($a,$x,$y,$rx,$ry,$c){ el($a,22-$x,$y,$rx,$ry,$c); el($a,22+$x,$y,$rx,$ry,$c); }
function gButterfly($r,$nc){
$a=canvas('butterflies');$bg=hue($a,$r,SKY);$w1=hue($a,$r,WARM);$bd=hue($a,$r,DARK);$w2=hue($a,$r,COOL);$s=hue($a,$r,PALE);
$x1=rf($r,9,12);$y1=rf($r,13,17);$r1=rf($r,8.5,11);$r2=rf($r,8,11.5);$x2=rf($r,6.5,10);$y2=rf($r,29,33);$r3=rf($r,6,8.5);$r4=rf($r,6.5,10);$e=(rnd($r)<0.6);
if($e){ pair($a,$x1,$y1,$r1+1.5,$r2+1.5,$bd); pair($a,$x2,$y2,$r3+1.5,$r4+1.5,$bd); }
if(rnd($r)<0.5){ poly($a,[22-$x2-5,$y2,22-$x2-6,42,22-$x2+3,$y2+3],$w2); poly($a,[22+$x2+5,$y2,22+$x2+6,42,22+$x2-3,$y2+3],$w2); }
pair($a,$x2,$y2,$r3,$r4,$w2); pair($a,$x1,$y1,$r1,$r2,$w1);
$c3=($nc>5?hue($a,$r,VIV):$s);
pair($a,$x1+rf($r,-1,2),$y1-1,rf($r,3,5.5),rf($r,3,5.5),$s); pair($a,$x2,$y2+1,rf($r,2.2,4),rf($r,2.2,5),$c3);
if(rnd($r)<0.6){ pair($a,$x1+4,$y1-4,2,2,$c3); }
line($a,22,11,22,rf($r,33,38),rf($r,1.6,2.4),$bd); $t=rf($r,4,8); line($a,21,10,22-$t,2,0.8,$bd); line($a,23,10,22+$t,2,0.8,$bd);
if($nc>6){ box($a,0,41,44,3,hue($a,$r,LEAF)); }
return $a;
}
function ridge($a,$b,$am,$f,$p,$am2,$f2,$c){ each($a,fn($u,$v)=>$v>$b+$am*qsin($u*$f+$p)+$am2*qsin($u*$f2+$p*2),$c); }
function gLand($r,$nc){
$a=canvas('landscapes');$sk=hue($a,$r,SKY);$sn=hue($a,$r,WARM);$m=max(2,$nc-3);$wt=(rnd($r)<0.5);$x=rf($r,8,36);$s=rf($r,4.5,9);
if($nc>5){ $g=hue($a,$r,PALE); el($a,$x,rf($r,10,16),$s+3,$s+3,$g); el($a,rf($r,6,38),rf($r,5,12),6,2,$g); }
el($a,$x,13,$s,$s,$sn);
for($i=0;$i<$m-1;$i++){ $c=hue($a,$r,($i%2==0?COOL:LEAF)); if(rnd($r)<0.4){ $z=18+$i*6; for($k=0;$k<4;$k++){ $px=$k*13+rf($r,-3,3); poly($a,[$px-11,46,$px,$z+rf($r,-5,4),$px+11,46],$c); } }else{ ridge($a,19+$i*15/$m,rf($r,2,5),rf($r,0.1,0.25),rnd($r)*6,rf($r,0,1.6),0.6,$c); } }
$b=hue($a,$r,($wt?COOL:LEAF)); ridge($a,rf($r,32,35),($wt?0:1.5),0.2,rnd($r)*6,0,0.1,$b);
if($wt){ for($i=0;$i<3;$i++){ $w=rf($r,5,13)-$i*1.5; box($a,$x-$w/2,35.5+$i*3,$w,1.6,$sn); } }
else{ $n=2+ri($r,3);$tk=hue($a,$r,EARTH);$lf=hue($a,$r,LEAF); for($i=0;$i<$n;$i++){ $tx=rf($r,4,40);$h=rf($r,7,11); box($a,$tx-0.8,39-$h,1.8,$h,$tk); if($i%2==0){ poly($a,[$tx-5,39-$h+3,$tx,28-$h,$tx+5,39-$h+3],$lf); }else{ el($a,$tx,37-$h,4.5,4.5,$lf); } } }
return $a;
}
function nearest($u,$v,$xs,$ys){ $b=0;$bd=99999; for($i=0;$i<len($xs);$i++){ $d=($u-$xs[$i])*($u-$xs[$i])+($v-$ys[$i])*($v-$ys[$i]); if($d<$bd){ $bd=$d; $b=$i; } } return $b; }
function foldU($u,$m){ return ($m>0?abs($u-22):$u); }
function foldV($v,$m){ return ($m>1?abs($v-22):$v); }
function gMosaic($r,$nc){
$a=canvas('mosaic');$m=ri($r,3);$n=($m==0?20:($m==1?14:9))+ri($r,7);$xs=[];$ys=[];$cs=[];
hues($a,$r,VIV,$nc);
for($i=0;$i<$n;$i++){ push($xs,rnd($r)*($m>0?23:44)); push($ys,rnd($r)*($m>1?23:44)); push($cs,($i<$nc?$i:ri($r,$nc))); }
for($j=0;$j<G;$j++){ for($i=0;$i<G;$i++){ $a->g[$j*G+$i]=$cs[nearest(foldU(($i+0.5)/2,$m),foldV(($j+0.5)/2,$m),$xs,$ys)]; } }
return $a;
}
function gWaves($r,$nc){
$a=canvas('abstract');$ty=ri($r,3);$A1=rf($r,2,7);$A2=rf($r,1,4);$f1=rf($r,0.08,0.22);$f2=rf($r,0.2,0.5);$p=rnd($r)*6;$bw=rf($r,3.4,6);$k=2+ri($r,4);$tw=rf($r,0.1,0.35);$cx=rf($r,12,32);$cy=rf($r,12,32);
hues($a,$r,VIV,$nc);
for($j=0;$j<G;$j++){ for($i=0;$i<G;$i++){
$u=($i+0.5)/2;$v=($j+0.5)/2;$d=sqrt(($u-$cx)*($u-$cx)+($v-$cy)*($v-$cy));$t=0;
if($ty==0){ $t=($v+$A1*qsin($u*$f1+$p)+$A2*qsin($u*$f2)+40)/$bw; }
if($ty==1){ $t=(qatan($v-$cy,$u-$cx)/PI2+1)*$k*$nc/2+$d*$tw+$nc; }
if($ty==2){ $t=($d+$A2*qsin(qatan($v-$cy,$u-$cx)*$k+$d*$tw)+40)/$bw; }
$a->g[$j*G+$i]=floor($t)%$nc;
} }
return $a;
}
function gTiles($r,$nc){
$a=canvas('patterns');$sz=[4,5,5.5,7.4][ri($r,4)];$sh=[];$c1=[];$c2=[];
hues($a,$r,VIV,$nc);
for($i=0;$i<64;$i++){ push($sh,ri($r,5)); push($c1,ri($r,$nc)); push($c2,ri($r,$nc)); }
for($j=0;$j<G;$j++){ for($i=0;$i<G;$i++){
$x=abs(($i+0.5)/2-22);$y=abs(($j+0.5)/2-22);$mx=max($x,$y);$mn=min($x,$y);$tx=floor($mx/$sz);$ty=floor($mn/$sz);$q=$tx*8+$ty;$fx=$mx/$sz-$tx-0.5;$fy=$mn/$sz-$ty-0.5;$s=$sh[$q];$o=false;
if($s==0){ $o=abs($fx)+abs($fy)<0.42; }
if($s==1){ $o=$fx*$fx+$fy*$fy<0.12; }
if($s==2){ $o=$fx>$fy; }
if($s==3){ $o=abs($fx)<0.2||abs($fy)<0.2; }
$a->g[$j*G+$i]=($o?$c2[$q]:$c1[$q]);
} }
return $a;
}
function gFish($r,$nc){
$a=canvas('underwater');$bg=hue($a,$r,COOL);$bd=hue($a,$r,WARM);$st2=hue($a,$r,PALE);$dk=hue($a,$r,DARK);$rx=rf($r,11,14.5);$ry=rf($r,7,11.5);$cx=rf($r,18,21);$cy=rf($r,18,23);$fl=rnd($r)<0.5;$tl=rf($r,7,11);$ns=1+ri($r,3);$sw=rf($r,1.6,2.6);
box($a,0,rf($r,36,39),44,10,hue($a,$r,EARTH));
if($nc>5){ $w=hue($a,$r,LEAF); for($i=0;$i<4;$i++){ $x=3+$i*12+rf($r,-2,2); line($a,$x,44,$x+rf($r,-3,3),rf($r,27,33),1.3,$w); } }
$fn=($nc>6?hue($a,$r,VIV):$bd);
poly($a,[$cx+$rx-3,$cy,$cx+$rx+$tl,$cy-$tl,$cx+$rx+$tl-3,$cy,$cx+$rx+$tl,$cy+$tl],$fn); poly($a,[$cx-5,$cy-$ry+2,$cx+4,$cy-$ry-rf($r,3,7),$cx+8,$cy-$ry+4],$fn);
el($a,$cx,$cy,$rx,$ry,$bd);
for($i=0;$i<$ns;$i++){ $sx=$cx-2+$i*5.5; each($a,fn($u,$v)=>(($u-$cx)/$rx)*(($u-$cx)/$rx)+(($v-$cy)/$ry)*(($v-$cy)/$ry)<=1&&abs($u-$sx-qsin($v*0.4)*1.2)<$sw*0.8,$st2); }
el($a,$cx-$rx*0.62,$cy-$ry*0.25,2.6,2.6,$st2); el($a,$cx-$rx*0.62,$cy-$ry*0.25,1.5,1.5,$dk);
for($i=0;$i<3;$i++){ $s=rf($r,1.2,2.3); el($a,rf($r,3,14),4+$i*3.5,$s,$s,$st2); }
if($fl){ mirror($a); }
return $a;
}
function mirror($a){ for($j=0;$j<G;$j++){ for($i=0;$i<G/2;$i++){ $p=$j*G+$i;$q=$j*G+G-1-$i;$t=$a->g[$p]; $a->g[$p]=$a->g[$q]; $a->g[$q]=$t; } } }
function gLamp($r,$nc){
$a=canvas('festivals');$bg=hue($a,$r,['#5a2a82','#2d2a6e','#7a1f4d','#17324d','#3a1020']);$bw=hue($a,$r,EARTH);$f1=hue($a,$r,['#ffc42e','#ffe066']);$f2=hue($a,$r,['#ff5b35','#e0274f']);$dt=hue($a,$r,VIV);$n=1+ri($r,3);$ty=ri($r,3);
if($ty==0){ $k=8+ri($r,9); for($i=0;$i<$k;$i++){ petal($a,22,24,$i*PI2/$k,rf($r,20,24),2.6,$dt); } }
if($ty==1){ for($i=0;$i<6;$i++){ poly($a,[$i*7.5,0,$i*7.5+7,0,$i*7.5+3.5,rf($r,6,9)],($i%2==0?$dt:$f2)); } }
if($ty==2){ for($i=0;$i<8;$i++){ el($a,rf($r,3,41),rf($r,3,20),1.8,1.8,$dt); } }
$s=($n==1?1:0.62);$bn=($nc>5?hue($a,$r,VIV):$f1);
for($i=0;$i<$n;$i++){
$x=($n==1?22:($n==2?12+$i*20:9+$i*13));$y=($n==3&&$i==1?34:26);$h=rf($r,11,15)*$s;
el($a,$x,$y-$h*0.55,5.5*$s,$h*0.75,$f1); poly($a,[$x-5*$s,$y-$h*0.7,$x,$y-$h*1.75,$x+5*$s,$y-$h*0.7],$f1); el($a,$x,$y-$h*0.35,2.8*$s+0.4,$h*0.42,$f2);
each($a,fn($u,$v)=>$v>$y&&(($u-$x)/(17*$s))*(($u-$x)/(17*$s))+(($v-$y)/(12*$s))*(($v-$y)/(12*$s))<=1,$bw); box($a,$x-16*$s,$y+2*$s,32*$s,2.4*$s+0.4,$bn); box($a,$x-7*$s,$y+11.5*$s,14*$s,3*$s,$bw);
}
return $a;
}
function dome($a,$x,$y,$s,$c){ el($a,$x,$y,$s,$s*0.95,$c); poly($a,[$x-$s*0.6,$y-$s*0.6,$x,$y-$s*1.8,$x+$s*0.6,$y-$s*0.6],$c); }
function gPalace($r,$nc){
$a=canvas('buildings');$sk=hue($a,$r,SKY);$wl=hue($a,$r,WARM);$dm=hue($a,$r,COOL);$tr=hue($a,$r,PALE);$dr=hue($a,$r,DARK);$b=rf($r,19,25);$w=rf($r,13,18);$s=rf($r,6,9.5);$tw=ri($r,3)+1;$na=3+2*ri($r,2);
if($nc>5){ $q=hue($a,$r,WARM); el($a,rf($r,5,39),9,5,5,$q); }
for($i=1;$i<=$tw;$i++){ $x=$w+2-($i-1)*rf($r,5,7);$h=$b-rf($r,2,9)-($i==1?5:0);$tt=rf($r,2.2,3.4); box($a,22-$x-$tt,$h,$tt*2,46-$h,$wl); box($a,22+$x-$tt,$h,$tt*2,46-$h,$wl); dome($a,22-$x,$h,$tt+0.6,$dm); dome($a,22+$x,$h,$tt+0.6,$dm); }
box($a,22-$w,$b,$w*2,46-$b,$wl); box($a,22-$s*0.9,$b-5,$s*1.8,6,$wl); dome($a,22,$b-5,$s,$dm); box($a,22-$w,$b+1,$w*2,1.8,$tr);
for($i=0;$i<$na;$i++){ $x=22+($i-($na-1)/2)*($w*2/$na);$q=($i*2==$na-1?1.4:1)*$w/$na*0.62;$h=($i*2==$na-1?$b+8:$b+11); el($a,$x,$h+1,$q+1.1,$q+2,$tr); box($a,$x-$q-1.1,$h+1,$q*2+2.2,46,$tr); el($a,$x,$h+2,$q,$q+1,$dr); box($a,$x-$q,$h+2,$q*2,46,$dr); }
if($nc>6){ box($a,0,41,44,4,hue($a,$r,LEAF)); }
return $a;
}
function gBird($r,$nc){
$a=canvas('birds');$bg=hue($a,$r,SKY);$bd=hue($a,$r,VIV);$wg=hue($a,$r,COOL);$bl=hue($a,$r,PALE);$bk=hue($a,$r,['#ff9d2e','#ffc42e']);$dk=hue($a,$r,DARK);$x=rf($r,19,23);$y=rf($r,22,25);$rx=rf($r,8.5,11.5);$ry=rf($r,7.5,10);$hx=$x-rf($r,6,9);$hy=$y-rf($r,9,12);$hr=rf($r,4.8,6.4);$fl=rnd($r)<0.5;$tl=rf($r,9,15);
$br=hue($a,$r,EARTH); line($a,0,$y+$ry+rf($r,1.5,3),44,$y+$ry+rf($r,0.5,3),1.7,$br);
if($nc>7){ $lf=hue($a,$r,LEAF); for($i=0;$i<4;$i++){ petal($a,6+$i*11,$y+$ry+2,rf($r,-1,1)+($i%2)*3,7,2.4,$lf); } }
for($i=0;$i<3;$i++){ petal($a,$x+$rx-4,$y,1.7+$i*0.28,$tl+4,2.6,($i==1?$bd:$wg)); }
el($a,$x,$y,$rx,$ry,$bd); el($a,$x-2,$y+2.5,$rx*0.68,$ry*0.66,$bl); line($a,$x-3,$y-2,$hx+1,$hy+1,$hr*0.72,$bd); el($a,$hx,$hy,$hr,$hr,$bd);
petal($a,$x-3,$y-4,2.05,$rx+7,rf($r,4,5.5),$wg);
poly($a,[$hx-$hr+1,$hy-1.8,$hx-$hr-rf($r,4,7),$hy+1.2,$hx-$hr+1.2,$hy+2.2],$bk); el($a,$hx-1.2,$hy-0.8,1.9,1.9,$bl); el($a,$hx-1.2,$hy-0.8,1.1,1.1,$dk);
if(rnd($r)<0.6){ for($i=0;$i<3;$i++){ petal($a,$hx+1,$hy-$hr+1.5,-0.5+$i*0.5,6,1.5,$wg); } }
if($fl){ mirror($a); }
return $a;
}
function gFruit($r,$nc){
$a=canvas('food');$bg=hue($a,$r,SKY);$fr=hue($a,$r,WARM);$lf=hue($a,$r,LEAF);$sm=hue($a,$r,EARTH);$sh=hue($a,$r,PALE);$ty=ri($r,4);$x=22+rf($r,-1.5,1.5);
if($nc>5){ box($a,0,rf($r,35,38),44,10,hue($a,$r,COOL)); }
if($ty==0){ $s=rf($r,11,14); el($a,$x-4.5,25,$s*0.78,$s,$fr); el($a,$x+4.5,25,$s*0.78,$s,$fr); line($a,$x,14,$x+rf($r,-3,3),6,1.3,$sm); petal($a,$x,12,rf($r,0.9,1.6),12,3.6,$lf); el($a,$x-8,20,2.4,4,$sh); }
if($ty==1){ $n=9; for($j=0;$j<4;$j++){ for($i=0;$i<4-$j;$i++){ el($a,$x-10.5+$j*3.5+$i*7,17+$j*6,4.2,4.2,(($i+$j)%2==0?$fr:($nc>4?$sm:$lf))); el($a,$x-11.5+$j*3.5+$i*7,15.6+$j*6,1.2,1.2,$sh); } } line($a,$x,14,$x,4,1.3,$lf); petal($a,$x,11,1.3,13,5,$lf); petal($a,$x,11,-1.3,11,4,$lf); }
if($ty==2){ $h=rf($r,12,15); each($a,fn($u,$v)=>(($u-$x)/10.5)*(($u-$x)/10.5)+(($v-27)/$h)*(($v-27)/$h)<=1&&(floor(($u+$v)/4)+floor(($u-$v+88)/4))%2==0,$sm); each($a,fn($u,$v)=>(($u-$x)/10.5)*(($u-$x)/10.5)+(($v-27)/$h)*(($v-27)/$h)<=1&&(floor(($u+$v)/4)+floor(($u-$v+88)/4))%2==1,$fr); for($i=0;$i<7;$i++){ petal($a,$x,17,-1.2+$i*0.4,rf($r,12,16),2.5,$lf); } }
if($ty==3){ $s=rf($r,14,18); el($a,$x,24,$s,$s*0.98,$fr); el($a,$x,24,$s-2,$s-2.2,$sh); el($a,$x,24,$s-3.4,$s-3.6,$fr); $k=8+ri($r,3); for($i=0;$i<$k;$i++){ line($a,$x,24,$x+($s-3)*qcos($i*PI2/$k),24+($s-3)*qsin($i*PI2/$k),0.9,$sh); } el($a,$x,24,2.4,2.4,$sh); petal($a,$x+$s-6,24-$s+5,0.9,10,3.4,$lf); }
return $a;
}
function gSpace($r,$nc){
$a=canvas('space');$bg=hue($a,$r,['#1b1846','#2d2a6e','#17324d','#3b1650']);$p1=hue($a,$r,WARM);$st2=hue($a,$r,PALE);$p2=hue($a,$r,COOL);$x=rf($r,18,26);$y=rf($r,19,26);$s=rf($r,10,13.5);$tl=rf($r,-0.5,0.5);$n=9+ri($r,8);
for($i=0;$i<$n;$i++){ $q=rf($r,0.9,1.6); el($a,rf($r,2,42),rf($r,2,42),$q,$q,$st2); }
$rg=($nc>4?hue($a,$r,VIV):$p2);
el($a,$x,$y,$s,$s,$p1); for($i=0;$i<3;$i++){ $b=$y-$s+3+$i*7+rf($r,-1,1);$w=rf($r,1.2,2.4); each($a,fn($u,$v)=>($u-$x)*($u-$x)+($v-$y)*($v-$y)<=$s*$s&&abs($v-$b-qsin($u*0.35)*1.2)<$w,$p2); }
if(rnd($r)<0.65){ $k=qcos($tl);$z=qsin($tl); each($a,fn($u,$v)=>ringBand($u-$x,$v-$y,$k,$z,$s),$rg); }else{ for($i=0;$i<4;$i++){ el($a,$x+rf($r,-7,7),$y+rf($r,-7,7),rf($r,1.5,3),rf($r,1.5,2.6),$rg); } }
if($nc>5){ $m=hue($a,$r,PALE); el($a,($x>22?7:37),rf($r,6,10),4,4,$m); }
return $a;
}
function ringBand($x,$y,$k,$z,$s){ $p=$x*$k+$y*$z;$q=$y*$k-$x*$z;$d=sqrt($p*$p+$q*$q*9); return $d>$s*1.22&&$d<$s*1.62&&($q>0||$p*$p+$q*$q>$s*$s); }
function gVehicle($r,$nc){
$a=canvas('vehicles');$sk=hue($a,$r,SKY);$bd=hue($a,$r,WARM);$wn=hue($a,$r,PALE);$ty2=hue($a,$r,DARK);$rd=hue($a,$r,COOL);$ty=ri($r,3);$y=rf($r,31,33.5);$fl=rnd($r)<0.5;
$cl=($nc>5?hue($a,$r,PALE):$wn); el($a,rf($r,6,14),7,6,2.6,$cl); el($a,rf($r,28,38),10,5,2.2,$cl);
box($a,0,$y+2,44,16,$rd); box($a,2,$y+7,9,1.6,$wn); box($a,18,$y+7,9,1.6,$wn); box($a,34,$y+7,9,1.6,$wn);
$st2=($nc>6?hue($a,$r,VIV):$wn);
if($ty==0){ $h=rf($r,13,17);$n=3+ri($r,2); box($a,4,$y-$h,36,$h+1,$bd); for($i=0;$i<$n;$i++){ box($a,6+$i*32/$n,$y-$h+2.5,32/$n-2,5,$wn); } box($a,4,$y-5,36,1.8,$st2); }
if($ty==1){ box($a,3,$y-8,38,9,$bd); poly($a,[9,$y-7,14,$y-16,29,$y-16,35,$y-7],$bd); poly($a,[12,$y-7.5,15.5,$y-14,21,$y-14,21,$y-7.5],$wn); poly($a,[23,$y-7.5,23,$y-14,28,$y-14,32,$y-7.5],$wn); box($a,3,$y-4,38,1.6,$st2); }
if($ty==2){ box($a,3,$y-rf($r,14,18),25,20,$bd); box($a,29,$y-10,12,11,$st2); box($a,33,$y-8,6,4.5,$rd); box($a,28,$y-3,3,3,$ty2); el($a,15,$y-8,5,5,$wn); }
for($i=0;$i<2;$i++){ $x=12+$i*20; el($a,$x,$y+1,4.4,4.4,$ty2); el($a,$x,$y+1,1.9,1.9,$wn); }
if($fl){ mirror($a); }
return $a;
}
function potW($v,$t,$b,$s,$nk){ $y=($v-$t)/($b-$t); if($y<0||$y>1){ return -1; } if($y<0.12){ return $s*$nk*1.25; } if($y<0.24){ return $s*$nk; } return $s*qsin(3.14159265*(0.12+($y-0.24)*1.02))*1.02+1.5; }
function gPot($r,$nc){
$a=canvas('decor');$bg=hue($a,$r,SKY);$bd=hue($a,$r,EARTH);$s=rf($r,13,17);$nk=rf($r,0.4,0.7);$t=rf($r,5,10);$b=rf($r,38,41);$nb=3+ri($r,3);
box($a,0,38,44,7,hue($a,$r,COOL));
if(rnd($r)<0.6){ $lf=hue($a,$r,LEAF);$fw=hue($a,$r,WARM); $t=$t+8; for($i=0;$i<5;$i++){ $an=-1+$i*0.5; line($a,22,$t,22+15*qsin($an),$t-13*qcos($an),0.9,$lf); el($a,22+15*qsin($an),$t-13*qcos($an)+1,3.1,3.1,$fw); } }
while(len($a->pal)<$nc){ hue($a,$r,VIV); }
$n=len($a->pal);
each($a,fn($u,$v)=>abs($u-22)<potW($v,$t,$b,$s,$nk),$bd);
for($i=0;$i<$nb;$i++){
$y=$t+($b-$t)*(0.3+$i*0.62/$nb);$h=($b-$t)*0.62/$nb*rf($r,0.35,0.7);$c=2+ri($r,$n-2);$ty=ri($r,3);$f=rf($r,0.6,1.3);
if($ty==0){ each($a,fn($u,$v)=>abs($u-22)<potW($v,$t,$b,$s,$nk)&&$v>$y&&$v<$y+$h,$c); }
if($ty==1){ each($a,fn($u,$v)=>abs($u-22)<potW($v,$t,$b,$s,$nk)&&$v>$y+abs(qsin(($u-22)*$f))*3&&$v<$y+$h+1+abs(qsin(($u-22)*$f))*3,$c); }
if($ty==2){ each($a,fn($u,$v)=>abs($u-22)<potW($v,$t,$b,$s,$nk)&&$v>$y&&$v<$y+$h+1&&floor(($u-22+44)/2.75)%2==0,$c); }
}
return $a;
}
function ground($a,$r,$y){ $g=hue($a,$r,LEAF); ridge($a,$y,rf($r,0.3,1.4),rf($r,0.1,0.3),rnd($r)*6,0,0.1,$g); return $g; }
function gAnimal($r,$nc){
$a=canvas('animals');$bg=hue($a,$r,SKY);$bd=hue($a,$r,['#a8622e','#6d8fc0','#ff9a4a','#b98a5a','#c9a6f5','#4fa86a']);$lt=hue($a,$r,PALE);$dk=hue($a,$r,DARK);$ty=ri($r,5);$fl=rnd($r)<0.5;
$sn=($nc>5?hue($a,$r,WARM):$lt); el($a,rf($r,5,39),rf($r,5,8),rf($r,3.5,5.5),4.5,$sn); $gr=ground($a,$r,rf($r,37,39));
if($ty==0){ $c2=hue($a,$r,COOL); el($a,26,23,15,10.5,$bd); box($a,14,28,6.5,12,$bd); box($a,31,28,6.5,12,$bd); el($a,12,18,8.5,8.2,$bd); line($a,5.5,19,rf($r,3,6),33,2.5,$bd); el($a,17,19,4.4,6.6,$c2); box($a,21,13,rf($r,11,14),10,$sn); box($a,21,rf($r,16,18),13,2.4,$dk); el($a,8.2,16,1.2,1.2,$dk); line($a,9,24,5,rf($r,26,28),0.9,$lt); }
if($ty==1){ $w=rf($r,12,15);$e=rf($r,5,8); poly($a,[22-$w+2,22,22-$w+1,$e,22-1,14],$bd); poly($a,[22+$w-2,22,22+$w-1,$e,22+1,14],$bd); el($a,22,25,$w,12.5,$bd); el($a,22,31,7.5,5.8,$lt); el($a,22-6.5,22,3.4,3.6,$lt); el($a,22+6.5,22,3.4,3.6,$lt); el($a,22-6.5,22.5,1.8,2.3,$dk); el($a,22+6.5,22.5,1.8,2.3,$dk); poly($a,[19.5,28,24.5,28,22,31],$dk); $c2=hue($a,$r,EARTH); for($i=0;$i<3;$i++){ box($a,16+$i*5,12.5,2,rf($r,3,6),$c2); } for($i=0;$i<2;$i++){ line($a,12,29+$i*3,3,27+$i*4,0.6,$dk); line($a,32,29+$i*3,41,27+$i*4,0.6,$dk); } }
if($ty==2){ $c2=hue($a,$r,LEAF);$c3=hue($a,$r,EARTH); el($a,37,26,5,4.4,$bd); el($a,38.5,25,1,1,$dk); for($i=0;$i<2;$i++){ el($a,13+$i*15,36,4,3.6,$bd); } poly($a,[5,32,1,35,8,35],$bd); each($a,fn($u,$v)=>$v<33&&(($u-21)/16)*(($u-21)/16)+(($v-33)/17)*(($v-33)/17)<=1,$c2); for($j=0;$j<2;$j++){ for($i=0;$i<3-$j;$i++){ $x=12+$i*9+$j*4.5;$y=28-$j*7.5; poly($a,[$x-3.4,$y,$x-1.7,$y-3,$x+1.7,$y-3,$x+3.4,$y,$x+1.7,$y+3,$x-1.7,$y+3],$c3); } } box($a,5,32,32,2.2,$c3); }
if($ty==3){ $x=rf($r,20,24);$h=rf($r,9,12); el($a,$x-4.5,9,2.8,$h,$bd); el($a,$x+4.5,9,2.8,$h,$bd); el($a,$x-4.5,10,1.3,$h-3,$sn); el($a,$x+4.5,10,1.3,$h-3,$sn); el($a,$x,31,10.5,10,$bd); el($a,$x,32,6,7,$lt); el($a,$x,20,8.5,7.6,$bd); el($a,$x-3.4,19,1.4,1.8,$dk); el($a,$x+3.4,19,1.4,1.8,$dk); el($a,$x,23,1.5,1.1,$sn); el($a,$x-7,40,4.5,2.6,$bd); el($a,$x+7,40,4.5,2.6,$bd); }
if($ty==4){ $hp=rf($r,5,8); el($a,23,23,11,7,$bd); el($a,20,17,$hp,$hp*0.8,$bd); for($i=0;$i<4;$i++){ box($a,14+$i*5.4,26,2.6,13.5,$bd); } line($a,33,21,38,10,2.5,$bd); el($a,39,9,4.4,3,$bd); el($a,40,8.4,0.9,0.9,$dk); line($a,12.5,21,8,30,0.9,$bd); $c2=hue($a,$r,WARM); box($a,15,19,rf($r,10,13),5.5,$c2); box($a,15,21,12,1.6,$lt); for($i=0;$i<4;$i++){ box($a,14+$i*5.4,37.5,2.6,2,$dk); } }
if($fl){ mirror($a); }
return $a;
}
function gMonument($r,$nc){
$a=canvas('monuments');$sk=hue($a,$r,SKY);$st2=hue($a,$r,['#fff1dc','#e2a06a','#d8856a','#f2d9a8','#c9b8d8']);$sh=hue($a,$r,EARTH);$dk=hue($a,$r,DARK);$ty=ri($r,4);
if($nc>5){ $s=hue($a,$r,WARM); el($a,rf($r,6,38),8,5,5,$s); }
$gr=hue($a,$r,LEAF); box($a,0,38,44,7,$gr);
if($ty==0){ $w=rf($r,11,13); box($a,2,35,40,3.5,$sh); box($a,22-$w,20,$w*2,15,$st2); for($i=0;$i<2;$i++){ $x=4.5+$i*35; box($a,$x-1.6,11,3.2,24,$st2); dome($a,$x,11,2.5,$sh); box($a,$x-2.4,18,4.8,1.3,$sh); } box($a,16,15.5,12,5,$st2); dome($a,22,14.5,rf($r,6.5,8),$st2); box($a,15.5,14.6,13,1.3,$sh); el($a,22,27,4,5.4,$dk); box($a,18,27,8,8,$dk); for($i=0;$i<2;$i++){ $x=14.5+$i*15; el($a,$x,24.5,1.9,2.4,$sh); box($a,$x-1.9,24.5,3.8,3.4,$sh); el($a,$x,31,1.9,2.2,$sh); box($a,$x-1.9,31,3.8,4,$sh); } if($nc>6){ $p=hue($a,$r,COOL); box($a,16,39.5,12,5,$p); } }
if($ty==1){ $w=rf($r,13,16); box($a,22-$w,10,$w*2,28,$st2); box($a,22-$w-1.5,8,$w*2+3,2.6,$sh); box($a,22-$w+3,4.6,$w*2-6,3.6,$st2); for($i=0;$i<5;$i++){ el($a,22-$w+4+$i*($w*2-8)/4,4.4,1.5,1.7,$sh); } el($a,22,23,6,7.5,$sk); box($a,16,23,12,15,$sk); el($a,22-$w+4,27,2.3,3,$sh); box($a,22-$w+1.7,27,4.6,11,$sh); el($a,22+$w-4,27,2.3,3,$sh); box($a,22+$w-6.3,27,4.6,11,$sh); box($a,22-$w,13,$w*2,1.4,$sh); }
if($ty==2){ $n=6+ri($r,3); for($i=0;$i<$n;$i++){ $w=17-$i*14/$n;$h=28/$n; box($a,22-$w,36-($i+1)*$h,$w*2,$h+0.4,($i%2==0?$st2:$sh)); } dome($a,22,8.5,3,hue($a,$r,WARM)); box($a,18.5,28,7,10,$dk); el($a,22,28,3.5,3.5,$dk); box($a,2,35,40,3.3,$sh); }
if($ty==3){ $n=5; for($i=0;$i<$n;$i++){ $w=7.5-$i*1.15;$y=38-($i+1)*6.4; box($a,22-$w,$y,$w*2,6.6,$st2); box($a,22-$w-1.2,$y,$w*2+2.4,1.5,$sh); for($k=0;$k<3;$k++){ box($a,22-$w+1+$k*($w*2-2)/3+0.5,$y+2.4,0.9,4,($i%2==0?$sh:$dk)); } } dome($a,22,6,2.4,$sh); box($a,0,34,11,4.5,$sh); box($a,33,33,11,5.5,$sh); el($a,5.5,34,3,3,$sh); }
return $a;
}
function gSport($r,$nc){
$a=canvas('sports');$bg=hue($a,$r,['#8fd3f5','#2f9e44','#ffc27a','#14645a','#bfe8f2']);$p1=hue($a,$r,WARM);$wt=hue($a,$r,PALE);$dk=hue($a,$r,DARK);$ty=ri($r,4);
$gr=hue($a,$r,EARTH); box($a,0,rf($r,35,38),44,10,$gr);
if($ty==0){ $s=rf($r,13,16); el($a,22,21,$s,$s,$wt); $n=5;$t=rnd($r); for($i=0;$i<$n;$i++){ $an=$t+$i*PI2/$n; line($a,22,21,22+($s-1)*qsin($an),21-($s-1)*qcos($an),0.6,$dk); each($a,fn($u,$v)=>($u-22)*($u-22)+($v-21)*($v-21)<=$s*$s&&($u-22-$s*0.92*qsin($an))*($u-22-$s*0.92*qsin($an))+($v-21+$s*0.92*qcos($an))*($v-21+$s*0.92*qcos($an))<$s*$s*0.11,$p1); } poly($a,[22+5*qsin($t),21-5*qcos($t),22+5*qsin($t+PI2/5),21-5*qcos($t+PI2/5),22+5*qsin($t+2*PI2/5),21-5*qcos($t+2*PI2/5),22+5*qsin($t+3*PI2/5),21-5*qcos($t+3*PI2/5),22+5*qsin($t+4*PI2/5),21-5*qcos($t+4*PI2/5)],$p1); }
if($ty==1){ $w=hue($a,$r,['#e2b07a','#c8855b']); for($i=0;$i<3;$i++){ box($a,26+$i*4.6,10,2.2,28,$wt); } box($a,25.5,8.6,12.4,1.7,$p1); $x=rf($r,10,13); line($a,$x+7,4,$x+4,15,1.4,$dk); line($a,$x+3.5,17,$x-1,35,3.4,$w); line($a,$x+1.2,26,$x+0.2,30,3.2,$p1); el($a,rf($r,18,22),rf($r,28,33),3.2,3.2,$p1); }
if($ty==2){ $y=rf($r,15,17); el($a,17,$y,11,12.5,$p1); el($a,17,$y,9,10.4,$bg); for($i=0;$i<5;$i++){ each($a,fn($u,$v)=>(($u-17)/9)*(($u-17)/9)+(($v-$y)/10.4)*(($v-$y)/10.4)<=1&&(abs($u-9-$i*4)<0.45||abs($v-$y+8-$i*4)<0.45),$wt); } line($a,20.5,$y+12,28,40,1.5,$dk); el($a,35,13,2.6,2.6,$p1); poly($a,[33,11,29.5,3,40.5,3,37,11],$wt); }
if($ty==3){ $g=hue($a,$r,['#ffc42e','#ffd046']); each($a,fn($u,$v)=>$v>7&&$v<25&&abs($u-22)<11-($v-7)*($v-7)*0.022,$g); el($a,10.5,13,4.5,5,$g); el($a,33.5,13,4.5,5,$g); el($a,10.5,13,2.4,3,$bg); el($a,33.5,13,2.4,3,$bg); each($a,fn($u,$v)=>$v>7&&$v<25&&abs($u-22)<10-($v-7)*($v-7)*0.022,$g); box($a,20.5,24,3,8,$g); box($a,14.5,31,15,3,$g); box($a,12.5,33.5,19,5,$p1); for($i=0;$i<5;$i++){ petal($a,22,15,$i*PI2/5,5.5,2,$wt); } for($i=0;$i<6;$i++){ el($a,rf($r,2,42),rf($r,2,7),1.3,1.3,$p1); } }
return $a;
}
function gMusic($r,$nc){
$a=canvas('music');$bg=hue($a,$r,SKY);$wd=hue($a,$r,EARTH);$c1=hue($a,$r,WARM);$wt=hue($a,$r,PALE);$dk=hue($a,$r,DARK);$ty=ri($r,4);$c2=($nc>5?hue($a,$r,COOL):$c1);
if($nc>6){ box($a,0,37,44,8,hue($a,$r,VIV)); }
if($ty==0){ $w=rf($r,13,15);$h=rf($r,8,10); each($a,fn($u,$v)=>abs($u-22)<$w&&abs($v-23)<$h+2.4*(1-(($u-22)/$w)*(($u-22)/$w)),$wd); for($i=0;$i<6;$i++){ line($a,22-$w+$i*$w/3,23-$h,22-$w+($i+1)*$w/3,23+$h,0.6,$wt); line($a,22-$w+$i*$w/3,23+$h,22-$w+($i+1)*$w/3,23-$h,0.6,$wt); } for($i=0;$i<2;$i++){ $x=22+($i*2-1)*$w; el($a,$x,23,3.6,$h+1,$c1); el($a,$x,23,2.5,$h-1,$wt); el($a,$x,23,1.3,$h*0.42,$dk); } }
if($ty==1){ for($i=0;$i<2;$i++){ $x=12+$i*20;$w=($i==0?8.5:9.8);$t=($i==0?17:20); each($a,fn($u,$v)=>$v>=$t&&$v<37&&abs($u-$x)<$w*($i==0?1-($v-$t)*0.012:qsin(1.1+($v-$t)*0.1)*1.1),($i==0?$wd:$c2)); for($k=0;$k<4;$k++){ line($a,$x-$w+1+$k*$w*0.6,$t+1,$x-$w+3+$k*$w*0.55,35,0.6,$wt); } el($a,$x,$t,$w,4.3,$c1); el($a,$x,$t,$w-1.6,3.1,$wt); el($a,$x+($i==0?0:1.5),$t,$w*0.38,1.6,$dk); } }
if($ty==2){ $s=rf($r,8,10); el($a,14,31,$s,$s*0.95,$c1); el($a,19.5,24,$s*0.72,$s*0.7,$c1); el($a,15.5,29.5,3,3,$dk); line($a,19,25,37,5,1.7,$wd); line($a,11,35,37,5,0.55,$wt); line($a,38,4,40,2,2.2,$dk); for($i=0;$i<4;$i++){ $x=24+$i*3.6;$y=19.5-$i*4; line($a,$x-1.3,$y-1.2,$x+1.3,$y+1.2,0.5,$wt); } line($a,8,36.5,13,39,1,$dk); }
if($ty==3){ line($a,4,33,40,15,2.1,$wd); for($i=0;$i<6;$i++){ el($a,16+$i*3.5,27-$i*1.75,0.9,0.9,$dk); } line($a,8,31,9,35,2.6,$c1); line($a,36,17,37,21,2.3,$c1); for($i=0;$i<3;$i++){ $x=8+$i*13+rf($r,-2,2);$y=12+(($i%2)*5)-$i; el($a,$x,$y+5,2.6,2,$c2); box($a,$x+1.6,$y-5,1.1,10,$c2); poly($a,[$x+2,$y-5,$x+7,$y-2.6,$x+2,$y-1.6],$c2); } petal($a,9,35,2.6,7,2,$c2); }
return $a;
}
function gVillage($r,$nc){
$a=canvas('village');$sk=hue($a,$r,SKY);$wl=hue($a,$r,['#e2a06a','#f2d9a8','#d8856a','#fde2c8']);$rf1=hue($a,$r,EARTH);$dk=hue($a,$r,DARK);$lf=hue($a,$r,LEAF);$n=1+ri($r,2);$sn=hue($a,$r,WARM);
el($a,rf($r,6,38),rf($r,6,9),5,5,$sn); if($nc>6){ $c=hue($a,$r,COOL); ridge($a,rf($r,18,22),rf($r,1.5,3),0.2,rnd($r)*6,0.8,0.5,$c); }
$gd=hue($a,$r,['#a3c93a','#e0b04a','#6cbf3f']); ridge($a,rf($r,31,33),0.6,0.15,rnd($r)*6,0,0.1,$gd);
$tx=(rnd($r)<0.5?rf($r,4,8):rf($r,36,40)); box($a,$tx-1,17,2.2,18,$rf1); el($a,$tx,14,6.5,6,$lf); el($a,$tx+3,11,4.5,4,$lf);
for($i=0;$i<$n;$i++){
$x=($n==1?22:12.5+$i*19);$w=($n==1?rf($r,10,12):rf($r,7.5,8.5));$y=34+$i*1.5;$h=rf($r,9,11);$rd=rnd($r)<0.5;
box($a,$x-$w,$y-$h,$w*2,$h+1,$wl); if($rd){ each($a,fn($u,$v)=>$v<$y-$h+1&&$v>$y-$h-10&&abs($u-$x)<($w+3)*($v-($y-$h-10))/11,$rf1); }else{ poly($a,[$x-$w-3,$y-$h+1.4,$x-$w+3,$y-$h-7,$x+$w-3,$y-$h-7,$x+$w+3,$y-$h+1.4],$rf1); }
box($a,$x-2,$y-6.5,4,7.5,$dk); for($k=0;$k<2;$k++){ box($a,$x-$w+1.3+$k*($w*2-6),$y-$h+2.6,3.4,3.2,$dk); } for($k=0;$k<4;$k++){ el($a,$x-$w+2+$k*($w*2-4)/3,$y-0.6,0.9,0.9,$sn); }
}
$t=ri($r,3);
if($t==0){ el($a,35,38.5,5,2.6,$rf1); box($a,30,35.5,10,3,$rf1); el($a,35,35.5,5,1.7,$dk); box($a,30.4,27,1,9,$rf1); box($a,38.6,27,1,9,$rf1); poly($a,[28.5,28,35,23.500,41.5,28],$sn); }
if($t==1){ for($j=0;$j<2;$j++){ for($i=0;$i<9;$i++){ petal($a,2+$i*5,43-$j*3.6,rf($r,-0.3,0.3),5,1.1,$lf); } } }
if($t==2){ for($i=0;$i<3;$i++){ el($a,7+$i*5,40-$i*0.6,2.6,2.7,$sn); el($a,7+$i*5,37.4-$i*0.6,1.6,0.7,$dk); } }
return $a;
}
const KINDS=['mandala','flowers','rangoli','landscapes','butterflies','mosaic','birds','patterns','festivals','underwater','abstract','buildings','food','space','vehicles','decor','animals','monuments','sports','music','village'];
function draw($kind,$r,$nc){
if($kind==0){ return gMandala($r,$nc); }
if($kind==1){ return gFlower($r,$nc); }
if($kind==2){ return gRangoli($r,$nc); }
if($kind==3){ return gLand($r,$nc); }
if($kind==4){ return gButterfly($r,$nc); }
if($kind==5){ return gMosaic($r,$nc); }
if($kind==6){ return gBird($r,$nc); }
if($kind==7){ return gTiles($r,$nc); }
if($kind==8){ return gLamp($r,$nc); }
if($kind==9){ return gFish($r,$nc); }
if($kind==10){ return gWaves($r,$nc); }
if($kind==11){ return gPalace($r,$nc); }
if($kind==12){ return gFruit($r,$nc); }
if($kind==13){ return gSpace($r,$nc); }
if($kind==14){ return gVehicle($r,$nc); }
if($kind==15){ return gPot($r,$nc); }
if($kind==16){ return gAnimal($r,$nc); }
if($kind==17){ return gMonument($r,$nc); }
if($kind==18){ return gSport($r,$nc); }
if($kind==19){ return gMusic($r,$nc); }
return gVillage($r,$nc);
}
function finish($a){
$nc=len($a->pal);
for($p=0;$p<2;$p++){
$h=copy($a->g);
for($k=0;$k<N;$k++){
$x=$k%G;$y=floor($k/G);$t=[];$same=0;
if($x>0){ push($t,$h[$k-1]); } if($x<G-1){ push($t,$h[$k+1]); } if($y>0){ push($t,$h[$k-G]); } if($y<G-1){ push($t,$h[$k+G]); }
$bc=$t[0];$bn=0;
for($i=0;$i<len($t);$i++){ if($t[$i]==$h[$k]){ $same=$same+1; } $n=0; for($j=0;$j<len($t);$j++){ if($t[$j]==$t[$i]){ $n=$n+1; } } if($n>$bn){ $bn=$n; $bc=$t[$i]; } }
if($same==0){ $a->g[$k]=$bc; }
}
}
for($p=0;$p<$nc;$p++){
$cnt=fill($nc,0);$live=0;$sm=-1;
for($k=0;$k<N;$k++){ $cnt[$a->g[$k]]=$cnt[$a->g[$k]]+1; }
for($c=0;$c<$nc;$c++){ if($cnt[$c]>0){ $live=$live+1; if($cnt[$c]<56&&($sm<0||$cnt[$c]<$cnt[$sm])){ $sm=$c; } } }
if($sm<0||$live<=3){ break; }
$nb=fill($nc,0);
for($k=0;$k<N;$k++){ if($a->g[$k]==$sm){ $x=$k%G; if($x>0){ $nb[$a->g[$k-1]]=$nb[$a->g[$k-1]]+1; } if($x<G-1){ $nb[$a->g[$k+1]]=$nb[$a->g[$k+1]]+1; } if($k>=G){ $nb[$a->g[$k-G]]=$nb[$a->g[$k-G]]+1; } if($k<N-G){ $nb[$a->g[$k+G]]=$nb[$a->g[$k+G]]+1; } } }
$nb[$sm]=-1;
$to=0;
for($c=0;$c<$nc;$c++){ if($nb[$c]>$nb[$to]){ $to=$c; } }
for($k=0;$k<N;$k++){ if($a->g[$k]==$sm){ $a->g[$k]=$to; } }
}
$map=fill($nc,-1);$pal=[];
for($k=0;$k<N;$k++){ if($map[$a->g[$k]]<0){ $map[$a->g[$k]]=len($pal); push($pal,$a->pal[$a->g[$k]]); } $a->g[$k]=$map[$a->g[$k]]; }
$a->pal=$pal;
return $a;
}
function copy($g){ $h=[]; for($i=0;$i<len($g);$i++){ push($h,$g[$i]); } return $h; }
function stretch($a,$sx,$sy,$dx,$dy){ $h=copy($a->g); for($j=0;$j<G;$j++){ for($i=0;$i<G;$i++){ $x=floor(max(0,min(G-1,($i-44)/$sx+44+$dx)));$y=floor(max(0,min(G-1,($j-44)/$sy+44+$dy))); $a->g[$j*G+$i]=$h[$y*G+$x]; } } }
function artwork($kind,$seed,$nc){
$a=canvas('');
for($t=0;$t<8;$t++){
$r=rng($seed*7919+$kind*104729+$t*15485863);
$a=draw($kind,$r,$nc);
if($kind>15){ stretch($a,rf($r,0.82,1.02),rf($r,0.84,1.02),rf($r,-2,2),rf($r,-1.5,1.5)); }
$a=finish($a);
$cnt=fill(len($a->pal),0);$mx=0;
for($k=0;$k<N;$k++){ $cnt[$a->g[$k]]=$cnt[$a->g[$k]]+1; }
for($c=0;$c<len($a->pal);$c++){ $mx=max($mx,$cnt[$c]); }
if(len($a->pal)>=3&&$mx<N*0.72){ break; }
}
return $a;
}
function coloursFor($d){ if($d<=3){ return 4; } if($d<=20){ return 5; } if($d<=50){ return 6; } if($d<=100){ return 7; } if($d<=200){ return 8; } if($d<=500){ return 9; } return 10; }
function edges($g){
$o=[];
for($j=0;$j<G;$j=$j+4){ for($i=0;$i<G;$i=$i+4){ $k=$j*G+$i;$e=0; if($g[$k]!=$g[$k+2]||$g[$k]!=$g[$k+2*G]||$g[$k]!=$g[$k+2*G+2]){ $e=1; } if($i>0&&$g[$k]!=$g[$k-2]){ $e=1; } if($j>0&&$g[$k]!=$g[$k-2*G]){ $e=1; } push($o,$e); } }
return $o;
}
function likeness($p,$q){ $both=0;$any=0; for($i=0;$i<len($p);$i++){ if($p[$i]==1||$q[$i]==1){ $any=$any+1; if($p[$i]==$q[$i]){ $both=$both+1; } } } return $both/max(1,$any); }
const BRUSH=[2.1,3.8,5.6];
function scoreOf($st){ return floor($st->pts*(1.5-$st->peak*0.5)+0.5)+($st->used==0?1000:0); }
function ranked($lv,$log){
$st=create($lv,0,0,0,0);$i=0;
while($st->over==0&&$st->tick<54000){
while($i<len($log)&&$log[$i][0]==$st->tick){ scratch($st,$log[$i][1]/4,$log[$i][2]/4,BRUSH[$log[$i][3]]); $i=$i+1; }
step($st);
}
return (object)['win'=>($st->over==1?1:0),'score'=>scoreOf($st),'ticks'=>$st->tick,'peak'=>floor($st->peak*1000+0.5)/1000];
}
const ORDER=[0,1,6,2,3,9,4,7,8,13,11,10,12,14,5,15,16,17,18,19,20];
function dailyLevel($day){ $s=500000+$day;$a=artwork(ORDER[$day%21],$s,coloursFor(45));$l=build($a,$s,45,1);$t=0; while($l->ok==0&&$t<12){ $t=$t+1; $l=build($a,$s+$t*99991,30,0); } return $l; }
