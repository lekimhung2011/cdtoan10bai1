/**
 * Console-only unit tests for latexToSpeech (not displayed to students).
 * Run with: npx tsx src/utils/latexToSpeech.test.ts
 */
import { latexToSpeech } from './latexToSpeech.ts';

const cases: { name: string; input: string; expectContains: string[] }[] = [
  {
    name: '1. Discriminant Delta',
    input: String.raw`\Delta = b^2 - 4ac`,
    expectContains: ['delta', 'equals', 'b squared', 'minus', 'four'],
  },
  {
    name: '2. Reduced discriminant Delta prime',
    input: String.raw`\Delta' = b'^2 - ac`,
    expectContains: ['delta prime', 'equals', 'b prime squared', 'minus'],
  },
  {
    name: '3. Union operator',
    input: String.raw`A \cup B`,
    expectContains: ['union'],
  },
  {
    name: '4. Union of two infinite intervals',
    input: String.raw`(-\infty; x_1) \cup (x_2; +\infty)`,
    expectContains: ['minus infinity', 'x sub one', 'union', 'x sub two', 'plus infinity'],
  },
  {
    name: '5. Linear equation in three unknowns',
    input: String.raw`x + y - 2z = 3`,
    expectContains: ['x plus y minus two z equals three'],
  },
  {
    name: '6. Leading negative term',
    input: String.raw`-y + z = 80`,
    expectContains: ['negative y plus z equals eighty'],
  },
  {
    name: '7. Decimals spoken digit by digit',
    input: String.raw`0.03x + 0.04y = 13.4`,
    expectContains: ['zero point zero three', 'zero point zero four', 'thirteen point four'],
  },
  {
    name: '8. Ordered triple with ordinal fractions',
    input: String.raw`(-4; \dfrac{11}{7}; \dfrac{12}{7})`,
    expectContains: ['ordered triple', 'negative four', 'eleven sevenths', 'twelve sevenths'],
  },
  {
    name: '9. Parametric solution set',
    input: String.raw`S = \{(-5y + 6; y; 7 - 6y) \mid y \in \mathbb{R}\}`,
    expectContains: ['set of all triples', 'such that', 'belongs to', 'real numbers'],
  },
  {
    name: '10. System array',
    input: String.raw`\left\{\begin{array}{rrrcr} x & \mkern-6mu {}+y & \mkern-6mu -2z & \mkern-6mu = & 3 \\ & \mkern-6mu y & \mkern-6mu +z & \mkern-6mu = & 7 \end{array}\right.`,
    expectContains: ['system of equations', 'first equation', 'second equation'],
  },
  {
    name: '11. Calculator keys boxed',
    input: String.raw`\boxed{\text{MODE}} \boxed{5} \boxed{2} \boxed{(-)} \boxed{=}`,
    expectContains: ['mode', 'five', 'two', 'negative', 'equals'],
  },
  {
    name: '12. Row operation arrow',
    input: String.raw`E_2 \to E_2 + (-7)E_1`,
    expectContains: ['E sub two becomes', 'negative seven'],
  },
];

let passed = 0;
for (const c of cases) {
  const out = latexToSpeech(c.input);
  const lower = out.toLowerCase();
  const missing = c.expectContains.filter((tok) => !lower.includes(tok.toLowerCase()));
  if (missing.length === 0) {
    passed++;
    console.log(`PASS [${c.name}] -> "${out}"`);
  } else {
    console.error(`FAIL [${c.name}] -> "${out}" (missing: ${missing.join(', ')})`);
  }
}
console.log(`\nSummary: ${passed}/${cases.length} tests passed.`);
