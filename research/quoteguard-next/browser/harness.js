export const results=[];
export function test(name,fn){try{fn();results.push({name,passed:true});}catch(e){results.push({name,passed:false,error:e.message});}}
export const assert={equal(a,b){if(a!==b)throw Error('Expected '+b+'; actual '+a)},notEqual(a,b){if(a===b)throw Error('Unexpected '+b)},ok(v){if(!v)throw Error('Assertion failed')}};
