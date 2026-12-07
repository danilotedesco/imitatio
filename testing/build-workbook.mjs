// Builds testing/imitatio-test-workbook.html (one self-contained file) from
// testing/workbook-template.html and testing/test-catalogue.js.
// Usage: node testing/build-workbook.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
const template = readFileSync(join(dir, 'workbook-template.html'), 'utf8');
const catalogue = readFileSync(join(dir, 'test-catalogue.js'), 'utf8');
if (!template.includes('/*__CATALOGUE__*/')) throw new Error('placeholder missing in template');
if (catalogue.includes('</script')) throw new Error('catalogue must not contain </script>');
const out = template.replace('/*__CATALOGUE__*/', () => catalogue);
writeFileSync(join(dir, 'imitatio-test-workbook.html'), out);
console.log('Wrote testing/imitatio-test-workbook.html');
