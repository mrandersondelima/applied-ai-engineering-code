const output = document.querySelector('#answer')!;
await ask('Summarize the order', t => { output.textContent = t; });   // textContent: never innerHTML with model output
