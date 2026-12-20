const text = '{"name":"Ana","grades":[8,9.5],"active":true}';
const obj = JSON.parse(text);           // text -> object
console.log(obj.grades[1]);               // 9.5
console.log(JSON.stringify(obj, null, 2)); // object -> formatted text
