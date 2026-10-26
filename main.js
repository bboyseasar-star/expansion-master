import { COURSE_ID, generateSet, generateQuestion, gradeAnswer, fnv1a, hintFlowRows, formulaLatex } from './questions.js';
function renderFormulaGuide(q,target=document.getElementById('support-content')){const guide=document.createElement('div');guide.className='formula-guide';const label=document.createElement('span');label.textContent='使う公式';const math=document.createElement('p');math.textContent=`\\[${formulaLatex(q)}\\]`;guide.append(label,math);target.append(guide);return guide;}
function renderMathDistributionArches(q){
  const p=q.generatedParams;
  const four=q.subskillTag==='exp.general'||q.subskillTag==='exp.transfer';
  const box=document.createElement('div');
  box.className=`distribution-visual distribution-math-visual${four?' four-arches':''}`;
  const title=document.createElement('p');
  title.className='visual-title';
  title.textContent=four?'左の1項目は上の2本、2項目は下の2本の矢印で配る':'外の数を、括弧の中の2つの項へそれぞれかける';
  const stage=document.createElement('div');
  stage.className='distribution-math-stage';
  stage.setAttribute('role','img');
  stage.setAttribute('aria-label',title.textContent);
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox',four?'0 0 600 190':'0 0 420 150');
  svg.setAttribute('aria-hidden','true');
  const defs=document.createElementNS('http://www.w3.org/2000/svg','defs');
  const suffix=four?'four':'two';
  addArrowMarker(defs,`${suffix}-blue-arrow`,'#075b8f');
  addArrowMarker(defs,`${suffix}-orange-arrow`,'#b45309');
  svg.append(defs);
  const label=(className,latex,parent=stage)=>{const span=document.createElement('span');span.className=`distribution-math-label ${className}`;span.textContent=`\\(${latex}\\)`;parent.append(span);return span;};
  if(!four){
    svgPath(svg,'M 57 87 C 92 35, 145 33, 181 76','hint-arch short',`${suffix}-blue-arrow`);
    svgPath(svg,'M 54 79 C 121 -1, 289 0, 326 76','hint-arch long',`${suffix}-orange-arrow`);
    label('source',String(p.k));label('open','\\bigl(');label('first',`${p.a}x`);label('second',p.b<0?`-${Math.abs(p.b)}`:`+${p.b}`);label('close','\\bigr)');
    const one=document.createElement('span');one.className='distribution-arc-number one';one.textContent='①';const two=document.createElement('span');two.className='distribution-arc-number two';two.textContent='②';stage.append(one,two);
  }else{
    const variable2=q.subskillTag==='exp.transfer'?'y':'';
    const signed=(value,variable='')=>value<0?`-${Math.abs(value)}${variable}`:`+${value}${variable}`;
    const expression=document.createElement('div');expression.className='four-expression';
    const left=document.createElement('div');left.className='four-binomial left-binomial';
    const right=document.createElement('div');right.className='four-binomial right-binomial';
    label('left-open','\\bigl(',left);label('left-first',`${p.a}x`,left);label('left-second',signed(p.b,variable2),left);label('left-close','\\bigr)',left);
    label('right-open','\\bigl(',right);label('right-first',`${p.c}x`,right);label('right-second',signed(p.d,variable2),right);label('right-close','\\bigr)',right);
    expression.append(left,right);stage.append(expression);
    const arch=(source,target,route,color,marker)=>{svgPath(svg,'M 0 0',`hint-arch ${route} ${color}`,marker);const path=svg.lastElementChild;path.dataset.source=source;path.dataset.target=target;path.dataset.route=route;};
    arch('left-first','right-first','upper near','front',`${suffix}-blue-arrow`);
    arch('left-first','right-second','upper far','front',`${suffix}-blue-arrow`);
    arch('left-second','right-first','lower near','back',`${suffix}-orange-arrow`);
    arch('left-second','right-second','lower far','back',`${suffix}-orange-arrow`);
  }
  stage.prepend(svg);box.append(title,stage);$('support-content').append(box);
}

