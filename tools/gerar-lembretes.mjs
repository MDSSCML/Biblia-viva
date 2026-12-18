// Gera os arquivos .ics fixos do lembrete diário (um por horário, de 30 em 30 minutos).
// O iPhone abre melhor um arquivo .ics de verdade, servido pelo site, do que um gerado na hora.
//
// Uso (na pasta do projeto):  node tools/gerar-lembretes.mjs
// Rode de novo se mudar o título, o texto, a duração ou o endereço do app em src/reminder.mjs.
// O teste test/reminder.test.mjs avisa quando os arquivos ficaram diferentes do que o código gera.
import { mkdirSync, writeFileSync } from 'node:fs';
import { buildReminderIcs, REMINDER_FOLDER, REMINDER_TIMES, reminderFilePath } from '../src/reminder.mjs';

const root = new URL('../', import.meta.url);
mkdirSync(new URL(`${REMINDER_FOLDER}/`, root), { recursive: true });
for (const time of REMINDER_TIMES) {
  // reminderFilePath começa com "./": o caminho fica relativo à pasta do projeto.
  writeFileSync(new URL(reminderFilePath(time).slice(2), root), buildReminderIcs(time));
}
console.log(`${REMINDER_TIMES.length} arquivos gerados em ${REMINDER_FOLDER}/`);
