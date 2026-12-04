
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const root=__dirname;
const sources=['generator.js','storage.js'].map(file=>fs.readFileSync(root+'/'+file,'utf8')).join('\n');
const result=vm.runInNewContext(sources+`
let samples=0;let diagrams=0;
for(let g=1;g<=4;g++)for(let l=0;l<=2;l++)for(const t of available(g))for(let i=0;i<500;i++){
 const question=gen(t,g,l), possible=options(question);
 if(new Set(possible).size!==possible.length||!possible.includes(question.answer))throw Error(t);
 if(question.text.includes('számjegy')&&possible.some(it=>it<0||it>9))throw Error('Digit options');
 if(question.shape)diagrams++;
 if(question.pair&&(question.dividend!==question.divisor*question.quotient+question.remainder||question.remainder<1||question.remainder>=question.divisor))throw Error('Remainder');
 if(['add','sub','mul','div','order'].includes(t)){
   const expression=question.text.split('=')[0].replaceAll('−','-').replaceAll('×','*').replaceAll(':','/');
   if(new Function('return '+expression)()!==question.answer)throw Error(t);
 }
 samples++;
}
const profile=fresh();
const state={profiles:[profile],active:profile.id,sound:true};
if(migrateState(state).version!==1||migrateState({...state,version:99}))throw Error('Migration');
for(const field of ['by','days','worlds'])if(migrateState({...state,profiles:[{...profile,[field]:[]}]}))throw Error(field);
const data=new Map([[KEY,'broken JSON']]);
const storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
const attempt=readLocalState(storage);
if(attempt.recovery!=='broken JSON'||attempt.state||data.get(KEY)!==data.get(RECOVERY_KEY))throw Error('Recovery');
({samples,diagrams});
`);
assert.equal(result.samples,63000);assert.ok(result.diagrams>0);console.log(result);