function updateFourArchGeometry(root=document){
  root.querySelectorAll('.four-arches .distribution-math-stage').forEach(stage=>{
    const svg=stage.querySelector('svg');if(!svg)return;
    const bounds=stage.getBoundingClientRect();
    if(!bounds.width||!bounds.height)return;
    svg.setAttribute('viewBox',`0 0 ${bounds.width} ${bounds.height}`);
    svg.querySelectorAll('path.hint-arch').forEach(path=>{
      const source=stage.querySelector(`.${path.dataset.source}`)?.getBoundingClientRect();
      const target=stage.querySelector(`.${path.dataset.target}`)?.getBoundingClientRect();
      if(!source||!target)return;
      const upper=path.dataset.route.includes('upper');
      const far=path.dataset.route.includes('far');
      const sx=source.left+source.width/2-bounds.left;
      const tx=target.left+target.width/2-bounds.left;
      const sy=(upper?source.top-10:source.bottom+10)-bounds.top;
      const ty=(upper?target.top-10:target.bottom+10)-bounds.top;
      const control=upper?(far?3:17):bounds.height-(far?3:17);
      path.setAttribute('d',`M ${sx} ${sy} C ${sx} ${control}, ${tx} ${control}, ${tx} ${ty}`);
    });
  });
}

const KEYS={course:`nyushi-daimon2:v2:course:${COURSE_ID}`,history:`nyushi-daimon2:v2:history:${COURSE_ID}`};
const memory={}; const $=id=>document.getElementById(id); const state={screen:'HOME',mode:'normal',questions:[],index:0,results:[],score:0,reviewRound:0,locked:false};
const ink={tool:'pen',drawing:false,pointerId:null,hasMarks:false,last:null};
function storageGet(key, fallback){try{const value=localStorage.getItem(key);return value?JSON.parse(value):fallback;}catch{return memory[key]??fallback;}}
function storageSet(key,value){memory[key]=value;try{localStorage.setItem(key,JSON.stringify(value));}catch{}}
function storageRemove(key){delete memory[key];try{localStorage.removeItem(key);}catch{}}
function courseData(){return storageGet(KEYS.course,{schemaVersion:2,bestScore:0,lastMistakes:[]});}
function safeTypeset(element=document.body){if(!window.MathJax?.typesetPromise){requestAnimationFrame(()=>updateFourArchGeometry(element));return Promise.resolve();}return window.MathJax.typesetPromise([element]).catch(()=>{}).then(()=>requestAnimationFrame(()=>updateFourArchGeometry(element)));}
function show(name){['home','question','result'].forEach(id=>$( `${id}-screen`).hidden=id!==name);state.screen=name;$('handwriting-canvas').hidden=name!=='question';if(name!=='question')clearInk();safeTypeset($( `${name}-screen`));}
function dateText(value){return new Intl.DateTimeFormat('ja-JP',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value));}
function renderHistory(){const list=storageGet(KEYS.history,[]);const el=$('history-list');el.replaceChildren();if(!list.length){el.textContent='まだ記録はありません。';return;}for(const item of list){const row=document.createElement('div');row.className='history-item';row.textContent=`${dateText(item.at)}　${item.score} / ${item.total??8}　${item.cleared?'クリア':'挑戦中'}`;el.append(row);}}
function newSeed(){return fnv1a(`${Date.now()}|${performance.now()}|${state.reviewRound}`);}
function beginNormal(){state.mode='normal';state.questions=generateSet(newSeed());state.index=0;state.results=[];state.score=0;show('question');renderQuestion();}
function beginReview(){const mistakes=courseData().lastMistakes||[];state.mode='review';state.reviewRound++;state.questions=mistakes.map((m,i)=>generateQuestion(fnv1a(`${m.seed}|review|${state.reviewRound}`),'review',m.slotIndex??i));state.index=0;state.results=[];state.score=0;show('question');renderQuestion();}
function answerLatex(){return $('answer-field').getValue?.('latex') || $('answer-field').value || '';}
function lockAnswer(value){state.locked=value;state.lockedAt=value?Date.now():0;$('answer-field').readOnly=value;$('submit-button').hidden=value;$('next-button').hidden=!value;$('hint-button').disabled=value;document.querySelectorAll('[data-insert]').forEach(b=>b.disabled=value);}
function renderQuestion(){const q=state.questions[state.index];clearInk();$('progress-label').textContent=`Q ${state.index+1} / ${state.questions.length}`;$('score-label').textContent=`正解 ${state.score}`;$('progress-bar').style.width=`${(state.index/state.questions.length)*100}%`;$('question-heading').textContent=`\\[${q.promptParts[0].value}\\]`;$('answer-field').value='';$('answer-field').readOnly=false;$('support-content').replaceChildren(Object.assign(document.createElement('p'),{textContent:'式の形を見ながら、ヒントを順に使おう。'}));q.hintLevel=0;$('hint-button').textContent='ヒント1を見る';clearAnswerNotice();lockAnswer(false);window.scrollTo(0,0);followVirtualKeyboard.update?.();safeTypeset($('question-screen'));setTimeout(()=>$('answer-field').focus(),0);}
function appendMath(text){const p=document.createElement('p');p.className='math-line';p.textContent=text;$('support-content').append(p);safeTypeset($('support-content'));}
function appendHintText(text){const p=document.createElement('p');p.className='hint-text';p.textContent=text;$('support-content').append(p);}
function appendHintStep(number,title,math,note){const card=document.createElement('section');card.className='hint-step';const head=document.createElement('div');head.className='hint-step-heading';const badge=document.createElement('span');badge.className='hint-step-badge';badge.textContent=String(number);const heading=document.createElement('strong');heading.textContent=title;head.append(badge,heading);card.append(head);if(math){const line=document.createElement('p');line.className='hint-step-math';line.textContent=`\\[${math}\\]`;card.append(line);}if(note){const detail=document.createElement('p');detail.className='hint-step-note';detail.textContent=note;card.append(detail);}$('support-content').append(card);}
function hintOverview(q){$('support-content').replaceChildren();const lead={'exp.distribute':'分配法則を使う問題です。外の数を、括弧の中の2項へ1回ずつかけます。','exp.xaxb':'「(x+a)(x+b)」の乗法公式を使う問題です。a と b を見つけましょう。','exp.general':'2つの二項式を展開する問題です。4つの積を、順番に書き出しましょう。','exp.square':'同じ二項式の平方です。「(A+B)²」の乗法公式を使います。','exp.sumdiff':'同じ項と、符号が反対の項があります。「和と差の積」の乗法公式を使います。','exp.transfer':'文字が2種類でも方法は同じです。4つの積を作り、同類項をまとめます。'}[q.subskillTag];appendHintText(lead);}
function svgText(svg,x,y,value,className='hint-label',anchor='middle'){const text=document.createElementNS('http://www.w3.org/2000/svg','text');text.setAttribute('x',x);text.setAttribute('y',y);text.setAttribute('text-anchor',anchor);text.setAttribute('class',className);text.textContent=value;svg.append(text);return text;}
function svgPath(svg,d,className,markerId){const path=document.createElementNS('http://www.w3.org/2000/svg','path');path.setAttribute('d',d);path.setAttribute('class',className);if(markerId)path.setAttribute('marker-end',`url(#${markerId})`);svg.append(path);}
function addArrowMarker(defs,id,color){const marker=document.createElementNS('http://www.w3.org/2000/svg','marker');marker.setAttribute('id',id);marker.setAttribute('markerWidth','8');marker.setAttribute('markerHeight','8');marker.setAttribute('refX','7');marker.setAttribute('refY','4');marker.setAttribute('orient','auto');const arrow=document.createElementNS('http://www.w3.org/2000/svg','path');arrow.setAttribute('d','M0,0 L8,4 L0,8 z');arrow.setAttribute('fill',color);marker.append(arrow);defs.append(marker);}
function renderDistributionArches(q){const box=document.createElement('div');box.className='distribution-visual';const title=document.createElement('p');title.className='visual-title';title.textContent=q.subskillTag==='exp.distribute'?'外の数を、括弧の中の2つの項へそれぞれかける':'左の各項を、右の2つの項へそれぞれかける';const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 420 215');svg.setAttribute('role','img');svg.setAttribute('aria-label',title.textContent);const defs=document.createElementNS('http://www.w3.org/2000/svg','defs');addArrowMarker(defs,'short-arrow','#075b8f');addArrowMarker(defs,'long-arrow','#b45309');svg.append(defs);if(q.subskillTag==='exp.distribute'){const {k,a,b}=q.generatedParams;const second=b<0?`− ${Math.abs(b)}`:`+ ${b}`;svgText(svg,55,128,String(k),'hint-expression source');svgText(svg,91,128,'(','hint-paren');svgText(svg,168,128,`${a}x`,'hint-expression target-one');svgText(svg,273,128,second,'hint-expression target-two');svgText(svg,345,128,')','hint-paren');svgPath(svg,'M 61 103 C 88 55, 130 52, 163 96','hint-arch short','short-arrow');svgPath(svg,'M 58 94 C 112 8, 245 8, 278 96','hint-arch long','long-arrow');svgText(svg,154,83,'①','hint-number one');svgText(svg,284,72,'②','hint-number two');const chip1=document.createElementNS('http://www.w3.org/2000/svg','rect');chip1.setAttribute('x','25');chip1.setAttribute('y','164');chip1.setAttribute('width','172');chip1.setAttribute('height','36');chip1.setAttribute('rx','9');chip1.setAttribute('class','calc-chip one');svg.append(chip1);const chip2=chip1.cloneNode();chip2.setAttribute('x','223');chip2.setAttribute('class','calc-chip two');svg.append(chip2);svgText(svg,111,188,`① ${k} × (${a}x)`,'calc-text');svgText(svg,309,188,`② ${k} × (${b})`,'calc-text');}else{svgText(svg,58,130,'左の項','hint-expression source');svgText(svg,185,130,'右の項①','hint-expression target-one');svgText(svg,310,130,'右の項②','hint-expression target-two');svgPath(svg,'M 72 104 C 98 56, 145 54, 181 98','hint-arch short','short-arrow');svgPath(svg,'M 68 94 C 122 8, 267 10, 305 98','hint-arch long','long-arrow');}
box.append(title,svg);$('support-content').append(box);}
function renderFormulaHint(q){const {a,b}=q.generatedParams;if(q.subskillTag==='exp.xaxb'){appendHintStep(1,'式の形を見る','(x+p)(x+q)=x^2+(p+q)x+pq',`左の定数が ${a}、右の定数が ${b} です。`);appendHintStep(2,'「足す」と「かける」を計算する',`(${a})+(${b})=\\square,\\qquad (${a})\\times(${b})=\\square`,'足した数は x の係数、かけた数は最後の項になります。');appendHintStep(3,'公式へ入れる','x^2+(\\square)x+\\square','空欄に計算結果を入れ、符号を整えます。');return;}if(q.subskillTag==='exp.square'){appendHintStep(1,'同じ括弧の2乗を見つける','(A+B)^2=A^2+2AB+B^2','左の平方・中央の2倍・右の平方、の3項になります。');appendHintStep(2,'この問題の部分を公式へ入れる',`A=${a}x,\\quad B=${b}`,'Bの負号も数の一部として、そのまま入れます。');appendHintStep(3,'3つを1つずつ計算する',`(${a}x)^2+2\\times(${a}x)\\times(${b})+(${b})^2`,'①左の平方 ②中央の積 ③右の平方、の順に計算します。');return;}appendHintStep(1,'符号だけ反対の形を見つける','(A+B)(A-B)=A^2-B^2','同じ部分をA、符号だけ反対の部分をBと見ます。');appendHintStep(2,'この問題の部分を公式へ入れる',`A=${a}x,\\quad B=${b}`,'真ん中の2項は足すと0になるため、平方だけが残ります。');appendHintStep(3,'2つの平方を計算する',`(${a}x)^2-(${b})^2`,'それぞれを平方し、間の「−」を最後まで残します。');}
function renderDistributionSteps(q){renderDistributionArches(q);const p=q.generatedParams;if(q.subskillTag==='exp.distribute'){appendHintStep(1,'1本目の矢印を計算する',`${p.k}\\times(${p.a}x)=(${p.k}\\times${p.a})x=\\square x`,'数どうしをかけ、文字 x はそのまま残します。');appendHintStep(2,'2本目の矢印を計算する',`${p.k}\\times(${p.b})=\\square`,'負の数をかけるときは、先に答えの符号を決めます。');appendHintStep(3,'2つの結果を並べる','\\square x+\\square','xの項を先、数だけの項を後に書きます。符号に注意しましょう。');return;}const isTransfer=q.subskillTag==='exp.transfer';const leftSecond=isTransfer?`${p.b}y`:`${p.b}`;const rightSecond=isTransfer?`${p.d}y`:`${p.d}`;appendHintStep(1,'左の1項目を2回かける',`(${p.a}x)\\times(${p.c}x),\\qquad (${p.a}x)\\times(${rightSecond})`,'係数どうしと文字どうしに分けて計算します。');appendHintStep(2,'左の2項目を2回かける',`(${leftSecond})\\times(${p.c}x),\\qquad (${leftSecond})\\times(${rightSecond})`,'これで4つの積がそろいます。かけ忘れがないか確認しましょう。');if(isTransfer)appendHintStep(3,'同じ種類の項を見つける','x^2,\\quad xy,\\quad xy,\\quad y^2','2つの xy の項だけを足し、x²・xy・y²の順に並べます。');else appendHintStep(3,'同類項をまとめる','x^2,\\quad x,\\quad x,\\quad 1','2つの x の項の係数を足し、x²・x・定数項の順に並べます。');}
function addFlowRow(flow,number,math,explanation,node){const row=document.createElement('div');row.className='hint-flow-row';const calc=document.createElement('div');calc.className='hint-flow-calc';const note=document.createElement('div');note.className='hint-flow-note';const badge=document.createElement('span');badge.className='hint-flow-number';badge.textContent=String(number);if(node)calc.append(node);else{const formula=document.createElement('p');formula.textContent=`\\[${math}\\]`;calc.append(formula);}const text=document.createElement('p');text.textContent=explanation;note.append(badge,text);row.append(calc,note);flow.append(row);}
function renderHintFlow(q,stage){let flow=$('support-content').querySelector('.hint-flow');if(stage===1){$('support-content').replaceChildren();renderFormulaGuide(q);flow=document.createElement('div');flow.className='hint-flow';$('support-content').append(flow);const first=hintFlowRows(q)[0];const showArches=first.diagram||q.subskillTag==='exp.general'||q.subskillTag==='exp.transfer';if(showArches){renderMathDistributionArches(q);const diagram=$('support-content').querySelector('.distribution-visual');addFlowRow(flow,1,null,first.note,diagram);}else addFlowRow(flow,1,first.math,first.note);}else hintFlowRows(q).slice(1,2).forEach((row,index)=>addFlowRow(flow,index+2,row.math,row.note));}
// 判定の見た目（kind ごとに色と文言を分ける。途中・書き方は値の誤りと区別する）
const VERDICT={
  correct:{title:'○ 正解',tone:'good'},
  negDenominator:{title:'△ 書き直そう',note:'正解には数えません。分母のマイナスを前に出して書き直そう。',tone:'partial'},
  unfinished:{title:'× 不正解（あと一歩）',tone:'unfinished'},
  notation:{title:'× 不正解（書き方）',tone:'notation'},
  wrong:{title:'× 不正解',tone:'bad'}
};
function verdictOf(result){return VERDICT[result&&result.kind]||VERDICT.wrong;}
function clearAnswerNotice(){const el=$('answer-notice');el.textContent='';el.className='answer-notice';el.hidden=true;}
function showAnswerNotice(text,tone){const el=$('answer-notice');el.textContent=text;el.className=`answer-notice ${tone}`;el.hidden=!text;followVirtualKeyboard.update?.();}
function safeGrade(q,raw){try{return gradeAnswer(q,raw);}catch(error){console.warn('採点エラー',error);return {status:'unreadable',kind:'incomplete',reason:'ERROR',message:'式の書き方を確かめよう。'};}}
// 先頭の「=」（=x^2+9x+14）は、末尾の「=」と同じ一言にそろえる（表示だけ。採点しないことは変わらない）
const EQUALS_MESSAGE='答えだけを書こう（= の使い方を確かめよう）。';
// 生徒の式の表示用 LaTeX。部品の studentLatex が無いとき（使わない文字など）は、部品で読み直して安全に描き直す。読めなければ空。
function displayLatexOf(result,raw){const own=studentMathLatex(result);if(own)return own;try{const core=window.NyushiCore;if(!raw||core.isBlank(raw))return '';return core.toLatex(core.parse(raw).ast)||'';}catch{return '';}}
// 幅 760px 以下ではヒント欄が消えるので、お知らせ欄にも「あなたの答え」「正しい答え」を出す（CSS で狭い幅だけ表示）
function appendNoticeAnswers(latex,blank,answerLatex){const box=document.createElement('div');box.className='notice-answers';const mine=document.createElement('p');mine.textContent=latex?`あなたの答え：\\(${latex}\\)`:(blank?'あなたの答え：入力なし':'あなたの答え：（式として読めませんでした）');const right=document.createElement('p');right.textContent=`正しい答え：\\(${answerLatex}\\)`;box.append(mine,right);$('answer-notice').append(box);safeTypeset($('answer-notice'));followVirtualKeyboard.update?.();}
function submit(){
  if(state.locked||state.screen!=='question')return;
  const q=state.questions[state.index];
  const raw=answerLatex();
  const result=safeGrade(q,raw);
  // 空欄・書きかけは採点しない・消費しない・ロックしない・記録しない
  if(result.status==='empty'||result.status==='unreadable'||window.NyushiCore?.consumes?.(result)===false){showAnswerNotice(/^\s*=/.test(raw)?EQUALS_MESSAGE:(result.message||'答えを入力してから決定しよう。'),'incomplete');$('answer-field').focus();return;}
  finishQuestion(result);
}
function studentMathLatex(result){return result&&typeof result.studentLatex==='string'&&result.studentLatex?result.studentLatex:'';}
function appendStudentAnswer(content,latex,blank){if(latex){appendMath(`あなたの答え：\\(${latex}\\)`);return;}const p=document.createElement('p');p.textContent=blank?'あなたの答え：入力なし':'あなたの答え：（式として読めませんでした）';content.append(p);}
function finishQuestion(response, gaveUp=false){
  const q=state.questions[state.index];
  const raw=answerLatex();
  const correct=!gaveUp&&response.status==='correct';
  // ギブアップのときも、入力があれば安全に描き直した式だけを表示する
  const shown=gaveUp?(window.NyushiCore?.isBlank?.(raw)!==false?null:safeGrade(q,raw)):response;
  const studentLatex=displayLatexOf(shown,raw);
  const blank=!raw||window.NyushiCore?.isBlank?.(raw)!==false;
  const verdict=gaveUp?VERDICT.wrong:verdictOf(response);
  if(correct)state.score++;
  $('score-label').textContent=`正解 ${state.score}`;
  state.results.push({question:q,correct,status:gaveUp?'wrong':response.status,kind:gaveUp?'wrong':response.kind,studentLatex,blank,code:gaveUp?'GIVE_UP':response.code});
  const content=$('support-content');content.replaceChildren();
  const title=document.createElement('p');title.className=`feedback ${verdict.tone}`;title.textContent=verdict.title;content.append(title);
  const baseMessage=gaveUp?'答えまで確認しました。ヒントと同じ方法で計算をつなげて確認しよう。':(correct?'積をすべて処理して、同類項もきちんとまとめられたね。':(response.message||''));
  const message=[verdict.note,baseMessage].filter(Boolean).join(' ');
  showAnswerNotice(correct||!message?verdict.title:`${verdict.title}　${message}`,verdict.tone);
  if(!correct)appendNoticeAnswers(studentLatex,blank,q.answerLatex);
  if(!correct){appendStudentAnswer(content,studentLatex,blank);appendMath(`正しい答え：\\(${q.answerLatex}\\)`);const note=document.createElement('p');note.className=`feedback-note ${verdict.tone}`;note.textContent=message;content.append(note);renderFormulaGuide(q,content);appendMath(q.workedSolution);}
  else{const note=document.createElement('p');note.textContent=message;content.append(note);}
  lockAnswer(true);safeTypeset(content);
}
function hint(){const q=state.questions[state.index];if(q.hintLevel===2){$('final-hint-dialog').showModal();return;}q.hintLevel++;renderHintFlow(q,q.hintLevel);$('hint-button').textContent=q.hintLevel===1?'ヒント2を見る':'答えを見る';safeTypeset($('support-content'));}
function finalHint(){const q=state.questions[state.index];$('final-hint-dialog').close();q.hintLevel=3;finishQuestion({status:'wrong',kind:'wrong',code:'GIVE_UP',message:''},true);}
// 採点から NEXT_GUARD_MS の間は「次へ」を受け付けない（Enter のすばやい2回押しで判定を見ないまま進むのを防ぐ）
const NEXT_GUARD_MS=500;
function next(){if(state.screen!=='question'||!state.locked||Date.now()-(state.lockedAt||0)<NEXT_GUARD_MS)return;if(state.index<state.questions.length-1){state.index++;renderQuestion();return;}finishSet();}
function finishSet(){const misses=state.results.filter(r=>!r.correct);if(state.mode==='normal'){const course=courseData();course.bestScore=Math.max(course.bestScore,state.score);course.lastMistakes=misses.map((r,i)=>({seed:r.question.seed,templateId:r.question.templateId,subskillTag:r.question.subskillTag,slotIndex:state.results.indexOf(r)}));storageSet(KEYS.course,course);const history=storageGet(KEYS.history,[]);history.unshift({at:Date.now(),score:state.score,total:state.questions.length,cleared:state.score>=9});storageSet(KEYS.history,history.slice(0,20));}renderResult();show('result');}
function renderResult(){const isReview=state.mode==='review';$('result-score').textContent=`${state.score} / ${state.questions.length} 問 正解`;$('result-message').textContent=isReview?(state.score===state.questions.length?'すべて正解！復習完了です。':'まちがえた問題は、別の数値で続けて練習できます。'):(state.score>=9?'クリア！この調子で計算の正確さを保とう。':'結果を見て、まちがえた型を復習しよう。');const list=$('review-list');list.replaceChildren();for(const [i,r] of state.results.entries()){const card=document.createElement('article');card.className=`review-item ${r.correct?'correct':'incorrect'}`;const heading=document.createElement('h2');heading.textContent=`Q${i+1}　${r.correct?VERDICT.correct.title:verdictOf(r).title}`;card.append(heading);const prompt=document.createElement('p');prompt.textContent=`問題：\\(${r.question.promptParts[0].value}\\)`;card.append(prompt);const answer=document.createElement('p');answer.className='review-answer';answer.textContent=`あなたの答え：${r.studentLatex?`\\(${r.studentLatex}\\)`:(r.blank?'入力なし':'（式として読めませんでした）')}`;const right=document.createElement('p');right.className='review-answer';right.textContent=`正答：\\(${r.question.answerLatex}\\)`;card.append(answer,right);list.append(card);}$('review-button').hidden=!state.results.some(r=>!r.correct);safeTypeset($('result-screen'));}
function quit(){if(state.screen==='question'&&state.mode==='normal'&&state.index>0){const history=storageGet(KEYS.history,[]);history.unshift({at:Date.now(),score:state.score,total:state.questions.length,cleared:false});storageSet(KEYS.history,history.slice(0,20));}show('home');renderHistory();}
function inkContext(){return $('handwriting-canvas').getContext('2d');}function resizeInk(){const canvas=$('handwriting-canvas'),dpr=devicePixelRatio||1,copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;copy.getContext('2d').drawImage(canvas,0,0);canvas.width=innerWidth*dpr;canvas.height=innerHeight*dpr;const ctx=inkContext();ctx.setTransform(1,0,0,1,0,0);if(copy.width)ctx.drawImage(copy,0,0,canvas.width,canvas.height);ctx.setTransform(dpr,0,0,dpr,0,0);}function clearInk(){const canvas=$('handwriting-canvas');inkContext().clearRect(0,0,canvas.width,canvas.height);ink.hasMarks=false;$('eraser-button').disabled=true;$('clear-handwriting-button').disabled=true;}function setInkTool(tool){ink.tool=tool;$('pen-button').setAttribute('aria-pressed',String(tool==='pen'));$('eraser-button').setAttribute('aria-pressed',String(tool==='eraser'));$('handwriting-status').textContent=tool==='pen'?'書き込み中':'消しゴム中';}function drawInk(x,y,first=false){const ctx=inkContext();ctx.globalCompositeOperation=ink.tool==='eraser'?'destination-out':'source-over';ctx.lineWidth=ink.tool==='eraser'?23:3;ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(ink.last?.x??x,ink.last?.y??y);ctx.lineTo(x,y);ctx.stroke();if(first){ctx.beginPath();ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill();}ink.last={x,y};ink.hasMarks=true;$('eraser-button').disabled=false;$('clear-handwriting-button').disabled=false;}
function setupHandwriting(){const protectedSelector='button, math-field, input, textarea, select, a, [role="button"], label, .math-field-wrap, .ML__keyboard, .ML__keyboard *, [class^="MLK__"], [class*=" MLK__"]';const stop=event=>{if(event.pointerId===ink.pointerId){ink.drawing=false;ink.pointerId=null;ink.last=null;}};resizeInk();addEventListener('resize',resizeInk);document.addEventListener('pointerdown',event=>{if(state.screen!=='question'||event.target.closest(protectedSelector))return;const toolbar=document.querySelector('.handwriting-toolbar');if(!toolbar||!toolbar.getClientRects().length)return; // ツールバーが出ていない（狭い幅）ときは手書きしない
ink.drawing=true;ink.pointerId=event.pointerId;event.preventDefault();drawInk(event.clientX,event.clientY,true);},{capture:true});document.addEventListener('pointermove',event=>{if(!ink.drawing||event.pointerId!==ink.pointerId)return;const under=document.elementFromPoint(event.clientX,event.clientY);if(under?.closest(protectedSelector)){stop(event);return;}event.preventDefault();drawInk(event.clientX,event.clientY);},{capture:true});document.addEventListener('pointerup',stop,{capture:true});document.addEventListener('pointercancel',stop,{capture:true});$('pen-button').addEventListener('click',()=>setInkTool('pen'));$('eraser-button').addEventListener('click',()=>setInkTool('eraser'));$('clear-handwriting-button').addEventListener('click',clearInk);setInkTool('pen');}
// ===== 共通の小さな部品（大問2シリーズ8本でそろえる） =====
// 入力欄の「決定」を、実キーの Enter（GraderCore.setupMathField の onEnter）と、仮想キーボードの ↵（MathLive の change）の
// 両方で受ける。↵ は keydown を出さないため change で拾う。change は欄からフォーカスが外れたときにも出るので、
// 欄にフォーカスがあるときだけ受ける。同じ操作で両方が来ても、400ms 以内の2回目は無視して二重採点を防ぐ。
function bindMathFieldSubmit(mf,onSubmit){
  if(!mf||mf.dataset.submitBound)return;mf.dataset.submitBound='1';
  let last=0;const fire=()=>{const now=Date.now();if(now-last<400)return;last=now;onSubmit();};
  if(window.GraderCore)window.GraderCore.setupMathField(mf,{onEnter:event=>{if(!event.repeat)fire();}});
  mf.addEventListener('change',()=>{const focused=typeof mf.hasFocus==='function'?mf.hasFocus():document.activeElement===mf;if(focused)fire();});
}
// 仮想キーボードが出ている間は、<html> に vk-open を付けて高さ固定をゆるめ（CSS 側）、
// getTargets() が返す要素（入力欄・判定・決定ボタン）がキーボードの上に見えるようにスクロールする。閉じたら先頭へ戻す。
function followVirtualKeyboard(getTargets){
  const vk=window.mathVirtualKeyboard;if(!vk||followVirtualKeyboard.bound)return;followVirtualKeyboard.bound=true;
  followVirtualKeyboard.getTargets=getTargets;
  const update=()=>{
    const h=Math.round(vk.boundingRect?.height||0),open=vk.visible!==false&&h>0,root=document.documentElement;
    const was=root.classList.contains('vk-open');root.classList.toggle('vk-open',open);root.style.setProperty('--vk-height',`${open?h:0}px`);
    if(!open){if(was)window.scrollTo(0,0);return;}
    requestAnimationFrame(()=>{
      const els=(followVirtualKeyboard.getTargets()||[]).filter(e=>e&&e.getClientRects().length);if(!els.length)return; // 隠れている要素（rect が 0,0）は除く
      const rects=els.map(e=>e.getBoundingClientRect()),top=Math.min(...rects.map(r=>r.top)),bottom=Math.max(...rects.map(r=>r.bottom));
      const visibleBottom=window.innerHeight-h-8;let dy=0;
      if(bottom>visibleBottom)dy=bottom-visibleBottom;if(top-dy<8)dy=top-8;
      if(dy)window.scrollBy(0,dy);
    });
  };
  // 0.98.4 では開いたときに geometrychange が出ないことがある（閉じたときだけ出る）ので、toggle でも測り直す
  vk.addEventListener('geometrychange',update);vk.addEventListener('virtual-keyboard-toggle',()=>{update();setTimeout(update,350);});window.addEventListener('resize',update);
  followVirtualKeyboard.update=update;
}
// 入力欄は1回だけ設定する（問題ごとに呼ぶと Enter が重なって二重採点になる）。値の書き戻しはしない。
// 答えたあと（ロック中）の Enter・↵ は「次へ」。
function setupAnswerField(){const mf=$('answer-field');try{mf.mathModeSpace='\\:';}catch{}bindMathFieldSubmit(mf,()=>{if(state.screen!=='question')return;if(state.locked)next();else submit();});mf.addEventListener('input',event=>{if(event&&event.inputType==='insertLineBreak')return; /* ↵ の後に来る input では一言を消さない */if(!state.locked)clearAnswerNotice();});followVirtualKeyboard(()=>[document.querySelector('.math-field-wrap'),$('answer-notice'),document.querySelector('.answer-actions')]);}
// ボタンの式を入れる。#0 の枠があればカーソルを枠の中へ入れる。
function insertLatex(mf,latex){if(!mf||state.locked)return;const options={selectionMode:'placeholder',focus:true};try{mf.insert(latex,options);}catch{try{mf.executeCommand(['insert',latex,options]);}catch{}}mf.focus();}
function init(){renderHistory();show('home');setupAnswerField();setupHandwriting();$('start-button').addEventListener('click',beginNormal);$('clear-history-button').addEventListener('click',()=>{if(confirm('このアプリの学習記録を消します。よろしいですか？')){storageRemove(KEYS.course);storageRemove(KEYS.history);renderHistory();}});$('submit-button').addEventListener('click',submit);$('next-button').addEventListener('click',next);$('hint-button').addEventListener('click',hint);$('confirm-final-hint').addEventListener('click',finalHint);$('cancel-final-hint').addEventListener('click',()=>$('final-hint-dialog').close());$('quit-button').addEventListener('click',quit);$('result-home-button').addEventListener('click',quit);$('again-button').addEventListener('click',beginNormal);$('review-button').addEventListener('click',beginReview);document.querySelectorAll('[data-insert]').forEach(button=>button.addEventListener('click',()=>insertLatex($('answer-field'),button.dataset.insert)));window.addEventListener('error',event=>console.warn('画面処理エラー',event.error));}
window.addEventListener('DOMContentLoaded',init);
