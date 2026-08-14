import {
  generateQuestion, generateSet, parsePolynomial, samePolynomial, assessAnswer,
  polynomialLatex, hintFlowRows, formulaLatex, workedSolutionLatex
} from './questions.js';

let total=0;
function check(ok,message){total++;if(!ok)throw new Error(message);}

for(let seed=0;seed<1000;seed++)for(let slot=0;slot<10;slot++){
  const item=generateQuestion(seed,'normal',slot);
  const middle=hintFlowRows(item)[1].math;
  check(Boolean(formulaLatex(item)),`formula missing ${seed}/${slot}`);
  check(middle.replace(/\s/g,'')!==`=${item.answerLatex}`.replace(/\s/g,''),`middle equals answer ${seed}/${slot}`);
  check(samePolynomial(parsePolynomial(middle.slice(1)),item.answerSpec.canonicalValue),`middle is not equivalent ${seed}/${slot}: ${middle}`);
  check(workedSolutionLatex(item).includes(middle),`solution diverges from hint ${seed}/${slot}`);
  check(workedSolutionLatex(item).includes(item.answerLatex),`solution answer missing ${seed}/${slot}`);
}

for(let seed=0;seed<1000;seed++)for(let slot=0;slot<10;slot++){
  const q=generateQuestion(seed,'normal',slot);
  const reparsed=parsePolynomial(q.answerLatex);
  check(samePolynomial(reparsed,q.answerSpec.canonicalValue),`answer mismatch ${seed}/${slot}`);
  check(q.hints[2]&&q.workedSolution.includes(q.answerLatex),`hint mismatch ${seed}/${slot}`);
  const repeat=generateQuestion(seed,'normal',slot);
  check(JSON.stringify(q.generatedParams)===JSON.stringify(repeat.generatedParams),`non-deterministic ${seed}/${slot}`);
  check(assessAnswer(polynomialLatex(q.answerSpec.canonicalValue),q).correct,`canonical rejected ${seed}/${slot}`);
}

for(let seed=0;seed<1000;seed++){
  const set=generateSet(seed);
  check(set.length===10,`set length ${seed}`);
  check(new Set(set.map(q=>q.fingerprint)).size===10,`duplicate fingerprint ${seed}`);
  check(['exp.general','exp.square','exp.sumdiff'].every(tag=>set.filter(q=>q.subskillTag===tag).length===2),`coverage ${seed}`);
}

for(let seed=0;seed<1000;seed++){
  const xaxb=generateQuestion(seed,'normal',1);
  check(xaxb.generatedParams.a!==xaxb.generatedParams.b,`xaxb duplicated binomial ${seed}`);
  check(xaxb.generatedParams.a!==-xaxb.generatedParams.b,`xaxb became sum-difference ${seed}`);
  const square=generateQuestion(seed,'normal',3);
  check(square.promptParts[0].value.includes('^2'),`square not shown with exponent ${seed}`);
}

for(let seed=0;seed<1000;seed++)for(let slot=0;slot<10;slot++){
  const item=generateQuestion(seed,'normal',slot);
  const rows=hintFlowRows(item);
  for(const row of rows){
    check(!/(?:\+\s*-|-\s*-|\+\s*\+|-\s*\+)/.test(row.math),`continued signs ${seed}/${slot}: ${row.math}`);
    check(!/\\times\s*\(\d+[xy]?\)/.test(row.math),`unneeded positive factor parentheses ${seed}/${slot}: ${row.math}`);
  }
  if(item.subskillTag==='exp.square'||item.subskillTag==='exp.sumdiff'){
    check(rows[1].math.includes(`(${item.generatedParams.a}x)^2`),`coefficient square missing parentheses ${seed}/${slot}: ${rows[1].math}`);
  }
}

const q=generateQuestion(7,'normal',1);
check(!assessAnswer(`(${q.promptParts[0].value})`,q).correct,'unexpanded accepted');
const ordered={...q,answerSpec:{...q.answerSpec,canonicalValue:{'2,0':1,'1,0':5,'0,0':6}}};
check(!assessAnswer('x^2+2x+3x+6',ordered).correct,'uncollected accepted');
check(!assessAnswer('x*x+5x+6',ordered).correct,'variable product accepted');
check(!assessAnswer('x(x)+5x+6',ordered).correct,'implicit variable product accepted');
check(!assessAnswer('xx+5x+6',ordered).correct,'adjacent variable product accepted');
check(assessAnswer('(x^2)+5x+6',ordered).correct,'redundant parentheses rejected');
check(assessAnswer('6+5x+x^2',ordered).correct,'term order rejected');
check(typeof assessAnswer('x^2--5x+6',ordered).correct==='boolean','double sign threw');

for(let seed=0;seed<1000;seed++)for(let slot=0;slot<10;slot++){
  const item=generateQuestion(seed,'normal',slot);
  for(const value of Object.values(item.diagnosticMatchers)){
    check(!samePolynomial(value,item.answerSpec.canonicalValue),`matcher equals canonical ${seed}/${slot}`);
  }
}

console.log(`PASS: ${total} assertions`);
