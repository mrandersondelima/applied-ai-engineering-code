// Arrays and functional methods
const notes = [7, 8.5, 6, 9];
const double = notes.map(n => n * 2);              // transforms each item
const approved = notes.filter(n => n >= 7);       // selects
const sum = notes.reduce((acc, n) => acc + n, 0); // accumulates
const average = sum / notes.length;                 // 7.625

// Objects and destructuring
const student = { name: 'Ana', age: 20 };
const { name } = student;

// Async/await: every AI API call is asynchronous
async function search() {
  const resp = await fetch('https://example.com/api');
  return await resp.json();
}

// Modules
import fs from 'node:fs/promises';
