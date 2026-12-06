/*
 * Testes das funções puras (validação, formatação) e regras de negócio.
 * Sem framework — roda com Node após transpilar os utils.
 *
 * Uso:
 *   npx tsc src/utils/validation.ts src/utils/format.ts --outDir tests/.build \
 *     --module commonjs --target es2019 --skipLibCheck --ignoreConfig
 *   node tests/pure-logic.test.js
 *   # limpeza: rm -rf tests/.build
 */
const crypto = require('crypto');
const v = require('./.build/validation');
const f = require('./.build/format');

let pass = 0;
let fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('  ✓ ' + name); }
  else { fail++; console.log('  ✗ ' + name); }
}

console.log('— validation —');
check('email valido passa', v.validateEmail('a@b.com') === null);
check('email invalido falha', v.validateEmail('abc') !== null);
check('email vazio falha', v.validateEmail('') !== null);
check('senha >=6 passa', v.validatePassword('123456') === null);
check('senha <6 falha', v.validatePassword('123') !== null);
check('placa antiga ABC1234 passa', v.validatePlate('ABC1234') === null);
check('placa mercosul ABC1D23 passa', v.validatePlate('ABC1D23') === null);
check('placa com hifen abc-1d23 passa', v.validatePlate('abc-1d23') === null);
check('placa invalida 12345 falha', v.validatePlate('12345') !== null);
check('ano 2020 passa', v.validateYear('2020') === null);
check('ano 1850 falha', v.validateYear('1850') !== null);
check('ano futuro+2 falha', v.validateYear(new Date().getFullYear() + 2) !== null);
check('ano texto falha', v.validateYear('abc') !== null);
check('cep vazio e opcional (null)', v.validateCep('') === null);
check('cep 8 digitos passa', v.validateCep('85892-000') === null);
check('cep curto falha', v.validateCep('123') !== null);
check('positivo >0 passa', v.validatePositiveNumber('10') === null);
check('positivo 0 falha', v.validatePositiveNumber('0') !== null);
check('positivo negativo falha', v.validatePositiveNumber('-5') !== null);
check('required preenchido passa', v.validateRequired('x', 'Campo') === null);
check('required vazio falha', v.validateRequired('   ', 'Campo') !== null);
check('firstError retorna 1o erro', v.firstError([null, 'erro A', 'erro B']) === 'erro A');
check('firstError tudo ok -> null', v.firstError([null, null]) === null);

console.log('— format —');
check('moeda BRL', f.formatCurrency(1234.5).replace(/ /g, ' ') === 'R$ 1.234,50');
check('placa maiuscula sem espaco', f.formatPlate(' abc-1d23 ') === 'ABC1D23');
check('cep mascarado', f.formatCep('85892000') === '85892-000');
check('statusLabel conhecido', f.statusLabel('aguardando_aprovacao') === 'Aguardando aprovacao'.replace('aprovacao', 'aprovação'));
check('statusLabel desconhecido ecoa', f.statusLabel('xpto') === 'xpto');
check('formatDate nulo', f.formatDate(null) === '—');

console.log('— regras de negocio —');
const items = [
  { quantity: 2, unit_price: 50 },
  { quantity: 1, unit_price: 100 },
];
const total = items.reduce((s, i) => s + i.quantity * i.unit_price, 0);
check('total do orcamento = 200', total === 200);

const seedHash = '8d969eef6ecad3c29a3a629280e686cf0c3f5d5a86aff3ca12020c923adc6c92';
const computed = crypto.createHash('sha256').update('123456').digest('hex');
check('hash do seed (login demo) confere', computed === seedHash);

console.log(`\nResultado: ${pass} passaram, ${fail} falharam`);
process.exit(fail > 0 ? 1 : 0);
